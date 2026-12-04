package main

import (
	"bufio"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"github.com/gin-gonic/gin"
)

func receive(t *testing.T, updates <-chan GameView) GameView {
	t.Helper()
	select {
	case v, ok := <-updates:
		if !ok {
			t.Fatal("channel closed")
		}
		return v
	case <-time.After(time.Second):
		t.Fatal("no update received")
	}
	return GameView{}
}

func TestSubscribeReceivesInitialStateAndChanges(t *testing.T) {
	repo := newTestRepo()
	created := repo.CreateGame("admin", nil, ModeRoles)

	updates, unsubscribe, err := repo.Subscribe(created.ID)
	if err != nil {
		t.Fatal(err)
	}
	defer unsubscribe()

	if v := receive(t, updates); len(v.Players) != 0 || v.Started {
		t.Fatalf("unexpected initial state: %+v", v)
	}

	repo.AddPlayer(created.ID, "a")
	if v := receive(t, updates); len(v.Players) != 1 || v.Players[0].Name != "a" {
		t.Fatalf("expected player a, got %+v", v)
	}

	for _, name := range []string{"b", "c", "d"} {
		repo.AddPlayer(created.ID, name)
	}
	// Sin leer entre medio, el suscriptor solo ve el último estado.
	if v := receive(t, updates); len(v.Players) != 4 {
		t.Fatalf("expected latest state with 4 players, got %+v", v)
	}

	repo.StartGame(created.ID, created.Token)
	if v := receive(t, updates); !v.Started {
		t.Fatalf("expected Started, got %+v", v)
	}
}

func TestSubscribeUnknownGame(t *testing.T) {
	if _, _, err := newTestRepo().Subscribe("NOPE1"); err != ErrGameNotFound {
		t.Fatalf("expected ErrGameNotFound, got %v", err)
	}
}

func TestRemovedGameClosesSubscribers(t *testing.T) {
	repo := newTestRepo()
	id := repo.CreateGame("admin", nil, ModeRoles).ID
	updates, unsubscribe, _ := repo.Subscribe(id)
	receive(t, updates)

	repo.games[id].lastActivity = time.Now().Add(-3 * time.Hour)
	repo.RemoveInactive(time.Now().Add(-2 * time.Hour))

	if _, ok := <-updates; ok {
		t.Fatal("expected channel to be closed")
	}
	unsubscribe() // no debe entrar en pánico por cerrar dos veces
	unsubscribe()
}

func TestEventsEndpointStreamsUpdates(t *testing.T) {
	gin.SetMode(gin.TestMode)
	repo := newTestRepo()
	router := gin.New()
	registerAPI(router, repo)
	server := httptest.NewServer(router)
	defer server.Close()

	id := repo.CreateGame("admin", nil, ModeRoles).ID

	resp, err := http.Get(server.URL + "/games/" + id + "/events")
	if err != nil {
		t.Fatal(err)
	}
	defer resp.Body.Close()
	if ct := resp.Header.Get("Content-Type"); !strings.HasPrefix(ct, "text/event-stream") {
		t.Fatalf("unexpected content type %q", ct)
	}

	events := make(chan GameView)
	go func() {
		scanner := bufio.NewScanner(resp.Body)
		for scanner.Scan() {
			line := scanner.Text()
			if strings.HasPrefix(line, "data:") {
				var v GameView
				if json.Unmarshal([]byte(strings.TrimPrefix(line, "data:")), &v) == nil {
					events <- v
				}
			}
		}
		close(events)
	}()

	if v := receive(t, events); v.ID != id || len(v.Players) != 0 {
		t.Fatalf("unexpected first event: %+v", v)
	}

	join, err := http.Post(server.URL+"/Games/"+id+"/players/beto", "application/json", nil)
	if err != nil {
		t.Fatal(err)
	}
	join.Body.Close()

	if v := receive(t, events); len(v.Players) != 1 || v.Players[0].Name != "beto" {
		t.Fatalf("expected beto in the stream, got %+v", v)
	}
}

func TestEventsEndpointUnknownGame(t *testing.T) {
	gin.SetMode(gin.TestMode)
	router := gin.New()
	registerAPI(router, newTestRepo())
	rec := httptest.NewRecorder()
	router.ServeHTTP(rec, httptest.NewRequest("GET", "/games/NOPE1/events", nil))
	if rec.Code != http.StatusNotFound {
		t.Fatalf("expected 404, got %d", rec.Code)
	}
}
