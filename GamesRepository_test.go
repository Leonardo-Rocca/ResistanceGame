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

func TestGameViewDoesNotLeakCharacters(t *testing.T) {
	repo := newTestRepo()
	id := repo.CreateGame("admin")
	for _, name := range []string{"a", "b", "c", "d"} {
		if _, err := repo.AddPlayer(id, name); err != nil {
			t.Fatal(err)
		}
	}
	if _, err := repo.StartGame(id); err != nil {
		t.Fatal(err)
	}

	view, err := repo.GetGame(id)
	if err != nil {
		t.Fatal(err)
	}
	if !view.Started {
		t.Error("expected Started to be true")
	}

	body, _ := json.Marshal(view)
	for _, secret := range []string{"Character", "MERLIN", "ASSASSIN", "MINION", "EVIL"} {
		if strings.Contains(string(body), secret) {
			t.Errorf("game view leaks %q: %s", secret, body)
		}
	}
}

func TestEachPlayerGetsOnlyTheirCharacter(t *testing.T) {
	repo := newTestRepo()
	id := repo.CreateGame("admin")
	names := []string{"admin", "a", "b", "c", "d"}
	for _, name := range names[1:] {
		repo.AddPlayer(id, name)
	}
	repo.StartGame(id)

	for _, name := range names {
		info, err := repo.GetCharacter(id, name)
		if err != nil {
			t.Fatalf("%s: %v", name, err)
		}
		if info.Player.Name != name {
			t.Errorf("asked for %s, got %s", name, info.Player.Name)
		}
	}
}

func TestRemoveInactive(t *testing.T) {
	repo := newTestRepo()
	oldID := repo.CreateGame("old")
	activeID := repo.CreateGame("active")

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
