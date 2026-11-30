# SCGSS session handoff

**Updated:** 30 Nov 2026 · **Branch:** `main` at `2a362db` · **Version:** 1.0.0-rc.6 plus the review fixes of 24 Nov (not yet numbered)
**Repo:** https://github.com/zefanonuevo/ccs-scgss · **Live:** https://ccs.dlsu.edu.ph/scgss/

Read this first. Section 5 lists what already failed and why: do not repeat those approaches.

---

## 1. The goal

Release **SCGSS 1.0.0**, the CCS Student Conference Grant Support System, at `ccs.dlsu.edu.ph/scgss/`.

The process it runs:

1. The student applies.
2. The application is routed to the Thesis Adviser, the Department Chair, the Associate Dean, then the Dean.
3. The Dean approves the grant: one amount and one funding source, no signature.
4. The student submits the post-activity report: a consolidated PDF, the Post-Conference Report, and an article of 300 to 500 words with a graphic.
5. The Administrative Assistant verifies it and sends the Summary of Expenses to the Dean.
6. The Dean signs and approves the summary.
7. The summary is downloaded or printed and filed at the FAO. The RFP number is recorded and the student is emailed.

1.0.0 is reached when:
- the UAT (`QA-TEST-PLAN.md` and the UAT spreadsheet) passes on the live server, and
- the Data Protection Officer approves the privacy notice.

## 2. Current state

| Item | State |
| --- | --- |
| Default branch | `main` at `2a362db`. `backend` was merged into it on 24 Nov, and `deploy/setup-scgss.sh` now installs `main`. |
| `backend` branch | `cd030f3`, one commit behind `main`. Keep it or delete it, but stop deploying from it. |
| `simulation` branch | `93f4f88`: the old browser-only prototype (3.1.2), kept for reference. |
| Tags | Only `v1.0.0-rc.1` to `rc.3`. rc.4 to rc.6 are not tagged. |
| Tests | 23 tests: 22 pass, **1 fails** because of a bug in the test, not the system (section 5, first row). |
| Live server | Apps VM `ccs-web-scgss`. The app listens on `10.50.0.2:3001` behind Apache at `/scgss/`. Config is in `/etc/apps/scgss.env` and the code in `/srv/apps/scgss/current`. |
| What is deployed | rc.5 (`058befe`) is confirmed: it was pulled on 18 Nov, as shown in the terminal screenshot. **rc.6 (`b581d3f`) and the 24 Nov fixes are not confirmed.** Check the version in the header and run `sudo git -C /srv/apps/scgss/current log --oneline -1`. |
| Version label | The header and `CHANGELOG.md` say rc.6. Commits `b784963` (review fixes) and `cd030f3` (backup guide) are not in the changelog or on the Versions tab. |
| UAT | A Claude Sheets artifact, "SCGSS User Acceptance Test": 48 cases plus a Summary sheet and a Sign-off sheet. Not run yet. |
| Review | A Claude Doc, "CCS-SCGSS System Review and APMS Comparison" (17 Nov). Findings 1 to 3 and 6 are now fixed. |
| Privacy | Open decision: articles may only be published on CCS News and Events if the notice says so and the DPO decides on consent. See `docs/DATA-PRIVACY.md` §5a. |

## 3. Active files

| Path | What it holds |
| --- | --- |
| `server/engine.js` | All rules and actions: submit, endorse, approveGrant, submitPost, postReview, approveSummary, returnSummary, complete, reminders, file ownership (`ownFile`), upload quota and purge |
| `server/app.js` | HTTP routes, same-origin check, sign-in through the portal, file upload and download, access log |
| `server/gas.js`, `google/Code.gs` | Google Sheet, Drive and email sync through Apps Script |
| `server/db.js`, `server/index.js` | PostgreSQL store, startup, `TRUST_PROXY` |
| `shared/rules.js` | Rules shared by the page and the server: expense types (no Per diem), `REQ_POST` (6 documents), `REQ_CHECK` (8 checks), article word limits, status labels, Sheet columns |
| `js/ui.js` | Student and approver screens, the post-activity page, the Dean's grant card and Summary approval card (`summaryCard`) |
| `js/ui2.js` | Verification screen, Summary of Expenses screen and PDF (`reportHTML`, `reportPdf`) |
| `js/pdf.js`, `js/core.js` | PDF writer (Latin-1 only), API calls and uploads |
| `index.html`, `css/ccs-tokens.css` | Layout, styles, workflow diagram, guidelines, Versions tab. The theme CSS is now served from the repo. |
| `server/test/server.test.js` | 23 integration tests over real HTTP and PostgreSQL |
| `deploy/` | `setup-scgss.sh`, the Apache config, `apps-backup.sh`, systemd units |
| `docs/` | `DEPLOY.md` (incl. backup and restore test), `QA-TEST-PLAN.md`, `USER-MANUAL.md`, `WORKFLOW.md`, `DATABASE.md`, `DATA-PRIVACY.md` |
| `CHANGELOG.md` | Version history (stops at rc.6) |

Outside the repo:
- On the VM: `/etc/apps/scgss.env` (secrets; not backed up by the script), `/srv/apps/scgss/data` (uploads) and `/var/backups/apps`.
- In the claude.ai Project: `claude/scgss-backend-setup-guide.md`.

## 4. Changes made

Newest first.

