"""Reconcile a single territory, period and currency. All amounts are synthetic cents."""

from collections import defaultdict


def reconcile(rows, expected, releases):
    """Key by source and statement line. Quarantine conflicts, including both versions."""
    variants = defaultdict(set)
    for source, line, track, amount in rows:
        if source not in expected or not isinstance(amount, int):
            raise ValueError("Unexpected source or invalid minor units")
        variants[source, line].add((track, amount))

    received = {source for source, line in variants}
    totals, audit, review = defaultdict(int), [], []
    for (source, line), options in sorted(variants.items()):
        if len(options) != 1:
            review.append((source, line, "conflicting amounts or track IDs"))
            continue
        track, amount = next(iter(options))
        recording = releases.get((source, track))
        if recording is None:
            review.append((source, line, "unknown track"))
            continue
        totals[recording] += amount
        audit.append((source, line, recording, amount))
    return dict(totals), audit, expected - received, review


# B's local ID "17" refers to a piano version. A's "17" is the studio recording.
SOURCES = set("ABCD")
TRACKS = {("A", "17"): "studio", ("B", "17"): "piano",
          ("C", "9"): "studio", ("D", "44"): "studio"}
EARLY = [("A", 1, "17", 30000), ("A", 1, "17", 30000),
         ("B", 1, "17", 10000), ("C", 1, "9", 40000)]
LATE = [("D", 1, "44", 24000)]

if __name__ == "__main__":
    last_month = 100000
    for batch in [EARLY, EARLY + LATE]:
        totals, audit, missing, review = reconcile(batch, SOURCES, TRACKS)
        reported = sum(totals.values())
        print("Received", reported / 100, "of last month's", last_month / 100)
        if missing or review:
            print("Withhold comparison. Waiting on", sorted(missing), review)
        else:
            print(f"Change {reported / last_month - 1:+.0%}", totals)
