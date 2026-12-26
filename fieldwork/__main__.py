"""Use python3 -m fieldwork --help for commands."""

import argparse
import json
import sqlite3
from contextlib import closing
from pathlib import Path

from . import ledger, scout, site, study


def main():
    cli = argparse.ArgumentParser(description="Build or inspect the synthetic Fieldwork projects.")
    tasks = cli.add_subparsers(required=True, dest="task")
    discover = tasks.add_parser("scout", help="Print label evidence, rankings and replay by checkpoint")
    discover.add_argument("--seed", type=int, default=41)
    discover.add_argument("--week", type=int, choices=scout.WEEKS, default=36)
    discover.add_argument("--preset", choices=tuple(scout.WEIGHTS), default="Balanced")
    discover.add_argument("--self-released", action="store_true")
    discover.add_argument("--limit", type=int, default=10)
    tasks.add_parser("study", help="Repeat three chronological evaluations across ten seeds")
    build = tasks.add_parser("build", help="Regenerate the standalone portfolio")
    build.add_argument("--check", action="store_true", help="Fail on an out-of-date artifact")
    report = tasks.add_parser("report", help="Print evaluation and reconciliation results as JSON")
    report.add_argument("--seed", type=int, default=41)
    warehouse = tasks.add_parser("warehouse", help="Write a new SQLite database for inspection")
    warehouse.add_argument("file", type=Path)
    warehouse.add_argument("--seed", type=int, default=41)
    args = cli.parse_args()

    if args.task == "scout":
        if args.limit < 1:
            cli.error("Choose a positive shortlist size")
        model = scout.build(args.seed)
        rows = model["frames"][scout.WEEKS.index(args.week)]
        if args.self_released:
            rows = [r for r in rows if r["status"] == "Self-released"]
        ranking = scout.ranked(rows, args.preset)
        picks = [dict(name=model["artists"][r["artist"]]["name"], status=r["status"],
                      score=scout.points(r, scout.WEIGHTS[args.preset]), evidence=r["proof"],
                      percentiles=r["pct"], penalty=r["penalty"]) for r in ranking[:args.limit]]
        print(json.dumps(dict(week=args.week, weights=dict(zip(scout.FACTORS, scout.WEIGHTS[args.preset])),
                              picks=picks, replay=scout.benchmark(rows, args.preset, args.limit)), indent=2))
    elif args.task == "warehouse":
        args.file.touch(exist_ok=False)
        with closing(sqlite3.connect(args.file)) as db:
            ledger.warehouse(db, args.seed)
        print(f"Created {args.file} at the final close. Change replay.cutoff to inspect earlier states.")
    elif args.task == "study":
        print(json.dumps(study.run(), indent=2, allow_nan=False))
    elif args.task == "report":
        print(json.dumps(site.summary(site.dataset(args.seed)), indent=2, allow_nan=False))
    else:
        target = site.ROOT / "index.html"
        content = site.render(site.dataset()).encode("utf-8")
        if args.check:
            if not target.exists() or target.read_bytes() != content:
                cli.error("Run python3 -m fieldwork build to refresh index.html")
            print("Standalone portfolio matches source.")
        else:
            target.write_bytes(content)
            print(f"Built {target.name} ({len(content):,} bytes)")


if __name__ == "__main__":
    main()
