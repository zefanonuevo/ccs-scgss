# CCS Student Grant Support (SCGSS)

Student grants (conferences, competitions, exhibits, public fora and other activities) for the College of Computer Studies: application form, automatic routing (Thesis Adviser, Department Chair, Associate Dean, Dean), post-activity report (itemised expenses, one consolidated PDF, the Post-Conference Report, and an article write-up with a poster or social media graphic for CCS News and Events), document verification, the reimbursement report, and filing at the FAO with an RFP number.

**Version 1.0 (release candidate) is a real system**, not the browser simulation of 3.x. The rules, records and files live on a server on the CCS apps VM. Sign-in is the CCS portal's Google sign-in; what a person may do comes from this system's own Roles table.

- `shared/rules.js`: constants, status helpers and form validation, used by both the server and the page.
- `server/`: Node.js, Express and PostgreSQL. `engine.js` (approval rules), `app.js` (HTTP), `db.js` (storage and roles), `users.js` (command-line roles tool), `test/`.
- `js/`, `index.html`: the screens. They keep no data; they call the server.
- `google/Code.gs`: Apps Script that writes the Sheet row, saves files in Drive and sends email. Only the server calls it.
- `deploy/`, `docs/DEPLOY.md`: install and update on the apps VM, Apache path, backups, troubleshooting.
- `docs/USER-MANUAL.md` (students, approvers, staff), `docs/QA-TEST-PLAN.md` (checks after each install), `docs/DATA-PRIVACY.md` (privacy paper for the Data Protection Officer), `docs/DATABASE.md` (tables, what is stored, backup and restore), `docs/WORKFLOW.md` (statuses, approval and reimbursement steps, who can do what).

## Architecture

![SCGSS application architecture: web app, API, rules engine, PostgreSQL, files, Google link](docs/diagrams/architecture.svg)

More diagrams: [infrastructure](docs/diagrams/infrastructure.svg), [database](docs/diagrams/database.svg), [status flow](docs/diagrams/workflow.svg). Each has an editable `.html` source next to it.

## Roles
student, adviser, chair (one per program), assoc (Associate Dean), dean, admin (Administrative Assistant), sysadmin. People are added on the **Roles** tab (or `node server/users.js add <email> <role> [name] [program]`). A signed-in DLSU account with no row is refused.

## Run it locally
`cd server && npm ci && npm test`. The tests use a stub in place of the portal sign-in. The earlier simulation (3.1.2) is still on the `main` branch and at https://zefanonuevo.github.io/ccs-scgss/ until this branch is merged.

## Version history
Every version is in [CHANGELOG.md](CHANGELOG.md) and in the app on the **Versions** tab.

## Design system
Same macOS-style design as [ccs-task-tracker](https://github.com/zefanonuevo/ccs-task-tracker). Colors, shadows, easing, type and the theme switch come from `css/ccs-tokens.css`, a copy of the shared stylesheet in [ccs-design](https://github.com/zefanonuevo/ccs-design) kept in this repo so the page does not depend on another site. To take a design update, copy the new file over it.
