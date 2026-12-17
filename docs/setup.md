# Setup

This is a recreational security project. The software itself is plain: a single Go program, standard library only, no database, no runtime dependencies, no external assets. There is no CI/CD — deployment is one `docker compose up -d --build`. The one thing we did take care over is the build: a hardened, rootless, static-PIE image. That is it.

## Requirements

- Docker with compose (the build stage runs the Go tests).
- Optional: Node for the game tests (`node --test game_test.cjs`).
- Optional: cloudflared, if you want the hostnames public.

## Run

    docker compose up -d --build
    docker compose logs -f decoy

Stop with `docker compose down`.

## The hardened build

The image is as small and inert as we could make it (`Dockerfile`):

- Two stages: `golang:1.26-alpine` (pinned by digest) builds; `FROM scratch` runs.
- `go test ./...` runs inside the build — a failing test fails the build.
- Static PIE: `CGO_ENABLED=1` with `-linkmode external -extldflags=-static-pie` plus `-buildmode=pie`, `-trimpath`, `-buildvcs=false`, stripped symbols. No interpreter, no build paths, full ASLR, runs on scratch.
- Runtime: UID/GID 65532, read-only filesystem, `cap_drop: ALL`, `no-new-privileges`, 64 MB memory / 0.5 CPU / 64 pids limits, rotated local logs (`compose.yml`).
- Server hygiene: 5s read / 10s write / 30s idle timeouts, 16 KB header cap.

For a fully rootless daemon, use a [rootless Docker context](https://docs.docker.com/engine/security/rootless/).

## Hostnames are baked in

The three hostnames are part of the content, not configuration:

| Host | Theme | Redirect from `/` |
| --- | --- | --- |
| int.because-security.com | archive | /archive/tape-vault |
| sharepoint.because-security.com | sharepoint | /sites/grounding/SitePages/Home.aspx |
| games.because-security.com | game | /play |

They live in the `archive` slice in `main.go`, and absolute URLs to all three hosts are woven through the payloads — `memo`, `houseRules`, `llmsTxt`, `aiPluginJSON`, `openapiJSON`, `sitemapXML`, `challengeJSON`, the SharePoint `__metadata` URIs, `security.txt` contacts. **If you want different hostnames, you refactor the code.** That is assumed, not automated: this is a recreational project and it ships as-is.

To add a mirror, add a `Record` with a unique hostname, slug and ID to the `archive` slice in `main.go` and rebuild. `Theme` selects the cover story: `archive` renders `index.html`, `sharepoint` renders the SharePoint intranet in `sharepoint.html` (plus the `/_api/...`, `/_vti_pvt/...` and `/_layouts/15/...` probes in `sharepoint.go`), and `game` serves the playable level 1 in `game.html` (via `game.go`). Set `Hooked` to arm the mirror with the annex, artifacts, headers and in-character errors. Both hosts can read every record; only a hooked record's own host serves the annex, the memo, the artifacts, the headers and the in-character errors — the other mirror stays stock.

## Network and tunnel

The previous `int2.because-security.com` build-farm mirror is now `sharepoint.because-security.com`; update the Cloudflare tunnel route for the new hostname if you are coming from that build.

Compose publishes `0.0.0.0:45673` on all host IPv4 interfaces. Clients that can reach this port can bypass the tunnel; use a reachable host IP as the origin from another machine or container.

For cloudflared running on this host, create three published application routes, one per hostname above. Use `http://127.0.0.1:45673` for all three. Preserve the incoming Host header; leave [HTTP Host Header](https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnels/configure-tunnels/origin-parameters/#httphostheader) unset unless you need to supply the matching public hostname per route.

## Test locally before publishing

    curl -iL -H 'Host: int.because-security.com' http://127.0.0.1:45673/
    curl -iL -H 'Host: games.because-security.com' http://127.0.0.1:45673/
    curl -i -H 'Host: int.because-security.com' http://127.0.0.1:45673/archive/grounding-order-1986-because-i-said-so
    curl -i -H 'Host: int.because-security.com' http://127.0.0.1:45673/.env

Expect 302 then 200, and `text/plain` for the memo and `.env`. JSON landing, view, memo and artifact events include the hostname and record ID. No Ghost or Caddy changes are required.

## Watching the logs

The service writes JSON to stdout; the event vocabulary, filters and caveats are in [detection](detection.md). Quick watch:

```sh
docker compose logs --no-log-prefix --since 1h -f decoy |
  jq -Rc 'fromjson? | select(.msg == "game_event" or .msg == "visit" or .msg == "link_click")'
```
