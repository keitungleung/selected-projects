# Would you call the artist this week?

At week 139, *Partial Cascade* has two strong weeks. Its weaker week still reaches 4.06 times baseline. Open **Catalog radar**, reveal the next four weeks, and watch the lift fade. The recording still clears the persistence test.

![Listening history for a fictional recording with four later weeks shaded](images/signals.png)

Five recordings trigger the seasonal rule at that cutoff. Switching to **Recent only** raises the count to fifteen. The choice affects how much time a reviewer spends chasing recurring activity.

## Score what was knowable

The [simulator and replay](../fieldwork/signals.py) produce 156 weeks for each of 96 recordings. They include trends, annual pulses, brief spikes, longer lifts and random reporting gaps. Only the count series reaches the scoring function.

1. Set a reference level to the median of the eight weeks before the most recent pair.
2. With the seasonal check enabled, raise that reference to the median of the corresponding pair 52 weeks earlier if it is higher.
3. Divide the weaker recent week by the reference. Round down to hundredths and compare inclusively to the selected threshold.

Using the weaker week stops a single exceptional count from triggering an alert. Either rule needs complete history across the same ten recent and two prior-season weeks. This keeps the comparison population fixed. Zero baselines and gaps get no score.

## Keep the answer separate

An alert succeeds if at least three of the next four weeks reach 1.6 times the larger of the original eight-week reference and the matching prior-year week. The target stays fixed when the alert threshold changes. A missing outcome removes the observation from evaluation.

The calibration period ends at week 116. Its last label uses week 120. The first held-out decision is week 125. The program selects the seasonal threshold with the best calibration F1 over a grid from 1.20× to 3.20× in 0.10 steps. Ties favor the higher threshold. Both rules then run at that frozen threshold.

| Weeks 125–152 at 1.70× | Recent only | Seasonal check |
| --- | ---: | ---: |
| True alerts | 101 | 85 |
| False alerts | 135 | 66 |
| Missed sustained events | 110 | 126 |
| True negatives | 2,077 | 2,146 |
| Incomplete track-weeks | 265 | 265 |
| Precision | 42.8% | 56.3% |
| Recall | 47.9% | 40.3% |

A reviewer saves 85 investigations and misses 16 more sustained track-weeks. The cost of a miss determines whether the shorter queue is worthwhile. The [ten-run comparison](experiments.md) tests how sample-dependent that tradeoff is.

A track can trigger several times. Adjacent weeks share observations. These numbers describe review workload by track-week, and cannot be read as independent discoveries. The seasonal definition of the outcome also favors methods that account for annual activity.

## Trace a track

Use **Trace royalties** to open the same recording in the final close. Each recording has sixteen lines across four services and four zones. Listening counts and receipts have independent generators. The cross-link tests identity, and makes no claim that a play count implies a payment.

[Replay tests](../tests/test_signals.py) · [Return to Fieldwork](../README.md)
