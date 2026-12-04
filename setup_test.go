package main

import (
	"errors"
	"fmt"
	"testing"
)

func countRoles(roles []Character) (good, evil int, byRole map[Character]int) {
	byRole = make(map[Character]int)
	for _, r := range roles {
		byRole[r]++
		if isEvil(r) {
			evil++
		} else {
			good++
		}
	}
	return
}

func TestRecommendedSetupMatchesTeamSizes(t *testing.T) {
	for n := MinPlayers; n <= MaxPlayers; n++ {
		roles, err := BuildRoleList(n, nil)
		if err != nil {
			t.Fatalf("%d players: %v", n, err)
		}
		good, evil, byRole := countRoles(roles)
		if len(roles) != n || good != teamSizes[n].Good || evil != teamSizes[n].Evil {
			t.Errorf("%d players: got %d roles, %d good / %d evil; want %d / %d",
				n, len(roles), good, evil, teamSizes[n].Good, teamSizes[n].Evil)
		}
		for _, special := range recommendedRoles[n] {
			if byRole[special] != 1 {
				t.Errorf("%d players: %s appears %d times", n, special, byRole[special])
			}
		}
	}
}

func TestChosenRolesAreFilledWithServantsAndMinions(t *testing.T) {
	roles, err := BuildRoleList(7, []Character{MERLIN, ASSASSIN})
	if err != nil {
		t.Fatal(err)
	}
	_, _, byRole := countRoles(roles)
	want := map[Character]int{MERLIN: 1, SERVANT: 3, ASSASSIN: 1, MINION: 2}
	if fmt.Sprint(byRole) != fmt.Sprint(want) {
		t.Errorf("got %v, want %v", byRole, want)
	}
}

func TestTooManyEvilRolesForPlayerCount(t *testing.T) {
	_, err := BuildRoleList(5, []Character{ASSASSIN, MORGANA, MORDRED})
	var setupErr *SetupError
	if !errors.As(err, &setupErr) {
		t.Fatalf("expected SetupError, got %v", err)
	}
	if setupErr.EvilSlots != 2 || setupErr.EvilRoles != 3 {
		t.Errorf("unexpected details: %+v", setupErr)
	}
}

func TestPlayerCountLimits(t *testing.T) {
	if _, err := BuildRoleList(4, nil); !errors.Is(err, ErrNotEnoughPlayers) {
		t.Errorf("4 players: expected ErrNotEnoughPlayers, got %v", err)
	}
	if _, err := BuildRoleList(11, nil); !errors.Is(err, ErrTooManyPlayers) {
		t.Errorf("11 players: expected ErrTooManyPlayers, got %v", err)
	}
}

func TestParseRoles(t *testing.T) {
	roles, err := ParseRoles([]string{"merlin", "MERLIN", "SERVANT", "Minion", "morgana"})
	if err != nil {
		t.Fatal(err)
	}
	if fmt.Sprint(roles) != fmt.Sprint([]Character{MERLIN, MORGANA}) {
		t.Errorf("got %v", roles)
	}
	if _, err := ParseRoles([]string{"LANCELOT"}); !errors.Is(err, ErrUnknownRole) {
		t.Errorf("expected ErrUnknownRole, got %v", err)
	}
	if roles, _ := ParseRoles([]string{}); roles == nil {
		t.Error("an empty selection must stay non-nil (no special roles), not fall back to recommended")
	}
}

func TestStartGameUsesChosenRolesAndValidatesCount(t *testing.T) {
	repo := newTestRepo()
	created := repo.CreateGame("admin", []Character{MERLIN, ASSASSIN, MORGANA, MORDRED}, ModeRoles)
	for _, name := range []string{"a", "b", "c"} {
		repo.AddPlayer(created.ID, name)
	}
	if _, err := repo.StartGame(created.ID, created.Token); !errors.Is(err, ErrNotEnoughPlayers) {
		t.Fatalf("4 players: expected ErrNotEnoughPlayers, got %v", err)
	}

	repo.AddPlayer(created.ID, "d")
	var setupErr *SetupError
	if _, err := repo.StartGame(created.ID, created.Token); !errors.As(err, &setupErr) {
		t.Fatalf("5 players with 3 evil roles: expected SetupError, got %v", err)
	}

	repo.AddPlayer(created.ID, "e")
	repo.AddPlayer(created.ID, "f")
	if _, err := repo.StartGame(created.ID, created.Token); err != nil {
		t.Fatalf("7 players: %v", err)
	}
	var assigned []Character
	for _, name := range []string{"admin", "a", "b", "c", "d", "e", "f"} {
		info, _ := repo.GetCharacter(created.ID, name, repo.games[created.ID].tokens[name])
		assigned = append(assigned, info.Character)
	}
	_, _, byRole := countRoles(assigned)
	want := map[Character]int{MERLIN: 1, SERVANT: 3, ASSASSIN: 1, MORGANA: 1, MORDRED: 1}
	if fmt.Sprint(byRole) != fmt.Sprint(want) {
		t.Errorf("got %v, want %v", byRole, want)
	}
}
