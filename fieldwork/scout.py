"""A point-in-time A&R screen for a wholly simulated market."""

import math
import random
from bisect import bisect_left, bisect_right
from collections import Counter
from statistics import median

from .catalog import ZONES
from . import intake

WEEKS = (12, 20, 28, 36)
COUNT = 240
GENRES = ("Alt pop", "Electronic", "R&B", "Folk", "Rap", "Indie rock")
FIRST = "Avelu Yori Drift Opaline Luma Kivo Solune Nera Ossa Jovi Pallo Avri Issa Orbi Veyo Aural".split()
LAST = "Velune Kiln Lixen Tessel Coil Fennor Arqo Oriel Nymm Brume Sivo Onda Lattice Nevra Morroway".split()
GROUPS = ("Tessavr Group", "Orryxa Music", "Quellune Group")
INDEPENDENTS = ("Kiteburn Works", "Mirefold Records", "Virella Sound")
IMPRINTS = ("Prysmlet", "Orbitea", "Nacrefoil")
FACTORS = ("Momentum", "Repeat fans", "Save rate", "Market reach", "Track depth", "Consistency")
WEIGHTS = {
    "Balanced": [25, 25, 15, 10, 10, 15],
    "Early growth": [40, 15, 15, 10, 5, 15],
    "Loyal fans": [10, 35, 20, 5, 20, 10],
}
ELIGIBLE = ("Self-released", "Indie label")

# Ownership is effective on [start, end). Knowledge of a deal can lag its start.
OWNERSHIP = [(name, f"{name} Holdings", 1, 60, 1) for name in IMPRINTS] + [
    (f"{name} Holdings", group, 1, 60, 1) for name, group in zip(IMPRINTS, GROUPS)
] + [("Irispire", INDEPENDENTS[0], 1, 23, 1), ("Irispire", GROUPS[1], 23, 60, 27)]


def ownership(name, week, edges=OWNERSHIP):
    """Return a verified path or an unresolved chain. No inference from a missing edge."""
    path = [name]
    while path[-1] not in GROUPS + INDEPENDENTS:
        parents = {p for child, p, start, end, seen in edges
                   if path[-1] == child and start <= week < end and seen <= week}
        if len(parents) != 1 or next(iter(parents)) in path:
            return path, None
        path.append(next(iter(parents)))
    return path, path[-1]


