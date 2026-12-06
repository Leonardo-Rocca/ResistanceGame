package main

import (
	"encoding/json"
	"errors"
	"strings"
	"testing"
)

// fullGame crea y empieza una partida en modo completo con n jugadores
// (p0 es el admin) y devuelve su ID, los tokens y el rol de cada jugador.
func fullGame(t *testing.T, repo *GamesRepository, n int, roles []Character) (string, map[string]string, map[string]Character) {
	t.Helper()
	created := repo.CreateGame("p0", roles, ModeFull)
	tokens := map[string]string{"p0": created.Token}
	for i := 1; i < n; i++ {
		name := "p" + string(rune('0'+i))
		joined, err := repo.AddPlayer(created.ID, name)
		if err != nil {
			t.Fatal(err)
		}
		tokens[name] = joined.Token
	}
	if _, err := repo.StartGame(created.ID, created.Token); err != nil {
		t.Fatal(err)
	}
	characters := make(map[string]Character)
	for _, c := range repo.games[created.ID].Characters {
		characters[c.Player.Name] = c.Character
	}
	return created.ID, tokens, characters
}

func boardOf(t *testing.T, repo *GamesRepository, id string) *BoardView {
	t.Helper()
	view, err := repo.GetGame(id)
	if err != nil {
		t.Fatal(err)
	}
	if view.Board == nil {
		t.Fatal("expected a board")
	}
	return view.Board
}

// pickTeam arma un equipo del tamaño de la misión actual. Con withEvil pone
// primero a los malos, si no a los buenos.
func pickTeam(b *BoardView, roles map[string]Character, withEvil bool) []string {
	size := b.MissionSizes[b.Mission]
	var first, rest []string
	for _, name := range b.Order {
		if isEvil(roles[name]) == withEvil {
			first = append(first, name)
		} else {
			rest = append(rest, name)
		}
	}
	return append(first, rest...)[:size]
}

// playMission juega una misión entera: el líder propone, se aprueba y cada
// integrante vota. Si fail, los malos del equipo juegan Fracaso.
func playMission(t *testing.T, repo *GamesRepository, id string, tokens map[string]string, roles map[string]Character, fail bool) {
	t.Helper()
	b := boardOf(t, repo, id)
	team := pickTeam(b, roles, fail)
	if _, err := repo.ProposeTeam(id, b.Leader, tokens[b.Leader], team); err != nil {
		t.Fatal(err)
	}
	voteTeam(t, repo, id, tokens, b.Order, true)
	for _, name := range team {
		success := !(fail && isEvil(roles[name]))
		if _, err := repo.VoteMission(id, name, tokens[name], success); err != nil {
			t.Fatal(name, err)
		}
	}
}

func TestRolesModeHasNoBoard(t *testing.T) {
	repo := newTestRepo()
	id, tokens := startedGame(t, repo, "admin", "a", "b", "c", "d")

	view, _ := repo.GetGame(id)
	if view.Mode != ModeRoles || view.Board != nil {
		t.Fatalf("roles mode should have no board: %+v", view)
	}
	if _, err := repo.ProposeTeam(id, "admin", tokens["admin"], []string{"a", "b"}); !errors.Is(err, ErrWrongMode) {
		t.Errorf("expected ErrWrongMode, got %v", err)
	}
}

