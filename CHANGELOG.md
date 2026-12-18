# Changelog

All notable changes to this project are listed here, newest first.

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
