"""Which posts should I count as leads for a given recording? Fictional examples."""

import re
import unicodedata


def key(value):
    return "".join(c for c in unicodedata.normalize("NFKC", value).casefold() if c.isalnum())


# These title variants were hand-entered for this demonstration.
TITLES = {key(name) for name in (
    "Paper Kite", "纸风筝", "紙風箏", "zhi feng zheng",
)}
VERSIONS = re.compile(r"翻唱|鋼琴|钢琴|吉他|现场|現場|混音|伴奏|\b(?:cover|remix|live|piano|dj)\b", re.I)


def inspect(title, caption, credit, local_id, confirmed_ids):
    if key(title) not in TITLES:
        return "unknown title"
    if VERSIONS.search(caption):
        return "review version"
    if credit and key(credit) != key("Artist A"):
        return "different credit"
    if not credit or not local_id or local_id not in confirmed_ids:
        return "verify credit and recording ID"
    return "candidate for statement review"


def present_value(annual_cash, fraction, years, annual_change, discount):
    """Illustrative year-end payments with no income after the term."""
    if not 0 < fraction <= 1 or years < 1 or discount < 0 or annual_change < -1:
        raise ValueError("Check assumptions")
    return sum(annual_cash * fraction * ((1 + annual_change) / (1 + discount)) ** year
               for year in range(1, years + 1))


if __name__ == "__main__":
    for item in [("纸风筝", "旅行日记", "Artist B", "v2"),
                 ("紙風箏", "鋼琴翻唱", "Artist A", "v1"),
                 ("zhi feng zheng", "summer", "Artist A", None),
                 ("Paper Kite", "summer", "Artist A", "v1")]:
        print(item[0], inspect(*item, {"v1"}), sep=" → ")
    # Separate scenario. Streams and video views are never used as a revenue proxy.
    for growth in [0, -0.15]:
        pv = present_value(5000, 0.5, 5, growth, 0.10)
        print(f"{growth:+.0%} annual change → ${pv:,.0f} before fees and taxes")
