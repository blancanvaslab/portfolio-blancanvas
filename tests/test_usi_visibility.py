import datetime as dt
import importlib.util
import json
from pathlib import Path
import unittest
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("visibility", ROOT / "tools/usi-visibility.py")
v = importlib.util.module_from_spec(spec)
spec.loader.exec_module(v)
config = json.loads(v.DEFAULT_CONFIG.read_text())


def row(c, i, p):
    return {"c": c, "i": i, "p": p}


class VisibilityTests(unittest.TestCase):
    def test_weighted_metrics_and_zero(self):
        m = v.metrics([row(2, 10, 2), row(3, 30, 6)])
        self.assertEqual(m["position"], 5)
        self.assertEqual(m["ctr"], 0.125)
        self.assertIsNone(v.metrics([]))
        self.assertIsNone(v.metrics([row(0, 0, 0)])["position"])

    def test_missing_days_are_not_zero(self):
        state = {"google": {"2026-01-02": {"date": {"total": row(1, 5, 4)}}}}
        p = v.period(state, ["2026-01-01", "2026-01-02"])
        self.assertEqual(p["observed_days"], 1)
        self.assertEqual(p["metrics"]["clicks"], 1)
        self.assertEqual(v.intelligence({}, config)["status"], "UNAVAILABLE")

    def test_classification_and_cumulative_bands(self):
        self.assertEqual(v.keyword_kind("BlanCanvas web design", config), ("branded", ["Web Design"]))
        self.assertEqual(v.bands({"a": {"position": 2}, "b": {"position": 11}}),
                         {"1": 0, "3": 1, "10": 1, "20": 2, "50": 2, "100": 2})

    def test_movement_requires_evidence(self):
        def m(i, p, ctr=0.01):
            return {"impressions": i, "position": p, "ctr": ctr}
        result = v.movement({"up": m(100, 3), "new": m(2, 5), "down": m(100, 9)},
                            {"up": m(50, 6), "gone": m(80, 4), "down": m(100, 4)}, config)
        self.assertEqual(result["improving"], ["up"])
        self.assertEqual(result["declining"], ["down"])
        self.assertEqual(result["newly_observed"], ["new"])
        self.assertEqual(result["no_longer_observed"], ["gone"])
        self.assertEqual(result["impression_growth"], ["up"])

    def test_no_comparison_dimension_no_false_losses(self):
        state = {"google": {"2026-01-28": {"date": {"total": row(1, 20, 5)},
                                            "query": {"test": row(1, 20, 5)}}}}
        intel = v.intelligence(state, config, dt.datetime(2026, 2, 2, tzinfo=dt.timezone.utc))
        self.assertEqual(intel["keywords"], {})
        self.assertIsNone(intel["monthly_ready"])

    def test_provider_failure_isolated_and_history_preserved(self):
        state = {"visibility": {"google": {"2026-01-01": {"date": {"total": row(1, 10, 3)}}}, "runs": {}}}
        with patch.object(v.usi, "access", side_effect=RuntimeError("HTTP 401")):
            result = v.collect(config, state, dt.datetime(2026, 2, 1, tzinfo=dt.timezone.utc))
        self.assertIn("2026-01-01", result["google"])
        self.assertEqual(next(iter(result["runs"].values()))["providers"]["google"], "ERROR HTTP 401")

    def test_empty_provider_does_not_create_zero(self):
        with patch.object(v.usi, "access", side_effect=[{}, {"api_key": "fixture"}]), \
             patch.object(v, "fetch_google", return_value=({}, [], [])), \
             patch.object(v, "fetch_bing", return_value=({}, [])):
            result = v.collect(config, {}, dt.datetime(2026, 2, 1, tzinfo=dt.timezone.utc))
        self.assertEqual(result["google"], {})
        self.assertEqual(next(iter(result["runs"].values()))["providers"]["bing"], "UNAVAILABLE")

    def test_bing_dates_and_missing_values(self):
        self.assertEqual(v.bing_date("/Date(1316156400000-0700)/"), "2011-09-16")
        self.assertIsNone(v.bing_date("invalid"))
        self.assertEqual(v.bing_date("2026-01-03T00:00:00Z"), "2026-01-03")

    def test_monthly_waits_for_complete_finalized_month(self):
        state = {"google": {}}
        for day in v.dates(dt.date(2026, 1, 31), 31):
            state["google"][day] = {"date": {"total": row(1, 10, 5)}}
        now = dt.datetime(2026, 2, 10, tzinfo=dt.timezone.utc)
        self.assertEqual(v.intelligence(state, config, now)["monthly_ready"], "2026-01-31")
        del state["google"]["2026-01-05"]
        self.assertIsNone(v.intelligence(state, config, now)["monthly_ready"])


if __name__ == "__main__":
    unittest.main()
