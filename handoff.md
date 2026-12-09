# SCGSS session handoff

**Updated:** 9 Dec 2026 · **Branch:** `main` at `5fa1cd3` · **Version:** 1.0.0-rc.9, **deployed 9 Dec**
**Repo:** https://github.com/zefanonuevo/ccs-scgss · **Live:** https://ccs.dlsu.edu.ph/student-grants/ (old `/scgss/` redirects 301)

**Deployed 9 Dec:** app on `ccs-web-scgss` (`5fa1cd3`, APP_URL default); Apache `app-scgss.conf` replaced on `ccs-portal-website` (backup `app-scgss.conf.bak-rc8`); CCS Commons portal 0.14.8 (`ccs-portal-website` PR #27, `/var/www/ccs-portal` at `04b9349`) links to `/student-grants/`; Apps Script redeployed. Still to confirm: the seven Sheet headers renamed, UAT N1–N11, delete `/var/backups/app_scgss-before-rc8.dump` and `-rc9.dump`.

**rc.9 (7 Dec, College feedback):** renamed **CCS Student Grant Support**; site at `/student-grants/` (Apache redirects `/scgss/`); activity wording; Conference → Publication Details, other types skip to expenses; requirements by type; title-case headings; messages seen without reply (`E.seenMessages`, notice `kind:'msg'`, comment `seen[]`); SOE titled Student Grant Support Summary of Expenses. Deploy steps: `docs/DEPLOY.md` "Moving the site to /student-grants/" (also rename six Sheet headers, CCS Commons tile, Code.gs). PR #4 is folded into PR #5. Privacy notice wording ("conference and research paper details") left for the DPO. UAT: area N1–N10 (78 cases).

Read this first. Section 5 lists what already failed and why: do not repeat those approaches.

---

## 1. The goal

Release **SCGSS 1.0.0**, the CCS Student Conference Grant Support System, at `ccs.dlsu.edu.ph/scgss/`.

The process it runs:

1. The student applies.
2. The application is routed to the Thesis Adviser, the Department Chair, the Associate Dean, then the Dean.
3. The Dean approves the grant: one amount and one funding source, no signature.
4. The student submits the post-activity report: a consolidated PDF, the Post-Conference Report, and an article of up to 500 words with a graphic.
5. The Administrative Assistant verifies it and sends the Summary of Expenses to the Dean.
6. The Dean signs and approves the summary.
7. The summary is downloaded or printed and filed at the FAO. The RFP number is recorded and the student is emailed.

1.0.0 is reached when:
- the UAT (`QA-TEST-PLAN.md` and the UAT spreadsheet) passes on the live server, and
- the Data Protection Officer approves the privacy notice.

## 2. Current state

| Item | State |
| --- | --- |
| Default branch | `main` at `3476b7b`: rc.7 (PR #1) and the CCS logo (PR #2). `setup-scgss.sh` installs `main`. |
| `rc8` branch | **PR #3, open, not merged** (needs Zef's go-ahead). Commits `ea3af64` security fixes, `7290ca2` phone/tablet cards, `953f188` rc.8 Reports, grouped tabs, docs. |
| `docs/handoff-rc7` branch | `957fef9`, the rc.7 copy of this file. Not merged; superseded by the copy on `rc8`. |
| Tags | Only `v1.0.0-rc.1` to `rc.3`. rc.4 to rc.7 are not tagged. |
| Tests | 26 on `rc8`, all pass. |
| Live server | Apps VM `ccs-web-scgss`. The app listens on `10.50.0.2:3001` behind Apache at `/scgss/`. Config in `/etc/apps/scgss.env`, code in `/srv/apps/scgss/current`. |
| What is deployed | rc.7 with the logo (4 Dec). rc.8 is not deployed. |
| Security review | 4 Dec: an OWASP code review and attack tests on a local copy (62 attacks blocked). Every confirmed finding is fixed on `rc8` with tests, except the Low/Info items listed in section 6. |
| UAT | Claude Sheets artifact "SCGSS User Acceptance Test": 56 cases (L1 to L8 for rc.7). rc.8 checks are H1 to H11 in `QA-TEST-PLAN.md`; not yet added to the sheet. |
| Privacy | Notice version `2026-12-04`. Still open: publishing articles is not listed as a purpose (`docs/DATA-PRIVACY.md` §5a). |

## 3. Active files

| Path | What it holds |
| --- | --- |
| `server/engine.js` | All rules and actions. rc.8: re-routing on resubmit restarts from the adviser; message limits (`MAX_FILES_PER_MSG` 5, `MAX_MSG_PER_HOUR` 10, `MAX_CLAR_FILES` 40); grant refused for unknown location; 6000-character cap on all text except the Dean's signature |
| `server/app.js` | Routes, same-origin check, portal sign-in, files. rc.8: own `CSP` header (removed on file downloads so the PDF viewer works), PNG-only `/api/sig`, 512 KB action limit, 413 handler |
| `shared/rules.js` | Shared rules. rc.8: `validateForm` checks closed lists and dates; `fmtD` prints malformed dates as nothing; `reportData`, `reportMonths`, `AY_MONTHS` for Reports |
| `js/ui.js` | Screens. rc.8: `TABS` carry a group; `buildTabs` adds dividers; `buildTabSel` fills the phone **Go to** menu; `fitTabs` switches tablets to the menu when tabs overflow; `labelTables` labels `.stk` card tables |
| `js/ui2.js` | Verification, Summary of Expenses, Records. rc.8: `R.reports`, `ACT.rpcsv`, `ACT.rppdf`; `csv()` neutralises formula cells |
| `index.html` | Layout and styles. rc.8: `.stk` cards at 900 px and below, and by container query when a `.tbl` is 700 px or narrower (`.nocq` opts a table out); `.tabsep`, `.tabmenu`; Reports view |
| `google/Code.gs` | Sheet guard also covers tab and carriage return (redeploy in Apps Script) |
| `deploy/apache-app-scgss.conf` | CSP adds `form-action 'self'; base-uri 'none'; object-src 'none'` |
| `server/test/server.test.js` | 26 tests |
| `docs/` | `QA-TEST-PLAN.md` section H, `USER-MANUAL.md` (Finding your way, Reports), `CHANGELOG.md` rc.8 |

## 4. Changes made

Newest first.

| Commit | Date | Change |
| --- | --- | --- |
| `953f188` | 4 Dec | **rc.8**: Reports (monthly activity; academic-year cohort with by-term and by-month tables; by degree, location, funding source; turnaround; overdue; CSV and PDF). Grouped tabs with a Go to menu on phones and tablets. Docs. |
| `7290ca2` | 4 Dec | Phone and tablet cards for wide tables, wrapping pills, funding table fits |
| `ea3af64` | 4 Dec | Security fixes from the 4 Dec review (see CHANGELOG rc.8) |
| `3476b7b` | 4 Dec | rc.7 and the CCS logo merged (PR #1, #2) |
| `b784963` | 24 Nov | Review fixes: Sheet formula guard, privacy of emails, upload quota, text limits, CSP narrowed |
| `dd6ec8c` | 19 Nov | **rc.6**: Dean signs the Summary of Expenses |
| `2ab8d69` | 18 Nov | **rc.5** |
| `c89267f` | 17 Nov | **rc.4**: file ownership fix |

Decisions already made (do not reopen):
- SCGSS stays at `/scgss/`, not on a subdomain.
- Per diem is removed.
- The Dean signs the Summary of Expenses, not the grant. When the Dean is the adviser, the Associate Dean signs in the Dean's place.
- Only the expense parts are called "Summary of Expenses" on the student side (4 Dec).
- Article summary: up to 500 words (4 Dec). Grant limits: International ₱15,000, Metro Manila ₱6,000.
- Reports: Monthly = what happened in the month; Academic year = applications filed under that year (4 Dec, built this way; confirm with the Dean during UAT).

## 5. What failed and why

| Tried | What happened | Why | Do instead |
| --- | --- | --- | --- |
| Attack agent's stored XSS via `term` | Fired in a local browser | Local copy had no Apache CSP; in production `script-src 'self'` blocks inline handlers, but redirects and forms were still possible | Fixed in rc.8 on both sides. Judge XSS severity with the production CSP in mind. |
| Phone audit clicking `#tabs button` after rc.8 | Timeouts | Tabs are hidden on phones; the Go to menu replaces them | Use `selectOption('#tabsel', id)` when `#tabsel` is visible |
| `.stk` cards only below 560 px | iPad still scrolled sideways (+200 to +500 px) | Tables in half-width columns overflow at any viewport | Viewport rule up to 900 px plus a container query on `.tbl` |
| Container-query cards on a 3-column table | Short tables turned into cards needlessly | Container rule applied to every `.stk` | Add `nocq` to short tables |
| Status pill in a card | Overflowed by 43 px | `.pill` is `nowrap` | `.stk .pill{white-space:normal}` |
| Test expecting 10 messages an hour | Got 9 | The reply sent with a resubmission is a message too | Expected 9 in that test |
| Test asserting the Dean's display name | Failed | Test directory names | Assert the email |
| Test upload without `content-type` | 400 not 429 | `express.raw` left the body empty | Send a content type |
| Wide table in a dashboard panel | Cut off | Global `table{min-width:560px}` | `min-width:0` on that table |
| Merging a pull request without Zef's go-ahead | Blocked | Needs an explicit request | Ask, or Zef merges |
| Reaching the live site or VM from a Claude cloud session | Blocked | Network allowlist, no SSH | Zef runs commands; seed a local copy for screens |
| `git -C /srv/apps/scgss/current log` as `administrator` | "dubious ownership" | Folder owned by root | `sudo git -C …` |
| `curl localhost:3001/healthz` on the VM | Fails | App binds to `10.50.0.2` | `curl http://10.50.0.2:3001/healthz`, after `sleep 5` |
| Fresh clone tests | Fail | No `node_modules` or PostgreSQL | `service postgresql start`, `npm ci --ignore-scripts`, `TEST_DATABASE_URL=postgres://t:t@127.0.0.1:5432/scgss_test npm test` |
| "•" or other non-Latin-1 text in a PDF | Printed as "?" | `js/pdf.js` is Latin-1 only | `latin()` maps a few; avoid others |
| `grants.ccs.dlsu.edu.ph` | Ruled out | Portal cookie is host-only | Stay at `/scgss/` |

## 6. Next step

1. **Merge PR #3** once Zef approves, then deploy: database dump, `setup-scgss.sh`, restart, `sleep 5`, health check. Also replace the CSP line in Apache from `deploy/apache-app-scgss.conf` and reload Apache, and redeploy `google/Code.gs`.
2. **Check** H1 to H11 in `QA-TEST-PLAN.md`; add them to the UAT sheet.
3. **Tag** `v1.0.0-rc.4` to `rc.8`.
4. **Security items not yet done** (Low/Info from the 4 Dec review):
   - approval rights follow the stored email, not the current role (a replaced Chair can still act on routed applications)
   - students receive admin-only fields in their snapshot (`post.verify` drafts, `deanReturn`, `viewed`)
   - a refused action writes "Denied (403)" to the application history and syncs the Sheet
   - lock the origin to Cloudflare's IP ranges so `X-Forwarded-For` cannot be faked
   - a total-bytes quota per person
5. **Run the UAT** with each role; Sign-off sheet.
6. **DPO decision** on publishing articles.
7. Still open from the 17 Nov review: durable Google sync retries (`outbox`), CI, splitting the application JSON into tables, the retention schedule.
