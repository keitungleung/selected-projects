"""Invented permissions for an invented synchronization policy, independent of cash splits."""

from .catalog import ZONES, recordings

MEDIA = ("Film", "Series", "Campaign")
NAMES = ("Veilora", "Imbrillo", "Zoeticor", "Morrowglass", "Lacunaeon", "Halvett")


def build(masters):
    nodes = {}

    def add(code, layer, index, split, links):
        claims = []
        for j, bp in enumerate(split):
            index2 = index * 5 + j + (2 if layer == "Master" else 0)
            claims.append(dict(
                ref=f"{code}/{j+1}", bp=bp, owner=NAMES[index2 % len(NAMES)] + (" Editions" if layer == "Work" else " Audio"),
                zones=list(ZONES if index2 % 5 else ZONES[:-1]),
                media=list(MEDIA if index2 % 7 else MEDIA[:2]),
                first=1 if index2 % 11 else 4, until=37 if index2 % 4 else 16,
                consent="Waiting" if index2 % 9 == 0 else "Filed"
            ))
        nodes[code] = dict(layer=layer, claims=claims, links=links)

    for i, _ in enumerate(recordings()):
        split = [6000, 4000]
        if i % 13 == 7:
            split[1] = 4500
        if i % 17 == 12:
            split[1] = 3000
        add(f"WK-{i+1:03}", "Work", i, split, [])
    for i, master in enumerate(masters):
        links = [f"WK-{master['song']+1:03}"]
        # Every sampled master brings its own work and may itself contain a sample.
        if i >= 3 and i % 10 == 5:
            links.append(masters[i-3]["code"])
        if i >= 10 and i % 40 == 15:
            links.append(masters[i-10]["code"])
        add(master["code"], "Master", i, [10000] if i % 3 != 1 else [7000, 3000], links)
    return dict(nodes=nodes, markets=ZONES, media=MEDIA)
