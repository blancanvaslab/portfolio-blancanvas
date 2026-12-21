import datetime as dt
import importlib.util
from pathlib import Path
import unittest
from unittest.mock import MagicMock, patch

spec = importlib.util.spec_from_file_location("guard", Path(__file__).resolve().parents[1] / "tools/usi-delivery-guard.py")
guard = importlib.util.module_from_spec(spec)
spec.loader.exec_module(guard)


class DeliveryGuardTests(unittest.TestCase):
    def test_wib_windows(self):
        def utc(hour, minute):
            return dt.datetime(2026, 12, 21, hour, minute, tzinfo=dt.timezone.utc)
        self.assertTrue(guard.in_window(utc(2, 0), False))
        self.assertFalse(guard.in_window(utc(2, 29), True))
        self.assertTrue(guard.in_window(utc(2, 30), True))
        self.assertFalse(guard.in_window(utc(11, 0), True))
        self.assertFalse(guard.in_window(utc(1, 59), False))

    def test_test_marker_does_not_suppress_daily(self):
        day = "2026-12-21"
        self.assertEqual(guard.marker_decision({"testDelivery": day + ":sent"}, day), "needed")
        self.assertEqual(guard.marker_decision({"dailyDelivery": day + ":sent"}, day), "sent")
        self.assertEqual(guard.marker_decision({"dailyDelivery": "2026-12-20:sent"}, day), "needed")
        with self.assertRaises(guard.report.ProviderError):
            guard.marker_decision({"dailyDelivery": day + ":attempted"}, day)

    def test_check_does_not_create_folders(self):
        drive = MagicMock()
        drive.list.return_value = []
        with patch.dict(guard.os.environ, {"USI_DRIVE_ROOT_ID": ""}), patch.object(guard.report, "refresh"), \
             patch.object(guard.report, "Drive", return_value=drive):
            self.assertEqual(guard.check("2026-12-21"), "needed")
        drive.folder.assert_not_called()
        drive.upload.assert_not_called()


if __name__ == "__main__":
    unittest.main()
