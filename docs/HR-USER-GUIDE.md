# HR user guide – recruitment email automation

You only work in the **Candidates** tab of the HR Recruitment sheet. The system writes and sends every email, creates Google Meet links, and keeps a record.

## Colours in the header

| Colour | Who fills it |
|---|---|
| Green | The candidate, through the careers form. Don't change. |
| **Blue** | **You (HR team)** |
| **Yellow** | **HR manager (approvals)** |
| Grey | The system. Never edit. |

## Everyday steps

### A new application arrives
Nothing to do. The candidate gets "Application received" automatically.

### Schedule an interview
1. Fill **interview_datetime** (date and time), **interview_duration_min** and **interviewer_email**.
2. Set **status** to **Round 1 – Scheduled** (or Round 2 / Round 3).
3. Make sure **send_email** is ticked.

Within about 2 to 3 minutes the system creates a Google Meet meeting, invites the candidate and interviewer, and sends two different emails: the candidate gets the interview invitation, and the interviewer gets an "Interview assigned" email with the candidate's details, phone, CV link, round, time and Meet link. The Meet link appears in the **meet_link** column. A reminder goes out automatically 24 hours before.

### Change the interview time
Change **interview_datetime**. The same meeting moves, the Meet link stays the same, and the candidate gets an updated invite and the interviewer gets a new "Interview assigned" email.

### After a round
- Passed: set **Round 1 – Selected** (no email), then schedule the next round as above.
- Not selected: set **Rejected**. The candidate gets a polite email and any upcoming meeting is cancelled.
- Decision delayed: set **On hold**.
- Candidate withdrew: set **Withdrawn**.

### Final selection
1. Fill **department**, **joining_date**, **reporting_manager**.
2. Set status **Selected – Offer**.
3. **HR manager** ticks **offer_approved** → offer email goes out.
4. **HR manager** ticks **announce_approved** → formal new-joiner email to every department.

## Made a mistake?

Every change waits **2 minutes** before any email goes out. Change the status (or untick the box) back within 2 minutes and nothing is sent.

## What the processing_state column means

| Value | Meaning | What to do |
|---|---|---|
| Pending | Waiting to send (or waiting for approval) | Nothing |
| Sent | Email sent | Nothing |
| No email | This status has no email | Nothing |
| **Flagged** | Information missing (see last_email) | Fill the missing field, then set the status again |
| **Failed** | Could not send after a retry | Check last_email; tell the developer if unclear |

## Daily summary

Every evening at about 6 PM you get one email: emails sent today, rows that need fixing, offers waiting for approval, and interviews in the next 2 days.

## Please don't

- Rename, move or delete header cells. The system stops and alerts the developer.
- Edit grey columns or the Email log tab.
- Type a status by hand. Always pick it from the dropdown.

## Changing email wording

Edit the **subject** or **body_html** in the **Email templates** tab. Keep the words in curly brackets, like `{Name}` and `{MeetLink}`, exactly as they are. The change applies to the next email.
