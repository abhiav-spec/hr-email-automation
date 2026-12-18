# Part 6 – Safety

**Date:** 2026-12-18
**Account:** developer's personal Gmail (test account, test mode on)
**Goal:** make sure nothing goes out twice, nothing incomplete goes out, failures are visible, and a broken sheet raises an alarm instead of silently stopping.
**Result:** done. 7 break-it tests run; 6 passed first time, 1 found a real bug that was fixed and re-tested.

---

## Already built in earlier parts (recap)

| Protection | Where | Part |
|---|---|---|
| One run at a time (script lock) | `Processor.gs`, `Intake.gs` | 2, 3 |
| Never send the same email twice (log check) | `Log.gs` → `alreadySent_` | 3, 5 |
| Missing placeholder → Flagged, not sent | `Templates.gs` | 3 |
| Test mode: every email to the developer only | `Mailer.gs` | 3 |
| 10-minute undo window | `Processor.gs` | 4 |
| Run stops before Google's 6-minute limit | `Processor.gs` | 4 |
| Interview needs date + interviewer, date in future | `Calendar.gs` | 5 |
| No calendar invites to guests in test mode | `Calendar.gs` | 5 |

## Step 1 – Retry once, then Failed

- **What:** if sending fails for any reason other than missing data, the first failure keeps the row **Pending** (logged as **Retry**). The next run tries once more. A second failure marks it **Failed**.
- **How:** `failedAttempts_()` in `Log.gs` counts Retry/Failed log rows for this candidate and template **since the row was last queued**.
- **Why "since last queued":** if HR fixes a problem and re-queues the row, old failures should not count against the new attempt.
- **Why only one retry:** short glitches (Google busy, network) clear on a retry; a real problem would just fail every 10 minutes and fill the log.

## Step 2 – Daily email limit

- **What:** if the daily sending limit is reached, the mailer throws an error starting with `QUOTA:`. The processor leaves the row **Pending**, stops the run, and the email goes out on the next day.
- **Why:** a full quota is not the candidate's fault and not a real failure; marking it Failed would need HR to re-queue by hand.

## Step 3 – Admin alert

- **What:** if a whole run crashes, the script emails the script owner: "[HR Automation alert] Email automation stopped", with the reason.
- **How:** `notifyAdmin_()` in `Mailer.gs`; uses `CacheService` so the same alert is sent **at most once per hour** (the timer runs every 10 minutes).
- **Why:** without it, a crash is only visible in Apps Script → Executions, which nobody watches daily.

## Step 4 – Break-it tests

Test rows ATV-003 to ATV-006 were added (fake, `+alias` addresses). All rows were queued with a change time older than the undo window, then `processPending` was run twice.

| # | Test | Setup | Expected | Result |
|---|---|---|---|---|
| 1 | Duplicate | ATV-002 re-queued as Rejected (rejection already sent) | No second email; state Sent | **Pass**: no new log row, state Sent |
| 2 | Missing date | ATV-003 Round 2 – Scheduled, no date | Flagged, nothing sent | **Pass**: "Missing value for: interview_datetime" |
| 3 | Past date | ATV-004 Round 1 – Scheduled, 1 Dec 2026 | Flagged, nothing sent | **Pass**: "… (date is in the past)" |
| 4 | Cancel meeting | ATV-001 (had a meeting on 19 Dec) → Rejected | Meeting cancelled, rejection sent | **Pass**: log `calendar_cancel` Cancelled + `rejection` Sent |
| 5 | Not ticked | ATV-006 Rejected, send_email unticked | Nothing sent | **Pass**: stays Pending, skipped |
| 6 | Send failure + retry | `on_hold` template switched off, ATV-005 On hold | Run 1: Retry; run 2: Failed | **Pass**: log Retry then Failed |
| 7 | Renamed header | `processing_state` header renamed | Run stops, admin alert | **Failed at first**: see Step 5 |

Run summaries: first run `sent 1, failed or flagged 3, skipped 2`; second run `failed or flagged 1, skipped 1`.

## Step 5 – Bug found and fixed: renamed header stopped emails silently

- **Problem:** with `processing_state` renamed, every row looked like it had no state, so the run skipped them all and finished "successfully". No alert, no error. Emails would have stopped without anyone noticing.
- **Fix:** `processPending` now checks **all required headers** (list in `CONFIG.REQUIRED_CANDIDATE_HEADERS`) and the Email log headers before doing anything. A missing header throws an error, which triggers the admin alert.
- **Re-test:** run stopped with "Header "processing_state" is missing in tab "Candidates". Do not rename or delete header cells." and the alert email was sent.
- **Lesson:** a test that "passes quietly" is not enough; check that failure is visible.

## Step 6 – Restore

- Header renamed back to `processing_state`.
- `on_hold` template switched back on.
- Test rows ATV-003 to ATV-006 kept as examples of Flagged, Failed and skipped rows.

## Step 7 – Manifest

- Added `userinfo.email` scope to `src/appsscript.json` (the script reads the owner's address for test mode, the HR contact and alerts).

---

## Not tested here

- **Daily quota reached:** cannot be forced safely; logic reviewed in code.
- **Lock contention** (two runs at the same second): cannot be forced from the editor; logic reviewed in code.
