# Does the conclusion depend on the sample?

Run `python3 -m fieldwork study` to regenerate the [ten rows of measurements](study.json), or `make study` to compare them with the published file. The [runner](../fieldwork/study.py) uses consecutive seeds 41 through 50. Seed 41 powers the portfolio. The other nine regenerate the histories and repeat the same evaluation procedures.

## A&R ranking

In each run the [artist radar](scout.md) spends ten review slots at each of four checkpoints. Both rankers get the same eligible pool at each cutoff. Outcomes require five strong weeks in the next eight. Gaps keep a pick in the denominator of slots spent but exclude it from the observed hit rate.

| Rule | Slots | Known outcomes | Hits | Hit rate among known |
| --- | ---: | ---: | ---: | ---: |
| Six-factor score | 400 | 389 | 177 | 45.5% |
| Latest audience size | 400 | 383 | 165 | 43.1% |

The score leads by about 2.4 percentage points on observed outcomes. It wins five of the ten runs by that measure. If every missing size-ranked pick were a hit and every missing score-ranked pick a miss, the comparison would reverse. The same artist can recur at several checkpoints. The simulation supports investigating a prioritization rule, with no claim of statistical significance or real-world forecasting power.

## Prices

Every run compares adjusted and unadjusted medians on the same supported machines. The selection procedure stays fixed. The wear coefficients, market index and prediction interval come from that run's earlier transactions.

| Statistic across ten histories | Minimum | Maximum |
| --- | ---: | ---: |
| Supported test sales | 1,235 | 1,296 |
| Adjusted mean absolute error | $4,303.71 | $4,748.11 |
| Improvement over nearest matches alone | $94.82 | $228.50 |
| Observed coverage of the 80% interval | 78.15% | 83.08% |

Adjustments reduced annual error in every run. They can still hurt in a particular month. A buyer should look at the size of that gain beside the typical error and interval width. [The pricing study](resale.md) traces one sale through the estimator.

## Catalog discovery

Each run recalibrates the seasonal rule in weeks 65–116. It then applies the selected threshold to both rules on weeks 125–152. This isolates the effect of adding the seasonal reference at that threshold. The comparison does not independently optimize the recent-only rule.

| Statistic across ten histories | Minimum | Maximum |
| --- | ---: | ---: |
| Chosen threshold | 1.50× | 1.90× |
| False alarms removed | 50 | 83 |
| Extra sustained track-weeks missed | 2 | 16 |
| Seasonal F1 | 0.44138 | 0.51724 |

The seasonal check improved F1 on all ten histories. Each time, it also lost true alerts. [The replay](signals.md) explains how the target definition and missing weeks influence this result.

These are descriptive ranges from one family of simulations. The exercise varies the random sample while keeping the assumptions about wear, shocks, discovery feeds, seasonality and missingness fixed. It cannot establish reliability in an actual marketplace.

[Return to Fieldwork](../README.md)
