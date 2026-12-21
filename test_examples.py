import unittest
from music.radar import signals
from music.recording import inspect, present_value
from music.statements import reconcile, EARLY, LATE, SOURCES, TRACKS
from research.context import brief, Note


class Examples(unittest.TestCase):
    def test_comeback(self):
        prior = [2000] * 4
        song = dict(age_years=9, independent=False, last_year=2000)
        self.assertFalse(signals(prior + [60000, 2200], **song))
        self.assertEqual(signals(prior + [6000, 6400], **song), ["catalog comeback"])
        self.assertEqual(signals(prior + [6000, None], **song), ["check coverage"])
        song["last_year"] = 5990
        self.assertEqual(signals(prior + [6000, 6400], **song), ["possible seasonal return"])

    def test_late_file(self):
        totals, audit, missing, review = reconcile(EARLY, SOURCES, TRACKS)
        self.assertEqual(missing, {"D"})
        self.assertEqual(sum(totals.values()), 80000)
        self.assertEqual(len(audit), 3)
        totals, audit, missing, review = reconcile(EARLY + LATE, SOURCES, TRACKS)
        self.assertFalse(missing or review)
        self.assertEqual(totals, {"studio": 94000, "piano": 10000})
        self.assertEqual(sum(r[-1] for r in audit), sum(totals.values()))

    def test_conflict(self):
        changed = [("A", 1, "17", 42000), ("B", 2, "88", 1)]
        totals, _, _, problems = reconcile(EARLY + changed, SOURCES, TRACKS)
        self.assertEqual(len(problems), 2)
        self.assertEqual(totals["studio"], 40000)

    def test_recording(self):
        self.assertEqual(inspect("紙風箏", "鋼琴", "Artist A", "A", {"A"}), "review version")
        self.assertEqual(inspect("纸风筝", "", "Artist B", "A", {"A"}), "different credit")
        self.assertEqual(inspect("zhi feng zheng", "", "Artist A", "A", {"A"}),
                         "candidate for statement review")

    def test_no_terminal_value(self):
        self.assertEqual(present_value(5000, .5, 5, 0, 0), 12500)
        self.assertLess(present_value(5000, .5, 5, -.15, .1), 8000)
        self.assertGreater(present_value(5000, .5, 5, 0, .1), 8000)

    def test_revoked_note(self):
        old = Note("draft", "music", 1, "Visible once", True)
        new = Note("draft", "music", 2, "Withheld")
        other = Note("bid", "machinery", 1, "Other topic", True)
        self.assertEqual(brief([new, old, other], "music"), [])
        with self.assertRaises(ValueError):
            brief([old, old], "music")


if __name__ == "__main__":
    unittest.main()
