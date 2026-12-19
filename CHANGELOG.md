# Changelog

All notable changes to this project are listed here, newest first.

## [0.10.1] – 2026-12-19

### Changed
- Status emails go out **2 to 3 minutes** after HR's change (2-minute undo window, timer every minute)
- The timer reads the sheet only when an HR edit or a failed send is waiting (`WORK_WAITING` flag), plus a full check every 15 minutes, so a 1-minute timer stays far inside Google's daily trigger-time limit
- Ticking `send_email` now also queues the row

## [0.10.0] – 2026-12-19

### Added
- Zoho Mail sending (`ZohoMail.gs`): with Script Property `MAIL_PROVIDER = zoho`, every email is sent from the company Zoho mailbox through the Zoho Mail API. One-time `zohoConnect()` and `zohoTestSend()` helpers; setup in `docs/SETUP.md` section 3b
- `ADMIN_EMAIL` Script Property for error alerts (alerts always use Gmail, so they still arrive if Zoho fails)
- `setup()` reuses the form that comes with a copied sheet (and refreshes its title, roles and consent text) instead of creating a second form
- Manifest scope `script.external_request` (needed to call the Zoho API)

### Changed
- Company name corrected to **Atavishaala** everywhere (emails, form, docs, process map)

## [0.9.2] – 2026-12-18

### Added
- 3D (isometric) process map: `docs/process-map-3d.svg` + PNG, shown in the README; generator `tools/make_process_map.py`
- Separate interviewer email (`interviewer_brief`): candidate name, ID, email, phone, CV link, round, date, time, duration and Meet link. Sent with every Round 1/2/3 invite and again after a reschedule. A failure is logged and reported to the admin without blocking the candidate's email.

### Changed
- Calendar invitation text is now neutral (role, company, HR contact). Candidate ID and interviewer email are no longer shown to the candidate.

## [0.9.1] – 2026-12-18

Changes from manual end-to-end testing.

### Changed
- "Application received" is sent instantly when the form is submitted (no undo window needed)
- Undo window 10 → 2 minutes; timer every 10 → 5 minutes: HR status emails go out 2 to 7 minutes after a change
- `setup()` re-creates the processPending timer so a new interval takes effect

### Fixed
- New applicants were added at row 501 (below empty checkbox rows) instead of the next free row

## [0.9.0] – 2026-12-18

Feature-complete test version (all 8 parts). 1.0.0 will be the first company (live) install.

### Added
- Part 8: daily HR summary email at 18:00 IST
- `docs/TESTING.md`, `docs/SETUP.md`, `docs/HR-USER-GUIDE.md`, `docs/steps/PART-8-summary-and-testing.md`

## [0.8.0] – 2026-12-18

### Added
- Part 7: offer email and department announcement, each behind an HR manager approval
- 24-hour interview reminders (hourly trigger)
- `docs/steps/PART-7-offer-and-announcement.md`

### Changed
- Approval checkboxes restart the undo window
- Offer template: letter is shared separately (no attachment in version 1)

## [0.7.0] – 2026-12-18

### Added
- Part 6: retry once before Failed, daily-quota handling, admin alert email on crash
- `docs/steps/PART-6-safety.md` with 7 break-it test results

### Fixed
- A renamed or deleted header no longer stops emails silently: required headers are checked before every run

## [0.6.0] – 2026-12-18

### Added
- Part 5: Google Calendar events with Meet links for interview rounds; reschedule moves the same event; cancel on Rejected/Withdrawn
- Calendar advanced service and scopes in `appsscript.json`
- `docs/steps/PART-5-google-meet.md`

### Changed
- Duplicate check for invites uses event ID + start time

## [0.5.0] – 2026-12-18

### Added
- Part 4: edit watcher (`onEditInstalled`), 10-minute undo window, timer running `processPending` every 10 minutes
- Automatic emails for Rejected, On hold and Withdrawn; "No email" state for Selected statuses
- `docs/steps/PART-4-status-automation.md`

## [0.4.0] – 2026-12-18

### Added
- Part 3: template engine with placeholders, MailApp mailer with test mode, email log, `processPending`
- 10 email templates (sheet + `templates/TEMPLATES.md`)
- `docs/steps/PART-3-basic-email.md`

## [0.3.0] – 2026-12-18

### Added
- Part 2: Google Form for applications, intake trigger, candidate ID generation, duplicate check
- `docs/steps/`: detailed step-by-step build notes (what, how, why) for Parts 1 and 2

### Fixed
- Script works when standalone: opens the sheet by `SPREADSHEET_ID` Script Property

## [0.2.0] – 2026-12-18

### Added
- Part 1: test Google Sheet with Candidates, Email templates, Departments and Email log tabs
- `sheet-structure.md` describing every tab, column, dropdown and status

## [0.1.0] – 2026-12-18

### Added
- README, PRD and TRD
- Repository layout for code, templates and documentation
- Development log with the 8-part build plan
