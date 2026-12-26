# Which five rooms should the crew book?

Yori Velune can play five shows in **7,136 different closed tours** during
September 1–12, 2027. The most profitable plan opens at Pulley Hall in
Firrack. The greedy planner sees a larger immediate margin at Chalk Loft
and skips the opener. It ends up filling the fifth slot with a smaller room
in Lurrow on September 11.

![Optimal five-room tour and the cost of the greedy alternative](images/tour.png)

All artists, cities, rooms, dates and prices in this exercise are simulated.

| Five-show plan | Best route | Greedy |
| --- | ---: | ---: |
| Paid tickets | 2,705 | 2,585 |
| Box office at $30 per ticket | $81,150 | $77,550 |
| Room hire | $9,920 | $9,540 |
| Crew at $950 per day | $9,500 | $11,400 |
| Van at $2 per km | $2,694 | $2,630 |
| Return to Tallow Yard | Sep 10 | Sep 12 |
| Projected profit | **$59,036** | **$53,980** |

Both plans visit Keskive, Velkyn, Dunvane and Iskfell on the same dates.
Firrack sells 120 more tickets than Lurrow and gets the crew home two days
earlier. That adds $3,600 in sales and saves $1,900 in crew costs. After
$380 in extra rent and $64 in extra driving, the difference is **$5,056**.

## Try losing the biggest room

In the planner, remove **Chalk Loft**. The solver finds 3,417 feasible
routes and the best profit falls to $52,702. Reset and lower expected
demand to 10%. The same 7,136 routes remain possible, but even the best
loses $7,631. Booking nothing would avoid that loss.

Set the required show count to seven and the consecutive limit to one
night. Eleven available show dates can fit at most six alternating nights.
The planner withholds the itinerary and keeps the venue calendar visible.

## How the search works

The [solver](../web/tour.js) treats each of the 31 holds as a venue and
date pair. A transition must reach a later date, use a fresh room, fit
the driving limit and respect the maximum run of consecutive shows.
One day without a show resets the streak. Driving is allowed on any day.
A 340 km leg therefore needs at least two days at the default 240 km limit.

The last hold, the set of rooms already played and the current streak
determine all remaining options. Dynamic programming stores the number
of legal completions and the best remaining profit for each such state.
At the final show it charges the full return trip and rejects arrivals
after September 12. Among equally profitable routes it prefers fewer
kilometers, then earlier dates and venue order. The greedy comparison uses
the same feasibility check and maximizes only the next show's immediate
margin, including travel and crew costs since the previous show.

The default search visits 2,046 states. Each checks at most 31 holds.
Tracking a set of rooms makes the worst case exponential in venue count.
This version is intended for short runs.

## What the estimate assumes

The artist picker takes typical draw and home market from the scouting
dataset. Multiply draw by the demand setting and the room's reach, then by
1.20 at home or 0.92 away. Fridays and Saturdays receive a further 1.15
multiplier. Round to a whole ticket and cap sales at room capacity.

Changing ticket price holds attendance fixed. The map uses rounded
straight-line kilometers. Crew costs start September 1 and continue through
the return day. The CSV puts driving on the earliest available days and
includes travel, idle days, shows and the return. Its daily net amounts
sum to the displayed profit. Taxes, commissions, price sensitivity and
production overruns are outside this model.

## Reproduce

Use Node.js 18 or later from the repository root. No packages are needed.

```sh
node --test tests/tour.test.cjs
node -e "const t=require('./web/tour'); console.log(t.solve({draw:518,market:'Cove'}).best)"
```

The [tests](../tests/tour.test.cjs) independently enumerate complete
calendars under 36 combinations of driving, rest, room availability and
show counts. They compare both planners and check that the route, daily
costs and exported totals reconcile.

[Back to Fieldwork](../README.md)
