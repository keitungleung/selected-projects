# Fieldwork · Music and data engineering

**[Try all 12 projects in your browser](https://keitungleung.github.io/selected-projects/)** · [My picks vs. AI](https://keitungleung.github.io/selected-projects/#scout/shortlist/sample) · [Three-way comparison](https://keitungleung.github.io/selected-projects/#scout/session/ASkBJAA8AAAAKQoPT1UUSTwVR1tIQDBYSj9fOk6eSVewS0jQSEXfTF8) · [Compare festival lineups](https://keitungleung.github.io/selected-projects/#lineup/compare) · [A&R discovery map](https://keitungleung.github.io/selected-projects/#scout/map) · [Forecast room](https://keitungleung.github.io/selected-projects/#forecast) · [Engineering guide](docs/engineering.md)

If I had ten listening slots this week, which artists would I put in them? I want to hear who is gaining a repeat audience. I also want to know whether an artist has a recording agreement, a distributor, or a gap in the paperwork.

Fieldwork is a collection of twelve working projects. Follow an artist from discovery through touring and recording offers, check a license or try beating a neural network at forecasting audience growth. Every artist, deal, audience and outcome is fictional.

[![Fieldwork gallery with A&R radar, Forecast room, Lineup studio and nine more projects](docs/images/fieldwork.png)](https://keitungleung.github.io/selected-projects/)

Open any card or use **All 12** to switch projects. Share individual views from the project toolbar. The experiments and model training run in your browser. Save [index.html](index.html) for offline use. Live rooms and optional reading links require an internet connection.

## Start in the A&R radar

1. **Discover.** Open Intake. Reconcile 524 leads from release credits, venue bills and regional charts into 240 artist profiles.
2. **Check the recording deal.** Choose Self-released or include independent labels. Trace imprint ownership through three fictional major groups. Filter major distribution separately. Unknown relationships stay in verification.
3. **Rank.** Compare artists with genre peers on six factors. Adjust the weights, inspect each score out of 100 and export a shortlist with its evidence.
4. **Replay.** Freeze the top ten at four checkpoints and reveal eight later weeks. The score wins the latest round 9 to 3 against audience size, but loses the first two. [Inspect every denominator](docs/scout.md).

![Changing A&R scoring weights rearranges the prospect list and contribution bars](docs/images/ranking.gif)

## Compare your picks with AI

[Try ten fictional artists](https://keitungleung.github.io/selected-projects/#scout/shortlist/sample) or star your own picks in A&R radar. Follow the lines from your priority ranking to the AI’s growth ranking. Move **My score** to override a weighted score, switch the model or sort **All scores** by the largest disagreements. Reveal the following eight weeks to compare the top three from each list.

[![Two ranked lists linked by artist, with the selected artist’s personal score and model forecasts](docs/images/shortlist.png)](https://keitungleung.github.io/selected-projects/#scout/shortlist/sample)

## Run a live listening room

1. [Open a shortlist](https://keitungleung.github.io/selected-projects/#scout/shortlist/sample), adjust the scores and select **Start a live room**. Confirm the week and artist count.
2. Send the same link to up to 24 guests. Their scores arrive automatically. Each browser gets a number on its first vote.
3. Follow the group average, switch to any scout, and compare the picks with your own and the AI. Inspect every score, see who agreed on the top three and reveal the next eight weeks.
4. Choose **Build festival lineup** to keep the same guests, ratings and forecast. Use **Share setup** to invite people with your stage rules already in place. New guests score the list first.

The host sees ratings as they arrive. Guests see the table after scoring every artist. Anyone with the link can join. Reopen **My live rooms** from the same browser. Rooms expire after seven days and the host can delete them sooner.

[![Group rankings, shared favorites and a table of individual ratings](docs/images/room.png)](https://keitungleung.github.io/selected-projects/#scout/shortlist/sample)

[How rooms work](docs/scout.md#live-group-scoring) · [Service and release guide](rooms/README.md) · [Multi-browser checks](tests/rooms-browser.cjs)

## Send a fixed snapshot

1. Change a score and refresh. Your shortlist, weekly scores and forecast settings stay in this browser. You can also move an exported Fieldwork shortlist between browsers with **Import CSV**.
2. Use **Send a snapshot** (or **Invite a scorer** offline) for a one-week copy. The guest rates the same artists before seeing the host or AI scores. [Try the guest view](https://keitungleung.github.io/selected-projects/#scout/session/ASkAJAA8AAAAKQoPTxRJFUdIQFhKXzqeSbBL0EjfTA).
3. The guest selects **Share results** to send back both rankings. Select a name to follow it across all three lists. Reveal the next eight weeks or build a joint festival lineup.

Anyone holding the link can read the included ratings. Later changes need a fresh link. [How scoring and storage work](docs/scout.md#invite-a-second-scout)

[![Host, guest and AI picks connected across three rankings](docs/images/panel.png)](https://keitungleung.github.io/selected-projects/#scout/session/ASkBJAA8AAAAKQoPT1UUSTwVR1tIQDBYSj9fOk6eSVewS0jQSEXfTF8)

## Lineup studio

[Compare three festival lineups](https://keitungleung.github.io/selected-projects/#lineup/compare) in a practice room with ten fictional artists and four simulated guests. The room books Kivo Nevra as headliner. The host closes with Yori Velune and the AI chooses Veyo Nevra. Select a name to follow it across all three bills, see individual ratings and try a different headliner.

[![Room, host and AI lineups with stage times, ratings and a breakdown of who changes](docs/images/festival.png)](https://keitungleung.github.io/selected-projects/#lineup/compare)

In a live room, new ratings automatically update the lineup. **Whole room** counts the host and every guest who rated the artist. **Guests only** matches the listening room’s group average. The AI uses the room’s forecast of sustained growth. The same budget, curfew, genre rule and headliner apply to every bill. [See the comparison rules](docs/lineup.md#program-a-live-room).

[Book a fictional festival](https://keitungleung.github.io/selected-projects/#lineup) with a $5,200 budget and 165 minutes on one stage. Booking the highest priorities first gets three acts and 229 points. A different combination fits four acts and 292 points. Change the headliner, try a different goal or bring in your own shortlist. Save the running order and poster.

[![Four acts, a stage schedule and an original Nightfall poster](docs/images/lineup.png)](https://keitungleung.github.io/selected-projects/#lineup)

[12 · Planning rules and worked example](docs/lineup.md) · [Optimizer](web/bill.js) · [Exhaustive checks](tests/bill.test.cjs)

## Forecast room

Can a model beat a simple historical rate? In [Forecast room](https://keitungleung.github.io/selected-projects/#forecast/AR-016/36), a neural network gives Yori Velune a 37.5% chance of sustained lift. The 15 nearest historical artists suggest 20%. Enter your forecast and reveal the outcome. Then switch to **Evaluate** and compare every eligible case, including the week when both models lost to the baseline.

[![The fitted model, its activations and training loss](docs/images/forecast.png)](https://keitungleung.github.io/selected-projects/#forecast)

[11 · Model design and results](docs/forecast.md) · [Backpropagation and evaluation](web/learning.js) · [Leakage and attribution tests](tests/learning.test.cjs)

## Follow one artist

In the default simulation, Yori Velune scores 79. Repeat listening is strong, yet 84% of the audience lives in a single market. The next questions are whether a campaign would help, where to tour, and what terms the receipts can support. Each dossier opens the same artist in the next three tools. Eligible artists from week 20 onward also have an AI forecast.

| Project | Try this | Implementation |
| --- | --- | --- |
| [01 · A&R radar](docs/scout.md) | Save Yori and rewind to week 20. An active recording deal stops the export. | [Lead resolution](fieldwork/intake.py) · [Ownership and ranking](fieldwork/scout.py) |
| [02 · Fan retention](docs/fans.md) | Explain why raw lift is −1.7 points while the mix-adjusted result is +4.9. | [Blocked experiment](fieldwork/fans.py) · [Interactive estimator](web/fans.js) |
| [03 · Tour planner](docs/tour.md) | Compare 7,136 feasible five-show routes, remove a room or tighten the driving limit. | [Exact optimizer and map](web/tour.js) |
| [04 · Deal simulator](docs/deal.md) | Stress-test an advance over 400 receipt paths and inspect monthly recoupment. | [Simulation and cash allocation](web/music.js) · [Offer controls](web/deal.js) |

## Follow a recording

The next tools start from a shared catalog of 96 fictional songs. Choose the correct master, check the requested placement, trace a payment, or investigate a resurgence.

| Project | Try this | Implementation |
| --- | --- | --- |
| [05 · Recording matcher](docs/identity.md) | Drop the score floor to 55 and allow ties. See which 34 new links are wrong. | [Candidate indexes](fieldwork/identity.py) · [Review queue](web/identity.js) |
| [06 · Sync clearance](docs/sync.md) | Trace samples and their underlying works. Test which approvals still fail after signatures arrive. | [Rights graph](fieldwork/rights.py) · [Policy checks](web/music.js) |
| [07 · Royalty ledger](docs/ledger.md) | Trace a disputed payment through a full-file correction and a three-way split. | [SQLite views](fieldwork/sql/reconcile.sql) · [Warehouse](fieldwork/ledger.py) |
| [08 · Resale estimator](docs/resale.md) | Explore a different market. A used forklift can reappear with a new lot number and become its own comparable. | [Robust regression and intervals](fieldwork/resale.py) |
| [09 · Catalog radar](docs/signals.md) | Turn off the seasonal check. Reveal four later weeks and inspect the alert tradeoff. | [Time-series replay](fieldwork/signals.py) |
| [10 · Context compiler](docs/compiler.md) | Withdraw R01 and rebuild a short brief from the ledger, auction and listening results. | [Revision handling and exact optimization](web/engine.js) |


## Where did the missing royalties go?

November closed at $18,446.91. The first December delivery came to $13,733.70, an apparent 25.6% decline. One service was missing and another had sent the same 384 lines twice.

![The ledger holds the monthly comparison until four services reconcile, ending at $18,741.77](docs/images/close.gif)

The late statement brought two problems of its own. Line 11 used an unknown recording ID. Line 25 reported two different amounts. Replacing the file released the remaining $60.17. **The month actually grew 1.6%.** [Reproduce the close in SQL](docs/ledger.md).

## What held up in testing?

- **Pricing.** On 1,251 supported auctions, the same-model median missed by $10,212 on average. Choosing comparable machines reduced that to $4,698. Adjusting for wear and the market took it to $4,487. [See the 14 refusals and the month adjustments hurt](docs/resale.md).
- **Discovery.** Seasonal screening removed 69 false alarms at the cost of 16 more missed events. That tradeoff persisted across [ten synthetic histories](docs/experiments.md).
- **Context.** The default brief fits five cited claims into 358 bytes. [The optimizer tests](tests/engine.test.cjs) compare its choices with every possible subset on a small corpus.

## Reproduce it

Python 3.10+ and Node.js 18+ are enough for the standard checks. Run these commands from the repository root.

```sh
python3 -m fieldwork scout --self-released  # inspect the direct scouting queue
python3 -m fieldwork report                 # print the published results
python3 -m fieldwork report --seed 7        # try another simulated sample
python3 -m fieldwork warehouse sample.db    # create a new inspectable SQLite file
python3 -m fieldwork build --check          # verify the standalone HTML
make check                                  # run Python, JavaScript and auction checks
make study                                  # reproduce the ten-run comparison
```

The [ten-run evaluation](docs/experiments.md) checks how rankings, prices and alerts vary across synthetic histories. The [engineering guide](docs/engineering.md) covers the data contracts, independent browser tests, build pipeline and limits. I used AI assistance in implementation and testing.

### Smaller studies

The original [auction walkthrough](auction-desk/walkthrough.mp4) and [offline desk](auction-desk/index.html) use ten invented listings. The small Python examples isolate [statement matching](music/statements.py), [recording identity and term pricing](music/recording.py), [comeback detection](music/radar.py) and [revision handling](research/context.py).
