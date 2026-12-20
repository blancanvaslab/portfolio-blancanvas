import importlib.util
import os
from pathlib import Path
import unittest
from unittest.mock import patch

spec = importlib.util.spec_from_file_location(
    "usi_monitor", Path(__file__).resolve().parents[1] / "tools/usi-monitor.py")
monitor = importlib.util.module_from_spec(spec)
spec.loader.exec_module(monitor)


class MonitorTests(unittest.TestCase):
    def test_bing_unset_values_are_unknown(self):
        result = monitor.bing_evidence({
            "Url": "https://www.blancanvas.id/example", "IsPage": True,
            "HttpStatus": 0, "DiscoveryDate": "/Date(-62135596800000)/",
            "LastCrawledDate": "/Date(-62135596800000)/"})
        self.assertIsNone(result["http_status"])
        self.assertIsNone(result["last_crawl_ms"])
        self.assertEqual(result["evidence"], "unknown")
        self.assertEqual(result["index_verdict"], "unknown")

    def test_bing_crawl_is_not_index_verdict(self):
        result = monitor.bing_evidence({"Url": "https://www.blancanvas.id/",
            "HttpStatus": 200, "DiscoveryDate": "/Date(1797753600000)/",
            "LastCrawledDate": "/Date(1797762338000+0700)/"})
        self.assertEqual(result["evidence"], "crawl_observed")
        self.assertEqual(result["http_status"], 200)
        self.assertEqual(result["index_verdict"], "unknown")

    def test_bing_400_retried_once(self):
        record = {"d": {"Url": monitor.SITE, "HttpStatus": 0}}
        with patch.object(monitor, "request", side_effect=[RuntimeError("HTTP 400"), record]), \
             patch.object(monitor.time, "sleep"):
            evidence, recovered = monitor.bing_lookup(monitor.SITE, {"api_key": "test"})
        self.assertTrue(recovered)
        self.assertEqual(evidence["evidence"], "unknown")

    def test_new_updated_removed_and_baseline(self):
        old = {"a": "1", "b": "1", "c": "1"}
        current = {"a": "2", "b": "1", "d": "1"}
        changes = monitor.detect_changes(old, current, ["a", "b", "d"], lambda _: "HTTP 404")
        self.assertEqual(changes["new"], ["d"])
        self.assertEqual(changes["updated"], ["a"])
        self.assertEqual(changes["removed_from_sitemap"], {"c": "HTTP 404"})
        self.assertTrue(monitor.detect_changes({}, current, current, str)["baseline"])

    def test_project_fingerprint_ignores_shared_markup(self):
        def page(title, footer):
            return (f'<title>{title}</title><div id="catalog"><h1>{title}</h1>'
                    f'<p>Details</p></div><footer>{footer}</footer>').encode()
        url = monitor.SITE + "feed-works/example"
        self.assertEqual(monitor.fingerprint(page("A", "x"), url),
                         monitor.fingerprint(page("A", "y"), url))
        self.assertNotEqual(monitor.fingerprint(page("A", "x"), url),
                            monitor.fingerprint(page("B", "x"), url))

    def test_cloud_credentials_never_fall_back_to_keychain(self):
        with patch.dict(os.environ, {"USI_CLOUD": "1"}, clear=True), \
             patch.object(monitor.subprocess, "run") as run:
            with self.assertRaisesRegex(RuntimeError, "cloud credential missing"):
                monitor.key_read("google")
            run.assert_not_called()

    def test_indexnow_only_notifies_changed_or_confirmed_removed_urls(self):
        key = "a" * 32
        changes = {"new": [monitor.SITE + "feed-works/new"], "updated": [],
                   "removed_from_sitemap": {
                       monitor.SITE + "old": "HTTP 404",
                       monitor.SITE + "still-live": "HTTP 200 or other successful response"}}
        with patch.dict(os.environ, {"USI_INDEXNOW_KEY": key}), \
             patch.object(monitor, "request", return_value=key.encode()), \
             patch.object(monitor.urllib.request, "build_opener") as opener:
            response = opener.return_value.open.return_value.__enter__.return_value
            response.status = 202
            self.assertIn("2 URLs", monitor.indexnow_notify(changes))
            payload = opener.return_value.open.call_args.args[0].data.decode()
            self.assertNotIn("still-live", payload)


if __name__ == "__main__":
    unittest.main()
