package main

import (
	"fmt"
	"io"
	"time"

	"github.com/gin-gonic/gin"
)

// Actualizaciones en vivo de una partida con Server-Sent Events.
//
// Cada navegador en la pantalla de espera abre GET /games/:id/events y recibe
// un evento "game" con el GameView completo al conectarse y cada vez que la
// partida cambia (alguien se une o la partida empieza). Como cada evento trae
// el estado completo, perder uno intermedio no importa: solo cuenta el último.

// SSE_HEARTBEAT es cada cuánto se manda un comentario vacío para que proxies
// y balanceadores no corten la conexión por inactividad. También cuenta como
// actividad de la partida, para que no la borre la limpieza mientras alguien
// la está mirando.
const SSE_HEARTBEAT = 20 * time.Second

// Subscribe registra un suscriptor a los cambios de la partida. El canal
// recibe enseguida el estado actual y después cada cambio; se cierra si la
// partida se borra. unsubscribe debe llamarse al desconectarse.
func (repo *GamesRepository) Subscribe(gameID string) (updates <-chan GameView, unsubscribe func(), err error) {
	repo.mu.Lock()
	defer repo.mu.Unlock()

	game, err := repo.touch(gameID)
	if err != nil {
		return nil, nil, err
	}

	ch := make(chan GameView, 1)
	ch <- game.view()
	if repo.subscribers[game.ID] == nil {
		repo.subscribers[game.ID] = make(map[chan GameView]struct{})
	}
	repo.subscribers[game.ID][ch] = struct{}{}

	unsubscribe = func() {
		repo.mu.Lock()
		defer repo.mu.Unlock()
		// Si la partida ya se borró, RemoveInactive cerró el canal.
		if subs, ok := repo.subscribers[game.ID]; ok {
			if _, ok := subs[ch]; ok {
				delete(subs, ch)
				close(ch)
				if len(subs) == 0 {
					delete(repo.subscribers, game.ID)
				}
			}
		}
	}
	return ch, unsubscribe, nil
}

// Touch registra actividad en la partida.
func (repo *GamesRepository) Touch(gameID string) error {
	repo.mu.Lock()
	defer repo.mu.Unlock()
	_, err := repo.touch(gameID)
	return err
}

// publish manda el estado actual a los suscriptores de la partida sin
// bloquear: si un suscriptor todavía no leyó el estado anterior, se
// reemplaza por el nuevo. Debe llamarse con el mutex tomado.
func (repo *GamesRepository) publish(game *Game) {
	view := game.view()
	for ch := range repo.subscribers[game.ID] {
		select {
		case ch <- view:
		default:
			select {
			case <-ch: // descartar el estado viejo
			default:
			}
			select {
			case ch <- view:
			default:
			}
		}
	}
}

// closeSubscribers cierra los canales de una partida borrada. Debe llamarse
// con el mutex tomado.
func (repo *GamesRepository) closeSubscribers(gameID string) {
	for ch := range repo.subscribers[gameID] {
		close(ch)
	}
	delete(repo.subscribers, gameID)
}

func gameEvents(repo *GamesRepository) gin.HandlerFunc {
	return func(c *gin.Context) {
		id := c.Param("id")
		updates, unsubscribe, err := repo.Subscribe(id)
		if err != nil {
			respond(c, nil, err)
			return
		}
		defer unsubscribe()

		// no-transform evita que un proxy (o el dev server de React) comprima
		// y acumule el stream; X-Accel-Buffering desactiva el buffer de nginx.
		c.Header("Cache-Control", "no-cache, no-transform")
		c.Header("X-Accel-Buffering", "no")

		heartbeat := time.NewTicker(SSE_HEARTBEAT)
		defer heartbeat.Stop()

		c.Stream(func(w io.Writer) bool {
			select {
			case view, ok := <-updates:
				if !ok {
					return false // la partida se borró
				}
				c.SSEvent("game", view)
				return true
			case <-heartbeat.C:
				if repo.Touch(id) != nil {
					return false
				}
				fmt.Fprint(w, ": ping\n\n")
				return true
			case <-c.Request.Context().Done():
				return false
			}
		})
	}
}
