import random
import sqlite3
import unittest

from fieldwork import ledger
from fieldwork.catalog import SERVICES, recordings


class CloseTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.db = sqlite3.connect(":memory:")
        ledger.warehouse(cls.db)

    @classmethod
    def tearDownClass(cls):
        cls.db.close()

    def setUp(self):
        self.db.execute("SAVEPOINT fixture")

    def tearDown(self):
        self.db.execute("ROLLBACK TO fixture")
        self.db.execute("RELEASE fixture")

    def test_publication_requires_a_complete_clean_manifest(self):
        events = [ledger.snapshot(self.db, cutoff) for cutoff in (1, 2, 3)]
        self.assertEqual([e["closed"] for e in events], [False, False, True])
        self.assertEqual([e["cents"] for e in events], [1373370, 1868160, 1874177])
        self.assertEqual(len(events[0]["rows"]), 3 * 384)
        self.assertEqual(len(events[2]["rows"]), 4 * 384)
        self.assertEqual(sum(f["retries"] for f in events[0]["files"]), 384)

    def test_replays_are_reversible_and_dont_publish_future_corrections(self):
        early = ledger.snapshot(self.db, 1)
        final = ledger.snapshot(self.db, 3)
        self.assertEqual(early, ledger.snapshot(self.db, 1))
        self.assertEqual(final, ledger.snapshot(self.db, 3))
        self.assertEqual([f["revision"] for f in final["files"] if f["service"] == SERVICES[-1]], [2])

    def test_conflicts_and_unknown_ids_have_no_payable_amount(self):
        stage = ledger.snapshot(self.db, 2)
        self.assertCountEqual([r[-1] for r in stage["rows"] if r[-1]], ["Unknown ID", "Conflicting rows"])
        self.assertEqual(len(stage["held"]), 3)
        for row in stage["rows"]:
            if row[-1]:
                self.assertIsNone(row[6])
                self.assertIsNone(row[5])

    def test_local_id_is_namespaced(self):
        ids = self.db.execute("SELECT recording FROM mapping WHERE local_id='T101'")
        self.assertEqual(len(set(r[0] for r in ids)), len(SERVICES))

    def test_new_revision_never_resurrects_a_missing_line(self):
        ledger.deliver(self.db, 12, SERVICES[0], 2, 3, [(1, "T100", "Cove", 117)])
        event = ledger.snapshot(self.db, 3)
        self.assertFalse(event["closed"])
        source = next(f for f in event["files"] if f["service"] == SERVICES[0])
        self.assertEqual((source["seen"], source["state"], source["cents"]), (1, "Review", 117))

    def test_unexpected_line_cannot_substitute_for_omission(self):
        rows = [(n, "T101", "Cove", 42) for n in range(2, 386)]
        ledger.deliver(self.db, 12, SERVICES[1], 2, 3, rows)
        event = ledger.snapshot(self.db, 3)
        self.assertFalse(event["closed"])
        self.assertEqual(event["rows"][0][-1], "Unexpected line")

    def test_signed_cents_and_unrecognized_sources(self):
        with self.assertRaises(sqlite3.IntegrityError):
            ledger.deliver(self.db, 12, "Unlisted", 1, 1, [])
        with self.assertRaises(sqlite3.IntegrityError):
            ledger.deliver(self.db, 12, SERVICES[0], 1, 1, [(1, "T100", "Dune", 0.1)])

    def test_final_cash_ties_to_every_allocation(self):
        close = ledger.snapshot(self.db, 3)
        items = recordings()
        payouts = [ledger.split(r[6], items[r[5]]["shares"]) for r in close["rows"]]
        self.assertEqual(sum(map(sum, payouts)), close["cents"])


class SettlementTests(unittest.TestCase):
    def test_invalid_basis(self):
        for args in [(100, [10001]), (12.1, [10000]), (1, [-5, 10005]), (0, [1.0, 9999])]:
            with self.assertRaises(ValueError):
                ledger.split(*args)

    def test_conservation_ordered_ties_and_reversal(self):
        self.assertEqual(ledger.split(1, [5000, 5000]), [1, 0])
        rng = random.Random(8)
        for _ in range(1000):
            cents = rng.randint(0, 1_000_000)
            a, b = sorted([rng.randrange(10001), rng.randrange(10001)])
            shares = [a, b - a, 10000 - b]
            parts = ledger.split(cents, shares)
            self.assertEqual(sum(parts), cents)
            self.assertEqual(ledger.split(-cents, shares), [-x for x in parts])
            for part, share in zip(parts, shares):
                self.assertLess(abs(part - cents * share / 10000), 1)
