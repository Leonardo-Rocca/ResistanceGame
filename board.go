package main

import "errors"

// Modo "partida completa": la app lleva el tablero (misiones, líder, rechazos),
// el voto de todos para aprobar el equipo y los votos secretos de las misiones.
// La discusión sigue en la mesa.

type Mode string

const (
	ModeRoles Mode = "roles" // solo reparte roles (se juega con el tablero físico)
	ModeFull  Mode = "full"  // la app lleva el tablero
)

type Phase string

const (
	PhaseTeam       Phase = "TEAM"        // el líder elige el equipo
	PhaseVote       Phase = "VOTE"        // todos votan desde la app si aprueban el equipo
	PhaseMission    Phase = "MISSION"     // los del equipo juegan Éxito/Fracaso en secreto
	PhaseFinalGuess Phase = "FINAL_GUESS" // el Asesino intenta adivinar quién es Merlín
	PhaseFinished   Phase = "FINISHED"
)

// Motivos del final de la partida.
const (
	ReasonMissionsFailed    = "MISSIONS_FAILED"    // fracasaron 3 misiones
	ReasonRejections        = "REJECTIONS"         // 5 equipos rechazados seguidos
	ReasonMerlinKilled      = "MERLIN_KILLED"      // el Asesino adivinó
	ReasonMerlinSurvived    = "MERLIN_SURVIVED"    // el Asesino no adivinó
	ReasonMissionsSucceeded = "MISSIONS_SUCCEEDED" // 3 misiones bien y no hay Asesino o Merlín
)

const (
	TeamGood = "GOOD"
	TeamEvil = "EVIL"

	missionsToWin = 3
	maxRejections = 5
)

// missionTeamSizes es cuántos integrantes lleva cada misión según la cantidad
// de jugadores. Mantener sincronizado con frontend/src/model/rules.js.
var missionTeamSizes = map[int][5]int{
	5:  {2, 3, 2, 3, 3},
	6:  {2, 3, 4, 3, 4},
	7:  {2, 3, 3, 4, 4},
	8:  {3, 4, 4, 5, 5},
	9:  {3, 4, 4, 5, 5},
	10: {3, 4, 4, 5, 5},
}

// failsNeeded: con 7 o más jugadores la 4ª misión necesita dos fracasos.
func failsNeeded(players, mission int) int {
	if players >= 7 && mission == 3 {
		return 2
	}
	return 1
}

var (
	ErrWrongMode        = errors.New("game is not in full mode")
	ErrWrongPhase       = errors.New("not possible at this point of the game")
	ErrNotYourTurn      = errors.New("not your turn")
	ErrInvalidTeam      = errors.New("invalid team")
	ErrAlreadyVoted     = errors.New("already voted")
	ErrLoyalMustSucceed = errors.New("loyal players must play success")
	ErrInvalidTarget    = errors.New("invalid target")
)

type MissionResult struct {
	Team    []string
	Fails   int
	Success bool
}

// board es el estado del tablero. Los votos de misión son secretos: solo se
// publica quién votó y, al terminar la misión, cuántos fracasos hubo.
type board struct {
	order      []string // orden de la mesa; el liderazgo rota en este orden
	phase      Phase
	mission    int // 0..4
	leader     int // índice en order
	rejections int // equipos rechazados seguidos en esta misión
	team       []string
	votes      map[string]bool // nombre → jugó Éxito
	teamVotes  map[string]bool // nombre → aprueba el equipo propuesto
	lastVote   *TeamVote       // la última votación de equipo terminada
	results    []MissionResult
	winner     string
	reason     string
	target     string // a quién eligió el Asesino
}

// TeamVote es una votación de equipo terminada. Como en el juego físico, los
// votos se revelan todos juntos cuando votó toda la mesa.
type TeamVote struct {
	Mission  int
	Leader   string
	Team     []string
	Votes    map[string]bool // nombre → aprobó
	Approved bool
}

// BoardView es la parte pública del tablero. Roles solo se completa cuando la
// partida terminó, para comentarla.
type BoardView struct {
	Order        []string
	Phase        Phase
	Mission      int
	MissionSizes [5]int
	FailsNeeded  int // fracasos que necesita la misión actual
	Leader       string
	Rejections   int
	Team         []string
	Voted        []string  // quién ya votó (en VOTE, toda la mesa; en MISSION, el equipo), nunca qué
	LastVote     *TeamVote `json:",omitempty"`
	Results      []MissionResult
	Winner       string               `json:",omitempty"`
	Reason       string               `json:",omitempty"`
	Target       string               `json:",omitempty"`
	Roles        map[string]Character `json:",omitempty"`
}

