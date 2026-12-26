"""Build a small, explicitly synthetic evidence library from published model outputs."""


def evidence(ledger, resale, signals):
    notes = []

    def add(key, area, weight, text, revision=1, access="public"):
        notes.append(dict(id=key, area=area, weight=weight, text=text,
                          revision=revision, access=access))

    first, review, final = ledger["events"]
    prev = ledger["history"][-1]
    held = sum(f["held"] for f in review["files"])
    add("R01", "ledger", 9, "Close pending. One expected delivery is missing.")
    add("R01", "ledger", 9, f"December closed at ${final['cents']/100:,.2f}, "
        f"{final['cents']/prev - 1:+.1%} against November.", 2)
    add("R02", "ledger", 6, f"At first receipt, {sum(f['state'] == 'Closed' for f in first['files'])} "
        f"files reconciled. Only ${first['cents']/100:,.2f} was payable then.")
    add("R03", "ledger", 5, f"Revision two resolved {held} held lines before publication.")
    add("R04", "ledger", 4, "A source ID only identifies a recording within its service.")
    add("R05", "ledger", 8, "Inspect the signed adjustments before the next close.", access="review")
    add("R06", "ledger", 7, "Retain the first draft for discussion.")
    add("R06", "ledger", 7, "", 2, "withdrawn")
    ev = resale["evaluation"]
    add("M01", "resale", 9, f"The estimator priced {ev['priced']:,} of {ev['tested']:,} "
        "held-out transactions. The rest had too few comparable machines.")
    add("M02", "resale", 8, f"Mean absolute error was ${ev['mae']:,.0f} against "
        f"${ev['baseline_mae']:,.0f} for the paired baseline.")
    add("M03", "resale", 4, f"Intervals covered {ev['coverage']:.1%} of priced outcomes.")
    add("M04", "resale", 7, "A repeat appearance of the target cannot support its own appraisal.")
    add("M05", "resale", 8, "Review transport assumptions for the next auction.", access="review")
    add("M06", "resale", 6, "Reserve for repairs before comparing the ceiling to the ask.")
    t = signals["frozen"]
    grid = signals["thresholds"]
    adj, raw = (signals["results"][mode][grid.index(t)] for mode in ("adjusted", "raw"))
    add("S01", "signals", 9, f"The frozen {t/100:.2f}× rule caught {adj['tp']} sustained "
        f"events and raised {adj['fp']} false alarms.")
    add("S02", "signals", 6, f"Seasonal screening missed {adj['fn']} events, "
        f"compared with {raw['fn']} without it.")
    add("S03", "signals", 6, f"Missing history or labels removed {adj['skipped']} observations from scoring.")
    add("S04", "signals", 4, "Adjacent observations overlap. Treat the replay as descriptive.")
    add("S05", "signals", 8, "Inspect recurrent spikes in the next listening review.", access="review")
    add("S06", "signals", 7, "The last four weeks of each window are reserved for evaluation.")
    return notes
