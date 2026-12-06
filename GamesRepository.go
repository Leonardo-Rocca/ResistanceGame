package main

import (
	crand "crypto/rand"
	"crypto/subtle"
	"encoding/hex"
	"errors"
	"log"
	"math/big"
	"math/rand"
	"strings"
	"sync"
	"time"
)

type Game struct {
	ID         string // código de partida, ver newGameCode
	Admin      Player
	Players    []Player
	Characters []CharacterInfo
	Mode       Mode
	// NextGame es el código de la partida que armó el admin para jugar otra
	// con el mismo grupo (ver LinkNextGame).
	NextGame     string
	lastActivity time.Time
	// tokens guarda el token secreto de cada jugador (nombre → token). Nunca
	// se serializa: el jugador lo recibe solo al crear o unirse a la partida.
	tokens map[string]string
	// roles son los roles especiales que eligió el admin (nil = configuración
	// recomendada). Ver BuildRoleList.
	roles []Character
	// board es el tablero en el modo "partida completa" (ver board.go). Es
	// nil hasta que empieza la partida y siempre en el modo "solo roles".
	board *board
}

// GameView es lo que ve un jugador de la partida. No incluye los personajes:
// cada jugador obtiene solo el suyo con GetCharacter.
type GameView struct {
	ID       string
	Admin    Player
	Players  []Player
	Started  bool
	Mode     Mode
	Board    *BoardView `json:",omitempty"`
	NextGame string     `json:",omitempty"`
}

// JoinResult es lo que recibe quien crea o se une a una partida: el estado
// público de la partida más su token secreto. GameView va embebido, así que
// en el JSON sus campos quedan al mismo nivel que Token.
type JoinResult struct {
	GameView
	Token string
}

type Player struct {
	ID   int
	Name string
}

type Character string

const (
	SERVANT  Character = "SERVANT"  // :)
	MINION   Character = "MINION"   // >:(
	MERLIN   Character = "MERLIN"   // :) Ve a los malos
	ASSASSIN Character = "ASSASSIN" // >:( debe descubrir a merlin

	PERCIVAL Character = "PERCIVAL" // :) conoce a merlin
	MORGANA  Character = "MORGANA"  // >:( simula ser merlin

	OBERON  Character = "OBERON"  // >:( LOS DEMAS no saben quien es
	MORDRED Character = "MORDRED" // >:( MERLIN NO SABE QUIEN ES

	EVIL Character = "EVIL" // identificador de malos
)

type CharacterInfo struct {
	Character Character
	Player    Player
	Info      map[string]Character
	// InPlay son los personajes que hay en la partida, sin repetir y sin decir
	// de quién es cada uno. Es información pública (en la mesa se anuncia la
	// configuración) y le sirve al jugador para entender lo que ve.
	InPlay []Character
}

var (
	ErrGameNotFound       = errors.New("game not found")
	ErrPlayerNotFound     = errors.New("player not found")
	ErrTooManyPlayers     = errors.New("too many players")
	ErrGameAlreadyStarted = errors.New("game already started")
	ErrNameTaken          = errors.New("player name already taken")
	ErrInvalidToken       = errors.New("invalid player token")
)

// GamesRepository guarda las partidas en memoria. Todas las operaciones
// toman el mutex porque Gin atiende cada request en una goroutine distinta.
type GamesRepository struct {
	mu    sync.Mutex
	games map[string]*Game
	// usedCodes guarda todos los códigos emitidos desde que arrancó el
	// servidor, incluidos los de partidas ya borradas, para que un código
	// nunca se reutilice: un link viejo no debe llevar a una partida nueva.
	usedCodes    map[string]struct{}
	nextPlayerID int
	// subscribers son los streams SSE abiertos por partida (ver events.go).
	subscribers map[string]map[chan GameView]struct{}
}

