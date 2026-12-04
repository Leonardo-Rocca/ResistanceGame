# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

A web app for assigning secret roles in the board game *The Resistance: Avalon*. It has a Go backend (Gin) in the repo root and a React frontend (Create React App, mixed JS/TSX, Material-UI v4) in `frontend/`. The UI text and code comments are in Spanish. The repo started from Heroku's `go-getting-started` template; the root `README.md` and the Go module path (`github.com/heroku/go-getting-started`) are leftovers from it.

## Commands

Backend (dependencies vendored in `vendor/`; after changing deps run `go mod tidy && go mod vendor`):
- Run locally: `go run -mod=vendor .` (needs `frontend/build/`, so run `npm run build` first) (listens on `:5000` when `$PORT` is unset, which also turns on permissive CORS)
- Build: `go build -mod=vendor .`
- Race check: `go build -race -mod=vendor .`, then hit the API concurrently
- Full app in Docker: `docker build -t resistance-game . && docker run -p 8080:8080 resistance-game`

Frontend (`cd frontend`):
- Dev server: `npm start` (port 3006; the `proxy` field in `package.json` forwards API calls to the Go server on :5000)
- react-scripts 3 (webpack 4) needs Node ≤ 16 to build; newer Node needs `NODE_OPTIONS=--openssl-legacy-provider`
- Production build: `npm run build`
- Tests: `npm test` (Jest via react-scripts); single test: `npm test -- -t "<test name>"` or `npm test -- src/App.test.js`

Go tests: `go test -race ./...` (single test: `go test -run TestRemoveInactive .`). They live in `GamesRepository_test.go`.

## Architecture

**Serving model:** the Go server serves `frontend/build/`: `index.html` at `/`, assets at `/static`, other root files (favicon, manifest, service worker) via `NoRoute`, and `index.html` for any other GET so React Router routes survive a reload. `frontend/build/` is gitignored; the `Dockerfile` builds it. The Google site verification lives in `frontend/public/` (the `googlecc4d4630c35fdade.html` file plus a `<meta>` tag in `index.html`). Keep both there.

