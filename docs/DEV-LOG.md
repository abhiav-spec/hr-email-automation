# Development log

A record of what was built in each part, how it was tested, problems found and how they were fixed.
Newest entries at the bottom of each part.

## Build plan

Development happens first in a personal Google account with fake candidates only, then moves to the company account.

| Part | Scope | Status |
|---|---|---|
| 1 | Sheet setup: 4 tabs, columns, dropdowns, checkboxes | Not started |
| 2 | Application intake: Google Form linked to the sheet, candidate ID | Not started |
| 3 | Basic email sending: template engine, placeholders, "Application received" | Not started |
| 4 | Status automation: onEdit trigger, 10-minute undo window, timed job, candidate emails | Not started |
| 5 | Google Meet: calendar event, Meet link, guests, reschedule, cancel | Not started |
| 6 | Safety: duplicate check, required fields, lock, email log, failure handling | Not started |
| 7 | Offer approval, offer email, department announcement, 24-hour reminder | Not started |
| 8 | Daily summary and full test checklist | Not started |

## Planning – 2026-12-18

- PRD and TRD written and stored in `docs/`.
- Stack chosen: Google Apps Script (free, no server, data stays in Google Workspace).
- Decided: no real candidate data in the test account; test emails only to the developer's own addresses.

<!-- Add an entry per part:
## Part N – <title> – <date>
**Built:**
**Tested:**
**Problems and fixes:**
**Next:**
-->
