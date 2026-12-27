"""Compile an offline, single-file publication from a fixed list of inputs."""

import json
from pathlib import Path

from . import briefs, catalog, fans, identity, ledger, resale, rights, scout, signals

ROOT = Path(__file__).resolve().parents[1]
WEB = ROOT / "web"
MODULES = ("engine", "music", "art", "components", "ledger", "resale", "signals", "compiler",
           "learning", "sessions", "forecast", "shortlist", "shortlist-view", "scout", "fans", "tour", "deal", "identity", "sync",
           "bill", "lineup", "review", "panel", "room-sync", "room", "festival", "app")
STYLES = ("style", "music", "tour", "studio", "shortlist", "sessions", "room", "festival")


def dataset(seed=41):
    payments, prices, alerts = ledger.build(seed), resale.build(seed), signals.build(seed)
    roster, resolution = scout.build(seed), identity.build(seed)
    return dict(reading=json.loads((WEB / "reading.json").read_text(encoding="utf-8")),
                scout=roster, fans=fans.build(roster["artists"], seed), identity=resolution,
                sync=rights.build(resolution["masters"]), seed=seed, catalog=catalog.recordings(), ledger=payments,
                resale=prices, signals=alerts, notes=briefs.evidence(payments, prices, alerts))


def render(data):
    payload = json.dumps(data, ensure_ascii=False, allow_nan=False, separators=(",", ":"))
    template = (WEB / "index.html").read_text(encoding="utf-8")
    source = "\n".join((WEB / f"{name}.js").read_text(encoding="utf-8") for name in MODULES)
    if "</script" in source.lower():
        raise ValueError("Unsafe inline source")
    return (template
            .replace("/* THEME */", "\n".join((WEB / f"{s}.css").read_text(encoding="utf-8") for s in STYLES))
            .replace("/* PROGRAM */", source)
            .replace("/* DATA */", payload.replace("<", "\\u003c")))


def summary(data):
    records = data["ledger"]
    alerts = data["signals"]
    return {
        "seed": data["seed"], "recordings": len(data["catalog"]),
        "warehouse_rows": records["receipts"],
        "december": [{k: e[k] for k in ("cents", "closed")} for e in records["events"]],
        "resale": {k: v for k, v in data["resale"]["evaluation"].items() if k != "series"},
        "threshold": alerts["frozen"] / 100,
        "holdout": {m: scores[alerts["thresholds"].index(alerts["frozen"])]
                    for m, scores in alerts["results"].items()},
        "revisions": len(data["notes"]), "discovery": scout.report(data["scout"]),
        "campaign_assignments": data["fans"]["assigned"], "masters": len(data["identity"]["masters"]),
        "rights_nodes": len(data["sync"]["nodes"])
    }
