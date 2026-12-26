"""Reconcile fictional discovery leads across three provider namespaces."""

import random

SOURCES = ("Release feed", "Venue bills", "Local charts")


def feeds(panel, seed):
    """Each feed has local artist IDs. Only verified crosswalks can join them."""
    rng = random.Random(seed + 71)
    events, links = [], {}
    for i, artist in enumerate(panel):
        base = rng.randrange(3)
        choices = [base] + [j for j in range(3) if j != base and rng.random() < .43]
        for order, source in enumerate(choices):
            local = f"L{1000+(i+47*source)%len(panel)}"
            links[SOURCES[source], local] = i
            week = rng.randint(1, 12 if not order else 36)
            case = (SOURCES[source], local, artist["name"], week)
            events.append(case)
            if rng.random() < .16:
                events.append(case)
    # A familiar display name with no crosswalk is still a new identity.
    for j in range(18):
        events.append((SOURCES[j % 3], f"Z{j}", panel[j]["name"], 1 + 2*j))
    return events, links


def resolve(events, links, week):
    seen, arrivals, unresolved, duplicates = set(), {}, [], 0
    for source, local, name, when in events:
        if when > week:
            continue
        if (source, local, when) in seen:
            duplicates += 1
            continue
        seen.add((source, local, when))
        artist = links.get((source, local))
        if artist is None:
            unresolved.append([source, local, name, when])
        else:
            arrivals.setdefault(artist, []).append([source, local, when])
    return dict(arrivals=arrivals, unresolved=unresolved, duplicates=duplicates, received=len(seen)+duplicates)


def build(panel, seed, weeks):
    events, links = feeds(panel, seed)
    result = resolve(events, links, weeks[-1])
    for i, artist in enumerate(panel):
        artist["leads"] = sorted(result["arrivals"][i], key=lambda x: x[2])
    history = []
    for week in weeks:
        frame = resolve(events, links, week)
        history.append({k:v for k,v in frame.items() if k!="arrivals"})
    return dict(sources=SOURCES, history=history)
