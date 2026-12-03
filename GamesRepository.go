package main

import (
	"errors"
	"log"
	"math/rand"
	"sync"
	"time"
)

type Game struct {
	ID           int
	Admin        Player
	Players      []Player
	Characters   []CharacterInfo
	lastActivity time.Time
}

// GameView es lo que ve un jugador de la partida. No incluye los personajes:
// cada jugador obtiene solo el suyo con GetCharacter.
type GameView struct {
	ID      int
	Admin   Player
	Players []Player
	Started bool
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

// Orden en que se reparten los personajes según la cantidad de jugadores.
var characterOrder = [...]Character{SERVANT, MINION, MERLIN, ASSASSIN, SERVANT, PERCIVAL, MORGANA, SERVANT, OBERON, MORDRED}

const MaxPlayers = len(characterOrder)

type CharacterInfo struct {
	Character Character
	Player    Player
	Info      map[string]Character
}

var (
	ErrGameNotFound       = errors.New("game not found")
	ErrPlayerNotFound     = errors.New("player not found")
	ErrTooManyPlayers     = errors.New("too many players")
	ErrGameAlreadyStarted = errors.New("game already started")
)

// GamesRepository guarda las partidas en memoria. Todas las operaciones
// toman el mutex porque Gin atiende cada request en una goroutine distinta.
type GamesRepository struct {
	mu           sync.Mutex
	games        map[int]*Game
	nextGameID   int
	nextPlayerID int
}

var (
	instance *GamesRepository
	once     sync.Once
)

func GetGamesRepository() *GamesRepository {
	once.Do(func() {
		instance = &GamesRepository{games: make(map[int]*Game), nextGameID: 1, nextPlayerID: 1}
		rand.Seed(time.Now().UnixNano())
	})
	return instance
}

func (repo *GamesRepository) GetGame(gameID int) (GameView, error) {
	repo.mu.Lock()
	defer repo.mu.Unlock()

	game, err := repo.touch(gameID)
	if err != nil {
		return GameView{}, err
	}
	return game.view(), nil
}

func (repo *GamesRepository) CreateGame(adminName string) int {
	repo.mu.Lock()
	defer repo.mu.Unlock()

	repo.nextGameID++
	repo.games[repo.nextGameID] = &Game{
		ID:           repo.nextGameID,
		Admin:        repo.newPlayer(adminName),
		Players:      make([]Player, 0),
		lastActivity: time.Now(),
	}
	return repo.nextGameID
}

func (repo *GamesRepository) AddPlayer(gameID int, playerName string) (GameView, error) {
	repo.mu.Lock()
	defer repo.mu.Unlock()

	game, err := repo.touch(gameID)
	if err != nil {
		return GameView{}, err
	}
	if len(game.Characters) > 0 {
		return GameView{}, ErrGameAlreadyStarted
	}
	if len(game.Players)+1 >= MaxPlayers { // +1 por el admin
		return GameView{}, ErrTooManyPlayers
	}
	game.Players = append(game.Players, repo.newPlayer(playerName))
	return game.view(), nil
}

// StartGame reparte los personajes y devuelve el del admin. Si la partida ya
// había empezado, devuelve el personaje ya asignado sin volver a repartir.
func (repo *GamesRepository) StartGame(gameID int) (CharacterInfo, error) {
	repo.mu.Lock()
	defer repo.mu.Unlock()

	game, err := repo.touch(gameID)
	if err != nil {
		return CharacterInfo{}, err
	}
	if len(game.Characters) == 0 {
		game.assignCharacters()
	}
	return game.characterOf(game.Admin.Name)
}

func (repo *GamesRepository) GetCharacter(gameID int, playerName string) (CharacterInfo, error) {
	repo.mu.Lock()
	defer repo.mu.Unlock()

	game, err := repo.touch(gameID)
	if err != nil {
		return CharacterInfo{}, err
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
			removed++
		}
	}
	return removed
}

// StartCleanup borra periódicamente las partidas que llevan más de ttl sin
// actividad. Cualquier request sobre una partida (incluido el polling del
// frontend) cuenta como actividad.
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
func (repo *GamesRepository) touch(gameID int) (*Game, error) {
	game, ok := repo.games[gameID]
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

// view copia los datos públicos de la partida para poder serializarlos fuera
// del mutex.
func (game *Game) view() GameView {
	return GameView{
		ID:      game.ID,
		Admin:   game.Admin,
		Players: append([]Player{}, game.Players...),
		Started: len(game.Characters) > 0,
	}
}

// "SERVANT" // :)
// "MINION"  // >:(
// "MERLIN"  // :) Ve a los malos
// "ASSASSIN" // >:( debe descubrir a merlin
// "PERCIVAL" // :) conoce a merlin
// "MORGANA" // >:( simula ser merlin
// "OBERON" // >:( LOS DEMAS no saben quien es
// "MORDRED" // >:( MERLIN NO SABE QUIEN ES
func (game *Game) assignCharacters() {
	allPlayers := make([]Player, 0, len(game.Players)+1)
	allPlayers = append(allPlayers, game.Players...)
	allPlayers = append(allPlayers, game.Admin)

	othersEvils := make(map[string]Character)
	evilsForMerlin := make(map[string]Character)
	percivalInfo := make(map[string]Character)

	rand.Shuffle(len(allPlayers), func(i, j int) { allPlayers[i], allPlayers[j] = allPlayers[j], allPlayers[i] })

	for i, player := range allPlayers {
		character := characterOrder[i]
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

		game.Characters = append(game.Characters, CharacterInfo{Player: player, Character: character, Info: info})
	}
}

func (game *Game) characterOf(playerName string) (CharacterInfo, error) {
	for _, v := range game.Characters {
		if v.Player.Name == playerName {
			return v, nil
		}
	}
	return CharacterInfo{}, ErrPlayerNotFound
}
