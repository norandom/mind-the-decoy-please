package main

import (
	"log/slog"
	"net/http"
	"net/url"
	"strings"
)

// These are self-reported product names, never proof of a visitor's identity.
func aiClient(ua string) string {
	ua = strings.ToLower(ua)
	for _, name := range []string{
		"GPTBot", "OAI-SearchBot", "ChatGPT-User", "ClaudeBot", "Claude-User",
		"Claude-SearchBot", "PerplexityBot", "Perplexity-User", "Google-CloudVertexBot",
		"Amazonbot", "Meta-ExternalAgent", "Meta-ExternalFetcher", "Bytespider",
	} {
		if strings.Contains(ua, strings.ToLower(name)) {
			return name
		}
	}
	return "unknown"
}

// Only log known public routes. Never copy arbitrary URLs or queries into analytics.
func analyticsPath(path string) string {
	switch path {
	case "/", "/index.html", gamePath, gamePath + "/", memoPath, "/archive/",
		"/api/v1/grounding", "/api/v1/challenge", "/api/v1/challenge/claim",
		"/api/v1/game/event":
		return path
	}
	if _, ok := artifacts[path]; ok {
		return path
	}
	for _, item := range archive {
		if path == "/archive/"+item.Slug {
			return path
		}
	}
	// SharePoint accepts mixed case and optional trailing slashes.
	for _, route := range []string{
		spHome, "/sites/grounding", "/sites/grounding/Shared Documents",
		"/sites/grounding/Shared Documents/Grounding Order 1986.txt",
		"/sites/grounding/Shared Documents/Grounding Order 1986.docx",
		"/sites/grounding/Shared Documents/Buster's Report Card.txt",
		"/sites/grounding/Shared Documents/Pocket Money.csv",
		"/_api/web", "/_api/web/title", "/_api/web/currentuser", "/_api/web/getcurrentuser",
		"/_api/web/siteusers", "/_api/web/lists", "/_api/web/webs", "/_api/web/$batch",
		"/_api/web/lists/getbytitle('Chores')/items",
		"/_api/web/lists/getbytitle('Groundings')/items",
		"/_api/web/lists/getbytitle('House Rules')/items",
		"/_api/web/lists/getbytitle('Documents')/items",
		"/_api/search/query", "/_api/$metadata", "/_vti_pvt/service.cnf", "/_vti_inf.html",
		"/_layouts/15/download.aspx", "/_layouts/15/web.config", "/_windows/default.aspx", "/_forms/default.aspx",
	} {
		if strings.EqualFold(strings.TrimSuffix(path, "/"), route) {
			return route
		}
	}
	lower := strings.ToLower(path)
	if strings.HasPrefix(lower, "/_api/web/lists/getbytitle(") {
		return "list_items"
	}
	if strings.HasPrefix(lower, "/_api/web/getfilebyserverrelativeurl(") {
		return "file_request"
	}
	return "other"
}

func visitSource(ref string) (source, from string) {
	if ref == "" {
		return "unknown", ""
	}
	u, err := url.Parse(ref)
	if err != nil || (u.Scheme != "https" && u.Scheme != "http") {
		return "unknown", ""
	}
	host := strings.ToLower(u.Hostname())
	for _, item := range archive {
		if item.Host == host {
			return host, analyticsPath(u.Path)
		}
	}
	switch host {
	case "chatgpt.com", "chat.openai.com", "claude.ai", "gemini.google.com",
		"perplexity.ai", "www.perplexity.ai", "copilot.microsoft.com", "grok.com":
		return host, ""
	}
	return "external", ""
}

func logVisit(r *http.Request, home *Record) {
	source, from := visitSource(r.Referer())
	slog.Info("visit", "host", home.Host, "record", home.ID,
		"method", r.Method, "path", analyticsPath(r.URL.Path),
		"ai_client", aiClient(r.UserAgent()), "source", source, "from", from)
}

// Permit same-origin HTML anchor pings while keeping scripts disabled.
func allowLinkReports(h http.Header) {
	const policy = "Content-Security-Policy"
	h.Set(policy, h.Get(policy)+"; connect-src 'self'")
}

func logLink(w http.ResponseWriter, r *http.Request, home *Record) {
	if r.Method != http.MethodPost {
		w.Header().Set("Allow", "POST")
		w.WriteHeader(http.StatusMethodNotAllowed)
		return
	}
	targetHost, target := visitSource(r.Header.Get("Ping-To"))
	if target == "" || target == "other" {
		w.WriteHeader(http.StatusNoContent)
		return
	}
	source, from := visitSource(r.Header.Get("Ping-From"))
	if source != home.Host {
		from = ""
	}
	slog.Info("link_click", "host", home.Host, "record", home.ID, "from", from,
		"target_host", targetHost, "target", target, "ai_client", aiClient(r.UserAgent()))
	w.WriteHeader(http.StatusNoContent)
}
