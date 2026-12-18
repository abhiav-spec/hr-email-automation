# Part 4 – Status automation

**Date:** 2026-12-18
**Account:** developer's personal Gmail (test account, test mode on)
**Goal:** HR only changes a status in the sheet; the right email goes out automatically after a 10-minute undo window.

---

## Step 1 – Edit watcher (`Triggers.gs`)

- **What:** `onEditInstalled(e)` runs whenever someone edits the sheet. If the edit touches `status` or `interview_datetime` on the Candidates tab, it writes the time into `status_changed_at` and sets `processing_state` = **Pending**.
- **Why it does not send anything itself:** sending right away would leave no chance to fix a mistake, and edit triggers must finish quickly.
- **Multi-row edits:** if HR pastes statuses for several rows at once, every row in the pasted range is queued. Empty rows are ignored.
- **Important limit:** Google only fires edit triggers for edits a **person** makes in the sheet. Changes made by scripts or the Sheets API do not fire it. So tests of this step must be done by editing the sheet itself.

## Step 2 – Undo window

- **What:** `processPending` only sends a row once `status_changed_at` is at least **10 minutes** old.
- **How:** Script Property `UNDO_MINUTES` overrides the default (`CONFIG.AUTOMATION.UNDO_MINUTES_DEFAULT = 10`).
- **Why:** if HR picks "Rejected" by mistake and changes it back within 10 minutes, the rejection email never goes out. Changing it back re-stamps the time, and the duplicate check stops an email that was already sent.
- **Why a property:** testing can use 2 minutes without changing code; production stays at 10.

## Step 3 – Status actions (`Processor.gs`)

- **What:** one table says what each status does:

  | Status | Action in Part 4 |
  |---|---|
  | Applied | Send `application_received` |
  | Rejected | Send `rejection` |
  | On hold | Send `on_hold` |
  | Withdrawn | Send `withdrawal_confirmation` |
  | Round 1 – Selected, Round 2 – Selected | No email; row marked **No email** |
  | Round 1/2/3 – Scheduled | Waits for Part 5 (needs a Meet link); stays Pending |
  | Selected – Offer | Waits for Part 7 (needs approvals); stays Pending |

- **Why a table:** adding a status later means adding one line, not new logic.
- **New state "No email":** shows HR the change was seen and nothing needed sending.

## Step 4 – Safety inside each run

- **Script lock:** only one run at a time.
- **Time limit:** a run stops after 5 minutes and leaves the rest for the next run (Google stops scripts at 6 minutes).
- **Checks before each send:** state is Pending, `send_email` ticked, undo window passed, template not already sent to this candidate.
- **Run summary in the log:** sent, failed or flagged, waiting, later parts, no email, skipped.

## Step 5 – Timer

- **What:** `setup()` now also installs:
  - an **On edit** trigger for `onEditInstalled`
  - a **time-driven** trigger running `processPending` every **10 minutes**
- **Why every 10 minutes:** matches the undo window; worst case an email goes out about 20 minutes after the change, which is fine for hiring emails, and keeps runs well inside Google's daily trigger-time quota.
- **Setup is still safe to re-run:** it never adds a trigger that already exists.
- **Checked:** Apps Script → Triggers shows 3 triggers: Time-based `processPending`, On form submit `onFormSubmitInstalled`, On edit `onEditInstalled`.

## Step 6 – Install

- **How:** pushed to GitHub; loaded the commit into the Apps Script editor; saved; ran `setup`.
- **Permissions:** no new permission was needed (triggers were already allowed in Part 2).

## Step 7 – Shorten the undo window for testing

- **What:** Script Property `UNDO_MINUTES = 2`.
- **Why:** to see the full cycle in minutes. **Must be removed (or set to 10) after testing.**

## Step 8 – Test like HR

1. In the sheet itself, on test candidate ATV-002: ticked `send_email`, changed status to **Rejected** from the dropdown.
2. **Result:** the edit watcher stamped `status_changed_at` (10:07) and set state **Pending**.
3. Ran `processPending` straight away. **Result:** `waiting (undo window) 1`: the email was correctly held back.
4. Ran `processPending` again after the window. Result: see Step 9.

## Step 9 – Result after the undo window

- The **time-driven trigger** ran `processPending` at 10:09:24 on its own (Apps Script → Executions shows type "Time-Driven"), about 2 minutes after the change.
- **ATV-002:** state **Sent**, `last_email` = rejection, `last_email_at` = 10:09.
- **Email log:** new row, ATV-002, `rejection`, result **Sent**, to the test address.
- **Inbox:** "[TEST] Your application for HR Executive at Atavishalla".
- **Conclusion:** the full cycle works with no one pressing Run: HR edits the status → row queued → undo window → timer sends → row and log updated.

## Execution history from the test

| Time | Function | How it ran | Result |
|---|---|---|---|
| 10:05:32 | setup | Editor | Installed On edit + timer triggers |
| 10:06:52, 10:07:13 | onEditInstalled | Trigger (HR edit) | Ticked send_email; changed status → row queued |
| 10:07:45 | processPending | Editor | Waiting (undo window) 1 – correctly held |
| 10:09:24 | processPending | **Time-Driven** | Rejection sent |

---

## Open items

- `UNDO_MINUTES` is still **2** in the test account to keep later tests fast. Delete the property (back to 10) before any real use, and never copy it to the company account.
- End-to-end form test (form → new row → "Application received" email) still to run; needs a test submission on the form.
