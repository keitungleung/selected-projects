"""Checks for the auction desk, including cutoffs and independent support."""

import json
import math
import unittest
from collections import defaultdict
from dataclasses import replace
from statistics import median

from fieldwork import resale as r


class AuctionTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.sales = r.simulate(41)
        cls.training = [s for s in cls.sales if s.month <= r.FIT_END]
        cls.lot = r.Lot("D01", "target", 49, "Lift B43", 2022, 3450)

    def test_panel_is_reproducible_and_repeat_meters_advance(self):
        self.assertEqual(self.sales, r.simulate(41))
        self.assertGreater(len(self.sales), 4000)
        self.assertEqual(len({s.id for s in self.sales}), len(self.sales))
        history = defaultdict(list)
        for sale in self.sales:
            history[sale.machine].append(sale)
        self.assertLess(len(history), len(self.sales))
        for records in history.values():
            for older, newer in zip(records, records[1:]):
                self.assertLess(older.month, newer.month)
                self.assertLess(older.hours, newer.hours)
                self.assertEqual((older.year, older.model), (newer.year, newer.model))

    def test_pairing_removes_model_and_month_effects(self):
        observations = []
        for month, model, level in [(2, "A", 100000), (2, "B", 50000), (9, "A", 80000)]:
            for year, hours in [(2018, 2000), (2019, 2000), (2020, 2000), (2020, 3000)]:
                age = 2022 - year + (month - 1) / 12
                amount = round(level * math.exp(-0.07 * age - 0.025 * hours / 1000))
                observations.append(r.Sale("s", "m", month, model, year, hours, 1, amount))
        wear = r.fit_wear(observations)
        self.assertAlmostEqual(wear.age, -0.07, places=4)
        self.assertAlmostEqual(wear.hours, -0.025, places=4)
        with self.assertRaises(ValueError):
            r.fit_wear(observations[:2])

    def test_current_and_future_prices_cannot_leak_into_quote(self):
        lot = replace(self.lot, month=38)
        past = [s for s in self.sales if s.month < lot.month]
        poisoned = [s if s.month < lot.month else replace(s, amount=10**9)
                    for s in reversed(self.sales)]
        expected = r.Desk(past, lot.month).quote(lot)
        self.assertIsNotNone(expected["estimate"])
        self.assertEqual(expected, r.Desk(poisoned, lot.month).quote(lot))
        self.assertTrue(all(26 <= m["month"] < 38 for m in expected["matches"]))
        with self.assertRaises(ValueError):
            r.Desk(past, 38).quote(self.lot)

    def test_replay_does_not_learn_from_held_out_labels(self):
        changed = [replace(s, amount=s.amount * 3) if s.month >= 37 else s
                   for s in self.sales]
        original = r.replay(self.sales, 37, 37)
        poisoned = r.replay(changed, 37, 37)
        self.assertTrue(original)
        self.assertEqual(poisoned, [replace(p, actual=p.actual * 3) for p in original])
        self.assertEqual(r.calibrate(r.replay(changed, 25, 36)),
                         r.calibrate(r.replay(self.sales, 25, 36)))

    def _peers(self, count, month=48):
        return [r.Sale(f"s{i}", f"m{i}", month, self.lot.model, 2022, 3450, 1, 44000)
                for i in range(count)]

    def test_refusal_counts_distinct_machines_only(self):
        peers = self._peers(5)
        extra = [
            replace(peers[0], id="own", machine=self.lot.machine),
            replace(peers[1], id="old", machine="older", month=36),
            replace(peers[2], id="recent", day=3, hours=6000),
        ]
        q = r.Desk(self.training + peers + extra, 49).quote(self.lot)
        self.assertIsNone(q["estimate"])
        self.assertIsNone(q["baseline"])
        self.assertEqual(len(q["matches"]), 4)
        self.assertEqual(q["excluded"]["Same machine"], 1)
        self.assertEqual(q["excluded"]["Superseded sale"], 1)
        self.assertEqual(q["excluded"]["Hours gap"], 1)
        self.assertEqual(q["excluded"]["Outside 12 months"], len(self.training) + 1)
        self.assertEqual(r.interval(q["estimate"], 1.2), (None, None))

    def test_median_resists_one_extreme_price_at_minimum_support(self):
        peers = self._peers(5)
        original = r.Desk(self.training + peers, 49).quote(self.lot)
        peers[-1] = replace(peers[-1], amount=10**8)
        q = r.Desk(self.training + peers, 49).quote(self.lot)
        self.assertIsNotNone(q["estimate"])
        self.assertEqual(q["estimate"], original["estimate"])
        self.assertLess(q["estimate"], 44000)  # target is one month older
        self.assertEqual(q["baseline"], 44000)

    def test_last_observed_market_adjusts_older_matches(self):
        history = self.training + self._peers(5, 47)
        index_sale = replace(history[-1], month=48, id="idx", machine="other", hours=6000)
        normal = r.Desk(history + [index_sale], 49).quote(self.lot)
        high = r.Desk(history + [replace(index_sale, amount=88000)], 49).quote(self.lot)
        self.assertAlmostEqual(high["estimate"], normal["estimate"] * 2, delta=1)
        missing = r.Desk(history, 49).quote(self.lot)
        self.assertIsNone(missing["estimate"])
        self.assertEqual(missing["excluded"]["Missing market"], 5)

    def test_interval_order_statistic_and_outward_rounding(self):
        # Nine errors select rank ceil(10 * 0.8) = 8.
        sample = [r.Prediction(25, n, 100, 100, 100) for n in range(109, 100, -1)]
        factor = r.calibrate(sample)
        self.assertAlmostEqual(factor, 1.08)
        self.assertEqual(r.interval(91, factor), (84, 99))
        with self.assertRaises(ValueError):
            r.calibrate([])

    def test_export_reconciles_cases_and_paired_metrics(self):
        data = r.build()
        self.assertLess(len(json.dumps(data, allow_nan=False)), 100_000)
        self.assertTrue(data["cases"][0]["low"] > data["cases"][0]["ask"])
        self.assertIsNone(data["cases"][-1]["estimate"])
        for case in data["cases"]:
            self.assertEqual(sum(case["excluded"].values()) + len(case["matches"]),
                             data["sales"])
            self.assertLessEqual(len(case["matches"]), r.MAX_MATCHES)
            if case["estimate"] is not None:
                self.assertEqual(case["estimate"],
                                 round(median(m["adjusted"] for m in case["matches"])))
        ev = data["evaluation"]
        self.assertEqual(ev["tested"], ev["priced"] + ev["refused"])
        self.assertGreater(ev["refused"], 0)
        self.assertEqual(ev["pricing_rate"], ev["priced"] / ev["tested"])
        self.assertEqual(ev["coverage"], ev["covered"] / ev["priced"])
        self.assertEqual([m["month"] for m in ev["series"]], list(range(37, 49)))
        self.assertEqual(sum(m["priced"] for m in ev["series"]), ev["priced"])
        for key in ("mae", "baseline_mae", "raw_match_mae"):
            weighted = sum(m["priced"] * m[key] for m in ev["series"]) / ev["priced"]
            self.assertAlmostEqual(ev[key], weighted, delta=0.01)


if __name__ == "__main__":
    unittest.main()
