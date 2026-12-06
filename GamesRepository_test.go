package main

import (
	"encoding/json"
	"errors"
	"reflect"
	"regexp"
	"strings"
	"testing"
	"time"
)

func newTestRepo() *GamesRepository {
	return newGamesRepository()
}

// startedGame crea una partida con el admin y los jugadores dados, la empieza
// y devuelve su ID junto con el token de cada jugador.
func startedGame(t *testing.T, repo *GamesRepository, admin string, players ...string) (string, map[string]string) {
	t.Helper()
	created := repo.CreateGame(admin, nil, ModeRoles)
	tokens := map[string]string{admin: created.Token}
	for _, name := range players {
		joined, err := repo.AddPlayer(created.ID, name)
		if err != nil {
			t.Fatal(err)
		}
		tokens[name] = joined.Token
	}
	if _, err := repo.StartGame(created.ID, created.Token); err != nil {
		t.Fatal(err)
	}
	return created.ID, tokens
}

func TestGameViewDoesNotLeakCharactersOrTokens(t *testing.T) {
	repo := newTestRepo()
	id, tokens := startedGame(t, repo, "admin", "a", "b", "c", "d")

	view, err := repo.GetGame(id)
	if err != nil {
		t.Fatal(err)
	}
	if !view.Started {
		t.Error("expected Started to be true")
	}

	body, _ := json.Marshal(view)
	secrets := []string{"Character", "MERLIN", "ASSASSIN", "MINION", "EVIL"}
	for _, token := range tokens {
		secrets = append(secrets, token)
	}
	for _, secret := range secrets {
		if strings.Contains(string(body), secret) {
			t.Errorf("game view leaks %q: %s", secret, body)
		}
	}
}

func TestCharacterRequiresOwnToken(t *testing.T) {
	repo := newTestRepo()
	id, tokens := startedGame(t, repo, "admin", "a", "b", "c", "d")

	for name, token := range tokens {
		info, err := repo.GetCharacter(id, name, token)
		if err != nil {
			t.Fatalf("%s: %v", name, err)
		}
		if info.Player.Name != name {
			t.Errorf("asked for %s, got %s", name, info.Player.Name)
		}
	}

	for _, token := range []string{"", "not-a-token", tokens["b"]} {
		if _, err := repo.GetCharacter(id, "a", token); !errors.Is(err, ErrInvalidToken) {
			t.Errorf("token %q: expected ErrInvalidToken, got %v", token, err)
		}
	}
}

func TestOnlyAdminCanStart(t *testing.T) {
	repo := newTestRepo()
	created := repo.CreateGame("admin", nil, ModeRoles)
	joined, _ := repo.AddPlayer(created.ID, "a")
	for _, name := range []string{"b", "c", "d"} {
		repo.AddPlayer(created.ID, name)
	}

	if _, err := repo.StartGame(created.ID, joined.Token); !errors.Is(err, ErrInvalidToken) {
		t.Errorf("expected ErrInvalidToken for non-admin, got %v", err)
	}
	if _, err := repo.StartGame(created.ID, ""); !errors.Is(err, ErrInvalidToken) {
		t.Errorf("expected ErrInvalidToken without token, got %v", err)
	}
	if _, err := repo.StartGame(created.ID, created.Token); err != nil {
		t.Errorf("admin could not start: %v", err)
	}
}

func TestDuplicateNamesRejected(t *testing.T) {
	repo := newTestRepo()
	created := repo.CreateGame("ana", nil, ModeRoles)

	if _, err := repo.AddPlayer(created.ID, "ana"); !errors.Is(err, ErrNameTaken) {
		t.Errorf("expected ErrNameTaken for admin's name, got %v", err)
	}
	repo.AddPlayer(created.ID, "beto")
	if _, err := repo.AddPlayer(created.ID, "beto"); !errors.Is(err, ErrNameTaken) {
		t.Errorf("expected ErrNameTaken for repeated player, got %v", err)
	}
}

func TestRejoinWithToken(t *testing.T) {
	repo := newTestRepo()
	created := repo.CreateGame("ana", nil, ModeRoles)
	beto, _ := repo.AddPlayer(created.ID, "beto")
	for _, name := range []string{"c", "d", "e"} {
		repo.AddPlayer(created.ID, name)
	}
	repo.StartGame(created.ID, created.Token)

	// Con su token vuelve a entrar aunque la partida haya empezado.
	again, err := repo.JoinGame(created.ID, "beto", beto.Token)
	if err != nil || again.Token != beto.Token || len(again.Players) != 4 {
		t.Fatalf("rejoin: %+v, %v", again, err)
	}
	if _, err := repo.JoinGame(created.ID, "ana", created.Token); err != nil {
		t.Errorf("admin rejoin: %v", err)
	}
	// Sin token, o con el de otro, no.
	if _, err := repo.JoinGame(created.ID, "beto", ""); !errors.Is(err, ErrGameAlreadyStarted) {
		t.Errorf("rejoin without token: expected ErrGameAlreadyStarted, got %v", err)
	}
	if _, err := repo.JoinGame(created.ID, "beto", created.Token); err == nil {
		t.Error("rejoin with someone else's token should fail")
	}
}

