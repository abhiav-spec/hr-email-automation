# Development log

A record of what was built in each part, how it was tested, problems found and how they were fixed.
Newest entries at the bottom of each part.

## Build plan

Development happens first in a personal Google account with fake candidates only, then moves to the company account.

| Part | Scope | Status |
|---|---|---|
| 1 | Sheet setup: 4 tabs, columns, dropdowns, checkboxes | Done |
| 2 | Application intake: Google Form linked to the sheet, candidate ID | Done (form submission test pending) |
| 3 | Basic email sending: template engine, placeholders, "Application received" | Done |
| 4 | Status automation: onEdit trigger, 10-minute undo window, timed job, candidate emails | Done |
| 5 | Google Meet: calendar event, Meet link, guests, reschedule, cancel | Done |
| 6 | Safety: duplicate check, required fields, lock, email log, failure handling | Done |
| 7 | Offer approval, offer email, department announcement, 24-hour reminder | Done |
| 8 | Daily summary and full test checklist | Done |

## Planning – 2026-12-18

- PRD and TRD written and stored in `docs/`.
- Stack chosen: Google Apps Script (free, no server, data stays in Google Workspace).
- Decided: no real candidate data in the test account; test emails only to the developer's own addresses.

## Part 1 – Sheet setup – 2026-12-18

**Built:**
- Google Sheet "HR Recruitment – TEST" in the personal test account, time zone Asia/Kolkata.
- 4 tabs: Candidates (22 columns), Email templates (10 template rows, wording pending), Departments, Email log.
- Dropdowns: status (10 values), interview duration (30/45/60), department (from Departments tab), template recipient type.
- Validation: email format on candidate, interviewer and mailing-list emails; valid dates on interview date-time and joining date.
- Checkboxes: send_email, offer_approved, announce_approved, template and department `active`.
- Colour-coded header (form / HR / HR manager / script); frozen header and first two columns.
- Warning-only protection on the header row, script columns and the Email log tab.
- Test data: 2 fake candidates and 2 departments, all using `+alias` addresses of the developer's Gmail.
- Full layout documented in `sheet-structure.md`.

**Tested:** read back the sheet; dropdowns, checkboxes and validation rules are in place on the Candidates tab.

**Problems and fixes:**
- Locale `en_IN` is not accepted by the Sheets API; used `en_GB` (day-month date order) with time zone Asia/Kolkata.

**Decisions:**
- "Round N – Selected" sends no email on its own; the next invite goes out when HR sets "Round N+1 – Scheduled" with a date. This keeps every invite tied to a real date and Meet link.
- Protection is warning-only in the test account (single owner). In the company account, script columns will be locked to the HR mailbox.

**Next:** Part 2 – application intake (Google Form linked to the sheet, candidate ID).

## Part 2 – Application intake – 2026-12-18

Full step-by-step notes: [steps/PART-2-application-intake.md](steps/PART-2-application-intake.md)

**Built:**
- `Config.gs`, `Sheet.gs`, `Intake.gs`, `Setup.gs`, `Menu.gs`, `appsscript.json` in `src/`.
- Google Form "Atavishaala – Job Application" (6 questions, CV as a link, consent checkbox) created by `setup()` and linked to the sheet.
- Installable on-form-submit trigger: each answer becomes a Candidates row with the next ATV- ID, status Applied, state Pending.
- Duplicate applications (same email + role) are marked Flagged and get no email.

**Tested:** `setup()` ran successfully; form, "Form responses 1" tab and trigger exist. Test application still to do.

**Problems and fixes:**
- The project was created standalone, not bound to the sheet → `getActiveSpreadsheet()` was null. Added `getSpreadsheet_()` with a `SPREADSHEET_ID` Script Property fallback.
- Manifest could not be shown in the editor → default permissions used in the test account (full Sheets access). Apply `src/appsscript.json` in the company account.

**Next:** submit a test application, then Part 3 – basic email sending.

## Part 3 – Basic email sending – 2026-12-18

Full step-by-step notes: [steps/PART-3-basic-email.md](steps/PART-3-basic-email.md)

**Built:**
- `Templates.gs` (placeholders, HTML escaping, missing-value check), `Mailer.gs` (MailApp, test mode), `Log.gs` (email log, duplicate check), `Processor.gs` (`processPending`).
- All 10 templates written in the Email templates tab; reference copy in `templates/TEMPLATES.md`.

**Tested:** `processPending` sent "Application received" for ATV-001 to the test address; row marked Sent; Email log row written.

**Problems and fixes:** none. New "Send email" permission granted by the developer.

**Next:** Part 4 – status automation (timer, undo window, all candidate emails), starting with an end-to-end form test.

## Part 4 – Status automation – 2026-12-18

Full step-by-step notes: [steps/PART-4-status-automation.md](steps/PART-4-status-automation.md)

**Built:**
- `Triggers.gs`: `onEditInstalled` stamps `status_changed_at` and queues the row when status or interview date changes.
- `Processor.gs`: status-action table, undo window (`UNDO_MINUTES`, default 10), 5-minute run limit, "No email" state.
- `setup()` installs an On edit trigger and a 10-minute timer for `processPending`.
- Rejected, On hold and Withdrawn now send automatically.

**Tested:** HR-style edit of ATV-002 to Rejected → queued → held during undo window → sent by the time-driven trigger with no manual run.

