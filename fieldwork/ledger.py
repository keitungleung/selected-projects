"""An append-only statement warehouse and as-of publication gate."""

import random
import sqlite3
from pathlib import Path

from .catalog import SERVICES, ZONES, recordings

SQL = Path(__file__).with_name("sql")
PERIOD = 12


def split(cents: int, shares: list[int]) -> list[int]:
    """Allocate in basis points by largest remainder. Reverse credits symmetrically."""
    if type(cents) is not int or any(type(s) is not int or s < 0 for s in shares) or sum(shares) != 10000:
        raise ValueError("Expected integer cents and 10,000 basis points")
    parts, remainders = zip(*(divmod(abs(cents) * s, 10000) for s in shares))
    order = sorted(range(len(shares)), key=lambda i: -remainders[i])
    extra = set(order[:abs(cents) - sum(parts)])
    return [(part + int(i in extra)) * (-1 if cents < 0 else 1) for i, part in enumerate(parts)]


def warehouse(db: sqlite3.Connection, seed=41):
    """Populate an empty database. Refuse to replace existing relations."""
    rng = random.Random(seed)
    items = recordings()
    db.row_factory = sqlite3.Row
    db.executescript((SQL / "schema.sql").read_text())
    db.executescript((SQL / "reconcile.sql").read_text())
    with db:
        db.executemany("INSERT INTO recording VALUES (?,?,?,?,?,?,?)", (
            (i, r["id"], r["title"], r["artist"], *r["shares"]) for i, r in enumerate(items)
        ))
        for s, name in enumerate(SERVICES):
            ids = [f"T{(i + 13*s) % len(items) + 100}" for i in range(len(items))]
            db.executemany("INSERT INTO mapping VALUES (?,?,?)", (
                (name, local, i) for i, local in enumerate(ids)
            ))
            for period in range(1, PERIOD + 1):
                rows = []
                for i, local in enumerate(ids):
                    for j, zone in enumerate(ZONES):
                        # An independent receipts process. Plays never price a payment.
                        scale = (1 + period * .018) * (1 + s / 10) * (1 - j / 8)
                        value = round(rng.randint(70, 4900) * scale / (1 + i / 30))
                        if rng.random() < .024:
                            value = -value
                        rows.append((len(rows) + 1, local, zone, value))
                db.execute("INSERT INTO manifest VALUES (?,?,?)", (period, name, len(rows)))
                if period < PERIOD:
                    deliver(db, period, name, 1, 0, rows)
                elif s == len(SERVICES) - 1:
                    damaged = rows.copy()
                    line, _, zone, amount = damaged[10]
                    damaged[10] = (line, "T999", zone, amount)
                    damaged.append((*rows[24][:3], rows[24][3] + 400))
                    deliver(db, period, name, 1, 2, damaged)
                    deliver(db, period, name, 2, 3, rows)
                    deliver(db, period, name, 1, 3, damaged)  # stale retry arrives last
                else:
                    deliver(db, period, name, 1, 1, rows)
                    if s == 0:
                        deliver(db, period, name, 1, 1, rows)


def deliver(db, period, name, revision, arrival, rows):
    file_id = db.execute(
        "INSERT INTO delivery(period,service,revision,arrival) VALUES(?,?,?,?)",
        (period, name, revision, arrival)
    ).lastrowid
    db.executemany("INSERT INTO receipt VALUES (?,?,?,?,?)", ((file_id, *row) for row in rows))


def snapshot(db, cutoff):
    db.execute("UPDATE replay SET cutoff = ?", (cutoff,))
    files = [dict(row) for row in db.execute(
        "SELECT * FROM close_status WHERE period = ? ORDER BY service", (PERIOD,)
    )]
    payable = sum(f["cents"] for f in files)
    ready = bool(files) and all(f["state"] == "Closed" for f in files)
    fields = "service,line,revision,local_id,zone,recording,payable,copies,reason"
    rows = list(map(list, db.execute(
        f"SELECT {fields} FROM ledger WHERE period = ? ORDER BY reason IS NULL, service, line", (PERIOD,)
    )))
    conflicts = [list(row) for row in db.execute(
        """SELECT service, line, local_id, zone, cents FROM variants WHERE period = ?
        AND (service, line) IN (SELECT service, line FROM ledger WHERE period = ? AND reason IS NOT NULL)
        ORDER BY service, line, local_id, zone, cents""", (PERIOD, PERIOD)
    )]
    return dict(files=files, cents=payable, closed=ready, fields=fields.split(","),
                rows=rows, held=conflicts)


def build(seed=41):
    db = sqlite3.connect(":memory:")
    try:
        warehouse(db, seed)
        history = [r[0] for r in db.execute(
            """SELECT sum(cents) FROM close_status WHERE period < ? GROUP BY period
               HAVING min(state = 'Closed') = 1 ORDER BY period""", (PERIOD,)
        )]
        events = [snapshot(db, stage) for stage in (1, 2, 3)]
        for event in events:
            if sum(r[6] or 0 for r in event["rows"]) != event["cents"]:
                raise ArithmeticError("Detail and source totals disagree")
        return {"history": history, "events": events,
                "receipts": db.execute("SELECT count(*) FROM receipt").fetchone()[0]}
    finally:
        db.close()
