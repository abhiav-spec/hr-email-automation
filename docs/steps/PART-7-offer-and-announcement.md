# Part 7 – Offer, department announcement and interview reminder

**Date:** 2026-12-18
**Account:** developer's personal Gmail (test account, test mode on)
**Goal:** offer email and new-joiner announcement, each behind an HR manager approval; one reminder 24 hours before every interview.
**Result:** done. Full offer flow and reminder tested.

---

## Step 1 – Offer flow (`Offer.gs`)

"Selected – Offer" is handled in **two approved stages** on the same row:

| Stage | Needs | Sends | Row while waiting |
|---|---|---|---|
| 1. Offer | `offer_approved` ticked | `offer` email to the candidate | Pending, `last_email` = "Waiting for HR manager: tick offer_approved" |
| 2. Announcement | `announce_approved` ticked | `joiner_announcement` to every **active** department list | Pending, `last_email` = "… waiting for announce_approved" |

- When both are done the row becomes **Sent** with `last_email` = "offer + joiner_announcement (N departments)".
- **Why two separate approvals:** the offer can go out immediately, while the company-wide announcement can wait (for example until the candidate accepts; an open question in the PRD).
- **Why the row stays Pending:** the 10-minute timer keeps checking it, so the next stage goes out on its own as soon as the box is ticked.
- **One email per department list:** each send is logged with the list address as its marker, so no department gets the announcement twice, and a department added later still gets it on the next run.
- **No active departments** → Flagged ("Departments tab has no active mailing list").
- **Missing department, joining date or reporting manager** → Flagged by the template placeholder check (Part 3).
- **Privacy:** the announcement template contains name, role, department, joining date and reporting manager only; never salary or contact details.

## Step 2 – Approval ticks restart the undo window

- **What:** `offer_approved` and `announce_approved` were added to `WATCHED_HEADERS`.
- **Effect:** ticking a box re-stamps `status_changed_at`, so the email waits 10 minutes. Unticking within that time stops it.
- **Why:** an accidental tick on the wrong row must not send an offer straight away.

## Step 3 – Offer letter: no attachment in version 1

- **Decision:** the offer email does **not** attach a PDF. Template text changed from "Your offer letter … is attached" to "Your formal offer letter will be shared with you separately by our HR team."
- **Why:**
  1. "Should offer letters be attached as PDFs?" is still an open question in the PRD.
  2. Attaching from Drive needs an extra Google Drive permission.
  3. Offer letters are usually personalised and signed by hand; HR sending them separately is safer for now.
- **Later:** can be added with a Drive folder per candidate and `drive.readonly`.

## Step 4 – 24-hour reminders (`Reminders.gs`)

- **What:** `sendReminders()` runs **every hour** (new time-driven trigger installed by `setup()`).
- **Sends `interview_reminder`** when status is Round N – Scheduled, the invite was already sent, `send_email` ticked, Meet link present, and the interview starts **22 to 25 hours** from now.
- **Why a 3-hour window for an hourly job:** an hourly run can never miss an interview, even if one run is delayed.
- **Never twice:** logged with the same marker as the invite (event ID + start time). If the interview is rescheduled, the new time gets its own reminder.
- **Errors:** a failed reminder is logged as Failed; a crash sends an admin alert like `processPending`.

## Step 5 – Processor changes

- `Selected – Offer` now routes to `processOfferRow_()`; new counter "waiting approval" in the run summary.
- Offer errors: missing data → Flagged; other errors → Failed; quota → stays Pending.

## Step 6 – Install

- Pushed to GitHub, loaded into the editor, saved, ran `setup()`.
- Triggers now: On form submit, On edit, `processPending` every 10 minutes, `sendReminders` every hour.
- No new permissions were needed.

## Step 7 – Tests

Two new test rows (fake, `+alias` addresses):
- **ATV-007 Test Offer:** Selected – Offer, Engineering, joining 5 Jan 2027, reporting manager "Test Manager".
- **ATV-008 Test Reminder:** Round 1 – Scheduled for 19 Dec 2026 11:00 (about 24 hours ahead).

| Run | Action | Result |
|---|---|---|
| processPending #1 | no approvals ticked | ATV-007 **waiting approval**; ATV-008 Meet link + invite **Sent** |
| tick `offer_approved` → processPending #2 | | ATV-007 **offer Sent**; announcement waiting |
| tick `announce_approved` → processPending #3 | | **2 announcements Sent** (Engineering, Human Resources); row Sent |
| sendReminders #1 | | ATV-008 **reminder Sent** |
| sendReminders #2 | | **0 sent**: no duplicate |

Inbox (test mode): Round 1 invite, offer, 2 announcements, reminder.

---

## Not tested here

- Approval ticks restarting the undo window: ticks were set through the API, which does not fire the edit trigger. Same mechanism as the status edit tested in Part 4.
