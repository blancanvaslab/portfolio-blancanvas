import datetime as dt
import importlib.util
import json
import os
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

spec = importlib.util.spec_from_file_location("usi_report", Path(__file__).resolve().parents[1] / "tools/usi-report.py")
report = importlib.util.module_from_spec(spec)
spec.loader.exec_module(report)


def sample():
    return {"providers": {"google": "token refresh succeeded", "bing": "API key loaded"},
            "urls": {"https://www.blancanvas.id/": {"google": {"verdict": "PASS", "coverageState": "Submitted and indexed"},
                "bing": {"evidence": "unknown", "index_verdict": "unknown"}},
                "https://www.blancanvas.id/a": {"google": {"verdict": "NEUTRAL", "coverageState": "Discovered - currently not indexed"},
                "bing": {"evidence": "crawl_observed", "index_verdict": "unknown"}}},
            "crawler_checks": {"simulated_agents": {"OAI-SearchBot": {"robots_allowed": True, "simulated_fetch": "HTTP 200"}},
                               "citation_status": "unverified"},
            "changes": {"new": [], "updated": [], "removed_from_sitemap": {}},
            "indexnow": "ownership verified; no changes to notify"}


class ReportingTests(unittest.TestCase):
    def test_daily_email_shows_only_changed_or_problem_urls(self):
        old, new = sample(), sample()
        url = "https://www.blancanvas.id/a"
        new["urls"][url]["google"]["coverageState"] = "URL is unknown to Google"
        r = report.build_report(new, old)
        self.assertEqual(list(r["url_changes"]), [url])
        body = report.render_daily_html(r, "https://drive.google.com/file/d/example/view")
        self.assertIn("Laporan Harian Pencarian", body)
        self.assertIn(url, body)
        self.assertNotIn("https://www.blancanvas.id/:", body)
        self.assertIn("Arsip Google Drive pribadi", body)
        self.assertNotIn("<script>", body)

    def test_daily_report_handles_finalized_and_missing_metrics(self):
        r = report.build_report(sample(), now=dt.datetime(2026, 12, 22, tzinfo=report.WIB))
        r["visibility"] = {"google": {"2026-12-20": {
            "date": {"total": {"c": 4, "i": 22, "p": 2.59}},
            "query": {"blancanvas": {"c": 3, "i": 13, "p": 2.0}}}}}
        body = report.render_daily_html(r)
        self.assertIn("CTR 18.18%", body)
        self.assertIn("blancanvas", body)
        self.assertIn("belum terverifikasi", body)
        self.assertNotIn("UNAVAILABLE", body)

    def test_metrics_do_not_infer_bing_indexing(self):
        r = report.build_report(sample())
        self.assertEqual(r["seo"]["coverage_pct"], 50)
        self.assertEqual(r["seo"]["discovered"], 1)
        self.assertEqual(r["seo"]["bing_crawl"], 1)
        self.assertEqual(r["aeo_geo"]["citations"], "unverified")
        self.assertIn("Bing indexing verdict: unknown", report.render_html(r))

    def test_incomplete_google_results_are_unknown(self):
        data = sample()
        data["urls"]["https://www.blancanvas.id/a"].pop("google")
        self.assertIsNone(report.build_report(data)["seo"]["coverage_pct"])

    def test_provider_transient_then_confirmed(self):
        bad = sample()
        bad["providers"]["bing"] = "network or response error"
        self.assertIn("bing", report.build_report(bad)["observations"])
        self.assertIn("bing", report.build_report(bad, bad)["findings"])
        bad["providers"]["google"] = "HTTP 400"
        self.assertIn("google", report.build_report(bad)["findings"])

    def test_regression_and_robots(self):
        old = sample()
        old["urls"]["https://www.blancanvas.id/a"]["google"]["verdict"] = "PASS"
        new = sample()
        new["urls"]["https://www.blancanvas.id/"]["google"]["verdict"] = "NEUTRAL"
        new["urls"]["https://www.blancanvas.id/"]["google"]["coverageState"] = "URL is unknown to Google"
        new["crawler_checks"]["simulated_agents"]["OAI-SearchBot"]["robots_allowed"] = False
        r = report.build_report(new, old)
        self.assertIn("regression", r["findings"])
        self.assertIn("robots", r["findings"])

    def test_formats_private_and_escaped(self):
        r = report.build_report(sample())
        r["findings"]["x"] = "<script>alert(1)</script>"
        with tempfile.TemporaryDirectory() as d:
            files = report.generate(r, d)
            pdf = report.pdf_bytes(report.monthly_report(r, {}, "2026-11"))
            self.assertTrue(pdf.startswith(b"%PDF-1.4"))
            self.assertIn(b"startxref", pdf)
            self.assertNotIn("pdf", files)
            self.assertEqual(json.loads(files["json"])["domain"], report.DOMAIN)
            self.assertNotIn(b"<script>", files["html"])
            self.assertEqual(len(list(Path(d).glob("*"))), 2)
            self.assertTrue(all(p.stat().st_mode & 0o077 == 0 for p in Path(d).glob("*")))

    def test_daily_email_has_no_attachment_and_monthly_has_pdf(self):
        r = report.build_report(sample())
        files = {"pdf": b"pdf"}
        with patch.object(report, "api", return_value={"id": "accepted"}) as api:
            report.send_mail("test", r, files, "https://drive.google.com/file/d/example/view", test=True)
        import base64
        from email import message_from_bytes, policy
        raw = api.call_args.args[2]["raw"]
        msg = message_from_bytes(base64.urlsafe_b64decode(raw + "=" * (-len(raw) % 4)), policy=policy.default)
        self.assertEqual(msg["To"], report.RECIPIENT)
        self.assertEqual(list(msg.iter_attachments()), [])
        r["month"] = "2026-11"
        with patch.object(report, "api", return_value={"id": "accepted"}) as api:
            report.send_mail("test", r, files, None, kind="monthly")
        raw = api.call_args.args[2]["raw"]
        msg = message_from_bytes(base64.urlsafe_b64decode(raw + "=" * (-len(raw) % 4)), policy=policy.default)
        self.assertEqual(next(msg.iter_attachments()).get_payload(decode=True), b"pdf")
        self.assertIn("Monthly", msg["Subject"])

    def test_delivery_deduplicates_and_blocks_ambiguous_retry(self):
        r = report.build_report(sample())
        props = {"dailyDelivery": r["date"] + ":sent"}
        with patch.object(report, "refresh", return_value="token"), patch.object(report, "Drive") as drive, \
             patch.object(report, "archive_month", return_value=({"id": "json", "appProperties": props}, "folder")), \
             patch.object(report, "send_mail") as send:
            drive.return_value.previous_alerts.return_value = set()
            report.deliver(r, {}, test=False)
            send.assert_not_called()
            props["dailyDelivery"] = r["date"] + ":attempted"
            with self.assertRaisesRegex(report.ProviderError, "uncertain"):
                report.deliver(r, {})

    def test_alerts_only_for_new_critical_findings(self):
        r = report.build_report(sample())
        r["findings"] = {"google": "Google failure", "bing": "Bing failure"}
        props = {"dailyDelivery": r["date"] + ":sent"}
        with patch.object(report, "refresh", return_value="token"), patch.object(report, "Drive") as drive, \
             patch.object(report, "archive_month", return_value=({"id": "json", "appProperties": props}, "folder")), \
             patch.object(report, "send_mail") as send:
            drive.return_value.previous_alerts.return_value = {"google"}
            report.deliver(r, {})
            self.assertEqual(send.call_count, 1)
            self.assertEqual(set(send.call_args.args[1]["findings"]), {"bing"})

    def test_drive_failure_uses_fallback_once(self):
        r = report.build_report(sample())
        with patch.object(report, "refresh", return_value="token"), patch.object(report, "Drive") as drive, \
             patch.object(report, "reporting_issue_open", return_value=False), \
             patch.object(report, "send_mail") as send, patch.dict(os.environ, {"GH_REPO": "owner/repo"}):
            drive.return_value.previous_alerts.side_effect = report.ProviderError("HTTP 503")
            with self.assertRaisesRegex(report.ProviderError, "Drive archive"):
                report.deliver(r, {"pdf": b"pdf"})
            self.assertEqual(send.call_args.kwargs["kind"], "alert")

    def test_monthly_csv_is_idempotent_and_preserves_history(self):
        v = {"google": {"2026-11-01": {"date": {"total": {"c": 2, "i": 20, "p": 3}}}}}
        original = report.merge_csv(b"", v, "2026-11")
        self.assertEqual(report.merge_csv(original, v, "2026-11"), original)
        self.assertEqual(report.merge_csv(original, {}, "2026-11"), original)
        v["google"]["2026-11-01"]["date"]["total"]["c"] = 4
        updated = report.merge_csv(original, v, "2026-11")
        self.assertIn(b",4,20,3", updated)
        self.assertEqual(len(updated.splitlines()), 2)

    def test_weekly_and_monthly_are_separate(self):
        monday = dt.datetime(2026, 11, 2, tzinfo=dt.timezone.utc)
        sections = report.intelligence_sections({}, report.CONFIG, monday)
        self.assertIn("Weekly summary", [h for h, _ in sections])
        monthly = report.monthly_report(report.build_report(sample()), {}, "2026-11")
        self.assertTrue(report.pdf_bytes(monthly).startswith(b"%PDF"))
        self.assertIn("UNAVAILABLE", str(monthly["custom_sections"]))

    def test_missing_state_is_not_healthy(self):
        with patch.object(report, "probe_public_endpoints", return_value={"sitemap": "Unavailable"}):
            r = report.build_report(None, monitor_status=1, failure="Monitoring stopped")
        self.assertEqual(r["health"], "critical")
        self.assertIsNone(r["seo"]["coverage_pct"])
        self.assertIn("sitemap", r["findings"])


if __name__ == "__main__":
    unittest.main()
