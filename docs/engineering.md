# Engineering guide

[Open the live portfolio](https://keitungleung.github.io/selected-projects/) or save [the single HTML file](../index.html) for offline use. Engineers can rebuild it, inspect a SQLite database and run the same checks used for publication. All business entities, histories and outcomes are synthetic.

## Publication

The [workflow](../.github/workflows/verify.yml) reproduces the build and ten-history study on pull requests. Only a successful run on main can upload and deploy the verified index.html to Pages. The publishing job receives Pages and identity-token permissions, and the build job has read-only repository access. The deployment artifact contains no other repository files.

Set `FIELDWORK_URL` to the deployed portfolio URL before running `node tests/browser.cjs` to repeat the same checks against the public site. With no URL, Chrome runs offline. Both modes reject unexpected page requests.

## Data flow

```text
provider IDs → crosswalk → artist profiles → recording status → ranking
                               ├── historical snapshots → held-out forecasts → calibration
                               ├── blocked experiments → campaign lift
                               ├── venue holds → optimal tour
                               └── generated receipts → deal simulation

song IDs → master versions → metadata review → clearance graph
         ├── statement generator → SQLite views → three closes
         └── listening history → alerts → later outcomes

machine IDs → sale history → wear fit → calibration → test

ledger + listening + pricing results → cited claims → context compiler
all project data + local UI sources → index.html → browser controls
```

[The builder](../fieldwork/site.py) embeds a JSON snapshot, a stylesheet and an explicit list of JavaScript files. It escapes markup delimiters in the data. All assets ship in the file. Only opening or creating a live room contacts the room service. The content policy allows HTTPS and secure WebSockets to the single room endpoint and disables form submission. Optional external reading links come from a [reviewed directory](../web/reading.json) and open in a separate tab without sending a referrer. Navigation stays in the URL fragment. [Scouting sessions](../web/sessions.js) store the portfolio’s shortlist, scores, controls, bounded guest drafts and per-room edit keys in this browser. Other experiments use in-memory state. File import and downloads run locally at the reader’s request.

### Live rooms

The [room service](../rooms/README.md) coordinates multiple guest ballots for one immutable host snapshot. The [browser transport](../web/room-sync.js) sends edits in order, keeps outstanding votes when the page reloads, and uses socket notifications with an HTTPS fallback to re-read the current role’s view. The [group calculation](../web/panel.js) keeps the mean independent from the host and the model. Guest scores never enter training.

### Fixed review links

The URL fragment contains a versioned, URL-safe encoding of small unsigned integers. It carries the roster version, invite or reply marker, week, AI method, passes, 32-bit model seed and artist count. Each artist has an index, an effective priority (255 for missing) and, on replies, a guest priority. The parser checks length, unique IDs, ranges and canonical ordering by re-encoding the payload. A reply with all 240 artists fits in 975 characters of encoded data. The fragment is readable by anyone with the link.

The receiving browser recalculates growth probabilities from the same synthetic observations. Review links never update the local personal list. The current guest draft is keyed by invitation. Changing a host rating creates a new invitation. See [scoring, sharing and migration](scout.md#invite-a-second-scout).

The source of the page shell is [web/index.html](../web/index.html). Edit the source and rebuild with `make build`. The top-level HTML file is generated. Its inclusion lets a visitor open one file without running a server or installing dependencies.

| Boundary | Build-time responsibility | Browser responsibility |
| --- | --- | --- |
| [Festival planner](../web/bill.js) | Synthetic fees and set lengths, shared artist IDs | Find an exact lineup under budget, curfew and genre limits |
| [Scouting](../fieldwork/scout.py) | Resolve three feeds, apply dated affiliation rules and rank features by genre | Reweight scores, replay later outcomes and export approved prospects |
| [Campaigns](../fieldwork/fans.py) | Simulate retention milestones and reference estimates for each artist | Standardize audience mix, compute intervals and change campaign assumptions |
| [Shows](../web/tour.js) | Package venue calendars and opening draw | Optimize exact dates, compare greedy routing and export a travel schedule |
| [Offers](../web/deal.js) | Generate artist receipts independently of listening counts | Recompute 400 paths, test a counteroffer and export the monthly waterfall |
| [Identity](../fieldwork/identity.py) | Index titles, credits and IDs, then score candidate versions | Change decision thresholds, adjudicate rows and audit false positives |
| [Permissions](../fieldwork/rights.py) | Build grants, ownership shares and sampled dependencies | Traverse the graph and recheck every version against a proposed use |
| [Catalog](../fieldwork/catalog.py) | Stable recording IDs, fictional artists, service names and shares | Link the same entity across two independent series |
| [Ledger](../fieldwork/ledger.py) | Reconcile each arrival, preserve disputed variants, gate publication | Inspect individual lines, allocate signed cents and export CSV |
| [Resale](../fieldwork/resale.py) | Fit depreciation, select peers, calibrate ranges and replay later sales | Change reserve, freight, repairs and valuation basis |
| [Signals](../fieldwork/signals.py) | Generate histories, score prefixes and hold back future outcomes | Rank tracks, reveal later weeks and examine the precision–recall tradeoff |
| [Claims](../fieldwork/briefs.py) | Convert canonical results into versioned statements | Apply audience rules, select a packet and export cited text |

Python computes historical features and evaluation snapshots. The browser runs scenario calculations, matching decisions, exact tour search and graph checks locally. The two artist populations are separate. The discovery roster represents prospective acts. The statement catalog represents existing releases. The claim library uses the fixed evaluation results so that a reference remains reproducible after a visitor has explored a different scenario.

## Contracts worth checking

- Receipt amounts use integer cents. Shares use basis points. Missing and disputed amounts are null. The CSV has blank amounts for withheld lines.
- Resale amounts are whole simulated dollars. A missing price propagates through the entire bid calculation. Calibration and test periods never overlap.
- Listening scores use hundredths of a multiple. Weeks are one-based in the UI. A missing history and a missing future label have different effects.
- The brief counts UTF-8 bytes including line endings. The offline fixture simulates access decisions with invented text. It contains no protected documents or inference service.
- The public build has a fixed seed of 41. Other seeds are available through `scout`, `report` and `warehouse`. The [study](experiments.md) varies the sample while preserving the evaluation protocol.

## Run the checks

Use Python 3.10+ with SQLite window functions and Node.js 18+. No packages are needed for the default checks.

```sh
python3 -m fieldwork build --check
python3 -m unittest -v
node --test tests/*.test.cjs
node auction-desk/check.cjs
python3 -m fieldwork study
```

`make check` groups the first four commands. `make study` compares the last command with [the recorded results](study.json). The [verification workflow](../.github/workflows/verify.yml) runs both. Inspect [the tests](../tests) for adversarial corrections, timestamp cutoffs, sample replay, exhaustive optimizer comparisons and offline checks.

## Optional browser verification

The only optional test dependency is `playwright-core`. Use an installed Chrome browser. The preview generator also uses FFmpeg to turn three states each of the A&R radar and the ledger into two nine-second GIFs.

```sh
npm install --no-save --package-lock=false --ignore-scripts playwright-core@1.66.1
make browser
node tools/previews.cjs
```

The [integration suite](../tests/browser.cjs) opens a fresh offline context at 320, 375, 768, 1024, 1440 and 1920 pixels. It checks navigation, keyboard changes, modal dialogs, CSV and text downloads, recording identity across views, artist handoffs, shortlist exclusions, missing routes, changes to grants and unexpected requests. The [two-browser suite](../tests/sessions-browser.cjs) verifies separate profiles, reloads, the invitation and reply, CSV migration, missing forecasts, the three-way replay and a downloadable poster at four widths. The [preview generator](../tools/previews.cjs) captures the rendered work. Font rendering and screenshot bytes can vary by platform.

## Keep the publication self-contained

Extend the synthetic generators when adding a new scenario. Keep business inputs out of the build directory and use fictional examples in tests, screenshots and documentation. Confirm changes in the source and the generated file together. The builder has no source connectors or import step for external records.

[Return to Fieldwork](../README.md)