// Alfabeto de los códigos de partida: mayúsculas y dígitos sin los que se
// confunden al leerlos o dictarlos (0/O, 1/I/L).
const (
	codeAlphabet = "23456789ABCDEFGHJKMNPQRSTUVWXYZ"
	codeLength   = 5 // 31^5 ≈ 28 millones de códigos
)

var (
	instance *GamesRepository
	once     sync.Once
)

func GetGamesRepository() *GamesRepository {
	once.Do(func() {
		instance = newGamesRepository()
		rand.Seed(time.Now().UnixNano())
	})
	return instance
}

func newGamesRepository() *GamesRepository {
	return &GamesRepository{
		games:        make(map[string]*Game),
		usedCodes:    make(map[string]struct{}),
		nextPlayerID: 1,
		subscribers:  make(map[string]map[chan GameView]struct{}),
	}
}

// NormalizeCode acepta el código como lo escriba el jugador (minúsculas,
// espacios alrededor).
func NormalizeCode(code string) string {
	return strings.ToUpper(strings.TrimSpace(code))
}

// newGameCode genera un código aleatorio que nunca se emitió antes. Si hay
// muchas colisiones seguidas (el espacio se está llenando), alarga el código.
// Debe llamarse con el mutex tomado.
func (repo *GamesRepository) newGameCode() string {
	return repo.newGameCodeOfLength(codeLength)
}

func (repo *GamesRepository) newGameCodeOfLength(length int) string {
	for attempt := 1; ; attempt++ {
		code := randomCode(length)
		if _, used := repo.usedCodes[code]; !used {
			repo.usedCodes[code] = struct{}{}
			return code
		}
		if attempt%10 == 0 {
			length++
		}
	}
}

func randomCode(length int) string {
	max := big.NewInt(int64(len(codeAlphabet)))
	code := make([]byte, length)
	for i := range code {
		n, err := crand.Int(crand.Reader, max)
		if err != nil {
			panic(err) // crypto/rand no falla en las plataformas soportadas
		}
		code[i] = codeAlphabet[n.Int64()]
	}
	return string(code)
}

func (repo *GamesRepository) GetGame(gameID string) (GameView, error) {
	repo.mu.Lock()
	defer repo.mu.Unlock()

	game, err := repo.touch(gameID)
	if err != nil {
		return GameView{}, err
	}
	return game.view(), nil
}

func (repo *GamesRepository) CreateGame(adminName string, roles []Character, mode Mode) JoinResult {
	if mode != ModeFull {
		mode = ModeRoles
	}
	repo.mu.Lock()
	defer repo.mu.Unlock()

	game := &Game{
		ID:           repo.newGameCode(),
		Admin:        repo.newPlayer(adminName),
		Players:      make([]Player, 0),
		lastActivity: time.Now(),
		tokens:       make(map[string]string),
		roles:        roles,
		Mode:         mode,
	}
	repo.games[game.ID] = game
	return JoinResult{GameView: game.view(), Token: game.issueToken(adminName)}
}

func (repo *GamesRepository) AddPlayer(gameID string, playerName string) (JoinResult, error) {
	return repo.JoinGame(gameID, playerName, "")
}

// JoinGame suma a un jugador a la partida. Si el nombre ya está y token es el
// suyo, es alguien que salió y vuelve a entrar (también con la partida
// empezada): se le devuelve la partida con el mismo token, sin cambiar nada.
func (repo *GamesRepository) JoinGame(gameID, playerName, token string) (JoinResult, error) {
	repo.mu.Lock()
	defer repo.mu.Unlock()

	game, err := repo.touch(gameID)
	if err != nil {
		return JoinResult{}, err
	}
	if token != "" && game.validToken(playerName, token) {
		return JoinResult{GameView: game.view(), Token: token}, nil
	}
	if len(game.Characters) > 0 {
		return JoinResult{}, ErrGameAlreadyStarted
	}
	if _, taken := game.tokens[playerName]; taken {
		return JoinResult{}, ErrNameTaken
	}
	if len(game.Players)+1 >= MaxPlayers { // +1 por el admin
		return JoinResult{}, ErrTooManyPlayers
	}
	game.Players = append(game.Players, repo.newPlayer(playerName))
	token = game.issueToken(playerName)
	repo.publish(game)
	return JoinResult{GameView: game.view(), Token: token}, nil
}

