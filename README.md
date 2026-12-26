# Fieldwork

**[Get the offline portfolio](index.html)** · [Engineering guide](docs/engineering.md) · [Ten-run evaluation](docs/experiments.md)

A royalty statement arrives twice. A forklift turns up at auction again. A song spikes every winter. In each case, the easiest mistake is to count something familiar as new.

I built four connected tools to investigate those mistakes. Each one exposes a decision, the evidence behind it, and a way to change the outcome. Every recording, service, machine and transaction is fictional. All the reported results come from simulations.

[![Four interactive projects illustrated by a record, a price surface, a listening signal and a stack of documents](docs/images/fieldwork.png)](index.html)

On GitHub, open **[index.html](index.html)**, choose **Download raw file** and open the saved file in a browser. The entire portfolio travels in that file, including the data and original vector artwork. It works offline with no installation, API keys or tracking.

## Pick a question

| Project | Try this | Inspect the implementation |
| --- | --- | --- |
| [01 · Royalty ledger](docs/ledger.md) | Replay a late file. Trace a disputed line through a correction and split a signed payment to the cent. | [SQLite views](fieldwork/sql/reconcile.sql) · [Python warehouse](fieldwork/ledger.py) |
| [02 · Resale estimator](docs/resale.md) | Move repairs to $15,000. Switch to the scarce X12 and see why the model withholds a price. | [Robust regression, matching and intervals](fieldwork/resale.py) |
| [03 · Catalog radar](docs/signals.md) | At week 139, turn off the seasonal check. Reveal the next four weeks, then follow a recording into its statement. | [Alert scoring and chronological replay](fieldwork/signals.py) |
| [04 · Context compiler](docs/compiler.md) | Withdraw R01. Shrink the brief to 250 bytes and inspect which claims earned a place. | [Revision rules and exact optimization](web/engine.js) |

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
python3 -m fieldwork report                 # print the published results
python3 -m fieldwork report --seed 7        # try another simulated sample
python3 -m fieldwork warehouse sample.db    # create a new inspectable SQLite file
python3 -m fieldwork build --check          # verify the standalone HTML
make check                                  # run Python, JavaScript and auction checks
make study                                  # reproduce the ten-run comparison
```

The [engineering guide](docs/engineering.md) covers the data contracts, independent browser tests, build pipeline and limits. I used AI assistance in implementation and testing.

### Smaller studies

The original [auction walkthrough](auction-desk/walkthrough.mp4) and [offline desk](auction-desk/index.html) use ten invented listings. The small Python examples isolate [statement matching](music/statements.py), [recording identity and term pricing](music/recording.py), [comeback detection](music/radar.py) and [revision handling](research/context.py).
