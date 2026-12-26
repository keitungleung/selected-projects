# The first December statement was down 25.6%

A decline that large would warrant a call to a distributor. Before making that call, I want to know if December has the same coverage as November.

![Three stages of a synthetic royalty close](images/close.gif)

| Arrival | Payable | What the ledger knows |
| --- | ---: | --- |
| 1 | $13,733.70 | Three services have reported. A complete file arrived twice. |
| 2 | $18,681.60 | All four have reported. Two unresolved lines still prevent a comparison. |
| 3 | $18,741.77 | A replacement resolves both lines and a stale retry arrives afterward. The month closes up 1.6%. |

## Identify the unit of account

The [generator](../fieldwork/ledger.py) creates 96 recordings, four stores and four fictional zones across 12 periods. At one line per recording and zone, each store owes 384 lines a month. There are 18,432 logical lines and 19,586 physical receipt rows after retries, revisions and conflicting variants.

In [the schema](../fieldwork/sql/schema.sql), `delivery.id` identifies a physical submission. The logical file key is `(period, service)`. Its highest visible revision replaces the whole file. Picking the newest revision of each line independently would silently bring deleted lines back.

[The reconciliation views](../fieldwork/sql/reconcile.sql) then group exact copies within that revision. Each distinct combination of local ID, zone and signed cents counts as a variant of a line. If variants disagree, there is no defensible amount to book. Separately, `(service, local_id)` maps to one recording. All four stores reuse local IDs.

## Inspect a conflict

Create a fresh database with `python3 -m fieldwork warehouse sample.db`. Open it with SQLite. The file starts at the final close. A transaction lets you inspect the late delivery without changing the saved cutoff.

```sql
BEGIN;
UPDATE replay SET cutoff = 2;

SELECT service, revision, seen, retries, held, cents, state
FROM close_status WHERE period = 12 ORDER BY service;

SELECT v.line, v.local_id, v.cents, l.reason, l.payable
FROM variants AS v JOIN ledger AS l USING (period, service, revision, line)
WHERE v.period = 12 AND v.service = 'Zinnel' AND l.reason IS NOT NULL
ORDER BY v.line, v.cents;

UPDATE replay SET cutoff = 3;
SELECT line, revision, payable
FROM ledger
WHERE period = 12 AND service = 'Zinnel' AND line IN (11, 25);
ROLLBACK;
```

At arrival two, line 11 names T999 and reports 675 cents. Line 25 reports both 5,342 and 5,742 cents. All three variants have a null payable amount. At arrival three, the corrected file contributes 675 and 5,342 cents respectively. Its revision outranks the later retry.

## Settle to the cent

Open a payment in the browser or export a filtered CSV. Each split uses basis points totaling 10,000. For a payment of 101 cents and shares of 55%, 25% and 20%, the whole amounts are 55, 25 and 20. The creator has the largest fractional remainder, so the final split is **56, 25 and 20**. Stable recipient order breaks ties. A credit reverses the same calculation.

The [Python checks](../tests/test_ledger.py) cover incomplete replacements, unknown IDs, conflicts, negative adjustments and 1,000 generated splits. [Browser-side tests](../tests/engine.test.cjs) tie every embedded allocation back to the SQL totals.

This model assumes one currency, fixed ownership, contiguous statement lines and full replacement files. An amendment feed or changing rights would require effective dates and distinct correction semantics.

[Back to Fieldwork](../README.md)
