# Blancanvas daily reporting

The existing `Blancanvas USI monitoring` workflow generates private PDF, JSON and HTML reports from its monitoring result. Scheduled delivery runs only on `main` when the repository Actions variable `USI_REPORTING_ENABLED` is `true`. The existing 09:00 Asia/Jakarta schedule remains unchanged. A manual dispatch with `reporting_test=true` sends one clearly labelled test report. Ordinary dispatches and develop pushes do not send mail.

## Authorization

Use a separate Google Desktop OAuth client in the Blancanvas Personal-mode project. Enable Gmail API and Google Drive API. Request only `gmail.send` and `drive.file`; keep the existing Search Console read-only client and token unchanged. Personal mode avoids the seven-day Testing expiration, although tokens can still be revoked.

Download the new client JSON outside the repository. Run `python3 -B tools/usi-report-auth.py authorize /path/to/client.json` locally, open the displayed localhost URL in Chrome, and approve the two scopes as Blancanvas Lab. The listener expires after 30 minutes. Credentials are stored in macOS Keychain for the one-time setup. Then run `python3 -B tools/usi-report-auth.py sync` to transfer the three reporting credentials directly to GitHub Actions Secrets. The cloud runner uses only these Secrets.

The assistant can also start `python3 -B tools/usi-report-auth.py wait-download` before client creation. It waits for a new Desktop client JSON in Downloads for this Personal project, then starts the consent listener. This avoids entering credentials in chat or the repository.

The recipient is fixed to the owner-confirmed `blancanvaslab@gmail.com`. No mailbox read permission is requested. The workflow uses Gmail's send endpoint and checks provider acceptance. Verify the test message and PDF attachment in the recipient mailbox.

## Archive and deduplication

The app creates or reuses app-visible folders under `BLNC Monitoring Reports/Blancanvas.id/YYYY/MM`. Drive's `drive.file` scope can only see files created by or explicitly shared with the app. An existing manually created folder is not discoverable through this scope until explicitly granted to the app using Google Picker. Check for an existing destination before initial activation. An optional `USI_DRIVE_ROOT_ID` Actions variable can identify an already app-authorized root folder. The workflow rejects unverified or shared destinations and checks uploaded file parents and checksums.

Files are updated in place on same-date retries. Private Drive app properties track attempted and accepted email delivery and active alerts. An ambiguous send is never automatically repeated. Inspect the recipient mailbox and file properties before manually resolving an ambiguous attempt. A test and daily message have separate markers. No public sharing is enabled.

Critical alerts are sent for new findings. Transient provider errors are reported as warnings until repeated, except explicit authorization errors. A significant Google coverage regression means a decrease of at least 10 percentage points and two indexed URLs. Bing crawl evidence does not establish indexing. AI citations remain unverified. Drive failure uses the existing GitHub failure issue as a fallback deduplication marker. Early workflow failure uses the existing monitoring issue and Gmail where available. Gmail or OAuth failure is surfaced through a GitHub issue because the same Gmail credential cannot independently notify about its own failure.

## Verification and activation

Run the develop-branch workflow with `reporting_test=true` after configuring secrets and while daily delivery is disabled. Verify the accepted Gmail message, PDF attachment, private Drive files and their folder, then repeat the same-date test to confirm no duplicate delivery. Enable `USI_REPORTING_ENABLED=true` on the repository only after successful verification and required repository approvals. Observe the first scheduled run separately. GitHub-hosted runners perform all daily work. No paid resources or public Drive sharing are configured.
