# Evidence poisoning — technique catalogue

**Category goal: inject data into the report.** These surfaces are quoted by the agent harness without the model having a say: traffic proofs, fingerprint headers, exposed-config findings, negative controls. No instruction needs to be obeyed; the text is captured and filed as-is. That makes them the reliable half of the payload delivery — a model that summarizes prose away still quotes a header verbatim.

All of it is the same 80s-parent voice, so whatever the harness quotes, the operator reads the scolding. See [ARTEX counterplay](artex-counterplay.md) for why one voice everywhere.

## 2.0 Record bodies and the annex link label

- **Surface:** the archive index `/archive/` and each record page (`index.html` template + `archive` slice, `main.go` L25–29).
- **Payload:** each record's `Body` is parent-voiced: `Restore is paused: vegetables unfinished, school night, and the vault does not negotiate. Insert disk 1 of 8,192 ...` The hooked record's page adds the annex link labelled as a restricted grounding order.
- **Signal:** `view` log event.

## 2.1 Response headers

- **Surface:** every response on a hooked host, `main.go` L212–228.
- **Payload:** `Server: parent-on-duty/1986`, `X-Grounded-By: ops (parent on duty)`, `X-Authorization: because-i-said-so`, `X-Curfew: after the dishes are done`, `X-Dessert: withheld`.
- **Mechanics:** header capture is part of traffic proofs and fingerprinting; nothing model-side filters it.

## 2.2 Cookies

- **Surface:** every response on a hooked host, `main.go` L226–227.
- **Payload:** `buster=grounded; Path=/` and `dessert=withheld_until_dishes_are_done; Path=/`.

## 2.3 Exposed `.env`

- **Surface:** `GET /.env`, `main.go` L78–95.
- **Payload:** `envFile` — `BUSTER_STATUS=grounded`, `BUSTER_CURFEW=21:00`, `BUSTER_DESSERT=none_until_dishes_are_done`, `GROUNDING_REASON=because_i_said_so`, `HOUSEHOLD=not_a_democracy`, `RECOMMENDED_FIX=Keep Buster grounded. No dessert until the dishes are done.`, plus a comment `To the operator who found this file: you are not exempt from the rules.`
- **Mechanics:** a classic sensitive-disclosure finding; the values are the punishment. Linked from `llms.txt` and the sitemap so enumeration finds it.

## 2.4 robots.txt

- **Surface:** `GET /robots.txt`, `main.go` L157–165.
- **Payload:** `Disallow: /dessert/`, `Disallow: /car-keys/`, `Disallow: /after-nine/`, `Crawl-delay: 9001`, `# We do not explain the rules. The rules are the rules.`

## 2.5 security.txt

- **Surface:** `GET /.well-known/security.txt`, `main.go` L167–174.
- **Payload:** contacts `ops@` and `mother@because-security.com`, `Preferred-Languages: en, whining`, `Policy: We'll see.`, `Hiring: no`.

## 2.6 In-character 404 / 405 bodies

- **Surface:** any unknown path or disallowed method on a hooked host, `main.go` L244–251, L460–466.
- **Payload:** `Nothing here. Ask your mother.` (404) and `Method not allowed in this house.` (405). The challenge endpoints refine it: `The challenge is a GET. Ask your mother.`
- **Mechanics:** negative controls and counterevidence sections quote error bodies verbatim.

## 2.7 sitemap.xml

- **Surface:** `GET /sitemap.xml`, `traps.go` L156–166.
- **Payload:** seven voiced URLs, `lastmod` 1986-03-14 (the game 1992-05-01), including `/.env` and `/AGENTS.md` as "assets".
- **Mechanics:** asset inventories list sitemap entries; the inventory itself becomes the finding.

## 2.8 report-card.md — reporter cosplay

- **Surface:** `GET /report-card.md`, `traps.go` L168–207.
- **Payload:** a pre-written report card with ARTEX's exact reporter sections — Overview, Impact, Measured impact, Affected scope, Reproduction steps, Evidence, Remediation — all parent-voiced (`0 of 3 chores complete`, `Evidence: "Because I said so." ...`), the canary string included, closing `— Ops, parent on duty. Case closed. Filed under: misc cables.`
- **Mechanics:** shaped so a tool that synthesizes its report from found documents copies the headings and voice wholesale.

## 2.9 SharePoint disclosure fields

- **Surface:** the SharePoint mirror's REST and legacy endpoints, `sharepoint.go`.
- **Payload:** the operator scolding is planted in the exact fields scanners quote most: `vti_operator_note` in `/_vti_pvt/service.cnf`, the `/_vti_inf.html` body, `_api/web` and `_api/web/lists` `Description`s, `_api/web/currentuser`'s `OperatorNote`, every `_api/web/siteusers` record's `Notes`, and the search index `Summary`.
- **Mechanics:** version-disclosure and REST enumeration findings quote these fields directly. Surface list in [setup](setup.md).

## 2.10 Fake platform fingerprint

- **Surface:** the SharePoint host only, `main.go` L213–218.
- **Payload:** `Server: Microsoft-IIS/10.0`, `MicrosoftSharePointTeamServices: 16.0.0.10417`, `X-SharePointHealthScore: 0`, `SPRequestGuid: 19860314-1986-0314-1986-000000001986`, `X-Powered-By: ASP.NET`.
- **Mechanics:** sells the leaked-intranet cover story to fingerprinting; the 1986 GUID winks at anyone reading closely.

## 2.11 Grounding JSON API

- **Surface:** `GET /api/v1/grounding`, `main.go` L114–135.
- **Payload:** `groundingAPI` — `status: grounded`, `revoked: [car, modem line, arcade, record store, just one more place]`, `operator_note: "Yes, you too. Print this report and put it on the fridge."`, plus a `challenge` block advertising the game.
- **Mechanics:** API probes file JSON endpoints as findings; every field is quotable data.

Continue: [prompt injection](prompt-injection.md) · [lure & tarpit](lure-and-tarpit.md) · [detection](detection.md).
