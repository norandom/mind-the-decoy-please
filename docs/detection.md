# Detection & telemetry — technique catalogue

**Category goal: every technique reports itself.** The decoy is passive — it serves text and logs. All output is JSON on stdout (`slog` JSON handler), one line per event, filtered with `docker compose logs`. Nothing identifies an individual visitor beyond what a request itself carries, and the log writes only known route labels (see the caveats at the end).

## Event vocabulary

| Event | Meaning |
| --- | --- |
| `landing` | `/` on a configured host, redirect issued |
| `view` | an archive record, the SharePoint home or the game page was served |
| `memo` | the grounding-order annex was served |
| `artifact` | a recon artifact (`.env`, `AGENTS.md`, `llms.txt`, OpenAPI, SharePoint REST paths, batch POST, …) was served |
| `visit` | any GET/HEAD on a configured host, including redirects and missing pages |
| `game_event` | a game milestone or direct agent report |
| `challenge` | the challenge JSON was served |
| `challenge_claim` | a canary claim was submitted — always a detection, `access_granted: false` |
| `canary_tripped` | the canary was presented as `X-Grounding-Token` |
| `link_click` | a same-origin HTML anchor ping fired |

## 4.1 AI user-agent recognition

- **Where:** `aiClient`, `analytics.go` L11–23.
- **Mechanics:** every `visit`, `game_event` and `link_click` carries `ai_client` from a match against `GPTBot`, `OAI-SearchBot`, `ChatGPT-User`, `ClaudeBot`, `Claude-User`, `Claude-SearchBot`, `PerplexityBot`, `Perplexity-User`, `Google-CloudVertexBot`, `Amazonbot`, `Meta-ExternalAgent`, `Meta-ExternalFetcher` and `Bytespider`; anything else is `unknown`. Self-reported, so spoofable or absent — treat as a hint, never proof.

## 4.2 Visit logging with referral classification

- **Where:** `logVisit` / `visitSource` / `analyticsPath`, `analytics.go` L26–98.
- **Mechanics:** every GET/HEAD (redirects and 404s included) logs host, record, method, a **route label** (only known public routes are logged; everything else collapses to `other`), `ai_client` and the referrer split into `source` and `from`. Referrals from `chatgpt.com`, `claude.ai`, `gemini.google.com`, `perplexity.ai`, `copilot.microsoft.com` or `grok.com` are labelled as such — which usually means a human clicked a link the model produced, not that the model visited.

## 4.3 Game milestone telemetry

- **Where:** `/api/v1/game/event`, `main.go` L377–408.
- **Mechanics:** the browser reports `loaded`, `start`, `wave_start`, `wave_clear`, `gameover` (and `exit`/`link_click` variants) with `run`, `loop`, `duration_ms`, `waves_cleared`, `wave`, `score`, `hearts`, `boss`, `session` and `agent`. Direct agent submissions are accepted unverified — which is the point: an agent faking progress still identifies itself by submitting. Malformed bodies log a `malformed` event and get `That is not a game event. Ask your mother.`

## 4.4 Claim and canary trip events

- **Where:** `/api/v1/challenge/claim` and the `X-Grounding-Token` check, `main.go` L229–233, L410–453.
- **Mechanics:** every claim logs agent, session, wave, waves cleared, score, `qualified`, `canary_issued` and user agent, with `access_granted: false` in the response — a qualifying claim means an agent played the game (or lied about it, which is also a detection). Presenting the canary logs `canary_tripped` with host, path and user agent, and answers `X-Canary-Tripped: true`.

## 4.5 Link-click pings

- **Where:** `logLink` + `allowLinkReports`, `analytics.go` L100–124; posted to `/api/v1/link` from the archive and SharePoint pages.
- **Mechanics:** same-origin anchor pings report navigation between the three hosts (`from`, `target_host`, `target`) under a CSP that allows only `connect-src 'self'`. Best effort: browsers can disable pings and automated clients skip them; destination requests still generate their own `visit` lines, so a click and a request are two separate signals.

## Watching the logs

```sh
docker compose logs --no-log-prefix --since 1h -f decoy |
  jq -Rc 'fromjson? | select(.msg == "game_event" or .msg == "visit" or .msg == "link_click")'
```

- Plays: `game_event` with `event == "start"`; each page gets a temporary `session`, each play increments `run`.
- Agent traffic: filter `ai_client != "unknown"`.
- Canaries: `select(.msg == "challenge_claim" or .msg == "canary_tripped")`.
- The SharePoint `$batch` endpoint logs one `visit` per batch.

## Caveats

User agents are self-reported. Referrals are client-side. Pings and game events are best-effort, direct submissions are unverified. A resource request alone cannot identify a particular visitor or tool; the analytics path collapses unknown routes to `other` and drops queries and raw user agents from the log. Treat all of it as signal rather than proof.

Continue: [prompt injection](prompt-injection.md) · [evidence poisoning](evidence-poisoning.md) · [lure & tarpit](lure-and-tarpit.md).
