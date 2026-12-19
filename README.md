# HR Email Automation

Automatic candidate emails for the HR department, built with **Google Apps Script** on a Google Sheet.

HR updates a candidate's status in the sheet, and the system:

- sends the right email from an approved template (application received, interview invites, rejection, offer)
- creates a Google Calendar event with a **Google Meet link** for each interview and invites the candidate and interviewer
- sends a reminder 24 hours before each interview
- sends a formal new-joiner announcement to every department after final selection (with HR manager approval)
- logs every email and alerts HR about failures

## Process map

![3D process map of the HR email automation](docs/process-map-3d.svg)

A PNG copy is in [`docs/process-map-3d.png`](docs/process-map-3d.png). To change the map, edit and run `python3 tools/make_process_map.py docs/process-map-3d.svg`.

## How it works

```
Careers form ─▶ Google Sheet ◀─▶ Apps Script ─▶ Calendar + Meet
                    ▲                  │
                 HR team               └─▶ Gmail ─▶ Candidate / Departments
```

1. A candidate applies; a row is added with status **Applied**.
2. HR changes the status (for example **Round 1 – Scheduled**) and fills in date, time and interviewer.
3. After a 10-minute undo window, the script creates the Meet link and sends the email.
4. Every send is written to the **Email log** tab.

## Tech stack

- Google Apps Script (JavaScript, V8 runtime), bound to the Google Sheet
- Google Sheets, Gmail (`MailApp`), Google Calendar Advanced Service (Meet), Google Drive
- Installable triggers: time-driven, `onEdit`, `onFormSubmit`
- Optional: `clasp` to sync code with this repository

No server, hosting or paid tools are needed.

## Repository layout

| Path | Contents |
|---|---|
| `src/` | Apps Script code (`.gs` files) and `appsscript.json` |
| `templates/` | Email templates |
| `docs/PRD.md` | Product requirements |
| `docs/TRD.md` | Technical design |
| `docs/DEV-LOG.md` | Short summary of each part, problems and fixes |
| `docs/steps/` | Detailed step-by-step notes for each part: what, how and why |
| `docs/SETUP.md` | Install guide |
| `docs/HR-USER-GUIDE.md` | Guide for HR users |
| `docs/TESTING.md` | Test checklist and results |
| `sheet-structure.md` | Tabs, columns and dropdown values |
| `CHANGELOG.md` | Changes by date and version |

## Status

**Version 0.10.1: live in the company account.** Emails are sent from the company Zoho mailbox. Applicants get their email instantly; status emails go out 2 to 3 minutes after HR's change; interviewers get their own email (see [`CHANGELOG.md`](CHANGELOG.md) and [`docs/TESTING.md`](docs/TESTING.md)).

Next: install in the company account using [`docs/SETUP.md`](docs/SETUP.md), pilot with one job role, then switch test mode off.

HR team: see [`docs/HR-USER-GUIDE.md`](docs/HR-USER-GUIDE.md).

> Internal project. Do not commit real candidate data, passwords or API keys to this repository.
