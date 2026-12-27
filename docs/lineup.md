# Lineup studio · Who can play before curfew?

Open [the festival planner](https://keitungleung.github.io/selected-projects/#lineup) or take a shortlist from [A&R radar](scout.md). The featured pool contains the 24 highest eligible balanced scores at week 36. A completed review also offers **Build a joint lineup**. Each act gets the mean of the two personal priorities. Artists need a scored, eligible recording profile at the chosen week.

![Lineup studio with a running order, stage clock and poster](images/lineup.png)

## A worked show

Start at 18:00 with a $5,200 booking ceiling, 165 minutes, five slots and one act per genre. Under those rules booking the highest scores first produces 229 points from three artists. The optimizer finds 292 points.

| Start | Artist | Genre | Set | Fee | Points |
| --- | --- | --- | ---: | ---: | ---: |
| 18:00 | Opaline Nevra | R&B | 35 min | $1,300 | 69 |
| 18:45 | Yori Fennor | Folk | 20 min | $1,100 | 73 |
| 19:15 | Drift Sivo | Electronic | 20 min | $1,200 | 71 |
| 19:45 | Yori Velune | Rap | 20 min | $1,400 | 79 |

The four artists cost $5,000. Their sets total 95 minutes. Three ten-minute stage changes make the show 125 minutes long. A fifth act would need to cost at most $200. Try raising the budget, pinning a headliner or letting two artists share a genre. Download a CSV and a 1280 × 1760 poster in the color scheme you chose.

## What the optimizer rewards

- **Priority points** add the listening scores of all booked artists. In the featured and full pools these come from the balanced scouting weights. Personal and joint pools use the current ratings.
- **Expected growth hits** add the [forecast probabilities](forecast.md) rounded to four decimal places. The option appears when every candidate has a forecast. The sum is an expected count, and can exceed one.
- **Draw points** add the acts’ individual synthetic draw estimates. Fans may overlap. This total cannot establish ticket sales.

All three objectives can reward a larger bill. A set lasts 20 minutes plus five times the zero-based artist index modulo five. The fee in hundreds of dollars is four plus the rounded ratio of draw to 50 plus the same remainder. Those simple fictional terms keep the calculation reproducible.

## How to check the solution

The [solver](../web/bill.js) reserves a pinned headliner, removes any conflicting genre when needed, and builds a group per genre or per artist. For each group, it reads a snapshot of the previous states and tries adding each act to each feasible plan. Keeping the old states lets the search skip a group. Reading only the earlier snapshot prevents booking two artists from the same group.

A state tracks act count, fee total and elapsed minutes. Two plans with the same key have identical remaining options, so the higher score suffices. Equal final scores favor more sets, lower cost and shorter duration. The running order sorts by draw and moves the required headliner to the last slot. A headliner outside the budget produces an explicit infeasible result.

[Tests](../tests/bill.test.cjs) compare against enumeration of every subset of nine acts under 72 rule combinations. A separate case shows a single minute of lost stage time changing the winning bill. The [browser checks](../tests/sessions-browser.cjs) verify that a joint review can be reopened and exported.