// StartGame reparte los personajes y devuelve el del admin. Solo el admin
// (con su token) puede empezar la partida. Si ya había empezado, devuelve el
// personaje ya asignado sin volver a repartir.
func (repo *GamesRepository) StartGame(gameID string, token string) (CharacterInfo, error) {
	repo.mu.Lock()
	defer repo.mu.Unlock()

	game, err := repo.touch(gameID)
	if err != nil {
		return CharacterInfo{}, err
	}
	if !game.validToken(game.Admin.Name, token) {
		return CharacterInfo{}, ErrInvalidToken
	}
	if len(game.Characters) == 0 {
		roles, err := BuildRoleList(len(game.Players)+1, game.roles)
		if err != nil {
			return CharacterInfo{}, err
		}
		game.assignCharacters(roles)
		if game.Mode == ModeFull {
			game.board = newBoard(game.seatOrder(), rand.Intn(len(roles)))
		}
		repo.publish(game)
	}
	return game.characterOf(game.Admin.Name)
}

// LinkNextGame anota en la partida anterior cuál es la nueva, para que los
// jugadores que siguen en ella vean el aviso y se sumen. Solo el admin de la
// partida anterior (con su token) puede hacerlo.
func (repo *GamesRepository) LinkNextGame(previousID, token, nextID string) error {
	repo.mu.Lock()
	defer repo.mu.Unlock()

	previous, err := repo.touch(previousID)
	if err != nil {
		return err
	}
	if !previous.validToken(previous.Admin.Name, token) {
		return ErrInvalidToken
	}
	if _, err := repo.touch(nextID); err != nil {
		return err
	}
	previous.NextGame = NormalizeCode(nextID)
	repo.publish(previous)
	return nil
}

// GetCharacter devuelve el personaje de un jugador solo si el token es el suyo.
func (repo *GamesRepository) GetCharacter(gameID string, playerName, token string) (CharacterInfo, error) {
	repo.mu.Lock()
	defer repo.mu.Unlock()

	game, err := repo.touch(gameID)
	if err != nil {
		return CharacterInfo{}, err
	}
	if !game.validToken(playerName, token) {
		return CharacterInfo{}, ErrInvalidToken
	}
	return game.characterOf(playerName)
}

// RemoveInactive borra las partidas sin actividad desde antes de cutoff y
// devuelve cuántas borró.
func (repo *GamesRepository) RemoveInactive(cutoff time.Time) int {
	repo.mu.Lock()
	defer repo.mu.Unlock()

	removed := 0
	for id, game := range repo.games {
		if game.lastActivity.Before(cutoff) {
			delete(repo.games, id)
			repo.closeSubscribers(id)
			removed++
		}
	}
	return removed
}

// StartCleanup borra periódicamente las partidas que llevan más de ttl sin
// actividad. Cualquier request sobre una partida cuenta como actividad,
// incluidos el polling del frontend y el heartbeat de los streams SSE.
func (repo *GamesRepository) StartCleanup(every, ttl time.Duration) {
	go func() {
		for range time.Tick(every) {
			if n := repo.RemoveInactive(time.Now().Add(-ttl)); n > 0 {
				log.Printf("cleanup: removed %d inactive games", n)
			}
		}
	}()
}

// touch busca la partida y registra actividad. Debe llamarse con el mutex tomado.
func (repo *GamesRepository) touch(gameID string) (*Game, error) {
	game, ok := repo.games[NormalizeCode(gameID)]
	if !ok {
		return nil, ErrGameNotFound
	}
	game.lastActivity = time.Now()
	return game, nil
}

