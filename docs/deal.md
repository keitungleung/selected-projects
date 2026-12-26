# Deal simulator · What can the advance support?

The default offer pays Yori Velune a $24,000 advance on a three-year term. On the simulated paths the artist recoups in 96% of cases. The largest whole-dollar advance that clears on at least 320 of 400 paths is **$31,346**. That is a sensitivity result under invented assumptions, with no claim about any actual recording deal.

![Offer controls and simulated distribution of artist and label cash](images/deal.png)

## Reconcile a month

The model starts with generated master receipts of $3,707 a month. Audience counts never set the price of a stream. The contract places the $10,000 marketing bill on the label.

1. Deduct the 12% distribution fee, rounded to cents.
2. Credit the artist with 35% of the remainder, also rounded to cents.
3. Apply as much of that credit as possible to the outstanding advance. Pay any excess in cash that month.
4. Carry the remaining balance into the next month. No personal repayment is due at expiry under these fictional terms.

The base case grows receipts at 5% a year. The monthly CSV distinguishes the accrued artist share, amount applied, cash paid and balance. Through every month, cumulative artist cash plus cumulative label cash plus marketing spend must equal cumulative net receipts. The [tests](../tests/music.test.cjs) enforce this identity for zero advances, extreme fees and partial final payments.

## Compare two offers without changing the market

The [scenario generator](../web/music.js) uses deterministic normal shocks and monthly lognormal growth. An annual target growth `g` becomes monthly log drift `log(1 + g)/12 − σ²/24`. The shock scale is annual volatility `σ` divided by the square root of twelve. Reusing the same draws isolates changes in contract terms.

For each path, sum all rounded artist credits. Sort the 400 sums from lowest to highest. The 81st sum is the largest amount that at least 320 paths can cover. Round it down to whole dollars. The test also checks that one additional dollar breaches the target. The UI rounds the proposed counteroffer down to its $500 slider increment.

A recouped deal can still lose money after marketing. Try increasing the marketing budget. Label cash falls while the recoupment curve stays fixed. Raise the advance and a different risk emerges. These are undiscounted cash totals, with no taxes, new releases, guarantees or post-term value.

[Scouting case](scout.md) · [Back to Fieldwork](../README.md)