func TestRemoveInactive(t *testing.T) {
	repo := newTestRepo()
	oldID := repo.CreateGame("old", nil, ModeRoles).ID
	activeID := repo.CreateGame("active", nil, ModeRoles).ID

	repo.games[oldID].lastActivity = time.Now().Add(-3 * time.Hour)
	repo.games[activeID].lastActivity = time.Now().Add(-3 * time.Hour)
	// Cualquier request sobre la partida cuenta como actividad.
	if _, err := repo.GetGame(activeID); err != nil {
		t.Fatal(err)
	}

	if n := repo.RemoveInactive(time.Now().Add(-2 * time.Hour)); n != 1 {
		t.Errorf("expected 1 removed game, got %d", n)
	}
	if _, err := repo.GetGame(oldID); !errors.Is(err, ErrGameNotFound) {
		t.Errorf("expected old game to be removed, got %v", err)
	}
	if _, err := repo.GetGame(activeID); err != nil {
		t.Errorf("expected active game to remain, got %v", err)
	}
}

var codePattern = regexp.MustCompile("^[" + codeAlphabet + "]{5}$")

func TestGameCodeFormat(t *testing.T) {
	repo := newTestRepo()
	for i := 0; i < 1000; i++ {
		code := repo.CreateGame("admin", nil, ModeRoles).ID
		if !codePattern.MatchString(code) {
			t.Fatalf("unexpected code format: %q", code)
		}
	}
}

func TestGameCodesNeverRepeat(t *testing.T) {
	repo := newTestRepo()
	seen := make(map[string]bool)
	for i := 0; i < 50000; i++ {
		code := repo.CreateGame("admin", nil, ModeRoles).ID
		if seen[code] {
			t.Fatalf("code %q issued twice", code)
		}
		seen[code] = true
	}
}

func TestCodesOfDeletedGamesAreNotReused(t *testing.T) {
	repo := newTestRepo()
	old := repo.CreateGame("old", nil, ModeRoles).ID
	repo.games[old].lastActivity = time.Now().Add(-3 * time.Hour)
	repo.RemoveInactive(time.Now().Add(-2 * time.Hour))

	if _, used := repo.usedCodes[old]; !used {
		t.Fatalf("code %q of a deleted game was forgotten", old)
	}
}

func TestCodeGrowsWhenSpaceIsCrowded(t *testing.T) {
	repo := newTestRepo()
	// Marcar como usados todos los códigos de 1 carácter fuerza colisiones;
	// newGameCode debe alargar el código en vez de quedarse en un loop.
	for _, c := range codeAlphabet {
		repo.usedCodes[string(c)] = struct{}{}
	}
	code := repo.newGameCodeOfLength(1)
	if len(code) < 2 {
		t.Fatalf("expected a longer code, got %q", code)
	}
}

func TestLookupIsCaseAndSpaceInsensitive(t *testing.T) {
	repo := newTestRepo()
	code := repo.CreateGame("admin", nil, ModeRoles).ID
	if _, err := repo.GetGame("  " + strings.ToLower(code) + " "); err != nil {
		t.Errorf("lookup with lowercase/spaces failed: %v", err)
	}
}

func TestLinkNextGame(t *testing.T) {
	repo := newTestRepo()
	id, tokens := startedGame(t, repo, "admin", "a", "b", "c", "d")
	next := repo.CreateGame("admin", nil, ModeRoles)

	if err := repo.LinkNextGame(id, tokens["a"], next.ID); !errors.Is(err, ErrInvalidToken) {
		t.Errorf("non-admin: expected ErrInvalidToken, got %v", err)
	}
	if err := repo.LinkNextGame(id, tokens["admin"], "NOPE1"); !errors.Is(err, ErrGameNotFound) {
		t.Errorf("unknown next game: expected ErrGameNotFound, got %v", err)
	}

	updates, unsubscribe, err := repo.Subscribe(id)
	if err != nil {
		t.Fatal(err)
	}
	defer unsubscribe()
	<-updates // estado inicial

	if err := repo.LinkNextGame(id, tokens["admin"], strings.ToLower(next.ID)); err != nil {
		t.Fatal(err)
	}
	select {
	case view := <-updates:
		if view.NextGame != next.ID {
			t.Errorf("expected NextGame %s in the published view, got %q", next.ID, view.NextGame)
		}
	case <-time.After(time.Second):
		t.Fatal("expected the old game to publish the next game")
	}
}

func TestCharacterInfoListsRolesInPlay(t *testing.T) {
	game := &Game{Admin: Player{Name: "admin"}, Players: []Player{{Name: "a"}, {Name: "b"}, {Name: "c"}, {Name: "d"}}}
	game.assignCharacters([]Character{MERLIN, SERVANT, SERVANT, ASSASSIN, MORDRED})

	want := []Character{MERLIN, SERVANT, ASSASSIN, MORDRED}
	for _, info := range game.Characters {
		if !reflect.DeepEqual(info.InPlay, want) {
			t.Fatalf("%s: InPlay = %v, want %v", info.Player.Name, info.InPlay, want)
		}
	}
}
