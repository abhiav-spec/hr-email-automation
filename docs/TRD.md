# TRD: HR recruitment email automation (Apps Script)

Dec 18, 2026 · @Abhinav

This document describes how the system in the PRD will be built: a Google Apps Script bound to the HR Google Sheet, using Gmail, Google Calendar and Google Meet inside Atavishaala’s Google Workspace.

## Why Google Apps Script

Apps Script is chosen because it is free, needs no server, and runs inside the Google Workspace that already holds the sheet, mailbox, calendar and Meet.

- **No cost.** Included with Google Workspace; no hosting, licences or paid connectors.
- **No infrastructure.** Google runs the code and the schedule 24/7; nothing to host, patch or monitor at server level.
- **Data stays inside the company.** Candidate data never leaves Atavishaala’s Google account, which simplifies IT and privacy approval.
- **Native access to every service needed.** Sheets, Gmail, Calendar, Meet and Drive are built-in services, so no OAuth client or Google Cloud project has to be set up.
- **Simple for HR.** HR keeps working in a Google Sheet they already know.
- **Fast to build.** Plain JavaScript in a browser editor; about 2 working days of coding.

| Option | Cost | Setup effort | Data location | Fit for version 1 |
| --- | --- | --- | --- | --- |
| **Google Apps Script** | Free | Low: built into the sheet | Company Google account | Best fit |
| Python + Google APIs | Free code, hosting needed | Medium: Cloud project, OAuth, server or Cloud Run | Google Cloud or a server | Good for later growth |
| Zapier or Make | Paid as volume grows | Low | Third-party service | Hard to build undo window, locks, approvals |
| HR software (Zoho Recruit, Keka) | Licence fee | Medium | Vendor | Less control over the custom flow |

If volume or features outgrow Apps Script (thousands of applications a month, a custom dashboard, interviewer logins), the same design can move to a Python or Node.js backend with a database, keeping Gmail and the Calendar API.

## Architecture

Everything runs inside Atavishaala’s Google Workspace: the sheet holds the data, and one script bound to it reads changes and calls Gmail, Calendar and Drive.

*Diagram: One Apps Script bound to the sheet drives every Google service (architecture · one bound script, five Google services)*

The script reads and writes the sheet in both directions: it reads statuses and interview details, and writes back Meet links, event IDs and log rows. Calendar also sends its own invite to the candidate and interviewer.

## Tech stack

The whole system uses Google’s own services plus two optional developer tools; nothing needs to be bought.

| Layer | Technology | Used for |
| --- | --- | --- |
| Language and runtime | Google Apps Script (JavaScript, V8 runtime) | All automation logic |
| Script type | Container-bound script on the HR Google Sheet | Code lives with the data it manages |
| Data store | Google Sheets (`SpreadsheetApp`) | Candidates, templates, departments, log |
| Application intake | Google Forms (`onFormSubmit` trigger), or website form posting to the sheet | New candidate rows |
| Email | `MailApp` | Candidate emails and department announcement |
| Meetings | Google Calendar Advanced Service (Calendar API v3) | Events with Google Meet links and guest invites |
| Files | `DriveApp` | Attach offer letter PDFs, link CVs |
| Scheduling | Installable triggers (`ScriptApp`): time-driven, `onEdit`, `onFormSubmit` | Running the automation without anyone present |
| Concurrency and config | `LockService`, `PropertiesService` | One run at a time; settings such as undo window |
| Code management (optional) | `clasp` + Git | Version history and backups outside Google |

## Data model

The sheet has four tabs; columns are found by header name, never by position, so HR adding or moving a column does not break the script.

### Candidates tab (one row per candidate)

| Column | Type | Written by | Notes |
| --- | --- | --- | --- |
| `candidate_id` | Text, e.g. ATV-001 | Script | Unique key; never the row number |
| `name`, `email`, `phone`, `role`, `cv_link` | Text | Form | Email validated on intake |
| `status` | Dropdown | HR | Values in the status list below |
| `interview_datetime` | Date-time | HR | Asia/Kolkata time zone |
| `interview_duration_min` | Dropdown: 30, 45, 60 | HR | Event length |
| `interviewer_email` | Text | HR | Added as Calendar guest |
| `send_email` | Checkbox | HR | Must be ticked for a send |
| `department`, `joining_date`, `reporting_manager` | Dropdown, date, text | HR | Used in offer and announcement |
| `offer_approved`, `announce_approved` | Checkbox | HR manager | Gates for FR-12 and FR-16 |
| `meet_link`, `calendar_event_id` | Text | Script | Protected column |
| `status_changed_at` | Date-time | Script (`onEdit`) | Starts the 10-minute undo window |
| `processing_state` | Text: Pending, Sent, Failed, Flagged | Script | Protected column |
| `last_email`, `last_email_at` | Text, date-time | Script | Protected column |

