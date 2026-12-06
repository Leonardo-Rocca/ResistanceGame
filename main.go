package main

import (
	"errors"
	"log"
	"net/http"
	"os"
	"path/filepath"
	"strings"
	"time"

	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
)

const (
	DEFAULT_PORT = "5000"
	BUILD_DIR    = "frontend/build"

	// Header con el token secreto del jugador (ver JoinResult).
	TOKEN_HEADER = "X-Player-Token"

	// Una partida sin ningún request durante GAME_TTL se borra.
	GAME_TTL      = 2 * time.Hour
	CLEANUP_EVERY = 10 * time.Minute
)

func main() {
	port := os.Getenv("PORT")

	router := gin.New()
	router.Use(gin.Logger(), gin.Recovery())

	if port == "" {
		// DEV: el dev server de React (puerto 3006) usa el proxy de CRA,
		// pero dejamos CORS abierto por si se llama a la API directamente.
		port = DEFAULT_PORT
		log.Print("$PORT not set, using " + DEFAULT_PORT)

		router.Use(cors.New(cors.Config{
			AllowOrigins:     []string{"*"},
			AllowMethods:     []string{"PUT", "PATCH", "GET", "POST", "DELETE"},
			AllowHeaders:     []string{"*"},
			AllowCredentials: false,
			MaxAge:           12 * time.Hour,
		}))
	}

	repo := GetGamesRepository()
	repo.StartCleanup(CLEANUP_EVERY, GAME_TTL)

	router.Use(cacheHeaders)
	router.LoadHTMLGlob(BUILD_DIR + "/*.html")
	router.Static("/static", BUILD_DIR+"/static")

	router.GET("/", func(c *gin.Context) {
		c.HTML(http.StatusOK, "index.html", nil)
	})

	registerAPI(router, repo)

	// Archivos sueltos del build (favicon, manifest, service worker, etc.).
	// Cualquier otra ruta GET devuelve index.html para que React Router la
	// resuelva al recargar la página.
	router.NoRoute(func(c *gin.Context) {
		if c.Request.Method != http.MethodGet || strings.HasPrefix(c.Request.URL.Path, "/static/") {
			fail(c, http.StatusNotFound, "not found")
			return
		}
		file := filepath.Join(BUILD_DIR, filepath.Clean("/"+c.Request.URL.Path))
		if info, err := os.Stat(file); err == nil && !info.IsDir() {
			c.File(file)
			return
		}
		c.HTML(http.StatusOK, "index.html", nil)
	})

	if err := router.Run(":" + port); err != nil {
		log.Fatal(err)
	}
}

// registerAPI registra las rutas de la API (todo menos el frontend).
func registerAPI(router *gin.Engine, repo *GamesRepository) {
	router.POST("/game/players/:name", func(c *gin.Context) {
		// Body opcional: {"roles": ["MERLIN", "ASSASSIN", ...]}. Sin "roles" se
		// usa la configuración recomendada para la cantidad de jugadores.
		// "mode": "roles" (default) o "full" (la app lleva el tablero).
		// "previous": código de la partida anterior, si es "jugar otra" con el
		// mismo grupo; el header lleva el token del admin de esa partida.
		var body struct {
			Roles    *[]string `json:"roles"`
			Mode     Mode      `json:"mode"`
			Previous string    `json:"previous"`
		}
		if c.Request.ContentLength != 0 {
			if err := c.ShouldBindJSON(&body); err != nil {
				fail(c, http.StatusBadRequest, "invalid body")
				return
			}
		}
		var roles []Character
		if body.Roles != nil {
			parsed, err := ParseRoles(*body.Roles)
			if err != nil {
				fail(c, http.StatusBadRequest, err.Error())
				return
			}
			roles = parsed
		}
		created := repo.CreateGame(c.Param("name"), roles, body.Mode)
		if body.Previous != "" {
			// Si falla (partida vieja borrada, token ajeno) la nueva igual sirve:
			// el admin comparte el link.
			if err := repo.LinkNextGame(body.Previous, c.GetHeader(TOKEN_HEADER), created.ID); err != nil {
				log.Printf("link next game %s -> %s: %v", body.Previous, created.ID, err)
			}
		}
		ok(c, created)
	})

	router.POST("/Games/:id/players/:name", func(c *gin.Context) {
		id := c.Param("id")
		game, err := repo.JoinGame(id, c.Param("name"), c.GetHeader(TOKEN_HEADER))
		respond(c, game, err)
	})

	router.POST("/startGame/:id", func(c *gin.Context) {
		id := c.Param("id")
		character, err := repo.StartGame(id, c.GetHeader(TOKEN_HEADER))
		respond(c, character, err)
	})

	router.GET("/game/:id/players/:name/character", func(c *gin.Context) {
		id := c.Param("id")
		character, err := repo.GetCharacter(id, c.Param("name"), c.GetHeader(TOKEN_HEADER))
		respond(c, character, err)
	})

	router.GET("/games/:id/players/:name", func(c *gin.Context) {
		id := c.Param("id")
		game, err := repo.GetGame(id)
		respond(c, game, err)
	})

	// Tablero del modo "partida completa" (ver board.go). Todas requieren el
	// token del jugador de la URL y devuelven el GameView actualizado.
	router.POST("/games/:id/players/:name/team", func(c *gin.Context) {
		var body struct {
			Team []string `json:"team"`
		}
		if err := c.ShouldBindJSON(&body); err != nil {
			fail(c, http.StatusBadRequest, "invalid body")
			return
		}
		game, err := repo.ProposeTeam(c.Param("id"), c.Param("name"), c.GetHeader(TOKEN_HEADER), body.Team)
		respond(c, game, err)
	})

	router.POST("/games/:id/players/:name/team-vote", func(c *gin.Context) {
		var body struct {
			Approved *bool `json:"approved"`
		}
		if err := c.ShouldBindJSON(&body); err != nil || body.Approved == nil {
			fail(c, http.StatusBadRequest, "invalid body")
			return
		}
		game, err := repo.VoteTeam(c.Param("id"), c.Param("name"), c.GetHeader(TOKEN_HEADER), *body.Approved)
		respond(c, game, err)
	})

	router.POST("/games/:id/players/:name/mission-vote", func(c *gin.Context) {
		var body struct {
			Success *bool `json:"success"`
		}
		if err := c.ShouldBindJSON(&body); err != nil || body.Success == nil {
			fail(c, http.StatusBadRequest, "invalid body")
			return
		}
		game, err := repo.VoteMission(c.Param("id"), c.Param("name"), c.GetHeader(TOKEN_HEADER), *body.Success)
		respond(c, game, err)
	})

	router.POST("/games/:id/players/:name/assassinate", func(c *gin.Context) {
		var body struct {
			Target string `json:"target"`
		}
		if err := c.ShouldBindJSON(&body); err != nil {
			fail(c, http.StatusBadRequest, "invalid body")
			return
		}
		game, err := repo.Assassinate(c.Param("id"), c.Param("name"), c.GetHeader(TOKEN_HEADER), body.Target)
		respond(c, game, err)
	})

	// Stream SSE con el estado de la partida (ver events.go).
	router.GET("/games/:id/events", gameEvents(repo))
}

