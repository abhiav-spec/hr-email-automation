# Part 1 – Sheet setup

**Date:** 2026-12-18
**Account:** developer's personal Gmail (test account, fake data only)
**Result:** Google Sheet "HR Recruitment – TEST" with 4 tabs, validation, colour coding and test data.

---

## Step 1 – Confirm which Google account is connected

- **What:** Checked that the Google account linked to Claude is the developer's personal Gmail, not a company account.
- **How:** Created the sheet through the Google Drive connector and read the `owner` field of the new file.
- **Why:** Testing must happen in a personal account with fake data. Real candidate data must never go into a personal account, and test files must not clutter the company account.

## Step 2 – Create the spreadsheet

- **What:** Created an empty Google Sheet named **HR Recruitment – TEST**.
- **How:** Google Drive connector → `create_file` with type `application/vnd.google-apps.spreadsheet`.
- **Why:** "TEST" in the name keeps it clearly separate from the future live sheet ("HR Recruitment – LIVE").

## Step 3 – Set time zone and locale

- **What:** Time zone **Asia/Kolkata**, locale **en_GB**.
- **How:** Sheets API `updateSpreadsheetProperties`.
- **Why:** Interview times must be in Indian time, otherwise Meet invites land at the wrong hour. A new sheet defaults to GMT.
- **Problem:** Locale `en_IN` was rejected by the Sheets API ("Unsupported locale").
- **Fix:** Used `en_GB`, which has the same day-month-year date order used in India.

## Step 4 – Create the four tabs

- **What:** Renamed the default tab to **Candidates** and added **Email templates**, **Departments** and **Email log**.
- **How:** Sheets API `updateSheetProperties` and `addSheet`. Candidates: 500 rows × 22 columns. Email log: 1,000 rows.
- **Why:** One tab per kind of data, as designed in the TRD:
  - Candidates: one row per candidate, the only tab HR works in daily
  - Email templates: wording HR can change without touching code
  - Departments: recipients of the new-joiner announcement
  - Email log: proof of every email sent

## Step 5 – Write the header rows

- **What:** 22 headers on Candidates, 6 on Email templates, 3 on Departments, 7 on Email log.
- **How:** Sheets API `values.update`. Headers use `snake_case` (for example `interview_datetime`).
- **Why:** The script will find columns **by header name**, not by position, so HR can add or move columns safely. `snake_case` avoids spaces and capitals that are easy to mistype.

## Step 6 – Add dropdowns, checkboxes and input checks

- **What and why, column by column:**

  | Column | Rule | Why |
  |---|---|---|
  | `status` | Dropdown, 10 values, strict | A typo in a status would send the wrong email or none |
  | `interview_duration_min` | Dropdown 30 / 45 / 60 | Sets the Calendar event length |
  | `department` | Dropdown from Departments tab | Department list is maintained in one place |
  | `email`, `interviewer_email` | Must be a valid email | Stops bounced emails and broken invites |
  | `interview_datetime` | Valid date-time, `dd mmm yyyy hh:mm` | The script needs a real date to create the meeting |
  | `joining_date` | Valid date, `dd mmm yyyy` | Used in the offer and announcement |
  | `send_email`, `offer_approved`, `announce_approved` | Checkboxes | Clear yes/no gates before any email |
  | Templates `recipient_type` | Dropdown candidate / departments | Tells the script who receives the template |

- **How:** Sheets API `setDataValidation` on rows 2–500.

## Step 7 – Colour-code the header

- **What:** Header colours show who fills each column: green = careers form, blue = HR, yellow = HR manager, grey = script.
- **How:** Sheets API `repeatCell` with background colours; script columns also lightly shaded in all rows.
- **Why:** HR can see at a glance which cells are theirs and which they must not touch.

## Step 8 – Freeze header and name columns

- **What:** Froze row 1 and columns A–B (ID and name).
- **Why:** With 22 columns, HR scrolls sideways; the candidate's name must stay visible.

## Step 9 – Protect system areas (warning only)

- **What:** Warning on edit for the header row, the script columns (`candidate_id`, `meet_link` … `last_email_at`) and the whole Email log tab.
- **How:** Sheets API `addProtectedRange` with `warningOnly: true`.
- **Why:** Renaming a header or editing a script column would break the automation. In the test account there is only one user, so a warning is enough. In the company account these will be fully locked to the HR mailbox.

## Step 10 – Add test data

- **What:** 2 fake candidates (ATV-001, ATV-002), 2 departments, and 10 template rows (keys only, wording comes in Part 3).
- **How:** Sheets API `values.update`.
- **Why:** All test addresses are `+alias` versions of the developer's Gmail (`<your-gmail>+cand1@gmail.com`). Gmail delivers every `+alias` to the same inbox, so test emails can never reach a real person.

## Step 11 – Verify

- **What:** Read the sheet back and checked the validation rules on a candidate row.
- **How:** Sheets API `spreadsheets.get` with grid data.
- **Result:** All dropdowns, checkboxes and checks present.

## Step 12 – Document and save to GitHub

- **What:** Wrote `sheet-structure.md`, DEV-LOG entry, CHANGELOG 0.2.0; committed and pushed.
- **Why:** So the sheet can be rebuilt exactly in the company account later.

---

## Design decision made in this part

**"Round N – Selected" sends no email by itself.** The next invite is sent when HR sets "Round N+1 – Scheduled" with a date.
Why: every invite then has a real date, time and Meet link. An invite without a date would only confuse the candidate.