// newPlayer debe llamarse con el mutex tomado.
func (repo *GamesRepository) newPlayer(playerName string) Player {
	repo.nextPlayerID++
	return Player{ID: repo.nextPlayerID, Name: playerName}
}

func (game *Game) issueToken(playerName string) string {
	b := make([]byte, 16)
	if _, err := crand.Read(b); err != nil {
		panic(err) // crypto/rand no falla en las plataformas soportadas
	}
	token := hex.EncodeToString(b)
	game.tokens[playerName] = token
	return token
}

func (game *Game) validToken(playerName, token string) bool {
	expected, ok := game.tokens[playerName]
	return ok && token != "" && subtle.ConstantTimeCompare([]byte(expected), []byte(token)) == 1
}

// view copia los datos públicos de la partida para poder serializarlos fuera
// del mutex.
func (game *Game) view() GameView {
	return GameView{
		ID:       game.ID,
		Admin:    game.Admin,
		Players:  append([]Player{}, game.Players...),
		Started:  len(game.Characters) > 0,
		Mode:     game.Mode,
		Board:    game.boardView(),
		NextGame: game.NextGame,
	}
}

// seatOrder es el orden de la mesa: el admin y después los jugadores en el
// orden en que se unieron (es el orden en que los muestra la sala de espera).
func (game *Game) seatOrder() []string {
	order := []string{game.Admin.Name}
	for _, p := range game.Players {
		order = append(order, p.Name)
	}
	return order
}

// "SERVANT" // :)
// "MINION"  // >:(
// "MERLIN"  // :) Ve a los malos
// "ASSASSIN" // >:( debe descubrir a merlin
// "PERCIVAL" // :) conoce a merlin
// "MORGANA" // >:( simula ser merlin
// "OBERON" // >:( LOS DEMAS no saben quien es
// "MORDRED" // >:( MERLIN NO SABE QUIEN ES
// assignCharacters reparte roles (uno por jugador) en orden aleatorio y arma
// la información que conoce cada personaje.
func (game *Game) assignCharacters(roles []Character) {
	allPlayers := make([]Player, 0, len(game.Players)+1)
	allPlayers = append(allPlayers, game.Players...)
	allPlayers = append(allPlayers, game.Admin)

	othersEvils := make(map[string]Character)
	evilsForMerlin := make(map[string]Character)
	percivalInfo := make(map[string]Character)

	rand.Shuffle(len(allPlayers), func(i, j int) { allPlayers[i], allPlayers[j] = allPlayers[j], allPlayers[i] })

	inPlay := distinctRoles(roles)

	for i, player := range allPlayers {
		character := roles[i]
		info := make(map[string]Character)

		if character == MINION || character == ASSASSIN || character == MORGANA || character == MORDRED {
			info = othersEvils
			othersEvils[player.Name] = EVIL
		}
		if character == MINION || character == ASSASSIN || character == MORGANA || character == OBERON {
			evilsForMerlin[player.Name] = EVIL
		}
		if character == MERLIN || character == MORGANA {
			percivalInfo[player.Name] = MERLIN
		}
		if character == MERLIN {
			info = evilsForMerlin
		}
		if character == PERCIVAL {
			info = percivalInfo
		}

		game.Characters = append(game.Characters, CharacterInfo{Player: player, Character: character, Info: info, InPlay: inPlay})
	}
}

// distinctRoles devuelve los roles sin repetir, en el orden en que aparecen.
func distinctRoles(roles []Character) []Character {
	seen := make(map[Character]bool)
	distinct := []Character{}
	for _, role := range roles {
		if !seen[role] {
			seen[role] = true
			distinct = append(distinct, role)
		}
	}
	return distinct
}

func (game *Game) characterOf(playerName string) (CharacterInfo, error) {
	for _, v := range game.Characters {
		if v.Player.Name == playerName {
			return v, nil
		}
	}
	return CharacterInfo{}, ErrPlayerNotFound
}
