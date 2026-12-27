# Lineup studio · Who can play before curfew?

Open [the festival planner](https://keitungleung.github.io/selected-projects/#lineup) or take a shortlist from [A&R radar](scout.md). The featured pool contains the 24 highest eligible balanced scores at week 36. A completed review also offers **Build a joint lineup**. Each act gets the mean of the two personal priorities. Artists need a scored, eligible recording profile at the chosen week.

![Lineup studio with a running order, stage clock and poster](images/lineup.png)

## Program a live room

In [A&R radar](scout.md#live-group-scoring), start a room from your shortlist and choose **Build festival lineup**. You can return through **My live rooms** in Lineup studio. To try the controls alone, [open the practice room](https://keitungleung.github.io/selected-projects/#lineup/compare). Its four fictional guest ballots stay separate from live scores.

![Three festival tickets with an artist overlap grid and score comparison](images/festival.png)

All three searches use the room’s week, the same eligible artists with host priorities, and the same stage rules. Pinning a headliner reserves the last slot in every lineup. On small screens use **Edit rules** and switch between **Lineups**, **Shared acts** and **Scores**.

| Lineup | What the planner maximizes |
| --- | --- |
| Room | Sum of each artist’s mean rating across the host and guests who scored them. Before any guest votes, the host is the only voter. |
| You or Host | Sum of the host’s original priorities. Guests can switch this column to their own ratings. |
| AI | Sum of each booked artist’s predicted probability of sustained eight-week growth, rounded per artist to four decimals. The model uses the room’s original training settings. Week 12 lacks earlier evidence, so only human lineups appear. |

**Guests only** leaves the host out of the group mean and restricts every search to artists with at least one guest rating. Zero counts. Unanswered cells carry no weight. Revisions replace the previous rating from that seat. The optimizer represents means with a common denominator for one through 25 voters so display rounding cannot change the result.

### Read the tradeoffs

In the practice room, two artists make all three lineups. Choosing the room’s bill over the host’s adds Kivo Nevra and Avri Onda in place of Veyo Nevra and Yori Velune. It costs $100 less and uses five more minutes. The group awards its own bill 310.4 points and the host’s bill 275.8. The AI gives those same bills 1.62 and 1.51 expected growth lifts. Compare down a single column to keep the units consistent.

Select an artist to trace their set times and see each vote. **Inspect any eligible act** also includes artists who missed every bill. Try pinning one to see who loses a spot. Choose **Poster** to switch running orders, change the artwork and save a PNG. The comparison CSV includes all available schedules, fees, aggregate and host scores, guest counts, model probabilities and your guest score when using **My picks**.

### Invite the panel

**Share setup** includes the room invitation and a copy of the stage rules, poster palette and chosen bill. Each browser opens the host as its initial personal comparison. New guests score the shortlist before seeing group results. Open **Build festival lineup** from those results to continue with the shared settings.

Votes update live. Changes to your booking limits stay in your browser’s URL. Share the new setup to compare another budget. The link contains no scores or edit keys, but anyone with it can join and rate. Room access ends when the host deletes the room or after seven days. Downloaded files remain with their owners.

[Studio view](../web/festival.js) · [Scoring tests](../tests/festival.test.cjs) · [Three-browser checks](../tests/rooms-browser.cjs)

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