| Commit | Date | Change |
| --- | --- | --- |
| `2a362db` | 24 Nov | Setup installs `main` by default; `backend` merged |
| `cd030f3` | 24 Nov | `DEPLOY.md`: step-by-step backup setup (`age`, `rclone`), restore test, nightly timer |
| `b784963` | 24 Nov | Review fixes: Sheet formula injection neutralised; students no longer receive other people's emails; the Dean's signature is sent only to staff and the signer; a limit of 15 unattached uploads per person, with a purge after 14 days; the engine reloads after a failed action and commits only the touched application; text limits (6000 characters, form fields 200); Google sync timeout of 60 s, and a file is marked pushed only after Google accepts it; theme CSS served locally and the CSP narrowed; `TRUST_PROXY` |
| `b581d3f` | 19 Nov | Workflow diagram: Dean return path, Reject label fixed |
| `dd6ec8c` | 19 Nov | **rc.6**: grant approval without a signature; the Administrative Assistant sends the Summary of Expenses to the Dean; the Dean signs (PNG) and approves, or returns it with remarks; download, print and filing only after approval; the College's Summary of Expenses form (`SOE-<ref>`) |
| `058befe` | 18 Nov | Docs for rc.4 and rc.5 |
| `2ab8d69` | 18 Nov | **rc.5**: three post-activity uploads, article of 300 to 500 words with a graphic, a missing document allowed with an explanation, no Per diem, "Add an expense", the FAO email text |
| `c89267f` | 17 Nov | **rc.4**: security fix so a file can be attached only by its uploader, once; random file ids |

Decisions already made (do not reopen):
- SCGSS stays at `/scgss/`, not on a subdomain.
- Per diem is removed from both the application form and the post-activity report.
- The Post-Conference Report and the article are required. Only documents inside the consolidated PDF may be missing, with an explanation.
- The Dean signs the Summary of Expenses, not the grant.
- When the Dean is the adviser, the Associate Dean approves and signs in the Dean's place.
- The FAO "Received by" box and per-item remarks are dropped from the form.
- The privacy footer stays on the FAO email.

## 5. What failed and why

| Tried | What happened | Why | Do instead |
| --- | --- | --- | --- |
| Test "uploads: a person may hold only 15 unattached files…" | Expected 429, got 400 | The test's 16th upload is a raw `fetch` with no `content-type` header, so `express.raw` leaves the body empty and the server answers "The file is empty" before the quota check. The quota code is fine; the page always sends the header (`js/core.js:89`). | Add `'content-type': 'application/pdf'` to that `fetch` in `server/test/server.test.js` (line 411). Verified: 23 of 23 pass. Not committed yet. |
| Reaching the live site or the VM from a Claude cloud session | Blocked | The session's network allowlist does not include `ccs.dlsu.edu.ph`, and there is no SSH | Zef runs the VM commands and pastes the output. To check screens, seed a local copy (below). |
| `git -C /srv/apps/scgss/current log` as `administrator` | "detected dubious ownership" | The code folder is owned by root | Use `sudo git -C …` |
| `curl …/healthz` right after `systemctl restart` | "Couldn't connect" | Node was not listening yet (the service had been up 28 ms) | `sleep 5` first. If it still fails: `sudo journalctl -u app@scgss -n 30` |
| `curl localhost:3001/healthz` on the VM | Fails | The app binds to the private address in `HOST`, not to localhost | `curl http://10.50.0.2:3001/healthz` |
| Running the tests in a fresh clone | Fails at start | No `node_modules`, or PostgreSQL is not running | `service postgresql start`, then `cd server && npm ci --ignore-scripts`, then `TEST_DATABASE_URL=postgres://t:t@127.0.0.1:5432/scgss_test npm test` |
| Seeding sample data with a grant of ₱12,000 or more | Grant refused | Removing Per diem lowered the projected total of the test form to ₱13,500, and a grant cannot exceed the projection | Use 11,000 or less, or raise the sample expenses |
| Test asserting the Dean's display name | Failed | The test directory names the Dean "Dr. Navarro" | Assert the email (`byEmail`), not the name |
| "•" in the Summary PDF | Printed as "?" | `js/pdf.js` writes Latin-1 only | `latin()` maps • to ·. Avoid other non-Latin-1 characters in PDF text. |
| SVG signature at grant approval | Was accepted | Old rule | Since rc.6, only a `data:image/png` of 300 KB or less on the summary |
| `grants.ccs.dlsu.edu.ph` subdomain | Ruled out | The portal sign-in cookie is host-only, so SCGSS would see nobody signed in | Stay at `/scgss/` (decided 18 Nov) |
| Comparing with the Apartment Property Management System code | Not possible | That code is not on GitHub | Compare against its project notes only |

## 6. Next step

1. **Fix the failing test** (section 5, first row). Commit it to `main` and confirm 23 of 23 pass.
2. **Number the 24 Nov fixes** as `1.0.0-rc.7`:
   - add a `CHANGELOG.md` entry for `b784963` and `cd030f3`
   - add a Versions tab entry in `index.html`
   - set the header version and `server/package.json`
   - tag `v1.0.0-rc.4` to `v1.0.0-rc.7`
3. **Deploy rc.7 from `main`.** Follow `docs/DEPLOY.md`: database dump first, `setup-scgss.sh`, restart, `sleep 5`, health check. Confirm the commit with `sudo git … log -1` and the version in the header.
4. **After deploying:**
   - Send reports verified under rc.5 or earlier to the Dean (they show under For verification with a note).
   - If rc.4 was skipped, run the file check in `docs/DATABASE.md`.
   - Set up the nightly backup and do one restore test (`DEPLOY.md` §8).
5. **Run the UAT** with each role and get the Sign-off sheet completed.
6. **Get the DPO decision** on publishing articles. If approved, add the notice sentence and an opt-in tick box, and change `PRIVACY_VERSION`.
7. **Still open from the 17 Nov review:**
   - durable Google sync retries through the `outbox` table
   - a rate limit on `/api/action`
   - the phone layout of the applications table
   - GitHub Actions CI
   - splitting the application JSON into tables
   - the retention schedule
   - a reports module (monthly and per academic year)