### Status values

`Applied` · `Round 1 – Scheduled` · `Round 1 – Selected` · `Round 2 – Scheduled` · `Round 2 – Selected` · `Round 3 – Scheduled` · `Selected – Offer` · `Rejected` · `On hold` · `Withdrawn`

### Other tabs

| Tab | Columns | Purpose |
| --- | --- | --- |
| Email templates | `status`, `template_key`, `recipient_type`, `subject`, `body_html`, `active` | One row per email; HR edits wording here |
| Departments | `department`, `mailing_list_email`, `active` | Recipients of the announcement |
| Email log | `timestamp`, `candidate_id`, `template_key`, `to`, `result`, `error`, `event_id` | Append-only record of every send |

## Script modules

The code is split into small files by job, so each part can be tested and changed on its own.

| File | Main functions | Responsibility |
| --- | --- | --- |
| `Config.gs` | `getConfig()` | Sheet names, undo window (10 min), time zone, sender name, test mode flag |
| `Sheet.gs` | `getCandidates()`, `updateRow()`, `colIndex(header)` | Read and write rows by header name and `candidate_id` |
| `Triggers.gs` | `onEditInstalled(e)`, `onFormSubmitInstalled(e)`, `setupTriggers()` | Stamp status changes, add new applicants, install triggers once |
| `Processor.gs` | `processQueue()` | Main 10-minute job: picks due rows and routes each to the right action |
| `Rules.gs` | `actionFor(row)` | Maps status to template, calendar action and approval gate |
| `Calendar.gs` | `createInterview()`, `updateInterview()`, `cancelInterview()` | Calendar events with Meet links, guests, reschedule, cancel |
| `Mailer.gs` | `renderTemplate()`, `sendCandidateEmail()`, `sendAnnouncement()` | Fill placeholders, send through `MailApp`, attach files |
| `Log.gs` | `logSend()`, `alreadySent()` | Append to Email log; duplicate check |
| `Jobs.gs` | `sendReminders()`, `dailySummary()` | 24-hour reminders and HR’s daily report |
| `Validate.gs` | `checkRequired(row, action)` | Required-field and email-format checks |

## Triggers and processing logic

An edit only marks a row as pending; a separate timed job sends, so HR always gets a 10-minute undo window and no email is sent from inside an edit.

| Trigger | Type | Runs | Does |
| --- | --- | --- | --- |
| `onFormSubmitInstalled` | Installable, form submit | On each application | Adds row, assigns `candidate_id`, sets status Applied and pending |
| `onEditInstalled` | Installable, on edit | On each HR edit | If `status` or interview time changed: stamp `status_changed_at`, set `processing_state` = Pending |
| `processQueue` | Time-driven | Every minute; reads the sheet only when an edit is waiting, plus a full check every 15 minutes (10 minutes in the first plan) | Processes due rows (steps below) |
| `sendReminders` | Time-driven | Every hour | Reminder for interviews starting in 23–24 hours |
| `dailySummary` | Time-driven | Daily, 6 PM IST | Email to HR: sent, failed and flagged rows |

**What `processQueue` does on each run**

1. Takes the script lock; if another run holds it, exits.
2. Selects rows where `processing_state` = Pending and `status_changed_at` is at least 2 minutes old (`UNDO_MINUTES`).
3. Skips rows where `send_email` is not ticked.
4. Looks up the action for the status (`Rules.gs`).
5. Checks approval gates: offer needs `offer_approved`; announcement needs `announce_approved`.
6. Validates required fields; if missing, sets Flagged and moves on.
7. Checks the Email log; if this template was already sent for this status, sets Sent and moves on.
8. For a Scheduled status: creates or updates the Calendar event and writes `meet_link` and `calendar_event_id`.
9. For Rejected or Withdrawn: cancels any upcoming event.
10. Renders the template and sends the email.
11. Writes a log row, sets `processing_state` = Sent (or Failed with the error) and updates `last_email`.
12. Stops early if about 5 minutes have passed, leaving the rest for the next run.

