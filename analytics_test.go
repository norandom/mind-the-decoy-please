package main

import (
	"bytes"
	"encoding/json"
	"log/slog"
	"net/http/httptest"
	"strings"
	"testing"
)

func TestVisitAnalytics(t *testing.T) {
	if aiClient("Mozilla/5.0") != "unknown" || aiClient("compatible; gptbot/1.0") != "GPTBot" {
		t.Fatal("unexpected client classification")
	}
	for _, tc := range []struct{ ref, source, from string }{
		{"", "unknown", ""},
		{"https://chatgpt.com/c/private", "chatgpt.com", ""},
		{"https://chatgpt.com.example.org/", "external", ""},
		{"https://games.because-security.com/play?q=private", "games.because-security.com", "/play"},
		{"https://games.because-security.com/private", "games.because-security.com", "other"},
	} {
		source, from := visitSource(tc.ref)
		if source != tc.source || from != tc.from {
			t.Errorf("%q gave %q, %q", tc.ref, source, from)
		}
	}
}

func TestAnalyticsReports(t *testing.T) {
	var logs bytes.Buffer
	old := slog.Default()
	t.Cleanup(func() { slog.SetDefault(old) })
	slog.SetDefault(slog.New(slog.NewJSONHandler(&logs, nil)))

	const base = "https://games.because-security.com"
	req := httptest.NewRequest("GET", base+"/report-card.md?q=private", nil)
	req.Header.Set("Referer", base+"/play?session=private")
	req.Header.Set("User-Agent", "Claude-User/1.0 private")
	serve(httptest.NewRecorder(), req)
	var visit map[string]any
	if err := json.NewDecoder(&logs).Decode(&visit); err != nil {
		t.Fatal(err)
	}
	if visit["msg"] != "visit" || visit["ai_client"] != "Claude-User" ||
		visit["from"] != "/play" || visit["path"] != "/report-card.md" {
		t.Fatal(visit)
	}
	for _, v := range visit {
		if s, ok := v.(string); ok && strings.Contains(s, "private") {
			t.Fatal("unexpected raw visit metadata")
		}
	}

	logs.Reset()
	body := `{"event":"link_click","run":2,"duration_ms":900,"path":"/play","target":"/llms.txt"}`
	serve(httptest.NewRecorder(), httptest.NewRequest("POST", base+"/api/v1/game/event", strings.NewReader(body)))
	var click map[string]any
	if err := json.Unmarshal(logs.Bytes(), &click); err != nil {
		t.Fatal(err)
	}
	if click["msg"] != "game_event" || click["target"] != "/llms.txt" ||
		click["run"] != float64(2) || click["duration_ms"] != float64(900) {
		t.Fatal(click)
	}
}

func TestNonGameLinkReports(t *testing.T) {
	var logs bytes.Buffer
	old := slog.Default()
	t.Cleanup(func() { slog.SetDefault(old) })
	slog.SetDefault(slog.New(slog.NewJSONHandler(&logs, nil)))

	for _, tc := range []struct{ host, page, destination, path string }{
		{"int.because-security.com", "/archive/tape-vault", "games.because-security.com", "/"},
		{"sharepoint.because-security.com", spHome, "sharepoint.because-security.com", "/sites/grounding/Shared Documents/Pocket Money.csv"},
	} {
		base := "https://" + tc.host
		page := httptest.NewRecorder()
		serve(page, httptest.NewRequest("GET", base+tc.page, nil))
		if page.Code != 200 || !strings.Contains(page.Body.String(), `ping="/api/v1/link"`) ||
			!strings.Contains(page.Header().Get("Content-Security-Policy"), "connect-src 'self'") {
			t.Fatalf("link reporting missing on %s", tc.host)
		}

		logs.Reset()
		req := httptest.NewRequest("POST", base+"/api/v1/link", strings.NewReader("PING"))
		req.Header.Set("Ping-From", base+tc.page+"?private=1")
		req.Header.Set("Ping-To", "https://"+tc.destination+strings.ReplaceAll(tc.path, " ", "%20")+"?private=2")
		w := httptest.NewRecorder()
		serve(w, req)
		var click map[string]any
		if w.Code != 204 || json.Unmarshal(logs.Bytes(), &click) != nil ||
			click["msg"] != "link_click" || click["host"] != tc.host || click["from"] != tc.page ||
			click["target_host"] != tc.destination || click["target"] != tc.path || strings.Contains(logs.String(), "private") {
			t.Fatalf("unexpected link report on %s: %s", tc.host, logs.String())
		}

		logs.Reset()
		req.Header.Set("Ping-To", "https://example.org/private")
		serve(httptest.NewRecorder(), req)
		if logs.Len() != 0 {
			t.Fatal("external target logged")
		}
	}
}
