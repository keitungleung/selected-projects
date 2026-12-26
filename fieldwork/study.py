"""Sensitivity to the simulated sample. One complete chronological replay per seed."""

from . import resale, scout, signals

SEEDS = range(41, 51)


def trial(seed):
    sales = resale.build(seed)["evaluation"]
    alerts = signals.build(seed)
    index = alerts["thresholds"].index(alerts["frozen"])
    adjusted, raw = (alerts["results"][mode][index] for mode in ("adjusted", "raw"))
    roster = scout.build(seed)
    snapshots = [scout.benchmark(frame) for frame in roster["frames"]]
    discovery = {method: {key: sum(r[method][key] for r in snapshots)
                          for key in ("hits", "known", "total")}
                 for method in ("model", "size")}
    return {
        "seed": seed,
        "discovery": discovery,
        "priced": sales["priced"],
        "matched_mae": sales["raw_match_mae"],
        "adjusted_mae": sales["mae"],
        "coverage": round(sales["coverage"], 5),
        "threshold": alerts["frozen"] / 100,
        "raw_f1": round(raw["f1"], 5),
        "adjusted_f1": round(adjusted["f1"], 5),
        "fewer_false_alarms": raw["fp"] - adjusted["fp"],
        "extra_misses": adjusted["fn"] - raw["fn"],
    }


def run(seeds=SEEDS):
    return [trial(seed) for seed in seeds]
