# USI search intelligence reporting

The existing USI workflow runs on GitHub-hosted runners at 09:00 Asia/Jakarta.
Monitoring, search analytics and reporting share that schedule. Local monitoring
remains paused. GitHub may start scheduled jobs late.

## Configuration and credentials

Client settings live in `config/usi-clients/`. Configure each site's properties,
recipient, archive path, brand patterns, content sources, keyword groups, thresholds
and reporting days separately. No client is provisioned automatically.

Search Console uses the existing read-only monitoring authorization. The existing
Blancanvas Daily Reporting Desktop client supplies only `gmail.send` and
`drive.file` through the separate reporting Secrets. Use
`python3 -B tools/usi-report-auth.py authorize CLIENT_JSON` for one-time consent,
then `python3 -B tools/usi-report-auth.py sync` to transfer the resulting Keychain
entry to GitHub Secrets. Never commit the JSON or tokens. Personal mode avoids
Testing-mode seven-day expiry, though authorization can still be revoked.

## Reporting and storage

Daily email is HTML only. Monday's email includes the weekly summary. A monthly
PDF is generated and emailed after the previous calendar month is at least seven
days old and every day has a finalized Search Console total. This conservative
rule can leave low-volume months pending. Google dates follow Pacific time.
Queries may be anonymized or truncated and do not sum to site totals. Position
bands are cumulative observed averages, not live rankings. Missing rows remain
unknown. Bing traffic includes supported verticals such as Chat. Bing query and
page statistics are provider snapshots, not complete site totals.

The workflow maintains encrypted compressed state and private monthly JSON and
CSV files under BLNC Monitoring Reports / Blancanvas.id / YYYY / MM. Existing
files are updated by name and content hash. Monthly PDFs are added when ready.
No historical files are deleted. Drive verifies owner-only permissions and
checksums. A configured `USI_DRIVE_ROOT_ID` can point to an app-authorized private
root folder. The `drive.file` scope cannot discover arbitrary pre-existing folders.

Private Drive file properties prevent duplicate messages and alerts. An ambiguous
send is not automatically retried. Inspect the recipient mailbox and file
properties before resolving it. Reporting failures use a deduplicated GitHub issue
when email cannot be sent. AI crawler accessibility is simulated and does not
establish retrieval, mentions, citations or referrals. Those remain unverified
without an authorized evidence source.

## Verification and activation

Run the existing workflow on develop with `reporting_test=true` after reporting
consent and secret configuration. This sends a labelled test email and verifies
private archive files. Repeat on the same day to verify deduplication. Scheduled
delivery on main requires `USI_REPORTING_ENABLED=true`. Ordinary dispatches do
not send emails. Activate only after hosted verification and required repository
approvals. No paid infrastructure or public sharing is configured.