**Problems and fixes:** typing a value into a dropdown cell in the browser did not save it; selecting from the dropdown did. No code change needed.

**Open:** `UNDO_MINUTES = 2` in the test account; end-to-end form test still to run.

**Next:** Part 5 – Google Meet (calendar event, Meet link, invites, reschedule, cancel).

## Part 5 – Google Meet – 2026-12-18

Full step-by-step notes: [steps/PART-5-google-meet.md](steps/PART-5-google-meet.md)

**Built:**
- `Calendar.gs`: field check, create-or-move event with Meet link, cancel upcoming event.
- Round 1/2/3 – Scheduled now send invites with the Meet link; Rejected and Withdrawn cancel upcoming interviews.
- Duplicate check uses event ID + start time for invites, so reschedules get a new invite.
- Test mode creates events without guests and sends no calendar invitations.

**Tested:** Round 1 scheduled → Meet link + invite; reschedule → same event and link moved, new invite.

**Problems and fixes:** none in code. The Calendar advanced service and its permission were added by the developer.

**Next:** Part 6 – safety tests (duplicates, missing fields, failures, cancel), then Part 7.

## Part 6 – Safety – 2026-12-18

Full step-by-step notes: [steps/PART-6-safety.md](steps/PART-6-safety.md)

**Built:** retry once then Failed; daily-quota handling (row stays Pending); admin alert email on crash (max once per hour); required-header check before every run.

**Tested:** 7 break-it tests: duplicate, missing date, past date, cancel meeting on rejection, unticked send_email, failure with retry, renamed header.

**Problems and fixes:** a renamed header made every row look empty, so emails stopped silently. Added a required-header check that stops the run and sends an alert. Re-tested: alert works.

**Next:** Part 7 – offer approval, offer email, department announcement, 24-hour reminder.

## Part 7 – Offer, announcement, reminder – 2026-12-18

Full step-by-step notes: [steps/PART-7-offer-and-announcement.md](steps/PART-7-offer-and-announcement.md)

**Built:** `Offer.gs` (two-stage offer + announcement behind `offer_approved` / `announce_approved`), `Reminders.gs` (hourly, 22–25 h window, never twice), approval ticks watched by the edit trigger, hourly trigger in `setup()`.

**Tested:** offer waited for approval → offer sent → announcement sent to 2 departments; reminder sent once, second run sent 0.

**Decisions:** no PDF attachment in version 1; offer template now says the letter follows separately.

**Next:** Part 8 – daily HR summary and the full test checklist.

## Part 8 – Daily summary and final testing – 2026-12-18

Full step-by-step notes: [steps/PART-8-summary-and-testing.md](steps/PART-8-summary-and-testing.md)

**Built:** `Summary.gs` (daily HR summary at 18:00 IST); `TESTING.md` (31 tests), `SETUP.md` (company install), `HR-USER-GUIDE.md`.

**Tested:** summary email listed today's counts, the 3 Flagged/Failed test rows and the upcoming interview. 5 triggers, 0% errors.

**Clean-up:** `UNDO_MINUTES` back to 10.

**Open:** real form submission test; live-mode calendar invitations during pilot; repository visibility.

## Manual testing and fixes – 2026-12-18

**Found by manual testing:**
- New form rows were added at row 501, below empty checkbox rows → `appendRowByHeaders_` now uses the last row with data in column A.
- Applicants waited up to 20 minutes for "Application received" → now sent instantly by the form trigger.
- HR emails took 10 to 20 minutes → undo window 2 minutes and timer every 5 minutes (2 to 7 minutes in total).
- Candidate and interviewer received the same Google Calendar text, and the interviewer had no briefing → new `interviewer_brief` email; calendar text made neutral.
- Typing into `processing_state` or entering a date without a time stops or misplaces an email → covered in the HR user guide (grey columns, always add a time).

**Tested:** live mode, real addresses: instant application email, Round 1 invite with Meet link, 5-minute timer with 0% errors. Test data cleared afterwards.

**Next:** team testing in the personal account, then company install (SETUP.md).

## Company install (Zoho Mail) – 2026-12-19

**Done:**
- Company Google account created by HR (owns the sheet, script, form and Meet links).
- Tested sheet copied into it; test data and personal test addresses removed; sheet renamed "Atavishaala – HR Recruitment".
- New Apps Script project "Atavishaala HR Email Automation": v0.10.0 code, manifest (Calendar service, external-request scope), 5 triggers.
- `setup()` reused the form that came with the copied sheet and corrected its name to Atavishaala.
- Zoho Mail (India data centre) connected through a Self Client; `zohoConnect` saved the refresh token and account ID; `zohoTestSend` delivered from the careers mailbox.
- `MAIL_PROVIDER = zoho`; `TEST_MODE = true` (all emails go to the careers mailbox until the pilot check).

**Who did what:** HR signed in, approved Google and Zoho permissions, and pasted the Zoho keys; everything else was scripted.

**Tested (test mode):** form submission → row ATV-001 → "Application received" sent through Zoho in 8 seconds.

**Live:** `TEST_MODE = false` on 2026-12-19 20:00 IST. Emails now go to real candidates and interviewers from the careers mailbox.

**Next:** Round 1 test with an interviewer; switch off the personal test system's timers.

<!-- Add an entry per part:
## Part N – <title> – <date>
**Built:**
**Tested:**
**Problems and fixes:**
**Next:**
-->
