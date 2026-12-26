# When is there enough evidence to price a used forklift?

A buyer inspecting a 2022 Lift B43 with 3,450 hours has a $31,200 asking price.
Ten comparable sales put the estimated resale price at **$54,052**, with a
calibrated range of **$46,321–$63,072**. A 2010 Lift X12 gets no estimate.
All 12 recent sales of that model fail the age check. The asking price plays
no part in either decision.

![Bid ceiling for a synthetic Lift B43 with costs reserved](images/resale.png)

This is a simulated auction market. The 4,794 sales, 3,840 machines, four
listings and all dollar amounts are fictional. Every month 80 machines enter
the market. Each has a 32% chance of a second auction 5–16 months later.
The simulation gives each machine a persistent condition effect and adds
market cycles, nonlinear depreciation and occasional price shocks.
The estimate is a gross auction price. Fees, repairs and transport reduce
what a buyer could pay.

## What improved the forecast?

In 2025 the desk quoted 1,251 of 1,265 sales (98.9%). Each method below
was scored on those same 1,251 sales. The 14 refusals carry no error score.

| Estimator | Mean absolute error |
| --- | ---: |
| Median of latest sales per machine, same model in prior 12 months | $10,211.54 |
| Closest machines, median of observed prices | $4,698.48 |
| Closest machines, median after adjustment | **$4,487.11** |

Selecting closer machines accounts for 96% of the drop in error. Adjusting
prices cuts the remaining error by 4.5% on average. The adjustment hurt in
March, when error rose from $5,066 to $5,265. A market estimate based on
completed months can lag a turn in prices.

## From a sale to a quote

1. **Freeze the cutoff.** On the first day of each month the desk can use
   only prior months. It keeps the latest sale of each other machine of
   the same model in the preceding year. Those sales form the baseline.
2. **Check support.** Require age at sale within 2.5 years of the target's
   current age and meter readings within 2,000 hours. Rank by the sum of
   squared differences in age, hours and elapsed months, each divided by
   its limit (2.5, 2,000 and 12) before squaring. Keep up to ten. Fewer
   than five produces a refusal. Every discarded sale gets one reason.
3. **Adjust prices.** Pair sales within each model and month in 2022–23.
   Differences in log price remove the common model and month effects.
   A Huber regression estimates the change per year and per thousand
   hours, downweighting extreme differences. For the market index, remove
   those wear effects and each model's fixed training median from log
   prices, then take the monthly median across models.
4. **Take the median.** Move each sale to the target's age and usage and the
   last completed month's market level. For example, sale S04696 closed at
   $52,518 in December 2025. The extra month of age and 41 hours on the
   target lower it to $52,209. The middle two adjusted prices across all
   ten matches are $53,974 and $54,129.

## Does the range hold up?

The desk replayed 2024 one month at a time. For each of 1,240 supported
sales it recorded the absolute log ratio of actual to estimated price.
Taking rank `ceil(0.80 × (n + 1))` and exponentiating gives a factor of
1.167. Divide and multiply the estimate by that factor, rounding bounds
outward to whole dollars.

The wear coefficients and interval factor stayed fixed through the 2025
test. Each completed month supplied new comparables and a new market
reading for the next month. **1,003 of 1,251 sale prices fell inside the
range (80.2%)**. Its average width was $13,897. Results apply to quoted
machines in this simulation. Repeat sales share condition, the auction
cycle changes over time and the same interval factor applies across models.
Overall coverage gives no guarantee for a particular model or listing.
The simulation includes only sold equipment, so it cannot estimate time to
sale or the risk of receiving no bids.

## Reproduce

From the repository root, use Python 3.10 or later with its standard library.

```sh
python3 -m fieldwork.resale
python3 -m unittest tests.test_resale -v
```

The [model](../fieldwork/resale.py) exports JSON with seed 41. Month 1 is
January 2022 and month 49 is the January 2026 appraisal date.
[Tests](../tests/test_resale.py) change unseen prices, force repeat sales,
remove a market reading and inject an extreme bid.

[Ten-run comparison](experiments.md) · [Return to Fieldwork](../README.md)
