# CCS Grant Support Mockups (SCGSS): change log

Every version of the CCS Student Conference Grant Support System mockups, newest first, from the original artifact (1.0.0) to the current version. The same history is in the app, on the **Versions** tab.

Numbering: **Major** (2.0) means how people work changes; **Minor** (1.1) means new features or a new look that leave existing steps alone; **Patch** (1.1.1) means fixes only. Status is Concept, Prototype, Pilot or Released. These numbers were assigned afterwards: the project had no version numbers before 1.2.0.

## Where each version came from

| Version | Date | Source |
|---|---|---|
| 1.0.0 | 12 Oct 2026 | Written in claude.ai as the CCS Grant Support Mockups artifact, last updated 12 Oct. Copied into GitHub on 15 Oct at 00:50 as one commit (5756603), so edits before that are not recorded. |
| 1.1.0 to 1.1.2 | 15 Oct 2026 | GitHub. One commit each, listed below. |
| 1.2.0 | 15 Oct 2026 | GitHub. This version history change. |
| 1.3.0 | 15 Oct 2026 | GitHub. Sign-in first and role tabs. |
| 2.0.0 | 15 Oct 2026 | GitHub. Working routing, approvals, post-activity reports and Google records. |
| 2.0.1 | 15 Oct 2026 | GitHub. Report template wording. |
| 2.1.0 | 18 Oct 2026 | GitHub. CCS Portal colors. |
| 3.0.0 | 20 Oct 2026 | GitHub. Feedback round: reimbursement, Dean approval, RFP and reminders. |
| 3.0.1 | 20 Oct 2026 | GitHub. Messages and Documents layout fixes. |
| 3.0.2 | 20 Oct 2026 | GitHub. Expense table on phones. |
| 3.1.0 | 22 Oct 2026 | GitHub. Event location limits, one grant amount, signer rules, signed report download. |
| 3.1.1 | 22 Oct 2026 | GitHub. Associate Dean endorsement skipped when the Dean is the adviser. |
| 3.1.2 | 28 Oct 2026 | GitHub. Dean dashboard opens on the records. |

# Versions

## 1.0.0-rc.9 (7 Dec 2026 · Release candidate · current)

College feedback of 7 Dec: the grant is not limited to conferences.

**Name and address**
- The system is now **CCS Student Grant Support**: header, page title, sign-in, emails (sender name too), the Summary of Expenses, reports and docs.
- The site moves to **https://ccs.dlsu.edu.ph/student-grants/** (`APP_URL` default). `deploy/apache-app-scgss.conf` serves the new path and redirects `/scgss/…` there permanently, so old email links still open the application. Internal names (service, folder, database, Drive folder) are unchanged. Steps: `docs/DEPLOY.md`, "Moving the site to /student-grants/".
- Every email ends with the link to the application and a line with the site address.

**Application form**
- "Conference" and "event" become **activity**: Activity Details, Activity title, Type of activity, Activity location, Post-Activity Report, and the same in lists, reports, the PDF, the Sheet columns and emails.
- Type of activity **Conference** goes on to **Publication Details** (paper title, type, classification, indexing, co-authors). Any other type skips that step and goes straight to the **Breakdown of Projected Expenses**; no paper data is asked or stored. The step list shows the skipped step struck through.
- **Requirements:** every activity needs the **letter of acceptance or notification**; a conference also needs the **copy of the paper (full text)** and the **proof of indexing** (Scopus, ISI or ASEAN Citation). The list on step 4 follows the type of activity.
- The server refuses an unknown type of activity, and asks for the paper title and indexing only for a conference.

**Adviser**
- "Thesis Adviser" is now **Adviser** on every screen, email, report, the Summary of Expenses and the Sheet column. A Roles CSV may use "Adviser" or the old "Thesis Adviser". The Data Privacy Notice keeps its approved wording.

**Headings**
- Every page, section and card heading is in title case (Application Form, Student Information, Activity Details, Publication Details, Breakdown of Projected Expenses, Requirements and Attachment, Review Before Submitting, Approval History…). Field labels stay in sentence case. The verification checklist heading is now "Document Checklist" with its instruction below.

**Messages**
- A new message shows once at the top of the dashboard ("Shown once; no reply needed"). It counts as seen when the dashboard shows it or when the person opens the application (from the dashboard, a notice or the email link). Its notice is marked read. Replying is no longer needed to clear it. Other notices are not affected.

**Summary of Expenses**
- Titled **Student Grant Support Summary of Expenses**, on screen and in the PDF (download and print are PDF, `SOE-<ref>.pdf`). It shows the Type of Activity, and the Paper row only for a conference.

