import json
import unittest
from collections import Counter
from copy import deepcopy

from fieldwork import fans, identity, intake, rights, scout, site


class IntakeTests(unittest.TestCase):
    def test_namespace_deduplication_and_homonyms(self):
        leads = [("Feed A", "5", "Soft Tessel", 1), ("Feed B", "5", "Soft Tessel", 1),
                 ("Feed A", "6", "Soft Tessel", 2), ("Feed B", "6", "Late arrival", 4)]
        result = intake.resolve(leads + leads[:1], {("Feed A", "5"): 0, ("Feed B", "5"): 1}, 3)
        self.assertEqual(result["received"], 4)
        self.assertEqual(result["duplicates"], 1)
        self.assertEqual(set(result["arrivals"]), {0, 1})
        self.assertEqual(len(result["unresolved"]), 1)

    def test_cohort_stays_visible_as_more_leads_arrive(self):
        panel = scout.simulate(41)
        feed = intake.build(panel, 41, scout.WEEKS)
        for week, stats in zip(scout.WEEKS, feed["history"]):
            mapped = [sum(w <= week for _, _, w in a["leads"]) for a in panel]
            self.assertGreaterEqual(min(mapped), 1)
            self.assertEqual(sum(mapped)+stats["duplicates"]+len(stats["unresolved"]), stats["received"])


class AffiliationTests(unittest.TestCase):
    def test_recording_outweighs_a_self_declaration_only_when_known(self):
        events = scout.contracts(5)
        self.assertEqual(scout.screen(events, 25)[0], "Self-released")
        status, proof = scout.screen(events, 26)
        self.assertEqual(status, "Major label")
        self.assertEqual(len(proof[-1]["path"]), 3)
        self.assertIn(proof[-1]["path"][-1], scout.GROUPS)

    def test_contract_gap_is_unknown_and_future_filing_stays_invisible(self):
        events = scout.contracts(15)
        self.assertEqual(scout.screen(events, 20)[0], "Major label")
        for week in (21, 22):
            status, proof = scout.screen(events, week)
            self.assertEqual(status, "Verify")
            self.assertEqual(len(proof), 1)
            self.assertFalse(proof[0]["active"])
        self.assertEqual(scout.screen(events, 23)[0], "Self-released")

    def test_distribution_and_publishing_do_not_prove_a_recording_deal(self):
        self.assertEqual(scout.screen(scout.contracts(4), 36)[0], "Verify")
        self.assertEqual(scout.screen(scout.contracts(9), 36)[0], "Indie label")
        self.assertEqual(scout.screen(scout.contracts(11), 36)[0], "Self-released")
        self.assertEqual(scout.screen([], 36)[0], "Verify")
        self.assertEqual(scout.screen(scout.contracts(0)+scout.contracts(2), 36)[0], "Verify")

    def test_acquisition_uses_effective_and_observation_dates(self):
        events = scout.contracts(6)
        self.assertEqual(scout.screen(events, 22)[0], "Indie label")
        self.assertEqual(scout.screen(events, 26)[0], "Verify")
        self.assertEqual(scout.screen(events, 27)[0], "Major label")

    def test_ownership_cycle_and_ambiguous_parent_fail_closed(self):
        parent = [("A", "B", 1, 15, 1)]
        self.assertIsNone(scout.ownership("A", 3, parent + [("B", "A", 1, 15, 1)])[1])
        self.assertIsNone(scout.ownership("A", 3, parent + [("A", "C", 1, 15, 1)])[1])


class ScoutTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.model = scout.build()
        cls.frame = cls.model["frames"][-1]

    def test_published_pool_and_genre_ranks(self):
        self.assertEqual(Counter(r["status"] for r in self.frame),
                         {"Self-released":80, "Indie label":40, "Major label":60, "Verify":60})
        self.assertEqual(len({a["name"] for a in self.model["artists"]}), 240)
        self.assertTrue(all(sum(a["markets"]) == 100 for a in self.model["artists"]))
        for r in self.frame:
            if r["pct"]:
                self.assertTrue(all(0 <= x <= 100 for x in r["pct"]))
        self.assertEqual(len(scout.ranked(self.frame)), 116)
        self.assertEqual(scout.report(self.model)["top"][0]["score"], 79)

    def test_missing_week_abstains_instead_of_setting_zero(self):
        artist = deepcopy(self.model["artists"][15])
        artist["weekly"][29] = None
        self.assertEqual(scout.features(artist, 36), (None, 0))
        self.assertIsNone(scout.points({"pct":None}, scout.WEIGHTS["Balanced"]))

    def test_outcome_poisoning_does_not_change_features_rank_or_status(self):
        panel = deepcopy(self.model["artists"])
        for a in panel:
            a["weekly"][36:] = [10**8]*8
        changed = scout.snapshot(panel, 36)
        self.assertNotEqual([r["hit"] for r in changed], [r["hit"] for r in self.frame])
        for old, new in zip(self.frame, changed):
            self.assertEqual({**old, "hit":None}, {**new, "hit":None})

    def test_presets_and_missing_denominators(self):
        for preset in scout.WEIGHTS:
            self.assertTrue(all(r["status"] in scout.ELIGIBLE for r in scout.ranked(self.frame, preset)))
        with self.assertRaises(ValueError):
            scout.points(scout.ranked(self.frame)[0], [0]*6)
        self.assertEqual(scout.benchmark(self.model["frames"][1])["model"]["known"], 9)
        self.assertEqual(scout.benchmark(self.frame)["model"]["hits"], 9)
        study = json.loads((site.ROOT / "docs/study.json").read_text())[0]["discovery"]
        self.assertEqual(study["model"], {"hits":22, "known":39, "total":40})

    def test_deductions_and_bounded_score(self):
        artist = deepcopy(self.model["artists"][15])
        artist["suspect"] = 62
        artist["weekly"][24] = 9000000
        self.assertEqual(scout.features(artist, 36)[1], 30)
        self.assertEqual(scout.points({"pct":[2]*6, "penalty":30}, [1]*6), 0)


class ListenerTests(unittest.TestCase):
    def test_adjustment_recovers_a_known_effect_under_selection(self):
        # Higher-retention audience is three times more likely to enter the control group.
        blocks = [[0, 0, 300, 270, 240, 180, 100, 95, 80, 70],
                  [0, 1, 100, 50, 30, 10, 300, 240, 120, 60]]
        self.assertLess(130/400-190/400, 0)
        self.assertAlmostEqual(fans.estimate(blocks)["lift"], .1)
        self.assertAlmostEqual(fans.estimate(blocks[::-1])["lift"], .1)

    def test_nested_assignments_and_missing_arms(self):
        panel = fans.experiments(scout.simulate(41)[15], 15, 41)
        for block in panel:
            for i in (2, 6):
                values = block[i:i+4]
                self.assertEqual(values, sorted(values, reverse=True))
        with self.assertRaises(ValueError):
            fans.estimate([[0, 0, 0, 0, 0, 0, 80, 40, 20, 10]])
        result = fans.estimate(panel)
        self.assertLess(result["low"], result["lift"])
        self.assertGreater(result["high"], result["lift"])


class MetadataTests(unittest.TestCase):
    def test_normalization_and_version_conflict(self):
        self.assertEqual(identity.key("Ａpricót / Relay"), identity.key("Apricot Relay"))
        a, b = identity.masters()[:2]
        conflicts = identity.compare(a, b)["blockers"]
        self.assertIn("Different version", conflicts)
        self.assertIn("ID mismatch", conflicts)

    def test_no_candidates_and_ambiguous_versions(self):
        items = identity.masters()
        self.assertEqual(identity.classify([]), "No match")
        query = {**items[0], "code":"", "version":"", "seconds":None}
        ranking = identity.candidates(query, items, identity.index(items))
        self.assertEqual(identity.classify(ranking, 55, 8), "Review")
        self.assertEqual(identity.classify(ranking, 55, 0), "Linked")

    def test_truth_is_separate_and_rights_paths_are_resolvable(self):
        batch = identity.build()
        catalog = rights.build(batch["masters"])["nodes"]
        for row in batch["rows"]:
            self.assertNotIn("truth", row["feed"])
            if row["default"] == "Linked":
                self.assertEqual(row["truth"], row["options"][0]["code"])
        self.assertTrue(all(master["code"] in catalog for master in batch["masters"]))
        self.assertTrue(all(t in catalog for n in catalog.values() for t in n["links"]))
