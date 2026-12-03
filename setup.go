package main

import (
	"errors"
	"fmt"
)

// Cantidad de jugadores de cada bando según el reglamento de Avalon
// (https://avalon-game.com/wiki/rules/). Los roles especiales cuentan dentro
// de su bando.
const (
	MinPlayers = 5
	MaxPlayers = 10
)

type teamSize struct{ Good, Evil int }

var teamSizes = map[int]teamSize{
	5:  {3, 2},
	6:  {4, 2},
	7:  {4, 3},
	8:  {5, 3},
	9:  {6, 3},
	10: {6, 4},
}

// Roles especiales que el admin puede elegir. SERVANT y MINION no se eligen:
// completan los lugares que quedan libres en cada bando.
var (
	goodSpecialRoles = []Character{MERLIN, PERCIVAL}
	evilSpecialRoles = []Character{ASSASSIN, MORGANA, MORDRED, OBERON}
)

// recommendedRoles es la configuración recomendada por cantidad de jugadores.
// Está adaptada de la wiki: allí no se usa Asesino (su plataforma asesina de
// otra forma) y aparecen roles que esta app no tiene (Tristán, Isolda).
// Mantener sincronizado con frontend/src/model/rules.js.
var recommendedRoles = map[int][]Character{
	5:  {MERLIN, PERCIVAL, ASSASSIN, MORGANA},
	6:  {MERLIN, PERCIVAL, ASSASSIN, MORGANA},
	7:  {MERLIN, PERCIVAL, ASSASSIN, MORGANA, MORDRED},
	8:  {MERLIN, PERCIVAL, ASSASSIN, MORGANA, MORDRED},
	9:  {MERLIN, PERCIVAL, ASSASSIN, MORGANA, MORDRED},
	10: {MERLIN, PERCIVAL, ASSASSIN, MORGANA, MORDRED, OBERON},
}

var (
	ErrNotEnoughPlayers = errors.New("not enough players")
	ErrUnknownRole      = errors.New("unknown role")
)

// SetupError indica que los roles elegidos no entran en la cantidad de
// jugadores que hay al empezar (por ejemplo 3 roles malos con 5 jugadores).
type SetupError struct {
	Players              int
	GoodSlots, EvilSlots int
	GoodRoles, EvilRoles int
}

func (e *SetupError) Error() string {
	return fmt.Sprintf("invalid role setup: %d players have %d good and %d evil slots, but %d good and %d evil special roles were chosen",
		e.Players, e.GoodSlots, e.EvilSlots, e.GoodRoles, e.EvilRoles)
}

func isEvil(c Character) bool {
	return c == MINION || containsRole(evilSpecialRoles, c)
}

func containsRole(roles []Character, c Character) bool {
	for _, r := range roles {
		if r == c {
			return true
		}
	}
	return false
}

// ParseRoles valida los roles especiales que manda el frontend. Ignora
// duplicados y los roles de relleno (SERVANT, MINION).
func ParseRoles(names []string) ([]Character, error) {
	roles := make([]Character, 0, len(names))
	for _, name := range names {
		c := Character(NormalizeCode(name))
		switch {
		case c == SERVANT || c == MINION || containsRole(roles, c):
			continue
		case containsRole(goodSpecialRoles, c) || containsRole(evilSpecialRoles, c):
			roles = append(roles, c)
		default:
			return nil, fmt.Errorf("%w: %q", ErrUnknownRole, name)
		}
	}
	return roles, nil
}

// BuildRoleList arma la lista completa de personajes para n jugadores: los
// roles especiales elegidos más Sirvientes y Esbirros hasta completar cada
// bando. Si roles es nil usa la configuración recomendada.
func BuildRoleList(n int, roles []Character) ([]Character, error) {
	if n < MinPlayers {
		return nil, ErrNotEnoughPlayers
	}
	if n > MaxPlayers {
		return nil, ErrTooManyPlayers
	}
	if roles == nil {
		roles = recommendedRoles[n]
	}

	size := teamSizes[n]
	good, evil := 0, 0
	for _, r := range roles {
		if isEvil(r) {
			evil++
		} else {
			good++
		}
	}
	if good > size.Good || evil > size.Evil {
		return nil, &SetupError{Players: n, GoodSlots: size.Good, EvilSlots: size.Evil, GoodRoles: good, EvilRoles: evil}
	}

	list := append([]Character{}, roles...)
	for i := good; i < size.Good; i++ {
		list = append(list, SERVANT)
	}
	for i := evil; i < size.Evil; i++ {
		list = append(list, MINION)
	}
	return list, nil
}
