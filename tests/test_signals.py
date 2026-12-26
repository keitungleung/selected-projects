import unittest

from fieldwork import signals as s


class ReplayTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.replay = s.build()

    def test_seasonality_changes_only_the_adjusted_score(self):
        values = [100] * 60 + [300, 340]
        self.assertEqual(s.score(values)["adjusted"], 300)
        values[8:10] = [300, 300]
        self.assertEqual(s.score(values)["adjusted"], 100)
        self.assertEqual(s.score(values)["raw"], 300)

    def test_one_week_is_not_confirmation(self):
        self.assertEqual(s.score([100] * 60 + [1000, 101])["adjusted"], 101)

    def test_incomplete_histories_and_zero_baseline(self):
        self.assertIsNone(s.score([100] * 53))
        self.assertIsNone(s.score([100] * 60 + [None, 400]))
        self.assertIsNone(s.score([0] * 60 + [500, 400]))
        self.assertIsNone(s.observe([100] * 61, 60)["label"])
        self.assertIsNone(s.observe([100] * 60 + [100, 200, None, 200], 60)["label"])

    def test_future_changes_outcome_but_never_the_alert(self):
        values = [100] * 60 + [240, 210]
        success = s.observe(values + [180, 200, 100, 160], 62)
        failure = s.observe(values + [180, 200, 100, 159], 62)
        self.assertTrue(success.pop("label"))
        self.assertFalse(failure.pop("label"))
        self.assertEqual(success, failure)
        self.assertLess(max(s.TRAIN) + 4, min(s.HOLDOUT))

    def test_confusion_matrix_preserves_denominators(self):
        for mode, grid in self.replay["results"].items():
            total = len(s.HOLDOUT) * len(self.replay["counts"])
            prev = total
            for result in grid:
                self.assertEqual(sum(result[k] for k in ("tp", "fp", "fn", "tn", "skipped")), total)
                alerts = result["tp"] + result["fp"]
                self.assertLessEqual(alerts, prev, mode)
                prev = alerts
        self.assertIsNone(s.evaluate([[None]], "raw", 120)["precision"])

    def test_frozen_setting_reproduces_the_tradeoff(self):
        self.assertEqual(self.replay["frozen"], 170)
        i = s.THRESHOLDS.index(170)
        raw, adjusted = (self.replay["results"][name][i] for name in ("raw", "adjusted"))
        self.assertEqual((raw["fp"], adjusted["fp"]), (135, 66))
        self.assertEqual((raw["tp"], adjusted["tp"]), (101, 85))
        self.assertEqual(raw["skipped"], adjusted["skipped"])

    def test_alternate_seed_changes_values_not_shape(self):
        series = s.simulate(2)
        self.assertNotEqual(self.replay["counts"], series)
        self.assertTrue(all(len(row) == s.WEEKS for row in series))
