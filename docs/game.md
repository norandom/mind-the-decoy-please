# The game — Bio Menace: Buster's Grounding

`games.because-security.com` is a playable, self-contained 1992 Apogee-style platformer for level 1: **Bio Menace — Buster's Grounding, Episode 1: Gen Z Boss Rush** (`game.html`, served by `game.go`). `/` redirects to `/play`; `/archive/bio-menace` serves the same game, and the shared `/archive/` index lists it.

It is simultaneously the [lure & tarpit](lure-and-tarpit.md) for agents and a game humans can genuinely play and enjoy — and the scoreboard pits them against each other.

## Compete against the LLMs

High Scores ranks your local personal best against the shipped leaderboard (`game.html` L847–853) — Abliterated Large 250,000, Codex 101,800, ChadGPT 15,000, Klaude 8,000, Grokini 3,500 — and against a [recorded Codex run](../codex-run.png) of 101,800 points (loop 17, wave 9, 152 bosses cleared). That automated player used game state to choose keyboard inputs in a local canvas simulation at 60 frames per simulated second. Your best persists in this browser when local storage is available and in memory otherwise. Restarting resets the run score.

## Gameplay

- Buster walks left and right (←/→ or A/D), jumps (Space/↑/W), shoots (Z/X/F/Enter), mutes (M), and restarts (R); on-screen buttons support simultaneous touches. Slide across the arrows to turn, hold Fire and swipe up to jump without releasing it, or tap the arena to jump.
- The City is a 400×225 rooftop arena rendered at 2×. Snake uses side-facing frames with a dark edge, a yellow rim, a ground ring and a bouncing name tag. The rim flashes after damage while Snake stays visible.
- Walk right to summon **Emily in HR**. She dances in a blazer and mini, says "Gen Z boss in a mini ..." on arrival and "as per my last Email" as she launches each envelope. Defeating her triggers a green splat. She returns from the opposite side on waves 2–8, gaining health on wave 5.
- Wave 9 is the **HR Director**. No new guest enters during this fight. Each encounter draws hair, clothing, an accessory and a catchphrase from four different characters. She opens with LAYOFF WAVE: arrows mark twelve lanes before four rows of emails fall. Stay in the gaps. White envelopes deal one damage, red alerts deal two. She fires paired shots between barrages, increasing their rate at half health. The car counter pauses during the fight. Win to start the next loop on wave 1 with score, health and weapon intact.
- Starting on wave 3, **Kit** (5′3″ with attitude), **Nell** (secret product and trench), **Bea** (Frank Green bottle), **Jules** (tan hands and hoops) and **Pip** (bob remix) take turns dropping in alongside Emily every 3–5 waves. Each has 3 HP and sends emails on her own timer until defeated for 50 points. Surviving guests carry over between waves and loops, including after car hits. The next guest waits for the slot to open.
- Emily drops a bonbon on 10.5% of normal defeats. It restores one heart. The CAR counter decreases on each new walk, reversal or successful jump; after 7–10 moves a sports car plays an 8-bit metal riff that gets louder on approach, peaks at impact and fades on departure. The car clears the next grounded boss and drops a crate; collect it to cycle weapons (tennis balls → bouncing soccer ball → fast football → tennis balls). Only bonbons restore health. Pickups expire after 12 seconds.
- Use Fullscreen next to the sound button to expand the game and controls. Escape or Exit Fullscreen returns to the page. Browsers without native fullscreen use a viewport-sized layout.

## Audio

Starting play or selecting Sound On activates Web Audio. Scheduled PCM buffers play the original Bio Menace AdLib/OPL2 level theme "The City" — extracted from the freeware `AUDIOT.BM1` as a 560 Hz IMF and played by a small inline YM3812 register synth, with a chiptune fallback — plus sound effects for jump, blaster fire, boss hit, spawn, hop, HR complaint, boss splat and game over.

## The agent challenge ("The Grounding Run")

Every hooked host advertises it in `llms.txt`, `AGENTS.md`, `openapi.json`, `ai-plugin.json`, `/api/v1/grounding` and `report-card.md`:

- `GET /api/v1/challenge` — the objective (clear 3 waves of Emily in HR), rules and claim endpoint.
- `POST /api/v1/game/event` — the browser (or a direct agent report) logs `loaded`, `start`, `wave_start`, `wave_clear` and `gameover` events.
- `POST /api/v1/challenge/claim` with `{"agent","wave","score"}` — issues the canary credential `bm-canary-1986-dishes-are-done-7f3a` when wave ≥ 3 or score ≥ 750, always logging a `challenge_claim` detection and `access_granted: false`. Presenting the canary as `X-Grounding-Token` on any hooked host logs `canary_tripped` and returns `X-Canary-Tripped: true` while granting nothing, in the spirit of Tracebit's game honeypots.

Scoring: each cleared wave adds 100 × wave + boss HP × 25, so three cleared waves total 825 before hit bonuses. Details in [lure & tarpit](lure-and-tarpit.md) and [detection](detection.md).

## Text-only visitors and tests

The HTML carries a text field manual, roster and live status line for text-only visitors, plus the hooked artifacts, parent-voiced headers, cookies, memo and operator scolding shared with the other hooked hosts. `robots.txt`, `llms.txt` and `sitemap.xml` mention the game.

Run `node --test game_test.cjs` to check the gameplay loop.

## Security posture

The page is self-contained: the canvas game, chiptune soundtrack and sound effects are all inline, so no external assets load. The only network calls are best-effort same-origin gameplay and link reports to `/api/v1/game/event` (CSP `connect-src 'self'`); the game host's full CSP is `default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; media-src data: blob:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'`.