func newBoard(order []string, firstLeader int) *board {
	return &board{order: order, phase: PhaseTeam, leader: firstLeader}
}

func (game *Game) boardView() *BoardView {
	b := game.board
	if b == nil {
		return nil
	}
	n := len(b.order)
	view := &BoardView{
		Order:        append([]string{}, b.order...),
		Phase:        b.phase,
		Mission:      b.mission,
		MissionSizes: missionTeamSizes[n],
		FailsNeeded:  failsNeeded(n, b.mission),
		Leader:       b.order[b.leader],
		Rejections:   b.rejections,
		Team:         append([]string{}, b.team...),
		Voted:        make([]string, 0, len(b.votes)),
		Results:      append([]MissionResult{}, b.results...),
		Winner:       b.winner,
		Reason:       b.reason,
		Target:       b.target,
	}
	switch b.phase { // en el orden de la mesa o del equipo, no del mapa
	case PhaseVote:
		for _, name := range b.order {
			if _, ok := b.teamVotes[name]; ok {
				view.Voted = append(view.Voted, name)
			}
		}
	case PhaseMission:
		for _, name := range b.team {
			if _, ok := b.votes[name]; ok {
				view.Voted = append(view.Voted, name)
			}
		}
	}
	if v := b.lastVote; v != nil {
		votes := make(map[string]bool, len(v.Votes))
		for name, approved := range v.Votes {
			votes[name] = approved
		}
		view.LastVote = &TeamVote{Mission: v.Mission, Leader: v.Leader, Team: append([]string{}, v.Team...),
			Votes: votes, Approved: v.Approved}
	}
	if b.phase == PhaseFinished {
		view.Roles = make(map[string]Character, len(game.Characters))
		for _, c := range game.Characters {
			view.Roles[c.Player.Name] = c.Character
		}
	}
	return view
}

// boardAction valida la partida, el token y el modo, aplica la acción y
// publica el nuevo estado.
func (repo *GamesRepository) boardAction(gameID, playerName, token string, action func(*Game, *board) error) (GameView, error) {
	repo.mu.Lock()
	defer repo.mu.Unlock()

	game, err := repo.touch(gameID)
	if err != nil {
		return GameView{}, err
	}
	if !game.validToken(playerName, token) {
		return GameView{}, ErrInvalidToken
	}
	if game.Mode != ModeFull {
		return GameView{}, ErrWrongMode
	}
	if game.board == nil {
		return GameView{}, ErrWrongPhase // todavía no empezó
	}
	if err := action(game, game.board); err != nil {
		return GameView{}, err
	}
	repo.publish(game)
	return game.view(), nil
}

// ProposeTeam: el líder elige quiénes van a la misión.
func (repo *GamesRepository) ProposeTeam(gameID, playerName, token string, team []string) (GameView, error) {
	return repo.boardAction(gameID, playerName, token, func(game *Game, b *board) error {
		if b.phase != PhaseTeam {
			return ErrWrongPhase
		}
		if b.order[b.leader] != playerName {
			return ErrNotYourTurn
		}
		if len(team) != missionTeamSizes[len(b.order)][b.mission] {
			return ErrInvalidTeam
		}
		seen := make(map[string]bool)
		for _, name := range team {
			if seen[name] || !b.seated(name) {
				return ErrInvalidTeam
			}
			seen[name] = true
		}
		b.team = append([]string{}, team...)
		b.phase = PhaseVote
		b.teamVotes = make(map[string]bool)
		return nil
	})
}

// VoteTeam: cada jugador de la mesa (incluido el líder) aprueba o rechaza el
// equipo propuesto. Hasta que votan todos solo se sabe quién votó; después se
// revela cada voto y el equipo va a la misión si lo aprobó más de la mitad.
func (repo *GamesRepository) VoteTeam(gameID, playerName, token string, approved bool) (GameView, error) {
	return repo.boardAction(gameID, playerName, token, func(game *Game, b *board) error {
		if b.phase != PhaseVote {
			return ErrWrongPhase
		}
		if !b.seated(playerName) {
			return ErrNotYourTurn
		}
		if _, voted := b.teamVotes[playerName]; voted {
			return ErrAlreadyVoted
		}
		b.teamVotes[playerName] = approved
		if len(b.teamVotes) == len(b.order) {
			b.resolveTeamVote()
		}
		return nil
	})
}

