# SCGSS QA Test Plan (v1.0)

Run this after every install or update, on the live VM or a test copy, with test accounts only. Record pass or fail and the date. A failed line blocks go-live.

**You need:** two student accounts, one Adviser, the Chair of that student's department, the Associate Dean, the Dean, the Administrative Assistant and the System Administrator. Three small PDFs, one PNG or JPG graphic, a text of about 350 words, and one text file renamed to `fake.pdf`.

## A. Install and access
| # | Step | Expected |
|---|---|---|
| A1 | `curl http://<private-ip>:3001/healthz` | `ok` |
| A2 | Open the page signed out of the portal | "Sign in to the CCS portal first" |
| A3 | Sign in with a DLSU account that is not listed (staff style email) | 403 "Your account is not set up" |
| A4 | Sign in as a new student-style email | Added as Student on first visit |
| A5 | Open the Roles tab as a student | Refused. As System Administrator: it opens |
| A6 | Header version tag | Matches `CHANGELOG.md` |

## B. Application flow
| # | Step | Expected |
|---|---|---|
| B1 | Student submits without the privacy box ticked | Refused with a message |
| B2 | Student submits with a PDF, adviser chosen | Reference like `2627-Term1-001`; adviser notified |
| B3 | Adviser, Chair, Associate Dean endorse | Each step moves forward and is recorded in history |
| B4 | Dean enters one amount above the location limit | Refused. At or below the limit: approved, with no signature asked |
| B5 | Dean as the student's adviser | Associate Dean approves in the Dean's place, no endorsement step |
| B6 | Chair as the adviser | Chair step skipped, Associate Dean next |
| B7 | Return with remarks, student resubmits | Earlier decisions kept, cycle goes up |
| B8 | Reject | Application closed, student told the reason |
| B9 | Application form, Expenses step | Four expense rows: Registration fee, Pre-departure fees, Roundtrip airfare, Accommodation. No Per diem |
| B9a | Post-activity report page | Expense button reads **Add an expense**; no Per diem in the list; checklist shows the six documents numbered in order: proof of acceptance or invitation, official receipts or invoices, billing statements, itinerary receipts, peso conversion rate, Student ID |
| B9b | Untick one document and leave the explanation empty, submit | Refused: asks for the explanation. With an explanation: accepted |
| B9c | Submit without the Post-Conference Report, or without the graphic | Refused |
| B9d | Article summary left empty, then 120 words, then 501 words | Empty and 501: refused. 120: accepted; the counter says 300 to 500 is recommended (since 1.0.0-rc.7) |
| B9e | Article location | Filled in from the application and cannot be edited |
| B9f | Submit all three uploads | Saved as `<ref>-PAR.pdf`, `<ref>-PCR.pdf`, `<ref>-GRAPHIC.<ext>`; Administrative Assistant notified |
| B9g | Administrative Assistant returns it for the article only; student fixes the article and resubmits without new files | Accepted; earlier PDFs kept; version 2 |
| B9h | Application page and verification screen | Article text and graphic shown, with Preview and Download |
| B10 | Administrative Assistant verifies, sets approved amount per item, sends the summary to the Dean | Checklist has eight rows (six documents, Post-Conference Report, article and graphic); each needs a tick or a remark. Total shown, student notified |
| B11 | "Clarify with the Dean" | Dean receives the question and can reply |
| B11a | Before the Dean approves | Summary of Expenses tab: not listed, no Download or Print; Mark filed at FAO refused |
| B11b | Dean opens the application from Pending, reads the full summary, approves without a signature | Refused: asks for the signature |
| B11c | Dean returns it with remarks | Back on the Verification screen with the Dean's remarks; Administrative Assistant notified |
| B11d | Dean signs (draw, upload, or saved) and confirms | Status "Summary of Expenses approved"; Administrative Assistant and student notified |
| B12 | Download and Print the Summary of Expenses | One PDF titled "Student Conference Grant / Summary of Expenses", laid out as the College's form: details, Total Approved Grant and Funding Source, Endorsements and Approval, the expense table with Total Approved Amount for Reimbursement, Prepared by (Administrative Assistant) and Verified and Approved by (Dean's signature, name, title, date) |
| B13 | File at FAO with an RFP number | Status "Filed at FAO". The student's email starts "Hi <first name MI surname>, Good day!", gives the RFP reference number, Window A or B, Finance Office at St. La Salle Hall, 5 to 10 business days, and the reminder about original receipts or invoices |

