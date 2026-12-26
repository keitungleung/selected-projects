"""Use python3 -m fieldwork --help for commands."""

import argparse
import json
import sqlite3
from contextlib import closing
from pathlib import Path

from . import ledger, site, study


def main():
    cli = argparse.ArgumentParser(description="Build or inspect the synthetic Fieldwork projects.")
    tasks = cli.add_subparsers(required=True, dest="task")
    tasks.add_parser("study", help="Repeat both chronological evaluations across ten seeds")
    build = tasks.add_parser("build", help="Regenerate the standalone portfolio")
    build.add_argument("--check", action="store_true", help="Fail on an out-of-date artifact")
    report = tasks.add_parser("report", help="Print evaluation and reconciliation results as JSON")
    report.add_argument("--seed", type=int, default=41)
    warehouse = tasks.add_parser("warehouse", help="Write a new SQLite database for inspection")
    warehouse.add_argument("file", type=Path)
    warehouse.add_argument("--seed", type=int, default=41)
    args = cli.parse_args()

    if args.task == "warehouse":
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
