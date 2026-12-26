"""Deterministic fixtures shared by the payments and listening pipelines."""

ARTISTS = (
    "Velli Orum", "Pale Orrix", "Ona Tessel", "Velin Rift",
    "Sora Quiln", "Oro Mica", "Linno Vale", "Tillo Wren",
    "Opal Silt", "Irid Moth", "Pella Lux", "Nim Ravelle",
)
MODIFIERS = (
    "Apricot", "Cloudless", "Copper", "Ochre", "Partial", "Tidal",
    "Lucid", "Porcelain", "Heliotrope", "Folded", "Vanilla", "Saffron",
)
NOUNS = ("Relay", "Canopy", "Circuit", "Tides", "Cascade", "Folio", "Arcade", "Mirage")
SERVICES = ("Timbryx", "Orrivo", "Loftune", "Zinnel")
ZONES = ("Dune", "Lune", "Reef", "Cove")


def recordings():
    return [
        {
            "id": f"RC-{i + 1:03}",
            "title": f"{modifier} {noun}",
            "artist": ARTISTS[(i * 7 + i // len(ARTISTS)) % len(ARTISTS)],
            "shares": [5500 + i % 5 * 250, 2500, 2000 - i % 5 * 250],
        }
        for i, (modifier, noun) in enumerate((m, n) for m in MODIFIERS for n in NOUNS)
    ]
