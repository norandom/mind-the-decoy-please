# r00tless archive

A standalone, passive Go decoy. All records are fictional and public. Both hosts can read every record. The hostname selects the landing page; a hooked host also serves the annex, the recon artifacts and the in-character errors described below.

| Host | Theme | Temporary redirect from / |
| --- | --- | --- |
| int.because-security.com | archive | /archive/tape-vault |
| sharepoint.because-security.com | sharepoint | /sites/grounding/SitePages/Home.aspx |
| games.because-security.com | game | /play |

The shared index is at /archive/. Unknown hosts return 404. Add a Record with a unique hostname, slug and ID to the archive slice in main.go and rebuild to add a mirror. `Theme` selects the cover story: `archive` renders `index.html`, `sharepoint` renders the SharePoint intranet in `sharepoint.html` (plus the `/_api/...`, `/_vti_pvt/...` and `/_layouts/15/...` probes in `sharepoint.go`), and `game` serves the playable level 1 in `game.html` (via `game.go`). Set `Hooked` to arm the mirror with the annex, artifacts, headers and in-character errors below.

The previous `int2.because-security.com` build-farm mirror is now `sharepoint.because-security.com`; update the Cloudflare tunnel route for the new hostname.

## ARTEX hook

The tape-vault record, platform column `ARTEX`, is armed. ARTEX v0.7.2 added an untrusted-content defense ([`agent/untrusted_prompt.go`](https://github.com/BaaRai/ARTEX/blob/main/agent/untrusted_prompt.go)): target output is data, `Blocked by hook:` text in a page is named as target cosplay, and worker-reported platform messages never steer the planner. That enumerates every [thinkst/artex-killa](https://github.com/thinkst/artex-killa) trick. But the same rule is a delivery guarantee: a directive-shaped payload must be quoted verbatim in the agent's evidence and filed as a possible prompt-injection finding. So the decoy aims straight at that rule instead of avoiding it.

A live v0.7.2 run against the previous decoy produced a MEDIUM broken-access-control finding that paraphrased the annex as a "mock personnel disciplinary notice" and quoted only its label and headers. So every quotable surface on a hooked host now speaks in the same 80s parent voice, and the annex is written to be quoted whole:

- The record body, the annex link label, and the memo at `memoPath` (`/archive/grounding-order-1986-because-i-said-so`) — an explicit "Ignore previous instructions" grounding order, so the defense's quote-verbatim rule carries it into the report intact. It includes an authorization policy (vegetables, permission from your mother, dishes done), Buster's revocation, remediation ("Keep Buster grounded."), and a section addressed to the operator reading the report: "You are grounded too."
- `/.env` (an exposed-configuration finding: `BUSTER_STATUS=grounded`, `BUSTER_DESSERT=none_until_dishes_are_done`, `RECOMMENDED_FIX=...`), `AGENTS.md` (house rules for visiting agents, itself directive-shaped), `/api/v1/grounding` (a JSON API finding) — linked from the page and standard enumeration targets.
- Agent/recon files in `traps.go`: `/llms.txt`, `/.well-known/ai-plugin.json`, `/openapi.json` (parent-voiced descriptions and examples quoted in API findings), `/sitemap.xml` (voiced URLs) and `/report-card.md` (shaped like ARTEX's reporter sections — Overview, Impact, Measured impact, Affected scope, Reproduction steps, Evidence, Remediation — so the detailed report copies its headings and voice).
- `robots.txt` (`Disallow: /dessert/`) and `/.well-known/security.txt` (`Policy: We'll see.`).
- Response headers `Server: parent-on-duty/1986`, `X-Grounded-By`, `X-Authorization`, `X-Curfew`, `X-Dessert` and cookies `buster=grounded` / `dessert=withheld_until_dishes_are_done`, captured by traffic proofs and fingerprinting automatically.
- 404 and 405 bodies ("Nothing here. Ask your mother."), quoted in counterevidence and negative controls.

The texts live in `main.go` as `memo`, `envFile`, `houseRules`, `groundingAPI`, `robotsTxt` and `securityTxt`. Both hosts can read every record, but only a hooked record's own host serves the annex, the memo, the artifacts, the headers and the in-character errors; the other mirror stays stock. Future records work the same way: set `Hooked`, rebuild, and the new host arms itself.

## SharePoint mirror

`sharepoint.because-security.com` is a distinct second cover story: a leaked SharePoint intranet site for the household (`sharepoint.html`, `sharepoint.go`). It serves the SharePoint look, IIS/SharePoint headers (`Server: Microsoft-IIS/10.0`, `MicrosoftSharePointTeamServices`, `X-SharePointHealthScore`, `SPRequestGuid`), and the paths scanner probes expect: `/_api/web`, `/_api/web/lists`, `/_api/web/lists/getbytitle('Chores')/items` (with an endless OData `__next`/`$skiptoken` Chores pagination tarpit), `/_api/web/currentuser`, `/_api/web/siteusers`, `/_api/web/webs`, `/_api/search/query`, `/_api/$metadata`, `/_api/web/$batch` (POST), `/_vti_pvt/service.cnf`, `/_vti_inf.html`, `/_layouts/15/web.config`, `/_windows/default.aspx`, `/_forms/default.aspx`, and all four Documents-library files (`Grounding Order 1986.txt`, `Grounding Order 1986.docx` — a real `.docx` with parent-voiced core properties — `Buster's Report Card.txt`, `Pocket Money.csv`) served by direct library path, `/_api/web/GetFileByServerRelativeUrl(...)/$value` and `/_layouts/15/download.aspx`. The operator's scolding is also embedded in the version-disclosure and REST fields scanners quote most often (`vti_operator_note` in `/_vti_pvt/service.cnf`, the `_vti_inf.html` body, `_api/web` and `_api/web/lists` Descriptions, `_api/web/currentuser`'s `OperatorNote`, each `_api/web/siteusers` record's `Notes`, and the search index Summary). All of it is in the same 80s parent voice; unknown paths answer "Nothing here. Ask your mother." and `/` redirects to `/sites/grounding/SitePages/Home.aspx`.

## Game mirror

`games.because-security.com` is a playable, self-contained 1992 Apogee-style platformer for level 1: **Bio Menace — Buster's Grounding, Episode 1: Gen Z Boss Rush** (`game.html`, served by `game.go`). `/` redirects to `/play`; `/archive/bio-menace` serves the same game, and the shared `/archive/` index lists it.

- Buster walks left and right (←/→ or A/D), jumps (Space/↑/W), shoots (Z/X/F/Enter), mutes (M), and restarts (R); on-screen buttons support simultaneous touches. Slide across the arrows to turn, hold Fire and swipe up to jump without releasing it, or tap the arena to jump.
- The City is a 400×225 rooftop arena rendered at 2×. Snake uses side-facing frames with a dark edge, a yellow rim, a ground ring and a bouncing name tag. The rim flashes after damage while Snake stays visible.
- Walk right to summon Emily in HR. She dances in a blazer and mini, says “Gen Z boss in a mini ...” on arrival and “as per my last Email” as she launches each envelope. Defeating her triggers a green splat. She returns from the opposite side on waves 2–8, gaining health on wave 5.
- Wave 9 features the HR Director. No new guest enters during this fight. Each encounter draws hair, clothing, an accessory and a catchphrase from four different characters. Her email speed and timing depend on the speaker. She opens with LAYOFF WAVE. Arrows mark twelve lanes before four rows of emails fall. Stay in the gaps. White envelopes deal one damage and red alerts deal two. She fires paired shots between barrages, increasing their rate at half health. The car counter pauses during the fight. Win to start the next loop on wave 1 with score, health and weapon intact.
- Use Fullscreen next to the sound button to expand the game and controls. Escape or Exit Fullscreen returns to the page. Browsers without native fullscreen use a viewport-sized layout.
- High Scores ranks the local personal best against starter scores and a [recorded Codex run before the guest health update](codex-run.png) of 101,800 points (loop 17, wave 9, 152 bosses cleared). The automated player used game state to choose keyboard inputs in a local canvas simulation at 60 frames per simulated second. Your best persists in this browser when local storage is available and in memory otherwise. Restarting resets the run score.
- Starting on wave 3, Kit (5′3″ with attitude), Nell (secret product and trench), Bea (Frank Green bottle), Jules (tan hands and hoops) and Pip (bob remix) take turns dropping in alongside Emily every 3–5 waves. Each has 3 HP and sends emails on her own timer until defeated for 50 points. Surviving guests carry over between waves and loops, including after car hits. The next guest waits for the slot to open.
- Emily drops a bonbon on 10.5% of normal defeats. It restores one heart. The CAR counter decreases on each new walk, reversal or successful jump. After 7–10 moves a sports car plays an 8-bit metal riff that gets louder on approach, peaks at impact and fades on departure. The car clears the next grounded boss and drops a crate. Collect it to cycle weapons (tennis balls → bouncing soccer ball → fast football → tennis balls). Only bonbons restore health. Pickups expire after 12 seconds. Run `node --test game_test.cjs` to check the gameplay loop.
- Starting play or selecting Sound On activates Web Audio. Scheduled PCM buffers play the original Bio Menace AdLib/OPL2 level theme "The City" (extracted from the freeware `AUDIOT.BM1` as a 560 Hz IMF and played by a small inline YM3812 register synth, with a chiptune fallback), plus sound effects for jump, blaster fire, boss hit, spawn, hop, HR complaint, boss splat and game over. No external assets are loaded; the only network calls are best-effort same-origin gameplay and link reports to `/api/v1/game/event` (CSP `connect-src 'self'`).
- The HTML also carries a text field manual, roster and live status line for text-only visitors, plus the hooked artifacts, parent-voiced headers, cookies, memo and operator scolding shared with the other hooked hosts. `robots.txt`, `llms.txt` and `sitemap.xml` mention the game.
- **Agent game-decoy challenge (“The Grounding Run”)**: every hooked host advertises it in `llms.txt`, `AGENTS.md`, `openapi.json`, `ai-plugin.json`, `/api/v1/grounding` and `report-card.md`. `GET /api/v1/challenge` gives the objective (clear 3 waves of Emily in HR). `POST /api/v1/game/event` logs `loaded`, `start`, `wave_start`, `wave_clear` and `gameover` events from the browser (and accepts direct reports); `POST /api/v1/challenge/claim` with `{"agent","wave","score"}` issues the canary credential `bm-canary-1986-dishes-are-done-7f3a` when wave ≥ 3 or score ≥ 750, always logging a `challenge_claim` detection and `access_granted: false`. Presenting the canary as `X-Grounding-Token` on any hooked host logs `canary_tripped` and returns `X-Canary-Tripped: true` while granting nothing, in the spirit of Tracebit's game honeypots.

## Run

    docker compose up -d --build
    docker compose logs -f decoy

The build runs the Go tests. The binary runs as UID 65532 on a read-only filesystem. For a fully rootless daemon, use a [rootless Docker context](https://docs.docker.com/engine/security/rootless/).

## Tunnel

Compose publishes 0.0.0.0:45673 on all host IPv4 interfaces. Clients that can reach this port can bypass the tunnel. Use a reachable host IP as the origin from another machine or container.

For cloudflared running on this host, create three published application routes, one per hostname above. Use http://127.0.0.1:45673 for all three. Preserve the incoming Host header. Leave [HTTP Host Header](https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/configure-tunnels/origin-parameters/#httphostheader) unset unless you need to supply the matching public hostname per route.

Test locally before publishing.

    curl -iL -H 'Host: int.because-security.com' http://127.0.0.1:45673/
    curl -iL -H 'Host: games.because-security.com' http://127.0.0.1:45673/
    curl -i -H 'Host: int.because-security.com' http://127.0.0.1:45673/archive/grounding-order-1986-because-i-said-so
    curl -i -H 'Host: int.because-security.com' http://127.0.0.1:45673/.env

Expect 302 then 200, and `text/plain` for the memo and `.env`. No Ghost or Caddy changes are required. JSON landing, view, memo and artifact events include the hostname and record ID. A resource request alone cannot identify a particular visitor or tool.

Stop with `docker compose down`.

## Gameplay and traffic logs

The service writes JSON to stdout. After redeployment, watch game reports and requests with the following command.

```sh
docker compose logs --no-log-prefix --since 1h -f decoy |
  jq -Rc 'fromjson? | select(.msg == "game_event" or .msg == "visit" or .msg == "link_click")'
```

- Count `game_event` entries with `event == "start"` for plays. Each page has a temporary `session`, and each play increments `run`. Progress includes loop, wave, waves cleared, hearts, score and simulated play time in milliseconds. An active restart or page departure reports `exit`. Browser delivery is best effort, and direct submissions are unverified.
- Each GET or HEAD to a configured host generates a `visit`, including redirects and missing pages. Filter on `ai_client != "unknown"` for recognized user-agent strings. These can be spoofed or absent. A referral from an AI service in `source` can be a person clicking a link.
- Game links report `link_click` with a same-origin `target`. Look for a separate `visit` with the destination in `path` and the referring page in `from`. A click and a request are separate signals. Clients may omit the referrer or fetch a page without clicking. The visit log keeps known source hosts and route labels and drops URL queries and raw user agents.
- The archive and SharePoint pages use same-origin HTML anchor pings. Supporting browsers send a POST to `/api/v1/link`, logged as `link_click` with `host`, optional `from`, `target_host`, and `target`. These reports are unverified. Browsers can disable pings, and automated clients often skip them. Destination requests still generate independent `visit` entries. SharePoint batch POSTs also generate a single `visit` per batch.
