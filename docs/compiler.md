# What fits into a 360-byte brief?

The default research packet contains five cited claims, weighs 37 points and occupies 358 UTF-8 bytes. Each line comes from the [published model outputs](../fieldwork/briefs.py). A smaller packet can be reproduced without calling a language model.

![Compiler policy controls, byte usage and the five-line public brief](images/compiler.png)

## Try to bring back a stale claim

Open the context compiler and withdraw R01. The final close disappears. An earlier revision that said a statement was missing also stays out. The reason is the order of operations.

1. Resolve the highest revision for every stable ID. Reject duplicate revision identities.
2. Apply withdrawals and audience restrictions. Unrecognized permissions fail closed.
3. Filter by topic. Exclude empty claims.
4. Compute each eligible claim's exact cost, including its citation, spaces and terminating newline.
5. Select whole claims under the byte limit, preserving a decision record for every current ID.

An earlier revision could leak back into the output if eligibility were checked before resolving revisions. Inspect R06 for a permanent withdrawal. Switch to internal review to see the synthetic review-only candidates. The text download contains precisely the lines in the assembled packet.

## Why solve a knapsack problem?

Consider three claims. A costs 22 bytes and earns 9 points, B costs 13 and earns 6, and C costs 12 and earns 5. With a 25-byte budget, choosing the highest individual weight gives 9 points. B and C fit together and yield 11.

The [selector](../web/engine.js) keeps a best solution at every integer capacity. For each item of cost `c` and weight `w`, it compares the current score at capacity `b` with the score at `b − c` plus `w`. Iterating downward prevents the same item from being counted twice. Ties favor fewer bytes and then the first solution encountered in stable ID order.

There are `O(items × budget)` state transitions. This small implementation copies the list of selected IDs on an update, which adds work proportional to the packet length. The browser limits the slider to 1,200 bytes. Larger budgets would warrant backpointers and a different allocation strategy.

The [tests](../tests/engine.test.cjs) compare the solver against all subsets at 130 budget values and check multibyte characters, reversed inputs, restrictions and revocation.

## Limits

The weights express editorial priorities. They say nothing about truth or semantic redundancy. A byte limit is exact for serialization and distinct from model token counts. The fixture includes all simulated permission levels in the downloadable file. A real access boundary would require server-side authorization before any content reached a browser.

[Return to Fieldwork](../README.md)
