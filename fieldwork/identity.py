"""Resolve fictional feed metadata against a versioned catalog. Keep truth out of ranking."""

import random
import re
import unicodedata
from collections import defaultdict
from difflib import SequenceMatcher

from .catalog import recordings

KINDS = ("Original", "Acoustic", "Club edit")


def key(text):
    folded = unicodedata.normalize("NFKD", text.casefold())
    return "".join(ch for ch in folded if ch.isalnum())


def similarity(a, b):
    return SequenceMatcher(None, key(a), key(b), autojunk=False).ratio()


def masters():
    return [dict(song=i, title=r["title"], credit=r["artist"], version=kind,
                 code=f"MX-{i+1:03}-{k}", seconds=154+(i*23)%113 + [0, 18, -23][k])
            for i, r in enumerate(recordings()) for k, kind in enumerate(KINDS)]


def incoming(master, i, rng):
    row = {k:v for k,v in master.items() if k != "song"}
    row["line"] = f"IN-{i+1:04}"
    truth = master["code"]
    mode = i % 11
    if mode not in (0, 6, 10):
        row["code"] = ""
    if mode == 1:
        row["title"] = row["title"].upper().replace(" ", " / ")
    if mode in (2, 3):
        row["title"] = row["title"][:3] + row["title"][4:]
    if mode in (3, 7):
        row["version"] = ""
        row["seconds"] = None
    if mode == 4:
        row["credit"] = row["credit"].replace(" ", " & ")
        row["seconds"] += rng.randint(3, 8)
    if mode == 5:
        row["credit"] = "Kalea Driftline"
        truth = None
    if mode == 6:
        # Identical title and artist, different master. A stale identifier contradicts the feed.
        row["code"] = row["code"][:-1] + str((int(row["code"][-1])+1)%3)
    if mode == 8:
        row["title"] = "Kaleido Form"
        row["credit"] = "Lumen Orrix"
        truth = None
    if mode == 9:
        row["credit"] = ""
    if mode == 10:
        row["title"] = re.sub(" ", " — ", row["title"])
    return row, truth


def index(items):
    blocks = defaultdict(set)
    for i, item in enumerate(items):
        for field in ("code", "title", "credit"):
            blocks[field, key(item[field])].add(i)
    return blocks


def compare(row, target):
    """Return feature contributions and contradictions, independent of the acceptance threshold."""
    code = bool(row["code"]) and key(row["code"]) == key(target["code"])
    version = row["version"] == target["version"]
    delta = abs(row["seconds"] - target["seconds"]) if row["seconds"] is not None else None
    title, credit = similarity(row["title"], target["title"]), similarity(row["credit"], target["credit"])
    parts = [round(34*title), round(26*credit), 18*int(version),
             0 if delta is None else max(0, 12-delta), 10*int(code)]
    conflicts = []
    if row["code"] and not code:
        conflicts.append("ID mismatch")
    if row["version"] and not version:
        conflicts.append("Different version")
    if row["credit"] and credit < .65:
        conflicts.append("Different artist")
    if delta is not None and delta > 10:
        conflicts.append("Duration gap")
    if title < .70:
        conflicts.append("Title mismatch")
    return dict(code=target["code"], parts=parts, score=sum(parts), blockers=conflicts)


def candidates(row, items, blocks):
    ids = set()
    for field in ("code", "title", "credit"):
        if row[field]:
            ids.update(blocks[field, key(row[field])])
    scored = [compare(row, items[j]) for j in ids]
    return sorted(scored, key=lambda s: (bool(s["blockers"]), -s["score"], s["code"]))[:3]


def classify(options, threshold=84, gap=8):
    valid = [x for x in options if not x["blockers"]]
    if not options:
        return "No match"
    if not valid:
        return "Conflict"
    if valid[0]["score"] < threshold or (len(valid)>1 and valid[0]["score"]-valid[1]["score"] < gap):
        return "Review"
    return "Linked"


def build(seed=41):
    rng = random.Random(seed + 53)
    items = masters()
    blocks = index(items)
    order = list(items)
    rng.shuffle(order)
    rows = []
    for i, master in enumerate(order):
        row, truth = incoming(master, i, rng)
        options = candidates(row, items, blocks)
        rows.append(dict(feed=row, options=options, truth=truth, default=classify(options)))
    return dict(masters=items, rows=rows)