**Backend (`main.go`, `GamesRepository.go`, both `package main`):**
- All state is in memory, on purpose: games are played live, and losing an idle game is acceptable. `GamesRepository` is a singleton holding a `map[int]*Game` behind a `sync.Mutex`. Run exactly one instance.
- Every read or write goes through a repository method that takes the lock and calls `touch()`, which updates `lastActivity`. `StartCleanup` (started in `main.go`) deletes games with no requests for `GAME_TTL` (2h). An open SSE stream's heartbeat counts as activity, so games someone is watching stay alive.
- Live updates (`events.go`): `GET /games/:id/events` is a Server-Sent Events stream that sends a `game` event with the full `GameView` on connect and after every change. Any repository method that changes what `GameView` shows must call `repo.publish(game)` while holding the lock. Publishing never blocks; a slow subscriber gets only the latest state. Deleting a game closes its streams. API routes are registered in `registerAPI` (in `main.go`) so tests can serve them without the frontend build.
- Roles are secret. Game responses use `GameView` (players + a `Started` flag) and never include `Characters`; a player's role is only returned by the `/character` route. Don't add endpoints that expose `Game.Characters`. Player names are unique within a game.
- Each player gets a secret token when they create or join a game (`JoinResult.Token`). Tokens live in the unexported `Game.tokens` map, so they never appear in JSON. The client sends the token in the `X-Player-Token` header. `/character` requires the token of the player named in the URL, and `/startGame` requires the admin's token; a wrong or missing token returns 403.
- Errors are sentinel values (`ErrGameNotFound`, `ErrPlayerNotFound`, `ErrTooManyPlayers`, `ErrGameAlreadyStarted`) that `respond()` in `main.go` maps to 404/409. Error responses look like `{"status": <code>, "error": "..."}`; successes look like `{"status": 200, "data": ...}`.
- Role setup lives in `setup.go`. The admin picks special roles when creating the game (`{"roles": [...]}`; `ParseRoles` validates them). If no `roles` key is sent, the recommended setup is used. At start, `BuildRoleList` fills the chosen roles with Servants/Minions up to the official Good/Evil split (`teamSizes`) for the actual player count. It returns `ErrNotEnoughPlayers` below 5, or a `*SetupError` (sent as 409 with a `setup` object) if the roles don't fit. `teamSizes` and `recommendedRoles` are duplicated in `frontend/src/model/rules.js`; keep both copies in sync.
- `assignCharacters(roles)` shuffles the players (including the admin) and deals the role list. Each `CharacterInfo.Info` map is that role's hidden knowledge: evil players see each other (except Oberon), Merlin sees the evil players except Mordred, and Percival sees Merlin and Morgana, both labeled as `MERLIN`. A game needs 5–10 players (`MinPlayers`/`MaxPlayers`), and players can't join once it has started. Calling `StartGame` again returns the existing assignment.
- Players are identified by name, not ID.
- Game modes (`board.go`): `"roles"` (default) only deals roles for a table with the physical board; `"full"` (`{"mode": "full"}` on create) makes the app keep the board. The table still talks and votes on teams in person; the app tracks the leader (rotating in `seatOrder`: admin, then join order; the first leader is random), rejections (5 in a row → evil wins), the secret Success/Fail mission votes (loyal players can't fail; 2 fails needed on mission 4 with 7+ players), and the Assassin's final guess (only if both Assassin and Merlin are in play). Phases: `TEAM` → `VOTE` (the leader records the table's verdict) → `MISSION` → ... → `FINAL_GUESS` → `FINISHED`. `GameView.Board` is the public part: who voted but never what, fail counts per mission, and, only once `FINISHED`, every player's role. `missionTeamSizes` is duplicated in `frontend/src/model/rules.js`.
- Game IDs are random 5-character codes from `codeAlphabet`, which leaves out characters that are easy to confuse (0/O, 1/I/L). They come from `crypto/rand`. `usedCodes` remembers every code issued since startup, including codes of deleted games, so a code is never reused while the server runs and an old link can't lead to a new game. After repeated collisions the code gets one character longer. `touch()` normalizes lookups with `NormalizeCode` (trims spaces, uppercases).

**API routes** (the frontend calls these through `frontend/src/model/GameClient.js`):
- `POST /game/players/:name`: create a game with `:name` as admin (body `{"roles": [...], "mode": "roles"|"full", "previous": code}`, all optional; `previous` with the old game's admin token links the rematch); returns the game view plus the admin's `Token`
- `POST /Games/:id/players/:name`: join a game; returns the game view plus the player's `Token`
- `POST /startGame/:id`: assign roles (admin token required)
- `GET /game/:id/players/:name/character`: get a player's role and hidden info (that player's token required)
- `GET /games/:id/players/:name`: get the game state
- Full mode, all with the token of `:name` and returning the game view: `POST /games/:id/players/:name/team` (`{"team": [...]}`, leader), `.../team-vote` (`{"approved": bool}`, leader), `.../mission-vote` (`{"success": bool}`, team member), `.../assassinate` (`{"target": name}`, Assassin)

Path casing differs between routes (`/Games` vs `/games` vs `/game`), so match it exactly. `:id` is the game code.

**Frontend:**
- The UI tree is `App.js` (theme + router) → `MainPanel.tsx` (navbar, footer) → `components/Game.js`, which owns the player state and the routes. Screens: home (`NewOrJoinElection.js`), `/new` (`newGameForm.js`, with the roles/full mode picker), `/join[/:code]` (`JoinForm.js`), `/newGame` and `/waiting` (both render `WaitingRoom.js`), `/game/character` (`CharacterInfo.js`; in full mode it links to the board), and `/game/board` (`Board.js`, full mode only).
- `Game.js` keeps `{player, game, token, mode, admin, plannedPlayers, characterInfo}` in React state mirrored to `localStorage` (`APP_STATE`), and loads it synchronously on start. Its actions (`createGame`, `joinGame`, `startGame`, `loadCharacter`) return a promise that resolves to an error message or `null`; the screen navigates only on `null`. Run actions through `useAction()` + `ActionButton` (`components/ActionButton.js`), which shows a spinner, a "server waking up" note after 3s (Render free cold start), and the error inline. Don't use `alert()`. API error strings map to Spanish messages in `model/errors.js`.
- "Play again" (`components/Rematch.js`): the admin taps "Armar otra partida" at the end of the board (full mode) or on the character screen (roles mode), which goes to `/new` with the last config. Creating a game while you're the admin of the current one sends `"previous": <code>` with your token; the server's `LinkNextGame` sets `NextGame` on the old game and publishes it, and everyone still on that game (board or character screen, both live) sees "X armó otra partida · Unirme como Y". `model/prefs.js` keeps the last name and the last created config (mode, roles, player count) in `localStorage` key `PREFS`, separate from `APP_STATE` so they survive leaving a game; the create and join forms start from them.
- `GameClient.js` uses relative URLs (`host = ""`), since the frontend is always served from the same origin as the API.
- `model/useLiveGame.js` subscribes to the SSE stream with `EventSource` and returns `{game, live, notFound}`. If `EventSource` is missing or the stream is closed for good, it falls back to polling `getGame` every 3s. `WaitingRoom` uses it; whether you're the admin is derived from `game.Admin.Name === state.player`.
- `Board.js` renders the full-mode board from the live `GameView.Board`: mission track, rejections, last result, and one panel per phase (leader picks the team, leader records the table's vote, team members play their card, the Assassin guesses, final screen with every role). The Success and Fail buttons look the same for every player so a glance at a neighbour's phone doesn't reveal their team; a loyal player tapping Fail gets an inline notice. Board actions live in `Game.js` (`board.proposeTeam`, `recordTeamVote`, `voteMission`, `assassinate`) and need the player's role, which the board reloads after a page refresh.
- `CharacterInfo.js` hides the role until it's tapped (players sit next to each other), and explains the secret info per role (`secretInfo`: Merlin's evil list, Percival's Merlin/Morgana pair, the evil team list, and so on). Leaving asks for confirmation.
- The landing (`NewOrJoinElection.js`) is also the SEO page: one H1, an H2 per section (how it works, the two modes, features, characters, rules, FAQ), all text in the DOM (the FAQ uses `ExpansionPanel`, which keeps answers mounted; the rules modal isn't indexed, so the page has its own summary and mission table). The phone screens in "Cómo funciona" (`components/landing/Mockups.js`) render the real screens with sample data: each screen is split into a presentational view that only takes data and callbacks (`WaitingRoomView`, `CharacterView`, `BoardView`) and a container that connects it to the live game (`WaitingRoom`, `CharacterInfo`, `Board`). Keep that split when changing those screens. `PhoneMock` makes the preview `inert` and `aria-hidden`, and wraps it in `PreviewContext` so the views' headings render as `<p>` (`useHeading` in `landing/preview.js`); use `useHeading` for any new heading in those views. The theme maps `subtitle1`/`subtitle2` to `<p>`; pass `component` when a subtitle is a real section heading. `public/index.html` has the SEO title/description, a canonical URL and a `WebApplication` JSON-LD block.
- `ShareGame.js` (on the admin's waiting room) builds the invite link `/join/:code`. The share button uses `navigator.share` when the browser has it, and falls back to a WhatsApp link.
- `src/model/rules.js` holds the rule tables (team sizes, mission team sizes, recommended roles, Spanish role names via `roleName`) and `computeSetup`. `components/Rules.js` has the rules dialog (opened from the navbar `?` and the home page), `MissionTable` and `RoleList`.
- `src/model/constants.js` holds the Spanish role descriptions (voseo), the team labels, the good/evil classification and role → image mappings. Keep it in sync with the `Character` constants in `GamesRepository.go`.
- Styling: `theme.js` defines a light Material 3 theme ("Fidelity" scheme generated with `material-color-utilities` from the brand color `#0d47a1`, background `#faf8ff`), mapped onto Material-UI v4: pill buttons, no uppercase, Cinzel headings (loaded in `public/index.html`). It also exports the raw M3 roles (`m3`) and the team colors `goodColor`/`evilColor`/`liveColor`; use those instead of hardcoded hex values. Import Material-UI only by package path (`@material-ui/core/Button`), never the deep `Button/Button` path: mixing the two loads two copies of a component, and their styles override each other (that broke the AppBar once). `ThemeProvider` comes from `@material-ui/styles` in this version.
- `public/index.html` has the title, description and Open Graph tags for link previews. `og:image` is an absolute URL to the Render domain.

## Deployment

Production runs on Render (https://resistancegame.onrender.com) as a Docker web service. Deploys are triggered by `.github/workflows/deploy.yml`: on every push to `master` it runs the Go tests, and if they pass it POSTs the `RENDER_DEPLOY_HOOK` repo secret. Render's own auto-deploy doesn't fire because the Render GitHub App isn't installed on the repo. If it gets installed, turn Render's Auto-Deploy off to avoid double deploys.

The image is built from the multi-stage `Dockerfile` (Node 16 builds the frontend, Go 1.22 builds a static binary, and the final image is Alpine). The server reads `$PORT`, which defaults to 8080 in the image.
