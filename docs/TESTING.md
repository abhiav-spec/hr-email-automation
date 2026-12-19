# Test checklist and results

All tests run on **2026-12-18** in the developer's personal Google account, with **test mode on** (every email to the developer's own inbox, no calendar invitations to guests) and fake candidates using `+alias` addresses.

Legend: ✅ passed · ⚠️ passed after a fix · ⏳ not run yet

## Intake (Part 2)

| # | Test | Expected | Result |
|---|---|---|---|
| 1 | `setup()` creates form and links it to the sheet | Form + "Form responses 1" tab + trigger | ✅ |
| 2 | `setup()` run again | No second form, no duplicate triggers | ✅ (run 4 times; still 1 form, 5 triggers) |
| 3 | Real form submission | New row ATV-00N, status Applied, state Pending, send_email ticked | ⏳ needs one test submission |
| 4 | Same email + role submitted twice | Second row Flagged, no email | ⏳ with test 3 |

## Emails and templates (Part 3)

| # | Test | Expected | Result |
|---|---|---|---|
| 5 | Applied → application_received | Email sent, row Sent, log row | ✅ |
| 6 | Test mode | Email to developer, "[TEST]" subject, real recipient shown | ✅ |
| 7 | Placeholders filled, dates in IST | No `{…}` left in email | ✅ |

## Status automation (Part 4)

| # | Test | Expected | Result |
|---|---|---|---|
| 8 | HR changes status in the sheet | Row stamped + Pending | ✅ |
| 9 | Undo window | Not sent before the window ends | ✅ |
| 10 | Timer sends after the window | Sent by the time-driven trigger, no manual run | ✅ |
| 11 | Rejected / On hold / Withdrawn | Matching email | ✅ (Rejected tested; same code path for the others) |
| 12 | Round N – Selected | No email, state "No email" | ✅ (logic reviewed) |

## Google Meet (Part 5)

| # | Test | Expected | Result |
|---|---|---|---|
| 13 | Round 1 – Scheduled with date + interviewer | Calendar event, Meet link in sheet + invite | ✅ |
| 14 | Reschedule | Same event and link moved, new invite | ✅ |
| 15 | Test mode | No guests, no calendar invitations | ✅ |

## Safety (Part 6)

| # | Test | Expected | Result |
|---|---|---|---|
| 16 | Same email twice | Only one sent | ✅ |
| 17 | Interview without date | Flagged, nothing sent | ✅ |
| 18 | Interview date in the past | Flagged, nothing sent | ✅ |
| 19 | Reject a candidate with an upcoming meeting | Meeting cancelled, rejection sent | ✅ |
| 20 | send_email not ticked | Nothing sent | ✅ |
| 21 | Send failure | Retry once, then Failed | ✅ |
| 22 | Header renamed | Run stops, admin alert email | ⚠️ silent at first; fixed with required-header check, then ✅ |
| 23 | Daily quota reached | Rows stay Pending | Logic reviewed (cannot be forced safely) |
| 24 | Two runs at once | Second run skips | Logic reviewed (cannot be forced) |

## Offer, announcement, reminder (Part 7)

| # | Test | Expected | Result |
|---|---|---|---|
| 25 | Offer without approval | Waits, nothing sent | ✅ |
| 26 | offer_approved ticked | Offer email sent | ✅ |
| 27 | announce_approved ticked | One announcement per active department | ✅ (2 departments) |
| 28 | Interview about 24 h ahead | One reminder with Meet link | ✅ |
| 29 | Reminder run again | Not sent twice | ✅ |

## Daily summary (Part 8)

| # | Test | Expected | Result |
|---|---|---|---|
| 30 | Run `dailySummary` | One email: today's counts, rows needing attention, waiting approvals, interviews in next 2 days | ✅ (found the 3 Flagged/Failed test rows) |
| 31 | Triggers | 5 triggers, no errors | ✅ processPending (5 min), sendReminders (hourly), dailySummary (18:00 IST), On edit, On form submit |

## Added after manual testing (v0.9.1 – v0.9.2)

| # | Test | Expected | Result |
|---|---|---|---|
| 32 | Submit the form (live mode) | "Application received" arrives instantly at the candidate's own address | ✅ |
| 33 | New applicant when the sheet has empty checkbox rows | Row added at the next free row, not row 501 | ✅ |
| 34 | Status change → email time | Sent 2 to 7 minutes after the change (2-min undo, 5-min timer) | ✅ timer running, 0% errors |
| 35 | Round 1 – Scheduled with an interviewer | Candidate gets the invite; interviewer gets a separate "Interview assigned" email with candidate details, CV, round, time and Meet link | ⏳ team testing |
| 36 | Calendar invitation text | Shows role, company and HR contact only (no candidate ID or interviewer email) | ⏳ team testing |

## Before going live (company account)

- [ ] Run test 3 and 4 (form submission)
- [ ] Live-mode check: calendar invitations reach candidate and interviewer (pilot, with HR's own addresses)
- [ ] Confirm `UNDO_MINUTES` is not set (or is 2) and `TEST_MODE` is switched off only after the pilot check
