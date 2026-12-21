"""Two review queues, one set of fictional weekly listening counts."""

from statistics import median


def signals(weeks, *, age_years, independent, last_year=None):
    """Use the first four complete weeks as the baseline and two for confirmation."""
    if len(weeks) != 6 or any(x is None or x < 0 for x in weeks):
        return ["check coverage"]
    usual = median(weeks[:4])
    if usual == 0:
        return ["new activity, no baseline"]
    sustained = min(weeks[-2:])
    if sustained < 2 * usual or sustained - usual < 1000:
        return []
    queue = []
    if independent is True:
        queue.append("artist discovery")
    if age_years >= 3:
        if last_year is None:
            queue.append("check last year's season")
        elif sustained >= 1.5 * last_year:
            queue.append("catalog comeback")
        else:
            queue.append("possible seasonal return")
    return queue


if __name__ == "__main__":
    history = [1900, 2200, 2100, 1750]
    for example, recent, age, indie, prior in [
        ("Debut", [5200, 6100], 0, True, None),
        ("One-off spike", [60000, 2300], 8, False, 2000),
        ("Holiday song", [8000, 8100], 12, False, 7900),
        ("Older release", [8000, 8100], 12, False, 2200),
    ]:
        flags = signals(history + recent, age_years=age, independent=indie, last_year=prior)
        print(example, ", ".join(flags) or "no alert", sep=" → ")