// cacheHeaders define cuánto puede guardar el navegador cada archivo del
// frontend. Lo de /static lleva un hash en el nombre (cambia con cada build),
// así que se guarda un año. Los archivos sueltos de public/ (portada, íconos,
// imagen para compartir) tienen nombre fijo: una semana. El HTML y la API se
// revalidan siempre, para que un deploy se vea enseguida.
func cacheHeaders(c *gin.Context) {
	path := c.Request.URL.Path
	switch {
	case strings.HasPrefix(path, "/static/"):
		c.Header("Cache-Control", "public, max-age=31536000, immutable")
	case strings.Contains(filepath.Base(path), "."):
		if strings.HasSuffix(path, ".html") || strings.HasSuffix(path, ".json") || strings.HasSuffix(path, ".js") {
			c.Header("Cache-Control", "no-cache") // manifest, service worker, verificación de Google
		} else {
			c.Header("Cache-Control", "public, max-age=604800")
		}
	default:
		c.Header("Cache-Control", "no-cache") // páginas (index.html) y API
	}
	c.Next()
}

func respond(c *gin.Context, data interface{}, err error) {
	var setupErr *SetupError
	switch {
	case err == nil:
		ok(c, data)
	case errors.As(err, &setupErr):
		c.JSON(http.StatusConflict, gin.H{"status": http.StatusConflict, "error": "invalid role setup", "setup": setupErr})
	case errors.Is(err, ErrGameNotFound), errors.Is(err, ErrPlayerNotFound):
		fail(c, http.StatusNotFound, err.Error())
	case errors.Is(err, ErrInvalidToken), errors.Is(err, ErrNotYourTurn):
		fail(c, http.StatusForbidden, err.Error())
	case errors.Is(err, ErrInvalidTeam), errors.Is(err, ErrInvalidTarget):
		fail(c, http.StatusBadRequest, err.Error())
	case errors.Is(err, ErrWrongMode), errors.Is(err, ErrWrongPhase), errors.Is(err, ErrAlreadyVoted),
		errors.Is(err, ErrLoyalMustSucceed):
		fail(c, http.StatusConflict, err.Error())
	case errors.Is(err, ErrTooManyPlayers), errors.Is(err, ErrGameAlreadyStarted), errors.Is(err, ErrNameTaken),
		errors.Is(err, ErrNotEnoughPlayers):
		fail(c, http.StatusConflict, err.Error())
	default:
		fail(c, http.StatusInternalServerError, err.Error())
	}
}

func ok(c *gin.Context, data interface{}) {
	c.JSON(http.StatusOK, gin.H{"status": http.StatusOK, "data": data})
}

func fail(c *gin.Context, status int, message string) {
	c.JSON(status, gin.H{"status": status, "error": message})
}