## Google Calendar and Meet integration

Meet links come from the Calendar API: the script creates an event on the HR calendar with a conference request, and Google returns the Meet link.

- **Service:** Calendar Advanced Service (Calendar API v3), enabled in the Apps Script project.
- **Create:** `Calendar.Events.insert(event, 'primary', {conferenceDataVersion: 1, sendUpdates: 'all'})`, where the event holds the title (“Round 1 interview – {Name} – {Role}”), start and end in Asia/Kolkata, guests (candidate + interviewer), and `conferenceData.createRequest` with `conferenceSolutionKey.type = 'hangoutsMeet'` and a unique `requestId` (the candidate ID plus round).
- **Store:** the returned `hangoutLink` goes to `meet_link`; the event `id` goes to `calendar_event_id`.
- **Reschedule:** when HR changes `interview_datetime`, `Calendar.Events.patch` moves the same event; the Meet link stays the same and guests get an update.
- **Cancel:** on Rejected or Withdrawn, an upcoming event is deleted with `sendUpdates: 'all'`.
- **Next round:** each Scheduled status creates a new event for that round.
- **Out of scope for version 1:** checking whether the interviewer is free; HR picks the slot.

## Email engine and templates

Emails are built from the Email templates tab at send time, so HR’s wording changes take effect on the next email without a code change.

- **Sending:** `MailApp.sendEmail({to, subject, htmlBody, name: 'Atavishaala HR', replyTo, attachments})`. The script runs as the HR mailbox, so emails come from that address.
- **Why `MailApp`, not `GmailApp`:** `MailApp` only needs permission to send mail, while `GmailApp` asks for full access to the mailbox.
- **Placeholders:** `{Name}`, `{Role}`, `{Round}`, `{InterviewDate}`, `{InterviewTime}`, `{Duration}`, `{MeetLink}`, `{JoiningDate}`, `{Department}`, `{ReportingManager}`, `{HRContact}`.
- **Unknown or empty placeholder:** the email is not sent; the row is Flagged with the field name.
- **Escaping:** values from the sheet are HTML-escaped before being placed in the body.
- **Offer letters:** attached as a PDF from a Drive folder named by `candidate_id`.
- **Announcement:** one email to each active department mailing list (or one all-staff list), sent once per candidate.
- **Plain-text fallback:** every HTML email also carries a plain-text body.
- **Test mode:** when on, every email goes to a test address instead of the real recipient.

## Error handling, locking and duplicate protection

Every send is checked before it happens and recorded after, so a failure is visible and a retry never sends twice.

| Problem | How the script handles it |
| --- | --- |
| Two runs at once | `LockService.getScriptLock().tryLock(30000)`; a run without the lock exits |
| Same email twice | Before sending, `alreadySent(candidate_id, template_key, status_changed_at)` checks the log |
| Wrong status by mistake | 10-minute undo window from `status_changed_at`; a new change restarts it |
| Missing fields | Row set to Flagged with the missing field named; nothing sent |
| Send or Calendar error | Caught; retried once on the next run; then Failed with the error text, and listed in the daily summary |
| Run near 6-minute limit | Loop stops after about 5 minutes; remaining rows wait for the next run |
| Daily email quota low | `MailApp.getRemainingDailyQuota()` checked; if too low, rows stay Pending until the next day |
| HR edits a protected column | Protected ranges allow only the script owner to edit system columns |
| Header renamed or deleted | Script stops and emails HR and the developer, naming the missing header |

## Security, OAuth scopes and data privacy

The script asks only for the permissions it uses, listed explicitly in `appsscript.json`, and runs as the HR mailbox.

| OAuth scope | Why |
| --- | --- |
| `https://www.googleapis.com/auth/spreadsheets.currentonly` | Read and write only this sheet |
| `https://www.googleapis.com/auth/script.send_mail` | Send email through `MailApp` |
| `https://www.googleapis.com/auth/calendar.events` | Create, move and cancel interview events with Meet links |
| `https://www.googleapis.com/auth/drive.readonly` | Attach offer letter PDFs |
| `https://www.googleapis.com/auth/script.scriptapp` | Install and run triggers |

