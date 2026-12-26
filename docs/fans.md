# Fan retention · Did the campaign bring people back?

The raw week-four numbers for the fictional artist Yori Velune suggest the campaign hurt retention. After accounting for who got invited, the result changes sign.

![Yori Velune's adjusted retention lift and raw rate difference](images/fans.png)

| Week-four calculation | Control | Invited | Difference |
| --- | ---: | ---: | ---: |
| Raw counts | 956 / 2,750 | 957 / 2,894 | −1.7 percentage points |
| Standardized to the eligible audience | 31.5% | 36.3% | +4.9 percentage points |

The difference uses unrounded rates. The approximate 95% interval for the standardized lift is **+2.2 to +7.5 percentage points**.

## Reconstruct the comparison

The [generator](../fieldwork/fans.py) creates 1,341,730 synthetic listener assignments for 240 artists. Each artist has twelve blocks covering four markets and three channels. Within a block, treatment is assigned independently of response. Home-market listeners start with higher loyalty but only about 25% receive an invitation. Elsewhere the invitation rate is about 65%. More loyal listeners therefore make up a larger share of the control group.

1. Compute each arm's return rate within each market and channel pair. Keep everyone assigned in the denominator, including people who ignored the invitation.
2. Weight each block by its fraction of the selected population across both arms. Apply the same weights to both rates.
3. Subtract the standardized control rate from the standardized invited rate. For the interval, sum the two arm variances `p(1−p)/(n−1)` in each block, multiply by its squared weight and sum over blocks. Use the estimate plus or minus 1.96 standard errors.

Filter to a single channel and market. Both differences now agree because no mix adjustment is necessary. Export the assignment audit to reproduce each value. Each listener contributes at most once per milestone. The generator requires a listener to survive earlier milestones to count later.

## Decide whether to repeat it

The budget control divides a proposed spend by the blended cost per invitation. Multiply that volume by the estimated lift to project incremental returners. Multiplying by the value per returner and subtracting the budget gives an illustrative margin.

This calculation assumes the same audience mix, stable response rates and no saturation. The interval covers sampling variability in the measured lift. Future costs and response drift are outside it. Filtered comparisons are exploratory, and the fixture has no real listener identities.

[Browser estimator](../web/music.js) · [Cross-language checks](../tests/music.test.cjs) · [Back to Fieldwork](../README.md)
