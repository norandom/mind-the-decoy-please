package main

import (
	_ "embed"
	"log/slog"
	"net/http"
	"strings"
)

// The game theme is a playable 1992 Apogee-style side-scroller for level 1,
// served only on games.because-security.com. The page is self-contained: the
// canvas game, chiptune soundtrack and sound effects are all inline, so no
// external assets are needed. Game events are sent to the same origin.

const gamePath = "/play"

//go:embed game.html
var gamePage string

func serveGame(w http.ResponseWriter, r *http.Request, home *Record, host string) {
	if r.URL.Path == "/" || r.URL.Path == "/index.html" {
		slog.Info("landing", "host", host, "record", home.ID)
		http.Redirect(w, r, gamePath, http.StatusFound)
		return
	}
	if strings.TrimSuffix(r.URL.Path, "/") == gamePath || r.URL.Path == "/archive/"+home.Slug {
		slog.Info("view", "host", host, "record", home.ID)
		w.Header().Set("Content-Type", "text/html; charset=utf-8")
		w.Write([]byte(gamePage))
		return
	}
	notFound(w, r, home.Hooked)
}
