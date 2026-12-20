# Blancanvas cloud monitoring

GitHub Actions runs the USI monitor on a standard GitHub-hosted Ubuntu runner. The schedule is 09:00 Asia/Jakarta daily on the default branch. GitHub may delay scheduled jobs and can disable schedules in public repositories after 60 days without repository activity. The Mac and Codex are not needed for a configured cloud run.

## Security and setup

The workflow uses repository Actions secrets named `USI_GOOGLE_CLIENT_ID`, `USI_GOOGLE_CLIENT_SECRET`, `USI_GOOGLE_REFRESH_TOKEN`, `USI_BING_API_KEY`, `USI_INDEXNOW_KEY`, `USI_STATE_KEY`, and `USI_BOOTSTRAP_STATE`. Google access must use the existing read-only Search Console scope. Bing uses the existing account-wide API key. The IndexNow key is checked against its public ownership file. No credentials belong in source files, logs, or reports.

After signing into the GitHub CLI with access to the repository, run `python3 -B tools/usi-cloud-setup.py` locally. It transfers the existing Keychain entries directly to GitHub Actions Secrets using CLI standard input. Existing secrets are left unchanged. The generated state encryption key is also retained in macOS Keychain for private report access. Keep a separate secure backup of that key if access from another device is needed. GitHub cannot reveal stored secret values.

Local monitoring still uses Keychain when `USI_CLOUD` is unset. Cloud mode requires its environment credentials and never falls back to Keychain. The workflow runs on trusted develop pushes for verification without IndexNow submissions. The main branch enables IndexNow notifications for changed URLs only. No URL is submitted for the initial baseline. Removed sitemap entries are checked before notifying IndexNow about a confirmed 404, 410, or permanent redirect. HTTP 202 acknowledges receipt without guaranteeing indexing.

## State and reports

Each successful run saves an AES-256-GCM encrypted state artifact for 30 days. It contains hashes, the daily detailed report and public URL evidence. The next run restores the latest successful state for its branch. Failure reports are encrypted and retained for 14 days. The Actions summary shows aggregate results. Download the state artifact from the relevant run and use `python3 -B tools/usi-cloud-setup.py decrypt state.enc report.json` on the configured Mac to read the private report. Keep the resulting file private.

If a previous artifact has expired, the workflow stops to avoid silently losing changes. Review the gap, then use the manual workflow dispatch option `reset_state` to establish a new baseline. Resetting does not notify IndexNow about the gap. Reports and state are subject to GitHub retention settings.

## Detection and limitations

Google URL Inspection reports index evidence. Bing GetUrlInfo dates and HTTP status are normalized, and missing dates or status zero remain unknown. A crawl date and IsPage do not prove indexing. The monitor checks sitemap membership and server-rendered catalog metadata. Asset-only changes and content rendered exclusively by JavaScript may require manual review.

Crawler checks use simulated user agents and robots rules. They cannot prove a real crawler visit or AI citation. Actual AI citations require a supported external evidence source or manual search. No paid citation service is enabled.

A failed main-branch run opens or retains a single generic GitHub issue. A successful run closes it. GitHub Actions notification delivery depends on account settings. Detailed errors remain in the encrypted artifact and run status.

## Cost and activation

The repository is public. GitHub documents standard hosted runner minutes as free for public repositories. Artifact storage has an allowance and can incur charges beyond the account budget. This workflow uses a standard runner, tiny encrypted artifacts and short retention. Check the organization billing dashboard and budgets before enabling paid usage. No larger runner or paid service is configured.

Verify a complete main-branch cloud run and its artifact before pausing the existing local Codex task. Scheduled execution requires the workflow on the default branch and GitHub Actions enabled.
