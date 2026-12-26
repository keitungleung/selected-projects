# Engineering guide

The repository has two entry points. Readers can open [the single HTML file](../index.html) directly. Engineers can rebuild it, inspect a SQLite database and run the same checks used for publication. All business entities, histories and outcomes are synthetic.

## Data flow

```text
                  ┌── statement generator → SQLite views → three closes ─┐
recording IDs ────┤                                                       │
                  └── listening history → score → later outcomes ──────────┼→ cited claims
                                                                          │
machine IDs ───────── sale history → wear fit → calibration → test ────────┘

       outputs + claims + local UI sources → index.html → browser controls
```

[The builder](../fieldwork/site.py) embeds a JSON snapshot, a stylesheet and an explicit list of JavaScript files. It escapes markup delimiters in the data. The page requests no external resources and the content policy disables connections and form submission. Navigation stays in the URL fragment. State lives in memory. Downloads are local blobs initiated by the reader.

The source of the page shell is [web/index.html](../web/index.html). Edit the source and rebuild with `make build`. The top-level HTML file is generated. Its inclusion lets a visitor open one file without running a server or installing dependencies.

| Boundary | Build-time responsibility | Browser responsibility |
| --- | --- | --- |
| [Catalog](../fieldwork/catalog.py) | Stable recording IDs, fictional artists, service names and shares | Link the same entity across two independent series |
| [Ledger](../fieldwork/ledger.py) | Reconcile each arrival, preserve disputed variants, gate publication | Inspect individual lines, allocate signed cents and export CSV |
| [Resale](../fieldwork/resale.py) | Fit depreciation, select peers, calibrate ranges and replay later sales | Change reserve, freight, repairs and valuation basis |
| [Signals](../fieldwork/signals.py) | Generate histories, score prefixes and hold back future outcomes | Rank tracks, reveal later weeks and examine the precision–recall tradeoff |
| [Claims](../fieldwork/briefs.py) | Convert canonical results into versioned statements | Apply audience rules, select a packet and export cited text |

The browser switches between precomputed model results. It recomputes the bid ceiling, allocations, track rankings and claim selection locally. Changing a slider never retrains the underlying estimator. The claim library uses the fixed evaluation results so that a reference remains reproducible after a visitor has explored a different scenario.

## Contracts worth checking

- Receipt amounts use integer cents. Shares use basis points. Missing and disputed amounts are null. The CSV has blank amounts for withheld lines.
- Resale amounts are whole simulated dollars. A missing price propagates through the entire bid calculation. Calibration and test periods never overlap.
- Listening scores use hundredths of a multiple. Weeks are one-based in the UI. A missing history and a missing future label have different effects.
- The brief counts UTF-8 bytes including line endings. The offline fixture simulates access decisions with invented text. It contains no protected documents or inference service.
- The public build has a fixed seed of 41. Other seeds are available through `report` and `warehouse`. The [study](experiments.md) varies the sample while preserving the evaluation protocol.

## Run the checks

Use Python 3.10+ with SQLite window functions and Node.js 18+. No packages are needed for the default checks.

```sh
python3 -m fieldwork build --check
python3 -m unittest -v
node --test tests/engine.test.cjs
node auction-desk/check.cjs
python3 -m fieldwork study
```

`make check` groups the first four commands. `make study` compares the last command with [the recorded results](study.json). The [verification workflow](../.github/workflows/verify.yml) runs both. Inspect [the tests](../tests) for adversarial corrections, timestamp cutoffs, sample replay, exhaustive optimizer comparisons and offline checks.

## Optional browser verification

The only optional test dependency is `playwright-core`. Use an installed Chrome browser. The preview generator also uses FFmpeg to package three browser states into the nine-second GIF.

```sh
npm install --no-save --package-lock=false --ignore-scripts playwright-core@1.66.1
make browser
node tools/previews.cjs
```

The [integration suite](../tests/browser.cjs) opens a fresh offline context at 320, 375, 768, 1024, 1440 and 1920 pixels. It checks navigation, keyboard changes, modal dialogs, CSV and text downloads, recording identity across views and unexpected requests. The [preview generator](../tools/previews.cjs) captures the rendered work. Font rendering and screenshot bytes can vary by platform.

## Keep the publication self-contained

Extend the synthetic generators when adding a new scenario. Keep business inputs out of the build directory and use fictional examples in tests, screenshots and documentation. Confirm changes in the source and the generated file together. The builder has no source connectors or import step for external records.

[Return to Fieldwork](../README.md)
