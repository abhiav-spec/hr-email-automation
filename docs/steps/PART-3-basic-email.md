# Part 3 – Basic email sending

**Date:** 2026-12-18
**Account:** developer's personal Gmail (test account, test mode on)
**Goal:** a template engine and mailer, proven by sending the "Application received" email for one test candidate.
**Result:** done. One test email sent, logged, and the row marked Sent.

---

## Step 1 – Write the 10 email templates

- **What:** Subject and HTML body for all 10 templates, written into the sheet's **Email templates** tab (rows 2–11). Reference copy in `templates/TEMPLATES.md`.

  | Key | Sent when |
  |---|---|
  | `application_received` | Applied |
  | `round1_invite`, `round2_invite`, `round3_invite` | Round N – Scheduled |
  | `offer` | Selected – Offer (after HR manager approval) |
  | `joiner_announcement` | Selected – Offer (after announcement approval), to departments |
  | `rejection` | Rejected |
  | `on_hold` | On hold |
  | `interview_reminder` | 24 hours before an interview |
  | `withdrawal_confirmation` | Withdrawn |

- **How:** Sheets API `values.update`.
- **Why in the sheet:** HR can change wording without a developer. The script reads the template at send time, so changes apply to the next email.
- **Why all 10 now:** later parts only add the logic; the wording is ready for HR to review early.
- **Tone choices:** short, polite, one clear action per email; rejection is kind and keeps the profile on file; every email ends with the HR contact.

## Step 2 – Placeholders

- **What:** Templates use `{Name}`, `{FirstName}`, `{Role}`, `{CandidateId}`, `{Round}`, `{InterviewDate}`, `{InterviewTime}`, `{Duration}`, `{MeetLink}`, `{JoiningDate}`, `{Department}`, `{ReportingManager}`, `{HRContact}`, `{CompanyName}`.
- **How:** `Templates.gs` → `placeholderValues_()` builds the values from the candidate row; dates are formatted in IST (for example "Monday, 22 December 2026", "11:00 AM IST").
- **Why a missing value blocks the email:** an invite saying "Date: {InterviewDate}" looks broken. If any placeholder has no value, the email is not sent and the row is marked **Flagged** with the missing field, so HR can fix it.
- **Security:** values from the sheet are HTML-escaped before going into the email body, so text typed into a cell cannot change the email's layout or add links.

## Step 3 – Write the mailer

- **What:** `Mailer.gs` sends with `MailApp.sendEmail` using sender name **Atavishaala HR**, an HTML body, a plain-text copy, and Reply-To set to the HR contact.
- **Why `MailApp`, not `GmailApp`:** `MailApp` only asks for permission to *send* email. `GmailApp` asks to read and delete all mail, which is more access than the project needs.
- **Why a plain-text copy:** some email apps and spam filters prefer it; it is built automatically from the HTML.
- **Quota check:** before each send, `MailApp.getRemainingDailyQuota()` is checked so the script fails clearly instead of half-sending.

## Step 4 – Test mode

- **What:** While test mode is on, every email goes to the test address, gets **[TEST]** in the subject, and shows the real recipient in red at the top.
- **How:** On by default. Turned off only by setting the Script Property `TEST_MODE = false`. Test address = Script Property `TEST_EMAIL`, or the script owner if not set.
- **Why on by default:** safest setting. Copying the project to the company account cannot accidentally email real candidates until someone switches test mode off on purpose.

## Step 5 – Email log

- **What:** `Log.gs` writes every attempt (Sent, Failed or Flagged) to the **Email log** tab with time, candidate ID, template, address and error.
- **Why:** proof of what was sent, and the source for duplicate protection: `alreadySent_()` checks the log before sending, so the same email never goes twice to the same candidate.

## Step 6 – Processor

- **What:** `Processor.gs` → `processPending()` picks rows where state is **Pending**, `send_email` is ticked and the status has a template. In this part only `Applied → application_received`.
- **After sending:** sets state **Sent**, `last_email` and `last_email_at`.
- **On error:** missing data → **Flagged**; any other error → **Failed**; both are logged with the reason.
- **Lock:** a script lock stops two runs processing the same row at once.
- **Why run by hand in this part:** to see each send happen. The automatic timer comes in Part 4.

## Step 7 – Sheet helpers

- **What:** Added `getRowObjects_()` (read rows as `{header: value}`) and `updateRowByHeaders_()` (update cells by header) to `Sheet.gs`.
- **Why:** all logic works with column names, never positions.

## Step 8 – Install

- **How:** pushed to GitHub, loaded the commit into the Apps Script editor (same method as Part 2), saved.
- **Checked first:** `node --check` on all files.

## Step 9 – Prepare one test row

- **What:** On test candidate ATV-001 set `send_email` = ticked and `processing_state` = Pending.
- **Why:** to test the mailer on an existing row without submitting the form.

## Step 10 – Run and grant the new permission

- **What:** Ran `processPending`. Google asked for the new **Send email as you** permission; the developer clicked Allow personally.
- **Result in the log:** `processPending: sent 1, failed or flagged 0, skipped 0`.

## Step 11 – Verify

- **Candidates, ATV-001:** `processing_state` = Sent, `last_email` = application_received, `last_email_at` filled.
- **Email log:** one row, result **Sent**, to the test address.
- **Inbox:** "[TEST] We received your application for Software Developer at Atavishaala", with the test-mode note at the top.

---

## Still open from Part 2

The form → Candidates intake has not had a live test submission yet. It will be tested end to end (form → new row → "Application received" email) at the start of Part 4.
