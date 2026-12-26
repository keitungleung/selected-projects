"""Causal alert scoring and a chronological replay on synthetic listening histories."""

import math
import random
from statistics import median

from .catalog import recordings

YEAR = 52
WEEKS = 156
TRAIN = range(65, 117)
HOLDOUT = range(125, 153)
# Hundredths of a multiple, so comparisons and slider positions use integers.
THRESHOLDS = tuple(range(120, 321, 10))


def simulate(seed=41):
    """Weekly counts with recurring events, transient spikes, lift and reporting gaps."""
    rng = random.Random(seed + 100)
    catalog = []
    for i in range(len(recordings())):
        level = rng.randint(450, 12000)
        phase = rng.randrange(YEAR)
        trend = rng.uniform(-.0015, .003)
        series = []
        for t in range(WEEKS):
            seasonal = 1 + .19 * math.sin((t + i) * math.tau / YEAR)
            if i % 3 == 0 and (t - phase) % YEAR < 5:
                seasonal *= 3.5
            series.append(level * (1 + trend * t) * seasonal * rng.uniform(.76, 1.24))
        for start in (rng.randint(62, 86), rng.randint(95, 116), rng.randint(120, 148)):
            length = rng.choice([1, 2, 3, 6, 7, 10, 12])
            size = rng.uniform(1.6, 4.6)
            for t in range(start, min(start + length, WEEKS)):
                series[t] *= size * .958 ** (t - start)
        catalog.append([None if rng.random() < .007 else round(v) for v in series])
    return catalog


def score(history):
    """Only the prefix ending at the observation week is accessible here."""
    if len(history) < YEAR + 2:
        return None
    base = history[-10:-2]
    now = history[-2:]
    prior = history[-YEAR-2:-YEAR]
    if any(v is None or v < 0 for v in base + now + prior):
        return None
    usual = median(base)
    if not usual:
        return None
    return {"base": usual, "prior": median(prior),
            "adjusted": math.floor(100 * min(now) / max(usual, median(prior))),
            "raw": math.floor(100 * min(now) / usual)}


def outcome(series, week, base):
    """Evaluate sustained excess over four later weeks, never used by score()."""
    future = series[week:week+4]
    previous = series[week-YEAR:week-YEAR+4]
    if len(future) < 4 or None in future + previous:
        return None
    return sum(x >= 1.6 * max(base, y) for x, y in zip(future, previous)) >= 3


def observe(series, week):
    signal = score(series[:week])
    if not signal:
        return None
    return {**signal, "label": outcome(series, week, signal["base"])}


def evaluate(frames, field, cutoff):
    tp = fp = fn = tn = skipped = 0
    for frame in frames:
        for point in frame:
            if not point or point["label"] is None:
                skipped += 1
            elif point[field] >= cutoff:
                if point["label"]:
                    tp += 1
                else:
                    fp += 1
            elif point["label"]:
                fn += 1
            else:
                tn += 1
    return dict(tp=tp, fp=fp, fn=fn, tn=tn, skipped=skipped,
                precision=tp / (tp + fp) if tp + fp else None,
                recall=tp / (tp + fn) if tp + fn else None,
                f1=2 * tp / (2 * tp + fp + fn) if tp + fp + fn else 0)


def calibrate(frames):
    scores = {t: evaluate(frames, "adjusted", t)["f1"] for t in THRESHOLDS}
    return max(scores, key=lambda t: (scores[t], t))


def build(seed=41):
    series = simulate(seed)
    calibration = [[observe(values, week) for values in series] for week in TRAIN]
    frozen = calibrate(calibration)
    holdout = [[observe(values, week) for values in series] for week in HOLDOUT]
    results = {mode: [evaluate(holdout, mode, t) for t in THRESHOLDS]
               for mode in ("raw", "adjusted")}
    return dict(counts=series, frames=holdout, start=HOLDOUT.start, end=HOLDOUT.stop - 1,
                thresholds=THRESHOLDS, frozen=frozen, results=results)