func TestOnlyTheLeaderProposesAValidTeam(t *testing.T) {
	repo := newTestRepo()
	id, tokens, _ := fullGame(t, repo, 5, nil)
	b := boardOf(t, repo, id)
	if b.Phase != PhaseTeam || b.Mission != 0 || b.MissionSizes != [5]int{2, 3, 2, 3, 3} {
		t.Fatalf("unexpected initial board: %+v", b)
	}

	other := b.Order[(indexOf(b.Order, b.Leader)+1)%5]
	if _, err := repo.ProposeTeam(id, other, tokens[other], []string{"p0", "p1"}); !errors.Is(err, ErrNotYourTurn) {
		t.Errorf("non-leader: expected ErrNotYourTurn, got %v", err)
	}
	if _, err := repo.ProposeTeam(id, b.Leader, tokens[other], []string{"p0", "p1"}); !errors.Is(err, ErrInvalidToken) {
		t.Errorf("wrong token: expected ErrInvalidToken, got %v", err)
	}
	for _, team := range [][]string{{"p0"}, {"p0", "p0"}, {"p0", "nobody"}, {"p0", "p1", "p2"}} {
		if _, err := repo.ProposeTeam(id, b.Leader, tokens[b.Leader], team); !errors.Is(err, ErrInvalidTeam) {
			t.Errorf("team %v: expected ErrInvalidTeam, got %v", team, err)
		}
	}
	view, err := repo.ProposeTeam(id, b.Leader, tokens[b.Leader], []string{"p0", "p1"})
	if err != nil {
		t.Fatal(err)
	}
	if view.Board.Phase != PhaseVote || len(view.Board.Team) != 2 {
		t.Errorf("expected VOTE with the team, got %+v", view.Board)
	}
}

func TestRejectedTeamPassesTheLeadAndFiveRejectionsLose(t *testing.T) {
	repo := newTestRepo()
	id, tokens, _ := fullGame(t, repo, 5, nil)

	for i := 1; i <= maxRejections; i++ {
		b := boardOf(t, repo, id)
		if _, err := repo.ProposeTeam(id, b.Leader, tokens[b.Leader], []string{"p0", "p1"}); err != nil {
			t.Fatal(err)
		}
		view := voteTeam(t, repo, id, tokens, b.Order, false)
		if i < maxRejections {
			next := b.Order[(indexOf(b.Order, b.Leader)+1)%5]
			if view.Board.Leader != next || view.Board.Rejections != i || view.Board.Phase != PhaseTeam {
				t.Fatalf("after rejection %d: %+v", i, view.Board)
			}
		} else if view.Board.Winner != TeamEvil || view.Board.Reason != ReasonRejections {
			t.Fatalf("expected evil to win by rejections, got %+v", view.Board)
		}
	}
}

func TestMissionVotesAreSecretAndLoyalCannotFail(t *testing.T) {
	repo := newTestRepo()
	id, tokens, roles := fullGame(t, repo, 5, nil)
	b := boardOf(t, repo, id)
	evil, good := "", ""
	for _, name := range b.Order {
		if isEvil(roles[name]) && evil == "" {
			evil = name
		} else if !isEvil(roles[name]) && good == "" {
			good = name
		}
	}
	team := []string{evil, good}

	if _, err := repo.VoteMission(id, evil, tokens[evil], false); !errors.Is(err, ErrWrongPhase) {
		t.Errorf("vote before approval: expected ErrWrongPhase, got %v", err)
	}
	repo.ProposeTeam(id, b.Leader, tokens[b.Leader], team)
	voteTeam(t, repo, id, tokens, b.Order, true)

	outsider := ""
	for _, name := range b.Order {
		if !containsName(team, name) {
			outsider = name
		}
	}
	if _, err := repo.VoteMission(id, outsider, tokens[outsider], true); !errors.Is(err, ErrNotYourTurn) {
		t.Errorf("outsider vote: expected ErrNotYourTurn, got %v", err)
	}
	if _, err := repo.VoteMission(id, good, tokens[good], false); !errors.Is(err, ErrLoyalMustSucceed) {
		t.Errorf("loyal fail: expected ErrLoyalMustSucceed, got %v", err)
	}
	view, err := repo.VoteMission(id, evil, tokens[evil], false)
	if err != nil {
		t.Fatal(err)
	}
	if _, err := repo.VoteMission(id, evil, tokens[evil], true); !errors.Is(err, ErrAlreadyVoted) {
		t.Errorf("double vote: expected ErrAlreadyVoted, got %v", err)
	}
	if len(view.Board.Voted) != 1 || view.Board.Voted[0] != evil {
		t.Errorf("expected Voted=[%s], got %v", evil, view.Board.Voted)
	}
	body, _ := json.Marshal(view)
	for _, secret := range []string{"false", "MERLIN", "ASSASSIN", "MORGANA", "SERVANT", "Character"} {
		if strings.Contains(string(body), secret) {
			t.Errorf("view leaks %q during the mission: %s", secret, body)
		}
	}

	view, err = repo.VoteMission(id, good, tokens[good], true)
	if err != nil {
		t.Fatal(err)
	}
	r := view.Board.Results
	if len(r) != 1 || r[0].Fails != 1 || r[0].Success {
		t.Fatalf("expected one failed mission with 1 fail, got %+v", r)
	}
	if view.Board.Mission != 1 || view.Board.Phase != PhaseTeam || view.Board.Rejections != 0 {
		t.Errorf("expected mission 2 to start, got %+v", view.Board)
	}
}