## C. Google link
| # | Step | Expected |
|---|---|---|
| C1 | After B2, within a minute | Row in the `Applications` tab; PDF in Drive under `Applications/<year-term>` |
| C1a | After B9f | The three post-activity files in Drive under `Post-activity/<year-term>`; the row has the Article columns (title, date, location, summary, words) |
| C2 | After each stage change | Same row updates, no duplicate row |
| C3 | Server log | No `[gas] rejected` or `[gas] failed` lines |
| C4 | Email to the adviser | From "CCS Student Grants (SCGSS)"; ends with applicant, reference, event, location, dates, status, confidentiality line; no amounts |

## D. Privacy and security
| # | Step | Expected |
|---|---|---|
| D1 | The form's notice | Names the data, purposes, recipients, Google and cross-border processing, retention, rights, how to complain to the NPC |
| D2 | Look in the application record | Consent time and notice version stored |
| D3 | A second student opens the first student's file address | 404 |
| D4 | An approver who is not on that application opens the file | 404 |
| D4a | The second student submits an application naming the first student's file id (developer tools, edit the request) | Refused; the first student can still open the file (fixed in 1.0.0-rc.4) |
| D4b | New uploads | File ids are long random strings, not `f1`, `f2` |
| D5 | Upload `fake.pdf` (text renamed) | Refused: content does not match |
| D6 | Upload a `.exe` | Refused: type not accepted |
| D7 | Upload a file over 20 MB | Refused |
| D8 | Open and download a file, then `node users.js audit 10` | `file_view` and `file_download` rows with email and application |
| D9 | `node users.js export <student email>` | JSON with applications, files, notices, access log; no signature image |
| D10 | Set `AUDIT_KEEP_DAYS=1`, restart (test copy only) | Old rows deleted, `[privacy]` line in the log |
| D11 | Browser developer tools, response headers | `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy` present |
| D12 | Post from another website (or `curl` with a different `Origin`) | 403 |

## E. Phones and print
| # | Step | Expected |
|---|---|---|
| E1 | Dashboard at 375 px wide | No overlapping boxes, no sideways scrolling |
| E2 | Application form and Documents table on a phone | Readable, stacked |
| E3 | Print or download reports | Text not cut off |

## F. Recovery
| # | Step | Expected |
|---|---|---|
| F1 | `sudo systemctl restart app@scgss` | All applications still there |
| F2 | Run the backup script, restore it into a throwaway database | Counts match |

## G. Changes in 1.0.0-rc.7

| # | Do | Expect |
| --- | --- | --- |
| G1 | Open SCGSS signed out | "Site features and pages are enabled based on your user access permissions. Please sign in using your DLSU Google account." |
| G2 | Application form, last step | The College's Data Privacy Notice in parts (What We Collect, Why We Collect It, …) and two tick boxes: consent, and acknowledging DLSU and CCS on materials |
| G3 | Any notification email | Ends with "Open the application in CCS Commons > CCS Student Grant Support:", a link that opens that application after sign-in, and the new RA 10173 note |
| G4 | Preview a PDF on Windows (Chrome and Edge) | Opens full page with no page sidebar; Close or Esc returns |
| G5 | Verification screen: Full page. Dean: Read the full summary. Summary of Expenses tab: View full page | Each opens full page; inputs on the verification screen still work |
| G6 | Application page with a grant | "Grant approved: ₱15,000.00 • Funding Source: … • The Administrative Assistant confirms actual expenses upon submission of receipts for reimbursement." Headings "Breakdown of Projected Expenses" and "Messages and Clarifications" |
| G7 | Post-activity page | Post-Conference Submission Reminders; Summary of Expenses; 1. Reimbursement Documents; 2. Post-Conference Report; 3. Article Write-up, with the College's descriptions |
| G8 | Dean dashboard | Where applications are: tiles by phase; picking a tile lists those applications. Grants and reimbursement by degree: a table with totals and the reimbursed share |
| G9 | Dean opens an application whose summary she approved | Your part lists Grant approved and Summary of Expenses approved with dates, and View the Summary of Expenses / Download PDF |
| G10 | Dean approves a summary on a Mac (Safari) | "Remember my signature on this browser" stays inside the box |
| G11 | Summary of Expenses on screen and in the PDF | CCS logo at the top left (once `img/ccs-logo.png` is added), title beside it, no SOE number |
| G12 | Preview a document as an approver, then open the Approval History | No "Viewed document" entry; the view is in the access log |

