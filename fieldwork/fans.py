"""Blocked campaign experiments on simulated listeners. No individual records leave the generator."""

import math
import random

from .catalog import ZONES

CHANNELS = ("Short clips", "Artist pages", "Radio slots")
# Spend per assigned listener, in cents.
COSTS = (39, 55, 26)


def arm(rng, size, p):
    """Nested retention milestones. Each draw represents one assigned listener."""
    milestones = [min(.97, p**power) for power in (.33, .59, 1)]
    counts = [0, 0, 0]
    for _ in range(size):
        draw = rng.random()
        for j, threshold in enumerate(milestones):
            counts[j] += draw < threshold
    return [size, *counts]


def experiments(artist, index, seed):
    rng = random.Random(seed * 1000 + index + 351)
    blocks = []
    for channel in range(len(CHANNELS)):
        affinity = rng.uniform(-.025, .11) + (artist["repeat"] - 30) / 1000
        for zone, market in enumerate(ZONES):
            home = market == artist["market"]
            total = rng.randint(330, 490) + (220 if home else 0)
            # Richer organic markets receive fewer invitations, forcing a mix correction.
            treatment = round(total * (.25 if home else .65))
            baseline = .06 + artist["repeat"] / 320 + .18 * home + (.02, .11, -.03)[channel]
            lift = affinity + rng.uniform(-.04, .04)
            blocks.append([channel, zone, *arm(rng, total-treatment, baseline),
                           *arm(rng, treatment, max(.02, baseline + lift))])
    return blocks


def estimate(blocks, step=3):
    """Standardize both arms to the full eligible mix using fixed block weights."""
    if step not in (1, 2, 3) or not blocks:
        raise ValueError("Select a retention milestone and a nonempty sample")
    total = sum(b[2] + b[6] for b in blocks)
    rates = [0., 0.]
    variance = 0.
    for b in blocks:
        if min(b[2], b[6]) < 2:
            raise ValueError("Each block needs both arms")
        weight = (b[2] + b[6]) / total
        for side, pos in enumerate((2, 6)):
            n, successes = b[pos], b[pos+step]
            if not 0 <= successes <= n:
                raise ValueError("Invalid retention count")
            p = successes / n
            rates[side] += p * weight
            variance += weight**2 * p * (1 - p) / (n-1)
    lift = rates[1]-rates[0]
    radius = 1.96 * math.sqrt(variance)
    return dict(n=total, organic=rates[0], invited=rates[1], lift=lift, low=lift-radius, high=lift+radius)


def build(artists, seed=41):
    panels = [experiments(artist, i, seed) for i, artist in enumerate(artists)]
    return dict(channels=CHANNELS, markets=ZONES, costs=COSTS, panels=panels,
                assigned=sum(b[2]+b[6] for panel in panels for b in panel),
                reference=[round(estimate(blocks)["lift"]*1_000_000) for blocks in panels])
