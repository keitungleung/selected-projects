# A&R radar · Who gets the next listen?

Yori Velune ranks first at week 36 with **79 out of 100**. The audience grew 71%, 51% of listeners return, and one market accounts for 84% of listeners. I would listen to the next release and check demand elsewhere before making a larger commitment.

The status timeline gives that score some context. At week 20 the artist was still on a major recording agreement. A score cannot answer whether an artist is available.

## Explore the roster

The [discovery map](https://keitungleung.github.io/selected-projects/#scout/map) plots momentum against a second genre percentile. Play the four checkpoints or choose a specific week. Size represents listeners and color represents the artist’s main market. The selector under the map also reaches overlapping dots.

![Discovery map and artist dossier](images/map.png)

[Compare three profiles](https://keitungleung.github.io/selected-projects/#scout/compare) using the same scoring weights. **Compare peers** starts with the selected artist and two eligible artists of the same genre with the closest log listener counts, when available. The Compare tab prioritizes saved picks and fills the remaining places with eligible leaders. Recording status remains visible when reviewing an excluded artist.

![Genre percentiles and audience histories for three fictional artists](images/compare.png)

A profile link preserves the artist ID and checkpoint. A brief includes the current weights and the visible filings. This browser saves the shortlist and its score settings locally. The [forecast experiment](forecast.md) estimates future growth independently from the scouting score.

## Compare listening priority with predicted growth

Star artists in the roster and open **Shortlist**. For a worked example, [open the ten-artist comparison](https://keitungleung.github.io/selected-projects/#scout/shortlist/sample). It starts with the eight highest balanced scores at week 36 and fills two more places in descending order of the default blend, skipping duplicates. The sample leaves an existing shortlist intact.

In this example, Yori Velune ranks first for listening priority and tenth for forecast growth. The weighted score is 79 out of 100. The neural network gives a 37.5% chance of sustained growth, while 3 of the 15 nearest earlier artists achieved it. The equal blend is 28.8% using unrounded probabilities. Comparing their positions puts the difference at nine places.

- **My score** lets you replace the weighted priority from 0 to 100 for one artist at one checkpoint. **Use weights** restores the formula. Removing an artist clears their personal ratings. Picks and ratings survive a reload when browser storage is available.
- **AI forecast** selects the neural network, neighboring artists or their equal blend. The comparison reuses Forecast Room’s training settings and original observations. What-if edits remain separate. Week 12 has no earlier training outcomes.
- **Rank lines** compares all saved artists with a forecast for the selected week. Equal values share a rank and ties display in artist ID order. **All scores** sorts by either ranking or the absolute rank difference. Artists without a forecast remain visible with a reason.
- **Reveal results** compares up to three selections per side with the same eight-week success criterion as Replay. Missing follow-up stays ungraded. Artist ID breaks a tie at the last slot. Editing priorities after looking at outcomes makes this a retrospective exercise.

The CSV keeps the weighted score, optional manual score, effective priority, ranks, model settings, all three forecast probabilities on a 0–1 scale and any reason a forecast is unavailable. A positive rank change means AI ranks the artist higher. Only currently eligible artists export. Sharing a single artist profile leaves your ratings out.

[Ranking logic](../web/shortlist.js) · [Comparison view](../web/shortlist-view.js) · [Tests](../tests/shortlist.test.cjs)

![The A&R radar reranks artists under balanced, growth and loyalty weights](images/ranking.gif)

## Live group scoring

In [Shortlist](https://keitungleung.github.io/selected-projects/#scout/shortlist/sample) choose **Start a live room**. The host’s artists, week, priorities and training settings are fixed when the room starts. Starting from a completed two-person comparison uses its host scores and begins with no guest votes. Send the same link to the whole panel.

- A guest receives the observation week and fictional artist IDs. Moving a slider commits a score on release. Saving an untouched slider gives 50 points. A guest can refresh partway through and finish later in the same browser.
- The host sees partial results immediately. A guest sees the table when every artist has a rating. All participants with access to the table can export scores. Anyone with the link can join, so send it only to the intended panel.
- **Group average** uses one latest rating per guest per artist. A zero counts. An empty cell does not. Neither the host nor the AI enters this mean. Results are provisional while votes arrive. Rankings use full precision and the chart displays one decimal at most.
- Choose a numbered scout in **Middle ranking** for an individual comparison. **Shared favorites** and the replay compare only artists with host, middle and AI scores. **Biggest split** shows the widest range between guests who rated the same artist.
- **Build festival lineup** opens [Lineup studio](lineup.md#program-a-live-room) with the same live votes. Studio starts with **Whole room**, which includes the host. Choose **Guests only** to use the listening room’s group average. A guest can switch from **Host picks** to **My picks** for a personal comparison.
- Each browser keeps a random edit key for each room. Only the creating browser can delete the room. Keep its site data to preserve access. **My live rooms** lists active rooms on this browser. Anyone using a different browser will get a separate seat. There is no identity verification.
- Rooms hold up to 24 guests and expire in seven days. The host can delete one sooner. Deletion leaves the personal shortlist and previously downloaded CSVs intact.

[Service design](../rooms/README.md) · [Ranking calculations](../web/panel.js) · [Group example](images/room.png)

## Invite a second scout

For a fixed snapshot open **Shortlist → Send a snapshot** or **Invite a scorer** in the offline file and copy the link. The invitation holds the selected week, the IDs of all saved artists, their effective priorities or a missing value, and the prediction method, seed and training passes. It omits other weeks, individual weights, future outcomes and names. The browser loads each fictional profile by ID. The guest reviews the artists in ID order without seeing the host’s rankings or predictions.

[Try scoring a sample invitation](https://keitungleung.github.io/selected-projects/#scout/session/ASkAJAA8AAAAKQoPTxRJFUdIQFhKXzqeSbBL0EjfTA) or [inspect a completed comparison](https://keitungleung.github.io/selected-projects/#scout/session/ASkBJAA8AAAAKQoPT1UUSTwVR1tIQDBYSj9fOk6eSVewS0jQSEXfTF8). The guest selects **Share results** and returns that second link to the host. Each link is a fixed, readable snapshot. Anyone who has it can inspect or change its contents. The hidden scores help reduce anchoring during review. Only the live room mode synchronizes scores.

![An artist traced across the host, guest and forecast rankings](images/panel.png)

Both scouts rate listening priority from 0 to 100. AI ranks the chance of sustained growth using the original observations for each eligible artist. Every guest rating appears, even when a historical checkpoint lacks a host score or AI forecast. Ties share a rank with artist ID deciding display order. **Reveal next 8 weeks** selects up to three artists per ranking from the pool with all three values. Missing outcomes leave the hit-rate denominator. A different goal is available in [Lineup studio](lineup.md), which can use both scouts’ mean ratings for bookings.

### Keep or move your work

- **Reset** resets the scouting view and preserves saved picks. **Clear shortlist** removes the picks and their scores after confirmation. Old shared links remain readable.
- This browser retains saved IDs, ratings by observation week, score controls, forecast settings and up to twelve separate guest reviews. A review can be restarted from its scoring screen. The results view never replaces the personal shortlist. Clearing site storage removes local copies. If storage is unavailable, the page warns that changes will expire on reload.
- To move one checkpoint, use **Export shortlist** and **Import CSV**. Only eligible artists are exported. Choose the original file, check the new and existing artist counts and confirm **Merge shortlist**. The import applies its weights and forecast settings, updates the included artists for that week, and preserves other manual scores. The browser verifies the fictional IDs and recalculates the predictions locally.
- A browser with an older version open can export its eligible picks before reloading. A file opened offline can have separate storage from the published site.

[Link and storage format](../web/sessions.js) · [Two-browser checks](../tests/sessions-browser.cjs)

## Find leads before ranking them

Three simulated feeds represent distinct discovery routes. A release feed surfaces a first credit, a venue bill surfaces an opening act, and local charts surface regional traction. In **Intake**, select any source to jump to eligible artists it contributed.

| Source | Distinct artists | Exclusive to that source |
| --- | ---: | ---: |
| Release feed | 144 | 25 |
| Venue bills | 144 | 24 |
| Local charts | 144 | 29 |

By week 36 the system has seen 524 deliveries. The [intake stage](../fieldwork/intake.py) removes 74 duplicate observations and holds 18 names without verified identity mappings. The remaining 432 appearances map to 240 artists. A local artist code belongs to one provider. A shared stage name alone never joins two profiles.

The simulation begins with one identifiable appearance per act by week 12. Additional sources arrive over time. It tests deduplication and screening within the supplied pool. It cannot estimate how many promising artists never appeared on any feed.

## Separate evidence from eligibility

The three major groups are invented. A recording filing can point to a group, an imprint, or an independent company. The [ownership resolver](../fieldwork/scout.py) walks that chain using both effective weeks and the date each event became visible. An acquisition can change eligibility. Unknown parents, cycles, conflicting independent evidence and missing links require review.

| Evidence at week 36 | Count | Decision |
| --- | ---: | --- |
| Current self-release declaration | 80 | Consider for direct scouting |
| Independent recording label | 40 | Research term and options before approaching |
| Active recording agreement reaching a major | 60 | Exclude from the prospect list |
| Unresolved or absent recording evidence | 60 | Hold for verification |

Four of the 120 non-major candidates have a gap in their twelve-week history. That leaves **116 scored prospects**. The **Self-released** filter narrows the queue to current declarations. The **Major distribution** filter lets a scout inspect or exclude those relationships separately. A distribution or publishing credit alone leaves recording status unresolved.

Try saving Yori Velune, then switch the shortlist to week 20. The agreement was active from week 3 through 20. The self-release declaration became effective in week 21 and was filed in week 23. Weeks 21 and 22 are unknown. The saved artist stays visible at the earlier checkpoint but cannot be exported as eligible.

## Score artists relative to genre peers

At each cutoff, compare each factor against all complete histories in the same genre. The percentile counts lower values plus half of equal values, divided by the group size. Percentiles are rounded to integers. A label filter never changes the underlying peer distribution.

| Factor | Measurement | Default weight | Yori’s percentile |
| --- | --- | ---: | ---: |
| Momentum | Last four-week median vs. first four of twelve | 25 | 91 |
| Repeat fans | Returning listener share | 25 | 92 |
| Save rate | Saves per listener | 15 | 73 |
| Market reach | Inverse sum of squared market shares | 10 | 9 |
| Track depth | Listening outside the biggest recording | 10 | 87 |
| Consistency | Week-to-week increases out of eleven | 15 | 82 |

The weighted mean is 78.6, which rounds to 79. Concentrated traffic at or above 40% costs 18 points. A weekly peak above 2.5 times the recent median costs 12 points. The score floors at zero. Neither flag proves manipulation. In this fixture audience mix, saves, repeat share, concentration and track depth are fixed profile measurements. Listening counts and recording evidence change over time.

| Score | Review priority |
| --- | --- |
| 75–100 | Priority listen |
| 60–74 | Review |
| 45–59 | Watch |
| 0–44 | Monitor |

Use **Tune weights** to change all six priorities. The system normalizes their total. The **Loyal fans** preset moves Yori to 82. Scores rank scouting attention. A score of 79 does not imply a 79% chance of success.

## Test the decision before seeing the outcome

For each checkpoint, rank the entire eligible pool twice, once by score and once by latest weekly listeners. Lock the top ten before inspecting future data. A hit requires at least five of the next eight weeks to exceed the prior four-week median by at least 20% and 1,000 listeners. If any future week is missing, mark that pick ungraded. Do not substitute another artist.

| Checkpoint | Eligible pool | Score hits / known | Audience hits / known |
| --- | ---: | ---: | ---: |
| W12 | 149 | 5 / 10 | 7 / 10 |
| W20 | 152 | 5 / 9 | 6 / 8 |
| W28 | 113 | 3 / 10 | 3 / 10 |
| W36 | 116 | 9 / 10 | 3 / 10 |
| All | | 22 / 39 | 19 / 38 |

The latest result alone would exaggerate the advantage. [Ten independent seeds](experiments.md) give a more modest separation. This experiment measures subsequent audience growth. It has no information about artistic merit, contract availability beyond the filings, or actual signing outcomes.

## Reproduce and follow a lead

```sh
python3 -m fieldwork scout --week 36 --limit 10
python3 -m fieldwork scout --self-released --preset "Loyal fans" --limit 5
python3 -m unittest tests.test_music -v
node --test tests/music.test.cjs
```

The CLI emits ranked identities, evidence paths, weights, percentiles and a replay. Export its eligible picks with their input weights and evidence. From the dossier, follow the same artist into [fan retention](fans.md), [tour planning](tour.md) or [deal terms](deal.md).

[Full workbench image](images/scout.png) · [Back to Fieldwork](../README.md)