## H. Changes in 1.0.0-rc.8

| # | Do | Expect |
| --- | --- | --- |
| H1 | Sign in as Dean, Associate Dean, Administrative Assistant, System Administrator | A **Reports** tab under Records. Students, advisers and Chairs do not have it |
| H2 | Reports > Monthly, pick a month with activity | Counts and amounts match the applications that month (check one grant and one RFP by hand) |
| H3 | Reports > Academic year | By term (Term 1 to 3) and month by month (Aug to Jul) tables; totals match the dashboard for that year |
| H4 | Download CSV and Download PDF | CSV opens in Excel with the sections; PDF is A4 with the CCS logo and page numbers |
| H5 | Desktop | Tabs show thin dividers between Work, Records, Notifications, Help |
| H6 | Phone, and iPad portrait as Administrative Assistant | A **Go to** menu with the grouped pages instead of the tab strip; choosing one opens it |
| H7 | Phone and iPad: dashboard list, application history, post-activity expenses, verification | Labelled cards; nothing scrolls sideways except Tracking, Sheet, Roles and the printed form |
| H8 | As a student, submit with a term or academic year changed to HTML (browser tools) | Refused: "Select the term from the list." |
| H9 | Dean returns an application; student resubmits with a different Adviser | The application starts again from the new Adviser; earlier decisions cleared in the history |
| H10 | Send 11 messages within an hour on one application | The 11th is refused with a "wait a while" message |
| H11 | `curl -sI https://ccs.dlsu.edu.ph/student-grants/` | Content-Security-Policy includes `form-action 'self'` and `base-uri 'none'` |

## I. Changes in 1.0.0-rc.9

| # | Do | Expect |
| --- | --- | --- |
| I1 | Open https://ccs.dlsu.edu.ph/student-grants/ | The site opens; header "CCS Student Grant Support", v1.0.0-rc.9 |
| I2 | Open an old link https://ccs.dlsu.edu.ph/scgss/#app-… from an earlier email | Redirected to /student-grants/ and the application opens |
| I3 | Application form, step 1 | Headings Application Period, Student Information, Activity Details; labels Activity title, Type of activity, Activity location |
| I4 | Type of activity: Competition, then Next | Goes straight to Breakdown of Projected Expenses; step 2 shown struck through; Back returns to step 1 |
| I5 | Type of activity: Conference, then Next | Publication Details (paper title, type, indexing) |
| I6 | Step 4 for a competition, then for a conference | Competition: letter of acceptance or notification only. Conference: also the paper (full text) and proof of indexing |
| I7 | Send a message to an approver; approver opens the dashboard, then reloads | Banner "New message … Shown once; no reply needed" the first time; gone after; notice marked read |
| I8 | Download the Summary of Expenses | PDF titled "Student Grant Support Summary of Expenses", with Type of Activity |
| I9 | Any notification email | Ends with the link to the application and "CCS Student Grant Support: https://ccs.dlsu.edu.ph/student-grants/" |
| I11 | Application form, application page, Summary of Expenses, emails | "Adviser", not "Thesis Adviser" (the privacy notice keeps its wording) |
| I10 | Google Sheet after the next change | Values in the renamed columns (Activity, Type of activity, Activity location); no new duplicate columns |

## Automated tests
`cd server && TEST_DATABASE_URL=postgres://user@127.0.0.1:5432/postgres npm test` needs a PostgreSQL test database. 27 tests (1.0.0-rc.9). They cover sign-in and roles, a whole application to filing, restart persistence, file access, the origin check, roles screen safeguards, signer overlaps, the public file list, the access list CSV, file ownership (a file can be attached only by its uploader, once), and the post-activity report (three uploads, article word limits, missing documents with an explanation, no Per diem, resubmission keeping earlier files, and the RFP email text), and the Dean's approval of the Summary of Expenses (no signature on the grant, approval only by the Dean with a PNG signature, return with remarks, no filing before approval), the upload limit and purge, text limits, rollback after an error, the rc.7 email link, privacy note and history change, the rc.8 security review checks (closed lists, re-routing on resubmit, message limits, PNG signatures, the app's Content-Security-Policy, 413), and the monthly and academic-year report figures. They do not cover the Google link, the privacy checks D5 and D8 to D10, or the layout.
