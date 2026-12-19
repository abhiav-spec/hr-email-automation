# Part 5 – Google Meet

**Date:** 2026-12-18
**Account:** developer's personal Gmail (test account, test mode on)
**Goal:** when HR schedules an interview round, a Google Calendar event with a Meet link is created automatically and the invite email carries that link.
**Result:** done. Meet link created, invite sent, reschedule moved the same meeting.

---

## Step 1 – Calendar code (`Calendar.gs`)

- **`checkInterviewFields_(row)`:** interview date and interviewer email must be filled, and the date must be in the future. Otherwise the error starts with "Missing value for: …", so the row becomes **Flagged** and nothing is sent (requirement FR-5).
- **`upsertInterviewEvent_(row, round)`:**
  - Creates an event on the HR calendar: title "Round N interview – Name – Role", start and end in Asia/Kolkata, length from `interview_duration_min` (default 45).
  - Asks Google for a Meet link (`conferenceData.createRequest`, type `hangoutsMeet`).
  - Stores the candidate ID and round inside the event (`extendedProperties.private`), so the script can later recognise its own event.
  - If an event for the **same round** already exists, it **moves** that event instead of creating a second one. The Meet link stays the same.
  - If Google has not finished the Meet link yet, it waits 2 seconds and reads the event again.
- **`cancelUpcomingInterview_(row)`:** deletes the candidate's event only if it is still in the future. Past interviews stay on the calendar as a record.
- **Why the Calendar API (advanced service) and not `CalendarApp`:** only the Calendar API can create a Meet link.

## Step 2 – Test-mode safety for calendar invites

- **What:** in test mode the event is created **without guests** and with `sendUpdates: 'none'`. The description lists who would be invited in live use.
- **Why:** calendar invitations are sent by Google directly to guests, not through our mailer, so test mode in `Mailer.gs` cannot catch them. Without this rule, testing in the company account could send real calendar invites to real candidates.
- **Live mode:** candidate and interviewer are added as guests and Google sends them the invite (`sendUpdates: 'all'`).

## Step 3 – Processor changes (`Processor.gs`)

- **Status table:** Round 1/2/3 – Scheduled now send `round1_invite` / `round2_invite` / `round3_invite`; Rejected and Withdrawn also cancel any upcoming interview.
- **Order for an interview row:** check fields → create or move the event → write `meet_link` and `calendar_event_id` to the sheet → send the invite with `{MeetLink}` filled in → log.
- **Cancellations** are logged as `calendar_cancel` with result **Cancelled**.

## Step 4 – Duplicate check that allows reschedules (`Log.gs`)

- **Problem:** the old check ("this template was already sent to this candidate") would block the new invite after a reschedule.
- **Fix:** for invites, the log's `event_id` column stores **event ID + start time** (for example `abc123|2026-12-19T09:30:00.000Z`). `alreadySent_()` matches on that marker.
- **Effect:** the same invite for the same time is never sent twice, but a new time gets a new invite.

## Step 5 – Manifest

- **What:** `src/appsscript.json` now lists the Calendar advanced service and the scopes `script.send_mail` and `calendar.events`.
- **Why:** documents exactly what the project needs, for the company install.

## Step 6 – Install

1. Pushed to GitHub, loaded the commit into the Apps Script editor, saved.
2. **Services → + → Google Calendar API (v3, identifier `Calendar`) → Add.** The developer clicked **Add** personally, because adding a Google API means agreeing to the Google APIs Terms of Service.
3. First run asked for the **Calendar** permission; the developer clicked Allow.

## Step 7 – Test: schedule an interview

- **Set on ATV-001** (through the Sheets API): status **Round 1 – Scheduled**, date 19 Dec 2026 11:00, duration 45, interviewer `<your-gmail>+interviewer@gmail.com`, send_email ticked, state Pending, change time older than the undo window.
- **Why set the state by hand:** edits through the API do not fire the edit trigger (see Part 4), so the queueing that the trigger normally does was done directly.
- **Result:**
  - `meet_link` = a real `https://meet.google.com/…` link
  - `calendar_event_id` filled
  - state **Sent**, `last_email` = round1_invite
  - Email log: round1_invite **Sent**, marker `<event id>|2026-12-19T05:30:00.000Z` (11:00 IST)
  - Inbox: "[TEST] Round 1 interview for Software Developer at Atavishaala" with the Meet link
  - Google Calendar: event "Round 1 interview – Test Candidate One – Software Developer" on 19 Dec

## Step 8 – Test: reschedule

- **Changed** the interview time to 19 Dec 15:00 and queued the row again.
- **Result:**
  - **Same** event ID and **same** Meet link (the meeting was moved, not duplicated)
  - New Email log row, round1_invite **Sent**, marker `…|2026-12-19T09:30:00.000Z` (15:00 IST)
  - New invite email with the new time

---

## Not yet tested

- **Cancel on Rejected / Withdrawn:** code is in place; will be tested in Part 6 with the other safety tests.
- **Live-mode guest invitations:** only testable in live mode; will be checked during the company pilot.