- **Ownership:** the sheet, script and triggers belong to the HR mailbox or a company shared drive, never a personal account.
- **Access:** only named HR staff can open the sheet; link sharing is off.
- **Authentication:** the HR mailbox uses 2-step verification; no passwords are stored in code.
- **Configuration:** settings live in Script Properties, not in the code.
- **Privacy (DPDP Act):** the careers form states how data is used; the announcement never includes salary or contact details; a monthly job clears rejected candidates’ personal data after the retention period HR sets.
- **Audit:** the Email log is append-only and protected.

## Limits and quotas

Google’s published Apps Script limits are far above expected hiring volume when the script runs on a Google Workspace account.

| Limit | Free Gmail account | Google Workspace account | Our design |
| --- | --- | --- | --- |
| Email recipients per day | 100 | 1,500 | Quota checked before sending |
| Email recipients per day within the company domain | 100 | 2,000 | Covers department announcements |
| Recipients per message | 50 | 50 | One email per department list |
| Script runtime per run | 6 min | 6 min | Loop stops after about 5 min |
| Total trigger runtime per day | 90 min | 6 hr | 144 short runs a day use a small share |
| Calendar events created per day | 5,000 | 10,000 | One per interview |

Google can change these values; they are re-checked before go-live. Sources: [Apps Script quotas](https://developers.google.com/apps-script/guides/services/quotas).

## Testing plan

All testing happens on a separate test copy of the sheet with test mode on, so no real candidate or department receives anything.

| Test | What is checked | Pass when |
| --- | --- | --- |
| Each status | All 10 templates send with correct placeholders | Right email, right recipient, no empty fields |
| Meet creation | Event, Meet link, guests | Link in sheet and email; event in both calendars |
| Reschedule | Change interview time | Same event moved; guests notified |
| Cancel | Set Rejected after scheduling | Event removed; rejection sent |
| Undo window | Change status, revert within 10 min | No email sent |
| Duplicates | Run `processQueue` twice; re-tick checkbox | One email only |
| Missing fields | Scheduled without date or interviewer | Row Flagged; nothing sent |
| Approval gates | Offer and announcement without ticks | Nothing sent until ticked |
| Failure path | Invalid email address | Row Failed; listed in daily summary |
| Reminder | Interview set 24 hours ahead | One reminder with Meet link |
| Volume | 200 test rows in one run | Runs finish under 6 minutes; no duplicates |

After testing, a one-week pilot runs on one real job role with HR checking every email.

## Deployment and maintenance

Deployment means authorising the script once and turning on its triggers; there is no server or build step.

**Deployment steps**

1. IT creates the HR mailbox, enables Apps Script, Calendar and Meet, and sets up department mailing lists.
2. Create the live sheet in the HR mailbox with the four tabs, dropdowns, checkboxes and protected ranges.
3. Open Extensions → Apps Script, add the code files, and enable the Calendar Advanced Service.
4. Set Script Properties (sender name, HR contact, undo window, test mode on).
5. Signed in as the HR mailbox, run `setupTriggers()` once and click Allow on Google’s permission screen.
6. Run the full test plan on a test copy.
7. Turn test mode off on the live sheet and start the pilot.

**Maintenance**

- **Wording changes:** HR edits the Email templates tab; no code change.
- **Code changes:** edited in the Apps Script editor; tried on the test copy first. Apps Script version history keeps earlier code.
- **Backups:** optional `clasp` + Git copy of the code, if the company requires a repository.
- **Monitoring:** daily summary email to HR; Apps Script Executions page for errors.
- **Handover:** a short guide covering setup, triggers and common errors, stored with the sheet.

## Open technical questions

These need answers from IT or HR before coding starts.

- [ ] Is Atavishaala on Google Workspace? If not, free-account limits apply (100 emails a day, 60-minute group Meet calls).
- [ ] Does Workspace admin policy allow Apps Script and the Calendar Advanced Service for the HR mailbox?
- [ ] Will applications come through a Google Form, or does the existing website form need to post into the sheet?
- [ ] Are department mailing lists available as Google Groups, or one all-staff list?
- [ ] Where will offer letter PDFs be stored, and who creates them?
- [ ] Does the company require code to be kept in GitHub or Bitbucket?
- [ ] How long should rejected candidates’ data be kept before clean-up?
