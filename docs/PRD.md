# PRD: HR recruitment email automation

Atavishalla · HR department · Dec 15, 2026 · Prepared by @Abhinav\
used by internal team only&#32;

## Overview

Atavishalla will automate candidate emails during hiring: HR updates a candidate’s status in a Google Sheet, and the matching email goes out automatically from the company HR mailbox.

**Problem today.** HR writes and sends every candidate email by hand: application acknowledgements, interview invites for each round, rejections and offers. This takes time, replies are slow or inconsistent, and some candidates never hear back.

**Proposed solution.** One shared Google Sheet holds every candidate. Each status change (for example “Round 1 – Selected”) triggers a pre-approved email template, filled with the candidate’s name, role, interview time and an automatically created Google Meet link. A Google Apps Script inside the company’s Google Workspace does the sending and keeps a log.

## System map

Six parts work together, and HR touches only one of them: the status column in the sheet.

*Diagram: HR updates the sheet; the script sends every email (system map · 5 parts, all inside Google Workspace)*

| Part | What it does | Who uses it |
| --- | --- | --- |
| Careers page form | Collects the application and CV | Candidate |
| Google Sheet | Holds candidates, templates and the email log | HR team |
| Apps Script | Spots status changes, creates meetings, sends, logs | Runs automatically |
| Google Calendar + Meet | Creates the interview event and Meet link, invites guests | Runs automatically |
| HR mailbox (Gmail) | Sends the email in the company’s name | Automatic |
| Candidate inbox | Receives every update and the Meet link | Candidate |

## Goals and success metrics

The project succeeds when every candidate gets the right email within minutes of a status change, without HR writing it.

| Goal | How we measure it | Target |
| --- | --- | --- |
| Faster candidate replies | Time from status change to email sent | Under 15 minutes |
| Less manual HR work | Emails HR writes by hand per hire | Zero for standard steps |
| No candidate left without an answer | Candidates with no email at their latest status | Zero |
| Consistent, professional messages | Emails sent from approved templates | 100% |
| Reliable sending | Failed emails found and resent within 1 working day | 100% |

Targets are proposed and need HR’s confirmation.

## Scope

Version 1 covers recruitment emails only, from application to offer or rejection.

**In scope (version 1)**

- Careers page applications saved automatically as rows in the Google Sheet
- A status dropdown that HR updates for each candidate
- Automatic emails for each status, from editable templates
- Automatic Google Meet link and calendar invite for every interview, included in the invite email
- Reminder email one day before an interview
- A formal announcement email from HR to every department when a candidate is finally selected
- An email log showing what was sent, to whom and when
- Protection against duplicate and accidental emails

**Out of scope (later phases)**

- Onboarding emails for new joiners
- Leave, attendance, birthday and anniversary emails
- Offboarding and exit emails
- Automatic check of interviewer free time before scheduling (HR picks the slot in version 1)
- A dashboard of candidates per round
- Integration with HR software such as Zoho People or Keka

## Users and roles

HR only updates statuses. The system does the sending.

| Role | What they do | Access |
| --- | --- | --- |
| Candidate | Applies on the careers page, receives emails | None to the sheet |
| HR executive | Reviews CVs, updates status, adds interview details | Edit the sheet |
| Interviewer | Joins the Meet interview, shares result with HR | None by default |
| HR manager | Approves templates, offer emails and the department announcement | Edit the sheet and templates |
| Department heads and staff | Receive the new-joiner announcement | None to the sheet |
| IT / Workspace admin | Creates the HR mailbox and department mailing lists, allows Apps Script | Admin console |
| Project owner (developer) | Builds and maintains the automation | Edit sheet and script |

## Candidate journey and workflow

A candidate moves through up to three rounds; at each one HR marks them selected or rejected, and the right email follows.

*Diagram: Every status change sends the candidate the next email (candidate journey · 5 stages, rejection possible after any round)*

Behind every arrow, the system runs the same steps:

1. HR changes the candidate’s status, adds the interview date, time and interviewer, and ticks “Send email?”.
2. The script waits 2 minutes, so HR can undo a mistake (10 in the first plan; shortened after testing, v0.9.1).
3. It checks required fields and the log, so nothing incomplete or duplicate goes out.
4. For an interview round, it creates a Google Calendar event with a Meet link and invites the candidate and interviewer.
5. It fills the template with the candidate’s details and the Meet link, and sends it from the HR mailbox.
6. It writes the result to the Email log and updates “Last email sent”.
7. A reminder with the same Meet link goes out 24 hours before the interview.

## Functional requirements

The Google Sheet is the single source of truth; every email is triggered by a status change in it.

### Sheet structure

The workbook has four tabs: **Candidates**, **Email templates**, **Departments** (each department’s name and mailing-list address) and **Email log**.