def contracts(i):
    """Synthetic document schedules. Artist and company facts never come from an API."""
    block = i // 12
    mode, group = (i + 4 * block + block**2 // 3) % 12, block % 3
    own = ("Self declaration", "Self", 1, 60, 1)
    indie = ("Recording", INDEPENDENTS[group], 1, 60, 1)
    major = ("Recording", IMPRINTS[group], 1, 60, 1)
    distribution = ("Distribution", IMPRINTS[group], 1, 60, 1)
    return {
        0: [own], 1: [own, distribution], 2: [indie], 3: [major],
        4: [distribution], 5: [own, ("Recording", IMPRINTS[group], 24, 60, 26)],
        6: [("Recording", "Irispire", 1, 60, 1)],
        7: [("Recording", GROUPS[group], 3, 21, 4), ("Self declaration", "Self", 21, 60, 23)],
        8: [("Recording", "Unresolved imprint", 1, 60, 1)],
        9: [indie, distribution], 10: [("Self declaration", "Self", 1, 27, 1)],
        11: [own, ("Publishing", GROUPS[group], 5, 60, 6)],
    }[mode]


def screen(events, week):
    evidence, statuses = [], set()
    for kind, company, start, end, seen in events:
        if seen > week or start > week:
            continue
        path, root = ([company], company) if company == "Self" else ownership(company, week)
        active = week < end
        evidence.append(dict(kind=kind, path=path, start=start, end=end, seen=seen, active=active))
        if not active:
            continue
        if kind == "Self declaration":
            statuses.add("Self-released")
        if kind == "Recording":
            statuses.add("Major label" if root in GROUPS else "Indie label" if root in INDEPENDENTS else "Verify")
    if "Major label" in statuses:
        status = "Major label"
    elif len(statuses) != 1:
        status = "Verify"
    else:
        status = next(iter(statuses))
    return status, evidence


def simulate(seed):
    rng = random.Random(seed + 209)
    panel = []
    for i in range(COUNT):
        base = rng.randint(900, 28000)
        loyal, intent, reach = (rng.random() for _ in range(3))
        slope = rng.uniform(-.022, .029) + .018 * (loyal - .5)
        spread = [rng.uniform(.05, 1) for _ in ZONES]
        spread[i % 4] += (1 - reach) * 6
        shares = [round(100 * val / sum(spread)) for val in spread]
        shares[i % 4] += 100 - sum(shares)
        start = rng.randint(8, 38)
        shock = rng.randint(9, 38)
        speed = rng.uniform(.02, .18)
        counts = []
        for week in range(1, 45):
            pulse = 1 + speed * min(10, max(0, week - start))
            spike = (1 + rng.uniform(1.9, 5) if week == shock and i % 3 == 0 else 1)
            noise = rng.uniform(.84, 1.16)
            listeners = round(base * math.exp(slope * week) * pulse * spike * noise)
            if rng.random() < .006 and week <= WEEKS[-1]:
                listeners = None
            counts.append(listeners)
        panel.append({
            "name": FIRST[i // len(LAST)] + " " + LAST[i % len(LAST)],
            "id": f"AR-{i+1:03}", "genre": GENRES[(i*7 + i//12) % len(GENRES)],
            "market": ZONES[i % 4], "months": rng.randint(9, 32),
            "draw": round(130 + 270 * loyal + 200 * rng.random()),
            "receipts": rng.randint(670, 6100), "weekly": counts,
            "repeat": round(100 * (.08 + .47 * loyal)), "saves": round(1000 * (.012 + .13 * intent)),
            "markets": shares,
            "top": rng.randint(21, 95), "suspect": rng.randint(42, 75) if i % 17 == 0 else rng.randint(1, 16)
        })
    return panel


def features(artist, week):
    """Compute only from twelve weeks ending on the observation date."""
    history = artist["weekly"][week-12:week]
    if len(history) != 12 or None in history or min(history) <= 0:
        return None, 0
    early, late = median(history[:4]), median(history[-4:])
    growth = round(100 * (late / early - 1))
    consistency = sum(b > a for a, b in zip(history, history[1:]))
    # Inverse concentration, scaled to hundredths of an effective market.
    markets = artist["markets"]
    breadth = round(100 * sum(markets)**2 / sum(n*n for n in markets))
    values = [growth, artist["repeat"], artist["saves"], breadth, 100-artist["top"], consistency]
    penalty = 18 * (artist["suspect"] >= 40) + 12 * (max(history) > 2.5 * late)
    return values, penalty


def outcome(counts, week):
    """Label a new sustained audience, disjoint from the feature window."""
    past, later = counts[week-4:week], counts[week:week+8]
    if len(past) < 4 or len(later) < 8 or None in past + later:
        return None
    baseline = median(past)
    return sum(x >= max(1.20 * baseline, baseline + 1000) for x in later) >= 5


def points(row, weights):
    if row["pct"] is None:
        return None
    if len(weights) != len(FACTORS) or min(weights) < 0 or sum(weights) <= 0:
        raise ValueError("Use six nonnegative weights with a positive total")
    total = sum(a*b for a, b in zip(row["pct"], weights))
    return max(0, (2*total + sum(weights)) // (2*sum(weights)) - row["penalty"])


def snapshot(panel, week):
    rows = []
    for i, artist in enumerate(panel):
        state, proof = screen(contracts(i), week)
        raw, penalty = features(artist, week)
        rows.append(dict(artist=i, status=state, proof=proof, raw=raw, penalty=penalty,
                         pct=None, listeners=artist["weekly"][week-1]))
    for genre in GENRES:
        peers = [r for r in rows if r["raw"] and panel[r["artist"]]["genre"] == genre]
        columns = [sorted(col) for col in zip(*(r["raw"] for r in peers))]
        for row in peers:
            row["pct"] = [round(50 * (bisect_left(col, v) + bisect_right(col, v)) / len(col))
                          for col, v in zip(columns, row["raw"])]
    # Future fields are attached only after cross-sectional scoring is complete.
    for row in rows:
        row["hit"] = outcome(panel[row["artist"]]["weekly"], week)
    return rows


def ranked(rows, preset="Balanced"):
    eligible = [x for x in rows if x["status"] in ELIGIBLE and x["pct"] is not None]
    return sorted(eligible, key=lambda r: (-points(r, WEIGHTS[preset]), r["artist"]))


def benchmark(rows, preset="Balanced", k=10):
    pool = ranked(rows, preset)
    by_size = sorted(pool, key=lambda r: (-r["listeners"], r["artist"]))

    def measure(order):
        known = [r["hit"] for r in order[:k] if r["hit"] is not None]
        return dict(hits=sum(known), known=len(known), total=min(k, len(order)))
    return dict(eligible=len(pool), model=measure(pool), size=measure(by_size),
                population=measure(pool) if len(pool) <= k else dict(
                    hits=sum(bool(r["hit"]) for r in pool),
                    known=sum(r["hit"] is not None for r in pool), total=len(pool)))


def build(seed=41):
    panel = simulate(seed)
    frames = [snapshot(panel, week) for week in WEEKS]
    return dict(intake=intake.build(panel, seed, WEEKS), artists=panel, weeks=WEEKS, frames=frames, weights=WEIGHTS, factors=FACTORS,
                groups=GROUPS, eligible=ELIGIBLE, featured=ranked(frames[-1])[0]["artist"])


def report(model):
    frame = model["frames"][-1]
    return dict(statuses=dict(Counter(r["status"] for r in frame)),
                replay=[{"week": w, **benchmark(f)} for w, f in zip(WEEKS, model["frames"])],
                top=[{"name": model["artists"][r["artist"]]["name"], "status": r["status"],
                      "score": points(r, WEIGHTS["Balanced"])} for r in ranked(frame)[:10]])
