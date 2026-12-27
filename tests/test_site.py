import json
import re
import sqlite3
import subprocess
import sys
import tempfile
import unittest
from urllib.parse import urlsplit
from contextlib import closing
from html.parser import HTMLParser
from pathlib import Path

from fieldwork import site


class OfflinePage(HTMLParser):
    def __init__(self):
        super().__init__()
        self.references = []
        self.policies = []

    def handle_starttag(self, tag, attrs):
        fields = dict(attrs)
        if tag == "meta" and fields.get("http-equiv") == "Content-Security-Policy":
            self.policies.append(fields["content"])
        for key in ("src", "href", "action", "poster", "srcset"):
            if key in fields and not fields[key].startswith(("#", "data:")):
                self.references.append(fields[key])


class PublicationTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.html = (site.ROOT / "index.html").read_text()
        match = re.search(r'id="dataset">([^<]+)</script>', cls.html)
        cls.data = json.loads(match[1])

    def test_offline_by_default_only_live_rooms_may_connect(self):
        page = OfflinePage()
        page.feed(self.html)
        self.assertEqual(page.references, [])
        self.assertEqual(len(page.policies), 1)
        gateway = "fieldwork-scout-rooms.pages.dev/v1"
        policy = [p.strip() for p in page.policies[0].split(";") if p.strip().startswith("connect-src")]
        self.assertEqual(policy, [f"connect-src https://{gateway} wss://{gateway}"])
        for directive in ("default-src 'none'", "form-action 'none'"):
            self.assertIn(directive, page.policies[0])
        # Only the room transport and policy may mention the API.
        directory = json.loads((site.WEB / "reading.json").read_text())
        self.assertEqual(self.data["reading"], directory)
        self.assertEqual(len(directory), 12)
        permitted = {"musicbrainz.org", "artists.spotify.com", "support.spotify.com",
                     "scikit-learn.org", "www.statsmodels.org", "developers.google.com",
                     "numpy.org", "isrc.ifpi.org", "docs.python.org", "www.iswc.org",
                     "www.sqlite.org", "otexts.com"}
        urls = []
        for links in directory.values():
            self.assertTrue(links)
            for label, url in links:
                parts = urlsplit(url)
                self.assertTrue(label.strip())
                self.assertEqual(parts.scheme, "https")
                self.assertIn(parts.netloc, permitted)
                self.assertFalse(parts.query or parts.fragment)
                urls.append(url)
        network = (site.WEB / "room-sync.js").read_text()
        self.assertIn(network, self.html)
        self.assertEqual(self.html.count(gateway), 3)
        without_rooms = self.html.replace(network, "").replace(policy[0], "")
        addresses = re.findall(r'https?://(?!www\.w3\.org/2000/svg)[^"\s<>]+', without_rooms, re.I)
        self.assertCountEqual(addresses, urls)
        self.assertNotRegex(without_rooms, r"\b(fetch|XMLHttpRequest|WebSocket|sendBeacon|indexedDB)\b")
        sessions = (site.WEB / "sessions.js").read_text()
        self.assertIn(sessions, self.html)
        self.assertNotRegex(self.html.replace(sessions, ""), r"\blocalStorage\b")
        self.assertLess(len(self.html.encode()), 1_700_000)

    def test_data_cannot_end_the_script_tag(self):
        sample = {"example": "</script><img src='remote'>"}
        html = site.render(sample)
        self.assertNotIn(sample["example"], html)
        self.assertEqual(json.loads(re.search(r'id="dataset">([^<]+)</script>', html)[1]), sample)

    def test_recording_identity_is_shared_across_labs(self):
        catalog = self.data["catalog"]
        self.assertEqual(len(set(r["id"] for r in catalog)), len(catalog))
        self.assertEqual(len(set(r["title"] for r in catalog)), len(catalog))
        self.assertEqual(len(self.data["signals"]["counts"]), len(catalog))
        last = self.data["ledger"]["events"][-1]
        ids = {r[last["fields"].index("recording")] for r in last["rows"]}
        self.assertEqual(ids, set(range(len(catalog))))

    def test_evidence_uses_compiled_results(self):
        data = self.data
        from fieldwork.briefs import evidence
        self.assertEqual(data["notes"], evidence(data["ledger"], data["resale"], data["signals"]))
        study = json.loads((site.ROOT / "docs/study.json").read_text())
        self.assertEqual([r["seed"] for r in study], list(range(41, 51)))
        report = site.summary(data)
        self.assertEqual(report["resale"]["mae"], study[0]["adjusted_mae"])
        self.assertEqual(report["threshold"], study[0]["threshold"])

    def test_warehouse_export_never_overwrites_a_file(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "sample.db"
            command = [sys.executable, "-B", "-m", "fieldwork", "warehouse", str(path)]
            subprocess.run(command, check=True, cwd=site.ROOT, capture_output=True)
            with closing(sqlite3.connect(path)) as db:
                self.assertEqual(db.execute("PRAGMA integrity_check").fetchone()[0], "ok")
                self.assertEqual(db.execute("SELECT count(*) FROM receipt").fetchone()[0], 19586)
            before = path.read_bytes()
            again = subprocess.run(command, cwd=site.ROOT, capture_output=True)
            self.assertNotEqual(again.returncode, 0)
            self.assertEqual(before, path.read_bytes())