| Column (Candidates tab) | Example | Filled by |
| --- | --- | --- |
| Candidate ID | ATV-001 | Automatic |
| Name | Rahul Sharma | Careers form |
| Email | rahul@example.com | Careers form |
| Phone | 98xxxxxxxx | Careers form |
| Job role | Software Developer | Careers form |
| CV link | Google Drive link | Careers form |
| Status | Round 1 – Scheduled | HR (dropdown) |
| Interview date and time | 22 Dec, 11:00 AM | HR |
| Interview duration | 30 / 45 / 60 minutes | HR (dropdown) |
| Interviewer email | teamlead@atavishalla.com | HR |
| Meet link | meet.google.com/abc-defg-hij | Automatic |
| Calendar event ID | System value | Automatic |
| Department | Engineering | HR (dropdown, from Departments tab) |
| Joining date | 5 Jan 2027 | HR |
| Reporting manager | Team lead’s name | HR |
| Announce to departments? | Checkbox | HR manager |
| Send email? | Checkbox | HR |
| Last email sent | Round 1 invite | Automatic |
| Email sent on | 18 Dec, 10:05 AM | Automatic |

### Requirements

1. **FR-1 Capture applications.** Each careers page submission adds one row with status “Applied”.
2. **FR-2 Status dropdown.** Status accepts only the values listed under Email templates.
3. **FR-3 Send on status change.** When status changes and “Send email?” is ticked, the matching template is sent.
4. **FR-4 Fill placeholders.** Templates use {Name}, {Role}, {InterviewDate}, {MeetLink} and similar fields from the row.
5. **FR-5 Required fields check.** An interview invite is not sent if date, time or interviewer email is empty; the row is flagged instead.
6. **FR-6 No duplicates.** The same template is never sent twice to the same candidate for the same status.
7. **FR-7 Undo window.** Emails wait 2 minutes before sending, so HR can correct a wrong status.
8. **FR-8 Interview reminder.** A reminder with the same Meet link goes out 24 hours before the interview.
9. **FR-9 Email log.** Every send writes candidate ID, email, template, time and result to the Email log tab.
10. **FR-10 Failure alert.** If sending fails, the row is marked “Failed” and HR gets a summary email.
11. **FR-11 Editable templates.** HR can change subject and body in the Email templates tab without code changes.
12. **FR-12 Offer approval.** Offer emails send only after the HR manager ticks an “Approved” box.
13. **FR-13 Automatic Google Meet.** When a round is scheduled, the script creates a Google Calendar event with a Meet link on the HR calendar and writes the link back to the sheet.
14. **FR-14 Calendar invites.** The candidate and the interviewer are added as guests, so the interview appears in both calendars.
15. **FR-15 Reschedule and cancel.** If HR changes the interview time, the event and Meet invite are updated. If the candidate is Rejected or Withdrawn, any upcoming event is cancelled.
16. **FR-16 Department announcement.** When the candidate is finally selected and the HR manager ticks “Announce to departments?”, one formal email goes from the HR mailbox to every department’s mailing list in the Departments tab. It states the new joiner’s name, role, department, joining date and reporting manager, and never salary or personal contact details. It is sent once per candidate and logged.

## Email templates

Version 1 needs ten templates, one per status plus a reminder; HR approves the final wording before launch.

| Status | Template | Sent to | Key content |
| --- | --- | --- | --- |
| Applied | Application received | Candidate | Thanks, profile under review, reply within 5–7 days |
| Round 1 – Scheduled | Round 1 invite | Candidate | Round type, date, time, Meet link |
| Round 1 – Selected | Round 2 invite | Candidate | Congratulations, technical interview details, Meet link |
| Round 2 – Selected | HR round invite | Candidate | Final round details, Meet link |
| Selected – Offer | Offer email | Candidate | Role, joining date, documents to send, offer letter attached |
| Selected – Offer | New joiner announcement | All departments | Formal note: name, role, department, joining date, reporting manager |
| Rejected | Rejection | Candidate | Polite thanks, profile kept for future roles |
| On hold | On hold | Candidate | Decision delayed, update expected by a date |
| (any scheduled round) | Interview reminder | Candidate | Sent 24 hours before, repeats date, time, Meet link |
| Withdrawn | Withdrawal confirmation | Candidate | Confirms the candidate’s withdrawal |

All emails come from the HR mailbox, carry the Atavishalla signature, and include an HR contact for questions.

## Non-functional requirements

Candidate data stays inside Atavishalla’s Google Workspace, and only the HR team can see it.

- **Security.** The sheet and script are owned by the HR mailbox or a company shared drive, never a personal account. The HR mailbox uses 2-step verification.
- **Privacy.** Candidate personal data is handled in line with India’s Digital Personal Data Protection (DPDP) Act. The careers form states how data is used. Rejected candidates’ data is deleted after a retention period HR sets.
- **Access control.** Sheet access is limited to named HR staff. No public or “anyone with the link” sharing.
- **Sending limits.** Google Workspace accounts can send about 1,500 script emails per day; this is enough for normal hiring volumes.
- **Reliability.** The script checks for changes every 5 minutes. Failed sends are retried once and then flagged.
- **Maintainability.** Templates and statuses are edited in the sheet, so routine changes need no developer.
- **Cost.** No extra software cost if the company already uses Google Workspace.

