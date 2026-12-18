# Sheet structure

Google Sheet: **HR Recruitment – TEST** (personal test account; live sheet will copy this layout).
Time zone: Asia/Kolkata. The script finds columns **by header name**, so never rename headers.

## Colour code (Candidates header row)

| Colour | Filled by |
|---|---|
| Green | Careers form |
| Blue | HR team |
| Yellow | HR manager (approvals) |
| Grey | Script only (protected, warning on edit) |

## Tab 1: Candidates (one row per candidate)

| Col | Header | Filled by | Type / validation |
|---|---|---|---|
| A | `candidate_id` | Script | Text, e.g. ATV-001 (protected) |
| B | `name` | Form | Text |
| C | `email` | Form | Must be a valid email |
| D | `phone` | Form | Text |
| E | `role` | Form | Text |
| F | `cv_link` | Form | Drive link |
| G | `status` | HR | Dropdown (see status list) |
| H | `interview_datetime` | HR | Valid date-time, `dd mmm yyyy hh:mm` |
| I | `interview_duration_min` | HR | Dropdown: 30, 45, 60 |
| J | `interviewer_email` | HR | Must be a valid email |
| K | `send_email` | HR | Checkbox |
| L | `department` | HR | Dropdown from Departments tab |
| M | `joining_date` | HR | Valid date, `dd mmm yyyy` |
| N | `reporting_manager` | HR | Text |
| O | `offer_approved` | HR manager | Checkbox |
| P | `announce_approved` | HR manager | Checkbox |
| Q | `meet_link` | Script | Protected |
| R | `calendar_event_id` | Script | Protected |
| S | `status_changed_at` | Script | Date-time, protected |
| T | `processing_state` | Script | Pending / Sent / Failed / Flagged / No email, protected |
| U | `last_email` | Script | Protected |
| V | `last_email_at` | Script | Date-time, protected |

Frozen: header row and columns A–B.

## Status list and what each one triggers

| Status | Email sent | Calendar action |
|---|---|---|
| Applied | `application_received` | – |
| Round 1 – Scheduled | `round1_invite` (with Meet link) | Create event + Meet |
| Round 1 – Selected | None (HR then schedules Round 2) | – |
| Round 2 – Scheduled | `round2_invite` (with Meet link) | Create event + Meet |
| Round 2 – Selected | None (HR then schedules Round 3) | – |
| Round 3 – Scheduled | `round3_invite` (with Meet link) | Create event + Meet |
| Selected – Offer | `offer` (needs `offer_approved`), then `joiner_announcement` (needs `announce_approved`) | – |
| Rejected | `rejection` | Cancel upcoming event |
| On hold | `on_hold` | – |
| Withdrawn | `withdrawal_confirmation` | Cancel upcoming event |
| (24 h before any interview) | `interview_reminder` | – |

## Tab 2: Email templates

| Header | Notes |
|---|---|
| `status` | Status that triggers the template |
| `template_key` | Unique key used by the script |
| `recipient_type` | Dropdown: candidate / departments |
| `subject` | Email subject with placeholders (filled in Part 3) |
| `body_html` | Email body (HTML) with placeholders (filled in Part 3) |
| `active` | Checkbox; unticked templates are never sent |

Rows: `application_received`, `round1_invite`, `round2_invite`, `round3_invite`, `offer`, `joiner_announcement`, `rejection`, `on_hold`, `interview_reminder`, `withdrawal_confirmation`.

## Tab 3: Departments

| Header | Notes |
|---|---|
| `department` | Name, feeds the Candidates `department` dropdown |
| `mailing_list_email` | Must be a valid email |
| `active` | Checkbox |

## Tab 4: Email log (append-only, protected)

`timestamp` · `candidate_id` · `template_key` · `to` · `result` · `error` · `event_id`

## Test data (test account only)

All addresses are `+alias` addresses of the developer's own Gmail, so every email lands in one inbox:
- Candidates: ATV-001 (`+cand1`), ATV-002 (`+cand2`)
- Departments: Engineering (`+eng`), Human Resources (`+hr`)