**Not changed:** the Data Privacy Notice still says "conference and research paper details" (the College's approved wording, version `2026-12-04`); changing it needs the DPO and a new `PRIVACY_VERSION`.

Tests: 27 (new: other activities skip the publication details, requirement lists, unknown type refused, messages seen without a reply; the email test checks the new links).

## 1.0.0-rc.8 (4 Dec 2026 · Release candidate)

Reports, grouped tabs, phone and tablet layout, and the fixes from the 4 Dec security review (code review and attack tests on a local copy).

**Reports** (new tab for the Dean, Associate Dean, Administrative Assistant and System Administrator)
- **Monthly**: what happened in the chosen month (Manila time), across every application: applications received (and projected ₱), endorsements, returns, rejections, grants approved (count and ₱), post-activity reports submitted, Summaries of Expenses the Dean approved (count and ₱), filings at the FAO.
- **Academic year**: every application filed under the chosen academic year, all terms, with a table by term and a month-by-month table (August to July).
- Both: grants by degree program, event location and funding source; reimbursements by funding source; average days from submission to grant and from grant to filing; post-activity reports overdue today; the list of applications in the report (links open each one).
- **Download CSV** (sections, opens in Excel or Sheets) and **Download PDF** (A4, with the CCS logo).
- The figures are calculated in `shared/rules.js` (`reportData`) and covered by a server test.

**Tabs**
- Grouped: Work · Records (Reports, Sheet & Drive) · Notifications · Help (Guidelines, Workflow, Versions) · Administration (Roles), with a thin divider between groups.
- Phones (700 px and narrower), and tablets when the tabs do not fit on one line, show one **Go to** menu with the same groups instead of a strip that scrolls sideways.

**Phones and tablets**
- Wide tables (application lists, history, expenses, receipts, verification lists) become labelled cards on phones and tablets in portrait, and also when a table sits in a narrow column on a wide screen. Long status labels wrap. The funding table fits on a phone.
- Checked on iPhone (390 px), iPad (768 and 820 px portrait) and iPad landscape (1180 px): no screen scrolls sideways. Tracking, the Sheet preview, the workflow matrix, Roles and the printed Summary of Expenses still scroll inside their own box.

**Security** (review of 4 Dec 2026)
- The academic year, term, event location, dates and expense types are checked against the allowed values on the server, and escaped on every screen. Before, a student could put HTML in the term or academic year and it was shown to approvers. The Content-Security-Policy blocked scripts in production, but a page redirect or form was still possible.
- Resubmitting with a different Thesis Adviser or degree program restarts the approval from the Thesis Adviser and clears earlier decisions, so no signatory can be skipped by re-routing.
- The grant cannot be approved when the event location is not one of the five categories.
- Messages: at most 5 files each, 10 messages an hour per person per application, 40 message files per application; no new files on rejected or completed applications. Each message emails people and each file goes to Drive.
- Every text is capped at 6000 characters except the Dean's signature image; the action request limit is 512 KB; oversized requests get 413 instead of 500.
- Remembered signatures must be PNG. The signature on the Summary of Expenses is checked before it is shown.
- The app sends its own Content-Security-Policy (adds `form-action 'self'`, `base-uri 'none'`, `object-src 'none'`; same in `deploy/apache-app-scgss.conf`). Uploaded files are served without it so the browser's PDF viewer still opens them.
- CSV downloads and the Google Sheet neutralise cells that start with `=`, `+`, `-`, `@`, tab or carriage return.
- Reminders marked "automatic" can only come from the server's own timer.
- Tests: 26 (new: the security review checks, and the report figures).

**To deploy:** update the app as usual. Also replace the Content-Security-Policy line in Apache from `deploy/apache-app-scgss.conf` and reload Apache, and paste the updated `google/Code.gs` into Apps Script (Deploy > Manage deployments > Edit > New version).

## 1.0.0-rc.7 (4 Dec 2026 · Release candidate)

College feedback of 4 Dec 2026, plus the fixes from the review that were committed on 24 Nov without a version.

### Changed (College feedback)

- **Sign-in page:** "Site features and pages are enabled based on your user access permissions. Please sign in using your DLSU Google account."
- **Data Privacy Notice** replaced with the College's wording, shown in parts (What We Collect, Why We Collect It, Who Can Access It, How It Is Stored & Shared, How Long We Keep It, Your Rights Under RA 10173, Note). Two tick boxes with the College's wording: consent, and acknowledging DLSU, CCS and the degree program on materials. `PRIVACY_VERSION` is `2026-12-04`; each application records the version accepted.
- **Emails:** every notification ends with "Open the application in CCS Commons > CCS Student Conference Grant Support System:" and a direct link (`<APP_URL>#app-<id>`) that opens the application after sign-in, then the College's RA 10173 note. `APP_URL` defaults to `BASE_URL` + `/scgss/`.
- **Full-page views:** document previews open full page, asking the browser's PDF viewer to hide its page sidebar (`#navpanes=0`), which showed on Windows. The Summary of Expenses (Dean's review, Summary of Expenses tab, Your part), the post-activity expense box and the verification screen can be viewed full page.
- **Grant limits confirmed:** International ₱15,000; Metro Manila ₱6,000 (unchanged).
- **Application page:** "Funding Source" and "Approved by" with bullets; "Grant approved: ₱15,000.00 • Funding Source: … • The Administrative Assistant confirms actual expenses upon submission of receipts for reimbursement."; headings "Breakdown of Projected Expenses" and "Messages and Clarifications".
- **Post-activity page:** the College's Post-Conference Submission Reminders; "Summary of Expenses" (expense list) with the new description; "1. Reimbursement Documents" with the new instruction and remarks label; "2. Post-Conference Report" ("Upload your complete report as one (1) PDF file."); "3. Article Write-up" with the new description.
- **Article summary:** fewer than 300 words is accepted; 300 to 500 is shown as recommended; more than 500 is still refused; an empty summary is refused.
- **Dean dashboard:** *Where applications are* shows a tile per stage, grouped by phase (endorsement and grant approval; report and reimbursement; closed); picking a tile lists those applications. *Grants and reimbursement by degree* is a table: degree and number of grants, granted, reimbursed (Summaries of Expenses the Dean approved) and the share, with totals.
- **Your part** (approvers' application page) lists each decision with its date; for the Dean, the grant approval and the Summary of Expenses approval, with View the Summary of Expenses and Download PDF once approved. The summary stays a PDF for download and printing.
- **"Remember my signature on this browser"** stays inside the box in Safari: a text-field style (`width:100%`) was being applied to checkboxes.
- **Summary of Expenses form:** CCS logo at the top left with the title beside it; the SOE number is removed (the Application Reference identifies it). The logo is read from `img/ccs-logo.png`, which is **not in the repository yet**: add the official file. Without it the form shows the title only.
- **Approval History:** "Viewed document" is no longer recorded or shown. Every view is still in the access log.
- Labels on the student side stay "Post-activity report"; only the expense parts are called Summary of Expenses (decided 4 Dec).

### Fixed (review, committed 24 Nov in b784963)

- Google Sheet: values a student typed are neutralised so they cannot run as formulas.
- Students no longer receive other people's email addresses in their data; the Dean's signature is sent only to staff and the signer.
- Uploads: at most 15 unattached files per person; the file is written before its record; unattached files are purged after 14 days.
- The engine reloads from the database if an action fails half-way, and saves only the application that changed.
- Typed text over 6,000 characters and form fields over 200 characters are refused.
- Google sync: 60-second timeout; a file is marked sent only after Google accepts it.
- The theme stylesheet is served from this repository; the GitHub Pages host is removed from the CSP.
- `TRUST_PROXY` setting for the address in the access log; file stream errors no longer stop the server.
- Setup installs the `main` branch and runs `npm ci --ignore-scripts`. `DEPLOY.md` has the backup setup, restore test and nightly timer (cd030f3).
- Test fix: the upload-limit test now sends a content type, so it tests the limit (it failed with 400 before).

### Check after updating

- Add the official CCS logo as `img/ccs-logo.png` in `/srv/apps/scgss/current/img/` (or commit it).
- Optional: set `APP_URL` in `/etc/apps/scgss.env` if SCGSS is not at `BASE_URL/scgss/`.

## 1.0.0-rc.6 (19 Nov 2026 · Release candidate)

Dean's approval of the Summary of Expenses, requested by the College.

### Changed

- **Grant approval without a signature.** The Dean (or the approver in the Dean's place) enters the total grant and funding source and approves. The signature pad is gone from this step.
- **Summary of Expenses goes to the Dean.** After verifying the three post-activity requirements (consolidated PDF, Post-Conference Report, article and graphic), the Administrative Assistant chooses **Verify and send the summary to the Dean**. The application shows "Summary of Expenses: with the Dean for approval" and is in the Dean's Pending list. The Dean is emailed.
- **The Dean signs and approves.** On the application page the Dean reads the full summary, adds a digital signature (draw, upload or saved; PNG, checked on the server), and confirms. Or returns it to the Administrative Assistant with remarks, which show on the Verification screen.
- **Download and print only after the Dean's approval.** The Summary of Expenses tab (formerly Reimbursement report) lists only approved summaries, with **Download** and **Print**. Filing at the FAO is refused before approval.
- **New form:** "Student Conference Grant · Summary of Expenses" laid out as the College's template: application details, Total Approved Grant and Funding Source, Endorsements and Approval, the expense table (amounts with centavos) and Total Approved Amount for Reimbursement, Prepared by (Administrative Assistant) and Verified and Approved by (the Dean's signature, name, title and date). Numbered `SOE-<ref>`, saved as `SOE-<ref>.pdf`. The FAO "Received by" box and per-item remarks are no longer on the form.
- Workflow diagram, guidelines, permissions table, user manual, workflow, database, QA plan and privacy paper updated.

### Check after updating

- Reports already verified under rc.5 or earlier have no Dean approval. They show under **For verification** with a note: open each and choose **Verify and send the summary to the Dean**.
- Reports already filed at the FAO keep their `RR-` number and print with the signature given at grant approval.

## 1.0.0-rc.5 (18 Nov 2026 · Release candidate)

Post-activity report changes requested by the College.

### Changed

- **Three uploads** instead of one PDF:
  1. One consolidated PDF with, in this order: proof of acceptance or invitation, official receipts or invoices, billing statements, itinerary receipts, peso conversion rate, Student ID. The checklist shows them numbered in that order. The student can submit with a document missing, with an explanation.
  2. The Post-Conference Report (PDF).
  3. The article write-up: conference title and date (prefilled, editable), conference location (filled in from the application), and a summary of the work and key learnings of 300 to 500 words (counted on the page and checked on the server), with a high-resolution poster or social media graphic (PNG, JPG or PDF, up to 20 MB). Shown on the application page and the verification screen, and written to the Sheet, for CCS News and Events.
- Files are saved as `<ref>-PAR.pdf`, `<ref>-PCR.pdf` and `<ref>-GRAPHIC.<ext>`. On a resubmission, an upload left empty keeps the earlier version.
- The Administrative Assistant's checklist has eight items: the six documents, the Post-Conference Report, and the article with its graphic.
- **Per diem** removed from the expense options (application form and post-activity report). Applications and drafts from before keep their Per diem amounts.
- **Add a receipt** is now **Add an expense**.
- The Post-activity report description, the guidelines and the reminders describe the three uploads.
- **RFP email:** when the Administrative Assistant records the RFP number, the student gets the College's message (greeting by name, RFP reference number, Window A or B, Finance Office at St. La Salle Hall, 5 to 10 business days, original receipts or invoices). The privacy footer stays at the end.

### Note for reports already submitted

- Reports submitted before rc.5 have one PDF and no article. They can still be verified: tick the Post-Conference Report and article rows, or add a remark that they were not required then.

## 1.0.0-rc.4 (17 Nov 2026 · Release candidate)

Security fix (OWASP A01, broken access control). No change to how people work.

### Fixed

- A file can be attached only by the person who uploaded it, and only while it is not attached to any application. Before this, a signed-in student could name another person's file id in a new application, a resubmission, a post-activity report or a message, and the file moved to their application: they could open it and the owner could not. This applies to `submit`, `resubmit`, `submitPost` and `comment`.
- File ids are random (`f` + 32 hex characters) instead of `f1`, `f2` and so on. Existing files keep their ids.
- Opening a document records "Viewed document" only for files that belong to that application.
- New test: `a file can be attached only by the person who uploaded it, and only once`.

### Check after updating

- Existing records: run `SELECT id, data->>'byEmail', app_id FROM files WHERE app_id IS NOT NULL;` and confirm each application's files were uploaded by its student, by people on its route, or by an Administrative Assistant. A file whose uploader is not on that application may have been moved by this bug.

## 1.0.0-rc.3 (5 Nov 2026 · Release candidate)

- Four diagrams in `docs/diagrams/` (application architecture, infrastructure, database tables, status flow), drawn with the Diagram Design plugin in the CCS portal colours and embedded in the README, `docs/WORKFLOW.md`, `docs/DATABASE.md` and `docs/DEPLOY.md`.

## 1.0.0-rc.2 (5 Nov 2026 · Release candidate)

- A **Home** button in the top bar, between the signed-in name and Sign out, goes back to the CCS portal. No other change to the program.
- New documents: `docs/DATABASE.md` (tables and backup) and `docs/WORKFLOW.md` (the process in writing). The update steps in `docs/DEPLOY.md` now use a plain `pg_dump` for the pre-update copy.

## 1.0.0-rc.1 (5 Nov 2026 · Release candidate)

The first numbered release. It is build 4.2.0 renumbered; the code is the same. It becomes 1.0.0 when `docs/QA-TEST-PLAN.md` passes on the live server and the Data Protection Officer approves the privacy notice (`docs/DATA-PRIVACY.md`, section 10).

Numbering: before this release the numbers were build numbers. 1.0 to 3.1.2 were the browser-only prototype (`main` branch); 4.0 to 4.2.0 were the server builds used in the pilot. They stay below as history and are not counted in 1.x.

## 4.2.0 (5 Nov 2026 · Pilot)

Data privacy safeguards, a fuller email summary, and manuals.

### Added

- A full data privacy notice (data, purpose, recipients, Google and cross-border processing, retention, rights, how to complain to the NPC). The notice version is saved with each application.
- Notification emails end with the applicant's name and program, the reference, the event, its location and dates, the status, and a confidentiality line. Amounts and thesis details are left out on purpose.
- Every file view and download is written to the access log. Access logs older than `AUDIT_KEEP_DAYS` (365 by default) are deleted daily.
- Uploads are refused when the first bytes do not match the file type.
- `node users.js export <email>` lists everything held about one person (access request).
- `Permissions-Policy` header.
- `docs/DATA-PRIVACY.md` (privacy paper), `docs/USER-MANUAL.md`, `docs/QA-TEST-PLAN.md`, and a troubleshooting table and rollback steps in `docs/DEPLOY.md`.

### Not done yet

- No retention schedule or automatic deletion for applications and files; the Records Officer and Finance must set the period.
- Failed Google syncs are not retried.
- The page still loads its stylesheet from GitHub Pages.

## 4.1.0 (4 Nov 2026 · Pilot)

A new dashboard layout for the Dean, the other approvers and the office staff, in the same look as the CCS portal.

### Added
- **Stat cards**: applications and how many are in approval; grants approved with the average days to the Dean's decision; reimbursement approved as a share of the grants; filed at the FAO and how many still need an RFP.
- **Where applications are**: a bar for each stage, with the count and share.
- **Grants and reimbursement by degree**: granted and approved-for-reimbursement amounts for each degree.
- **Needs attention**: applications open for 2 days or more, with the days waiting, who holds them, and the reminder button.
- **Status tabs** with counts replace the five wide boxes above the list.

### Fixed
- The Academic year and Term filters no longer touch the boxes below them.
- Labels no longer run into the numbers in the stat boxes. On phones the boxes sit two to a row.
- The background mesh is lighter, so its dots and lines no longer cut across the boxes.

## 4.0.0 (3 Nov 2026 · Pilot)

A real back end. Approval rules, records and files move from the browser to a server on the CCS apps VM.

### Added
- Ten degrees in three departments; each Department Chair covers a department. Unlisted student-format emails (`name_surname@`) are added as Students on first sign-in; other emails must be listed. `users.js import` loads the access list CSV.
- Node.js, Express and PostgreSQL server (`server/`) with the approval rules from 3.1.2 running on the server, written to the database after every action.
- A roles table (`scgss_users`) and a **Roles** tab for the System Administrator, with safeguards: one Dean, one Associate Dean, one chair per program, and at least one System Administrator.
- Sign-in through the CCS portal: the server asks the portal who is signed in, then checks its own roles table.
- File upload and download through the server, with an access check per file.
- Automatic reminders run every hour on the server.
- Deploy bundle and guide (`deploy/`, `docs/DEPLOY.md`) and server tests.

### Removed
- Sample accounts and the demo password, the Simulation and Scenarios tabs, the Fill example buttons, Reset demo data, the Review and suggestions tab, and all seeded sample applications.
- Browser storage (localStorage, IndexedDB) and the Apps Script URL and token fields in Settings. The token now lives only in the server's settings file.

## 3.1.2 (28 Oct 2026 · Prototype)

Dean dashboard shows the records.

### Changed

- When nothing is waiting for the Dean (or another approver), the dashboard opens on Assigned, so the records show instead of an empty list. The Academic year and Term filters, already on the dashboard, narrow the list and the counts.

## 3.1.1 (22 Oct 2026 · Prototype · commit 4992a8f)

One rule change.

### Changed

- When the Dean is the Thesis Adviser, the Associate Dean no longer endorses. The Associate Dean only approves the grant in the Dean's place. The history and the report say so.

## 3.1.0 (22 Oct 2026 · Prototype · commit 9ace6ff)

University grant limits by event location, one grant amount from the Dean, new rules when the Thesis Adviser is also a signatory, and one signed report download.

### Added

- **Event location** replaces local or international, with the University limits: NCR ₱6,000, Luzon (outside NCR) ₱8,000, Ilocos, Cagayan or Bicol ₱10,000, Visayas or Mindanao ₱12,000, international ₱15,000.
- **Clarify with the Dean**: the Administrative Assistant can ask about a funding source or a final approved amount from the Verification screen; the Dean replies in Messages and the answer shows in the same card.
- Dashboards list messages waiting for your reply, and a reply goes to the last person who wrote.
- The reimbursement report PDF has real text, complete table borders and the Dean's signature.

### Changed

- **The Dean sets one approved amount and one funding source** for the whole grant. The Administrative Assistant breaks it down by receipt at reimbursement and sets the funding source per item.
- Signer overlaps: adviser is the Department Chair, the Associate Dean endorses next; adviser is the Associate Dean, the file goes to the Dean; adviser is the Dean, the Associate Dean approves the grant in the Dean's place.
- One button, **Download Reimbursement Report**. Print or save as PDF and Download CSV were removed from the report page.
- The alternate approver for the Dean was removed from Settings.

### Known limits

- Applications already saved in a browser keep their data. Earlier local events are treated as Luzon (₱8,000).
- Luzon is assumed to mean Luzon outside NCR, Ilocos, Cagayan and Bicol. Please confirm.

## 3.0.2 (20 Oct 2026 · Prototype · commit 320b0c5)

Phone layout fix.

### Fixed

- The expense table on the application page turns into one card per expense on phones, so the Approved and Funding source columns are no longer cut off. The Dean can fill the amounts and funding sources there too.

## 3.0.1 (20 Oct 2026 · Prototype · commit d86073e)

Layout fixes on the application page.

### Fixed

- **Send to** in Messages: recipients are compact tick buttons that wrap, instead of wide boxes with text pushed to the side.
- **Documents** are a list of cards with Preview and Download always visible, instead of a table that scrolled sideways.

## 3.0.0 (20 Oct 2026 · Prototype)

The feedback round on reimbursement, the Dean's approval and the FAO. Because how people work changes (receipts are itemised, the Dean confirms before signing, the Administrative Assistant records an RFP, the report deadline is 15 days with automatic reminders, and the Secretary role is gone), this is a major version.

### Added

- **Receipts list** in the post-activity report: expense, OR or invoice no., merchant and amount. The total cannot be above the approved grant: Submit is disabled and the rule is checked again on submit.
- **Dean's confirmation**: Review and approve opens a summary (lines, total against the limit, signature) with Confirm approval. The funding source is typed on each line of the breakdown; a line can be 0. The signature can be drawn or uploaded.
- **RFP number** when the report is filed at the FAO. The student is notified (email and in-app) that the request was processed and may check with the FAO after 5 to 10 working days.
- **Download Reimbursement Report** (PDF) as soon as the amounts are verified, in the verification screen and in the report tab.
- **Period filter** (academic year and term) on the Dean, approver and staff dashboards. An RFP column in the dashboard, the tracking table and the Google Sheet.
- **Automatic reminders** to students for the post-activity report and reimbursement requirements, by email and in-app, at 15, 7, 3 and 1 days before the due date, on the due date, and every 3 days when overdue.
- **Return requirements**: the Administrative Assistant flags which documents to clarify or resubmit, and the student sees the list.
- **Send to** in Messages and clarifications: the Administrative Assistant can write to the student, any signatory and the Dean on any application.
- **Adviser who is also a signatory**: the adviser list includes the Chair, Associate Dean and Dean. A person endorses once and a repeated step is skipped. If the Dean is the adviser, the alternate approver from Settings approves the grant. An adviser demo in the Simulation tab.
- **Review and suggestions** tab: where each feedback item is, eight suggestions (including DocuSeal) and seven questions.

### Changed

- The proposed budget is blocked above ₱30,000 (international) or ₱15,000 (local).
- The student sees only the approved grant when reporting. Amounts are in pesos.
- The Administrative Assistant sees the total grant first and can correct the amount, funding source, OR or invoice no. and merchant of each item, with a remark.
- The reimbursement report shows only the final approved amounts.
- The post-activity report is due 15 days after the event (was 7 working days).
- A corrected report is saved as a new version (v2); the original stays on record.
- "Accounting Office" is now "FAO".
- Data is stored under a new key, so earlier demo data in the browser is replaced by the new sample data.

### Removed

- The currency dropdown and the conversion rate field.
- The funding source from the Dean's final decision, the funding source list in Settings, and every funding dropdown.
- "Documents verified" from the reimbursement report, and the claimed, rate and unused balance columns.
- The Secretary role and account.

### Known limits

- The downloaded report is a plain text PDF; the printed copy carries the Dean's signature image.
- Reminders run when the app is opened. The real build needs a daily job.
- DocuSeal is a suggestion only; nothing is built.
- Several rules are proposals to confirm: see Review & suggestions.

## 2.1.0 (18 Oct 2026 · Prototype)

The colors now match the CCS Portal website. Every feature works as before.

### Changed

- Light and dark colors follow the portal palette: Ink, Forest, Mint, Paper and Amber. Text, lines and surfaces are slightly different shades; the green accent is unchanged.
- The header version tag now reads v2.1.0.

## 2.0.1 (15 Oct 2026 · Prototype)

Wording fixes only.

### Changed

- The reimbursement report is now described as template v1, to be polished by the College. It no longer refers to an Accounting Office template.
- BSIS is confirmed as the third degree program.

## 2.0.0 (15 Oct 2026 · Prototype · commit 027093f)

A working simulation. One application now travels through every role, with real routing rules, notifications, a post-activity report, verification and a reimbursement report. Because how people work changes (a new routing order, a Dean e-signature and a new verification step), this is a major version.

### Added

- **Routing engine**: Thesis Adviser (set in the form), Department Chair (set by degree program), Associate Dean (set once in Settings), then Dean. Each step starts automatically after the previous decision, with an email and an in-app notice.
- **Endorse, Return with remarks, Reject.** Return keeps earlier decisions and goes back to the same approver after the student resubmits. Reject needs a reason and closes the application.
- **Dean approval** with an approved amount and funding source per expense line, capped at ₱30,000 international or ₱15,000 local, and a drawn digital signature.
- **Comments and clarifications** between the student and the approvers, with file uploads.
- **Document preview** on the page for every approver; each preview is written to the history.
- **Post-activity report**: actual expenses on the five pre-defined lines, peso conversion rate, a checklist of the nine post-conference documents, and one consolidated PDF.
- **Verification** by the Administrative Assistant: tick each document found in the PDF, add remarks, set the approved amount and funding source per item, then verify or return.
- **Reimbursement report** for the Accounting Office, printable to PDF, with a CSV download.
- **Dashboards** with Assigned, Pending, Approved, Returned and Rejected for approvers and staff, and a progress bar for students.
- **Approval History** for every update, including denied attempts.
- **Sheet & Drive** view of what the Google Sheet row and Drive folder hold, and `google/Code.gs`, an Apps Script that writes the real rows, files and emails.
- **Settings** for routing, funding sources and the Google link; **Simulation** with a full demo, security checks and a reminder check; seeded applications at every stage; a Notifications tab; a Tracking tab with filters and CSV export.
- Data Privacy consent (a draft notice for the Data Protection Officer to review), Thesis Adviser, academic year and term fields, and a confirmation that all requirements are in one PDF.

### Changed

- **Department is now Degree Program** (BSCS, BSIT, BSIS).
- References and file names follow `AY-Term-Number`, for example `2627-Term1-001` (`-v2` for new versions, `-C1` for clarification files, `-PAR` for post-activity reports).
- The dashboards, tracking table, verification and report read live data instead of fixed samples. Data is saved in the browser.
- The Dean's final-amount step was removed: the Dean sets the grant, and the Administrative Assistant sets the reimbursement.
- Review & suggestions was rewritten around these changes.

### Known limits

- Data lives in one browser; sign out and in to switch roles. Google sync only runs when a script URL is set.
- The reimbursement report is template v1; the College will polish it.
- The drawn signature is not a certified digital signature. The 7-working-day deadline skips weekends, not holidays.

## 1.3.0 (15 Oct 2026 · Prototype · commit 2cb28a6)

The app now opens on a sign-in screen, then on a dashboard that matches the role. Tabs are grouped by role, and Review & suggestions moves to the end, just before Versions.

### Added

- **Sign-in screen** with eight sample accounts (student, adviser, chair, associate dean, dean, administrative assistant, secretary, project owner). Password `demo`.
- The signed-in person shows in the header with a **Sign out** button.
- Each role opens on its own **dashboard**: student, approver or admin staff.

### Changed

- Dashboards is now the first tab. **Review & suggestions** is the last tab before Versions.
- Each role sees only the tabs it needs. The project owner account sees all of them.
- Header matches CCS Task Tracker: logo mark, version tag, subtitle and green favicon.

### Known limits

- The password is a fixed demo value and roles are not enforced on a server. This is a prototype.

## 1.2.0 (15 Oct 2026 · Prototype)

The full version history is recorded in the app, so any past change can be looked up here.

### Added

- **Versions** tab with the numbering rules, a table of where each version came from, every version since the original, and the change log by commit.
- A `CHANGELOG.md` file in the repository with the same history, readable on GitHub.
- The version number in the header.

## 1.1.2 (15 Oct 2026 · Prototype · commit 8a1eac1)

Fixes for phones.

### Fixed

- The tab strip sits in a sticky frosted bar, so page text no longer shows above it.
- Buttons and chips are larger to tap on touch screens.
- The verification list stacks into rows on phones, so Verify and Return can be reached. The toast is no longer squeezed.
- An inline favicon replaces the missing one (no more 404 in the console).

## 1.1.1 (15 Oct 2026 · Prototype · commit 2e40619)

Colors and the theme switch now come from one shared stylesheet.

### Changed

- Colors, shadows, easing, type and the theme switch styles load from `ccs-design/ccs-tokens.css`, also used by CCS Task Tracker. This file keeps a few older variable names as aliases of the shared ones.
- The resolved colors were checked and are identical to 1.1.0 in light and dark.

### Known limits

- The page needs a network connection to load the shared stylesheet. Opened offline, it loses its colors.

## 1.1.0 (15 Oct 2026 · Prototype · commit 8a2df7c)

A visual refresh in the style of a macOS app, matching CCS Task Tracker 2.5. Every feature works as before.

### Added

- **Dark theme** and a **theme switch** in the header: System, Light or Dark. The choice is remembered in this browser.
- Motion that answers a press: press feedback 160ms, toasts 240ms in and 160ms out. Tab switches do not animate.
- With Reduce motion turned on, movement is replaced by a 120ms fade.

### Changed

- New look: neutral surfaces, one blue accent, a frosted toolbar and segmented tabs. The system font replaces the downloaded fonts.
- On phones the header scrolls away and only the tab strip stays pinned.
- The tab strip scrolls sideways when it does not fit.

### Fixed

- Text in the Workflow diagram no longer runs past the edge of its boxes.
- Progress steps inside cards stack correctly, pills no longer stretch, and small tables are no longer clipped.

## 1.0.0 (12 Oct 2026 · Prototype · commit 5756603)

The original CCS Grant Support Mockups: ten tabs of mockups and a working simulation, with fictional sample data.

### Added

- Ten tabs: Review & suggestions, Dashboards, Guidelines, Application form, Workflow, Tracking table, Verification, FAO report, Simulation and Scenarios.
- Dashboards for the student, the approver (Department Chair) and the admin staff.
- Application form in five steps, built from the paper form, with an example you can fill in.
- Approval and reimbursement workflow diagram and a who-may-do-what table.
- Document verification, FAO report draft, and a step-by-step simulation with scenarios.
- A green color scheme with Newsreader and IBM Plex fonts, following the device light or dark setting.

### Known limits

- The tracking spreadsheet and the FAO template were not supplied, so the FAO report is a draft placeholder.
- Earlier edits made in claude.ai before 12 Oct were not kept. This is the first version on record.

# Change log by commit

Every commit in the GitHub history, newest first. The version 1.2.0 commit is added when it is published.

| Commit | When (UTC+8) | Version | Change |
|---|---|---|---|
| [8a1eac1](https://github.com/zefanonuevo/ccs-scgss/commit/8a1eac1) | 15 Oct 01:21 | 1.1.2 | Mobile fixes: pinned tab bar, touch targets, favicon, verification list. |
| [2e40619](https://github.com/zefanonuevo/ccs-scgss/commit/2e40619) | 15 Oct 01:09 | 1.1.1 | Load design tokens from the shared ccs-design stylesheet. |
| [8a2df7c](https://github.com/zefanonuevo/ccs-scgss/commit/8a2df7c) | 15 Oct 00:53 | 1.1.0 | Redesign as a macOS-style app, matching CCS Task Tracker. |
| [5756603](https://github.com/zefanonuevo/ccs-scgss/commit/5756603) | 15 Oct 00:50 | 1.0.0 | Added CCS Grant Support Mockups (original artifact) to GitHub. |