func TestThreeFailedMissionsEvilWinsAndRolesAreRevealed(t *testing.T) {
	repo := newTestRepo()
	id, tokens, roles := fullGame(t, repo, 5, nil)
	for i := 0; i < 3; i++ {
		playMission(t, repo, id, tokens, roles, true)
	}
	b := boardOf(t, repo, id)
	if b.Phase != PhaseFinished || b.Winner != TeamEvil || b.Reason != ReasonMissionsFailed {
		t.Fatalf("expected evil to win by missions, got %+v", b)
	}
	if len(b.Roles) != 5 || b.Roles["p0"] != roles["p0"] {
		t.Errorf("expected all roles revealed, got %v", b.Roles)
	}
}

func TestAssassinGetsALastChance(t *testing.T) {
	for _, hitMerlin := range []bool{true, false} {
		repo := newTestRepo()
		id, tokens, roles := fullGame(t, repo, 5, nil) // Merlín, Percival, Asesino, Morgana
		for i := 0; i < 3; i++ {
			playMission(t, repo, id, tokens, roles, false)
		}
		if b := boardOf(t, repo, id); b.Phase != PhaseFinalGuess {
			t.Fatalf("expected the final guess, got %+v", b)
		}

		var assassin, merlin, servant string
		for name, c := range roles {
			switch c {
			case ASSASSIN:
				assassin = name
			case MERLIN:
				merlin = name
			case PERCIVAL:
				servant = name
			}
		}
		if _, err := repo.Assassinate(id, merlin, tokens[merlin], merlin); !errors.Is(err, ErrNotYourTurn) {
			t.Errorf("non-assassin: expected ErrNotYourTurn, got %v", err)
		}
		if _, err := repo.Assassinate(id, assassin, tokens[assassin], "nobody"); !errors.Is(err, ErrInvalidTarget) {
			t.Errorf("unknown target: expected ErrInvalidTarget, got %v", err)
		}

		target, winner, reason := servant, TeamGood, ReasonMerlinSurvived
		if hitMerlin {
			target, winner, reason = merlin, TeamEvil, ReasonMerlinKilled
		}
		view, err := repo.Assassinate(id, assassin, tokens[assassin], target)
		if err != nil {
			t.Fatal(err)
		}
		if view.Board.Winner != winner || view.Board.Reason != reason || view.Board.Target != target {
			t.Errorf("hitMerlin=%v: got %+v", hitMerlin, view.Board)
		}
	}
}

func TestGoodWinsDirectlyWithoutAssassin(t *testing.T) {
	repo := newTestRepo()
	id, tokens, roles := fullGame(t, repo, 5, []Character{MERLIN})
	for i := 0; i < 3; i++ {
		playMission(t, repo, id, tokens, roles, false)
	}
	if b := boardOf(t, repo, id); b.Winner != TeamGood || b.Reason != ReasonMissionsSucceeded {
		t.Fatalf("expected good to win directly, got %+v", b)
	}
}

func TestFourthMissionNeedsTwoFailsWithSevenPlayers(t *testing.T) {
	repo := newTestRepo()
	id, tokens, roles := fullGame(t, repo, 7, nil)
	playMission(t, repo, id, tokens, roles, true)
	playMission(t, repo, id, tokens, roles, false)
	playMission(t, repo, id, tokens, roles, false)

	b := boardOf(t, repo, id)
	if b.Mission != 3 || b.FailsNeeded != 2 {
		t.Fatalf("expected mission 4 to need 2 fails, got %+v", b)
	}
	// Un solo fracaso: la misión sale bien.
	team := pickTeam(b, roles, true)
	repo.ProposeTeam(id, b.Leader, tokens[b.Leader], team)
	voteTeam(t, repo, id, tokens, b.Order, true)
	for i, name := range team {
		repo.VoteMission(id, name, tokens[name], i != 0) // solo el primer malo falla
	}
	b = boardOf(t, repo, id)
	if r := b.Results[3]; r.Fails != 1 || !r.Success {
		t.Fatalf("expected mission 4 to succeed with 1 fail, got %+v", r)
	}
}