## Access and permissions required

No passwords are shared: the HR mailbox owner grants access once through Google’s “Allow” screen.

**Requested from IT**

- [ ] Create a dedicated HR mailbox, for example careers@atavishalla.com
- [ ] Allow Google Apps Script for this account in the Workspace admin console
- [ ] Make sure Google Calendar and Google Meet are enabled for the HR mailbox
- [ ] Provide a mailing list (Google Group) for each department, or one all-staff list, that the HR mailbox may send to
- [ ] Create the Google Sheet inside the HR mailbox or a company shared drive
- [ ] Give the project owner edit access to the sheet and script
- [ ] Connect careers page submissions to the sheet (via Google Forms or the website form)

**Permissions the script will request when authorised**

| Permission | Why it is needed |
| --- | --- |
| Read and edit Google Sheets | Read candidate rows, write status, Meet link and log |
| Send email as the HR mailbox | Send candidate emails |
| Create and edit Google Calendar events | Schedule interviews, generate Meet links, invite guests |
| Read Google Drive files | Attach offer letters and open CV links |
| Run on a schedule | Check for status changes and send reminders |

A separate OAuth Client ID from Google Cloud is not needed for this approach. It is only required if a standalone app is built later.

## Risks and mitigations

The biggest risk is a wrong email reaching a candidate; the undo window and send checkbox address it.

| Risk | Impact | Mitigation |
| --- | --- | --- |
| HR picks the wrong status (e.g. Rejected) | Candidate gets a wrong email | 10-minute undo window, “Send email?” checkbox |
| Same email sent twice | Looks unprofessional | Log check before every send (FR-6) |
| Missing interview details | Invite without date or link | Required fields check (FR-5) |
| Wrong candidate email address | Email bounces | Failure alert to HR (FR-10) |
| Announcement sent before the candidate accepts | Whole company told about a joiner who may decline | HR manager approval checkbox; option to send only after offer acceptance |
| Announcement reveals private details | Privacy complaint | Fixed template without salary or contact details |
| Sheet shared too widely | Personal data exposed | Restricted access, company-owned sheet |
| Apps Script blocked by IT policy | Project cannot run | Get IT approval before development |
| Daily sending limit reached | Emails delayed | Volume well below limit; queue for next day |
| Developer leaves | No one maintains it | Company-owned files, short handover guide |

## Timeline and phases

Version 1 can go live about 4 weeks after approval; durations are estimates to confirm with HR and IT.

1. **Approval and access (week 1).** Sign-off on this PRD, IT creates the HR mailbox and allows Apps Script.
2. **Templates and sheet setup (week 1–2).** HR finalises template wording; sheet tabs, columns and dropdowns are created.
3. **Development (week 2–3).** Status triggers, placeholders, duplicate and undo protection, reminders, log and alerts.
4. **Testing (week 3).** End-to-end tests with test candidates and internal email addresses only.
5. **Pilot (week 4).** Live use for one open job role, with HR checking every email.
6. **Full rollout (after pilot).** All job roles, plus a short user guide for HR.

**Later phases:** onboarding emails, calendar invites, a hiring dashboard, then leave and offboarding emails.

## Open questions and approvals

Development starts once the questions below are answered and the approvers sign off.

**Open questions**

- [ ] Does the careers page already have a form, and where do submissions go today?
- [ ] Does Atavishalla use Google Workspace for company email?
- [ ] How many applications and interviews happen per month?
- [ ] Which email address should candidates see as the sender?
- [ ] How many interview rounds does each role have? Does it vary by role?
- [ ] How long should rejected candidates’ data be kept?
- [ ] Should offer letters be attached as PDFs, or sent separately?
- [ ] Should the department announcement go out at final selection, or only after the candidate accepts the offer?
- [ ] Which departments exist, and does each have a mailing list, or is there one all-staff list?
- [ ] Who signs the announcement: HR head or HR department?

**Approvals**

| Approver | Area | Decision | Date |
| --- | --- | --- | --- |
| HR head | Scope, process, email wording |  |  |
| IT / Workspace admin | Mailbox, Apps Script, access |  |  |
| Management | Go-ahead for development |  |  |

## Full process at a glance

The whole hiring flow takes 12 steps; HR acts in four of them, and the system handles every email and meeting.

*Diagram: Every step from application to announcement, by who does it (full process · 12 steps across candidate, HR, system and departments)*

Steps 3 to 6 repeat for each interview round. A rejection can happen at any round and ends the flow for that candidate.
