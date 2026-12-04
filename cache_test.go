package main

import (
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/gin-gonic/gin"
)

func TestCacheHeaders(t *testing.T) {
	gin.SetMode(gin.TestMode)
	router := gin.New()
	router.Use(cacheHeaders)
	router.NoRoute(func(c *gin.Context) { c.Status(http.StatusOK) })

	cases := map[string]string{
		"/static/js/main.1a2b3c.chunk.js": "public, max-age=31536000, immutable",
		"/static/media/MERLIN.9f8e.jpeg":  "public, max-age=31536000, immutable",
		"/hero-800.avif":                  "public, max-age=604800",
		"/favicon.ico":                    "public, max-age=604800",
		"/manifest.json":                  "no-cache",
		"/":                               "no-cache",
		"/join/K7QX2":                     "no-cache",
		"/games/K7QX2/events":             "no-cache",
	}
	for path, want := range cases {
		w := httptest.NewRecorder()
		router.ServeHTTP(w, httptest.NewRequest(http.MethodGet, path, nil))
		if got := w.Header().Get("Cache-Control"); got != want {
			t.Errorf("%s: Cache-Control = %q, want %q", path, got, want)
		}
	}
}