func (b *board) resolveTeamVote() {
	yes := 0
	for _, approved := range b.teamVotes {
		if approved {
			yes++
		}
	}
	approved := yes*2 > len(b.order) // un empate rechaza
	b.lastVote = &TeamVote{Mission: b.mission, Leader: b.order[b.leader], Team: b.team, Votes: b.teamVotes, Approved: approved}
	b.teamVotes = nil
	if approved {
		b.phase = PhaseMission
		b.votes = make(map[string]bool)
		return
	}
	b.rejections++
	if b.rejections >= maxRejections {
		b.finish(TeamEvil, ReasonRejections)
		return
	}
	b.nextLeader()
}

// VoteMission: un integrante del equipo juega Éxito o Fracaso en secreto.
func (repo *GamesRepository) VoteMission(gameID, playerName, token string, success bool) (GameView, error) {
	return repo.boardAction(gameID, playerName, token, func(game *Game, b *board) error {
		if b.phase != PhaseMission {
			return ErrWrongPhase
		}
		if !containsName(b.team, playerName) {
			return ErrNotYourTurn
		}
		if _, voted := b.votes[playerName]; voted {
			return ErrAlreadyVoted
		}
		character, err := game.characterOf(playerName)
		if err != nil {
			return err
		}
		if !success && !isEvil(character.Character) {
			return ErrLoyalMustSucceed
		}
		b.votes[playerName] = success
		if len(b.votes) == len(b.team) {
			b.resolveMission(game)
		}
		return nil
	})
}

// Assassinate: el Asesino elige a quién cree que es Merlín.
func (repo *GamesRepository) Assassinate(gameID, playerName, token, target string) (GameView, error) {
	return repo.boardAction(gameID, playerName, token, func(game *Game, b *board) error {
		if b.phase != PhaseFinalGuess {
			return ErrWrongPhase
		}
		character, err := game.characterOf(playerName)
		if err != nil {
			return err
		}
		if character.Character != ASSASSIN {
			return ErrNotYourTurn
		}
		victim, err := game.characterOf(target)
		if err != nil || target == playerName {
			return ErrInvalidTarget
		}
		b.target = target
		if victim.Character == MERLIN {
			b.finish(TeamEvil, ReasonMerlinKilled)
		} else {
			b.finish(TeamGood, ReasonMerlinSurvived)
		}
		return nil
	})
}

func (b *board) resolveMission(game *Game) {
	fails := 0
	for _, success := range b.votes {
		if !success {
			fails++
		}
	}
	b.results = append(b.results, MissionResult{
		Team:    b.team,
		Fails:   fails,
		Success: fails < failsNeeded(len(b.order), b.mission),
	})

	succeeded, failed := 0, 0
	for _, r := range b.results {
		if r.Success {
			succeeded++
		} else {
			failed++
		}
	}
	switch {
	case failed >= missionsToWin:
		b.finish(TeamEvil, ReasonMissionsFailed)
	case succeeded >= missionsToWin && game.hasRole(ASSASSIN) && game.hasRole(MERLIN):
		b.phase = PhaseFinalGuess
		b.team, b.votes = nil, nil
	case succeeded >= missionsToWin:
		b.finish(TeamGood, ReasonMissionsSucceeded)
	default:
		b.mission++
		b.rejections = 0
		b.nextLeader()
	}
}

// nextLeader pasa el liderazgo al siguiente de la mesa y vuelve a armar equipo.
func (b *board) nextLeader() {
	b.leader = (b.leader + 1) % len(b.order)
	b.phase = PhaseTeam
	b.team, b.votes = nil, nil
}

func (b *board) finish(winner, reason string) {
	b.phase = PhaseFinished
	b.winner, b.reason = winner, reason
	b.votes = nil
}

func (b *board) seated(name string) bool {
	return containsName(b.order, name)
}

func (game *Game) hasRole(role Character) bool {
	for _, c := range game.Characters {
		if c.Character == role {
			return true
		}
	}
	return false
}

func containsName(names []string, name string) bool {
	for _, n := range names {
		if n == name {
			return true
		}
	}
	return false
}