// voteTeam hace votar a toda la mesa lo mismo y devuelve la vista final.
func voteTeam(t *testing.T, repo *GamesRepository, id string, tokens map[string]string, order []string, approved bool) GameView {
	t.Helper()
	var view GameView
	for _, name := range order {
		var err error
		if view, err = repo.VoteTeam(id, name, tokens[name], approved); err != nil {
			t.Fatal(name, err)
		}
	}
	return view
}

func TestTeamVoteIsHiddenUntilEveryoneVotes(t *testing.T) {
	repo := newTestRepo()
	id, tokens, _ := fullGame(t, repo, 5, nil)
	b := boardOf(t, repo, id)
	team := []string{"p0", "p1"}

	if _, err := repo.VoteTeam(id, "p0", tokens["p0"], true); !errors.Is(err, ErrWrongPhase) {
		t.Errorf("vote before the team: expected ErrWrongPhase, got %v", err)
	}
	repo.ProposeTeam(id, b.Leader, tokens[b.Leader], team)

	// 2 a favor y 3 en contra: se rechaza.
	approvals := map[string]bool{"p0": true, "p1": true, "p2": false, "p3": false, "p4": false}
	for i, name := range b.Order[:4] {
		view, err := repo.VoteTeam(id, name, tokens[name], approvals[name])
		if err != nil {
			t.Fatal(err)
		}
		if len(view.Board.Voted) != i+1 || view.Board.LastVote != nil {
			t.Fatalf("after %d votes: %+v", i+1, view.Board)
		}
		body, _ := json.Marshal(view.Board)
		if strings.Contains(string(body), "true") || strings.Contains(string(body), "false") {
			t.Errorf("view leaks a team vote: %s", body)
		}
	}
	if _, err := repo.VoteTeam(id, b.Order[0], tokens[b.Order[0]], false); !errors.Is(err, ErrAlreadyVoted) {
		t.Errorf("double vote: expected ErrAlreadyVoted, got %v", err)
	}
	if _, err := repo.VoteTeam(id, b.Order[4], tokens[b.Order[0]], true); !errors.Is(err, ErrInvalidToken) {
		t.Errorf("vote with another token: expected ErrInvalidToken, got %v", err)
	}

	last := b.Order[4]
	view, err := repo.VoteTeam(id, last, tokens[last], approvals[last])
	if err != nil {
		t.Fatal(err)
	}
	v := view.Board.LastVote
	if v == nil || v.Approved || v.Leader != b.Leader || len(v.Votes) != 5 || v.Votes["p0"] != true || v.Votes["p2"] != false {
		t.Fatalf("expected the revealed rejection, got %+v", v)
	}
	if view.Board.Phase != PhaseTeam || view.Board.Rejections != 1 || len(view.Board.Voted) != 0 {
		t.Fatalf("expected a new leader to pick a team, got %+v", view.Board)
	}

	// Con 6 jugadores, 3 a 3 es empate y se rechaza.
	repo = newTestRepo()
	id, tokens, _ = fullGame(t, repo, 6, nil)
	b = boardOf(t, repo, id)
	repo.ProposeTeam(id, b.Leader, tokens[b.Leader], []string{"p0", "p1"})
	for i, name := range b.Order {
		view, _ = repo.VoteTeam(id, name, tokens[name], i < 3)
	}
	if view.Board.LastVote.Approved || view.Board.Rejections != 1 {
		t.Errorf("a tie should reject: %+v", view.Board)
	}
}

func indexOf(names []string, name string) int {
	for i, n := range names {
		if n == name {
			return i
		}
	}
	return -1
}
