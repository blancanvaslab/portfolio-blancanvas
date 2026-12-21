#!/usr/bin/env python3
"""Read-only delivery gate for the existing USI workflow."""
import argparse
import datetime as dt
import importlib.util
import os
from pathlib import Path
from zoneinfo import ZoneInfo

SPEC = importlib.util.spec_from_file_location("report", Path(__file__).with_name("usi-report.py"))
report = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(report)


def in_window(now, watchdog):
    local = now.astimezone(ZoneInfo(report.CONFIG["timezone"]))
    return (9, 30) <= (local.hour, local.minute) < (18, 0) if watchdog else (9, 0) <= (local.hour, local.minute) < (18, 0)


def marker_decision(props, day):
    marker = props.get("dailyDelivery", "")
    if marker == day + ":sent":
        return "sent"
    if marker == day + ":attempted":
        raise report.ProviderError("prior daily email acceptance uncertain; review before retry")
    return "needed"


def existing_destination(drive, month):
    configured = os.environ.get("USI_DRIVE_ROOT_ID", "")
    if configured:
        root = report.api(report.DRIVE + "/files/" + configured + "?fields=id,name,mimeType", drive.token)
        if root.get("name") != report.CONFIG["archive"][0] or root.get("mimeType") != report.FOLDER:
            raise report.ProviderError("configured root folder does not match")
        parent = root["id"]
        drive.require_private(parent)
        parts = [*report.CONFIG["archive"][1:], month[:4], month[5:7]]
    else:
        parent = None
        parts = [*report.CONFIG["archive"], month[:4], month[5:7]]
    for part in parts:
        query = f"name = '{report.drive_quote(part)}' and mimeType = '{report.FOLDER}'"
        query += f" and '{report.drive_quote(parent)}' in parents" if parent else " and 'root' in parents"
        found = drive.list(query)
        if len(found) > 1:
            raise report.ProviderError("ambiguous archive folder")
        if not found:
            return None
        parent = found[0]["id"]
        drive.require_private(parent)
    return parent


def check(day):
    drive = report.Drive(report.refresh())
    parent = existing_destination(drive, day[:7])
    if not parent:
        return "needed"
    item = drive.find_file("BLNC_Monitoring_Data_" + day[:7] + ".json", parent)
    return marker_decision(item.get("appProperties", {}), day)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--window", choices=("primary", "watchdog"))
    parser.add_argument("--check", action="store_true")
    parser.add_argument("--recovery-date")
    args = parser.parse_args()
    now = dt.datetime.now(ZoneInfo(report.CONFIG["timezone"]))
    day = now.date().isoformat()
    if args.recovery_date and (args.recovery_date != day or now.hour < 9):
        raise report.ProviderError("recovery date must be today, after 09:00 WIB")
    if args.window and not in_window(now, args.window == "watchdog"):
        print("outside-window")
    elif args.check or args.recovery_date:
        print(check(day))
    else:
        print("needed")
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except (report.ProviderError, OSError, ValueError):
        print("Delivery gate failed; review authorization or prior delivery state.", file=__import__("sys").stderr)
        raise SystemExit(1)
