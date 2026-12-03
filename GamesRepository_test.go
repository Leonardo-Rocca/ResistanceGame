package main

import (
	"encoding/json"
	"errors"
	"strings"
	"testing"
	"time"
)

func newTestRepo() *GamesRepository {
	return &GamesRepository{games: make(map[int]*Game), nextGameID: 1, nextPlayerID: 1}
}

// startedGame crea una partida con el admin y los jugadores dados, la empieza
// y devuelve su ID junto con el token de cada jugador.
func startedGame(t *testing.T, repo *GamesRepository, admin string, players ...string) (int, map[string]string) {
	t.Helper()
	created := repo.CreateGame(admin)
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
	created := repo.CreateGame("admin")
	joined, _ := repo.AddPlayer(created.ID, "a")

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
	created := repo.CreateGame("ana")

	if _, err := repo.AddPlayer(created.ID, "ana"); !errors.Is(err, ErrNameTaken) {
		t.Errorf("expected ErrNameTaken for admin's name, got %v", err)
	}
	repo.AddPlayer(created.ID, "beto")
	if _, err := repo.AddPlayer(created.ID, "beto"); !errors.Is(err, ErrNameTaken) {
		t.Errorf("expected ErrNameTaken for repeated player, got %v", err)
	}
}

func TestRemoveInactive(t *testing.T) {
	repo := newTestRepo()
	oldID := repo.CreateGame("old").ID
	activeID := repo.CreateGame("active").ID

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
