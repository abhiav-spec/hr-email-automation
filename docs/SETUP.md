# Setup guide – installing in the company Google account

This guide installs the automation in Atavishalla's Google Workspace. It takes about 30 minutes plus testing.
No passwords are shared: the HR mailbox owner signs in and clicks **Allow** once.

## Before you start (ask IT)

- [ ] A dedicated HR mailbox, for example `careers@atavishalla.com`
- [ ] Apps Script allowed for that account (Workspace admin console)
- [ ] Google Calendar and Google Meet enabled for that account
- [ ] A Google Group (mailing list) for each department, or one all-staff list
- [ ] The developer has edit access to a shared folder owned by the HR mailbox

## 1. Create the sheet

1. Signed in as the **HR mailbox**, create a Google Sheet named **HR Recruitment – LIVE** in a folder owned by the HR mailbox or a company shared drive.
2. Set File → Settings → Time zone to **(GMT+05:30) India Standard Time**.
3. Create the four tabs and headers exactly as in [`sheet-structure.md`](../sheet-structure.md): **Candidates**, **Email templates**, **Departments**, **Email log**. Header names must match exactly.
4. Add the dropdowns, checkboxes and email/date checks listed there.
5. Copy the 10 templates from [`templates/TEMPLATES.md`](../templates/TEMPLATES.md) into **Email templates** (status, template_key, recipient_type, subject, body_html, active = ticked). Ask HR to review the wording.
6. Fill **Departments** with the real department mailing lists, `active` ticked.
7. Protect the script columns (`candidate_id`, `meet_link` … `last_email_at`), the header row and the **Email log** tab: Data → Protect sheets and ranges → only the HR mailbox can edit.

## 2. Add the code

1. In the sheet, **Extensions → Apps Script**. (This creates a script *bound* to the sheet: the HR Automation menu works and no `SPREADSHEET_ID` is needed.)
2. Rename the project **HR Email Automation**.
3. Project Settings → tick **Show "appsscript.json" manifest file in editor**. Replace its content with [`src/appsscript.json`](../src/appsscript.json).
4. Create one file per `.gs` file in [`src/`](../src) with the same names, and paste each file's content. (Or use `clasp push` from a clone of this repository.)
5. Services → **+** → **Google Calendar API**, version v3, identifier `Calendar` → Add.
6. Save.

## 3. Settings (Project Settings → Script Properties)

| Property | Value | Notes |
|---|---|---|
| `HR_CONTACT_EMAIL` | e.g. `careers@atavishalla.com` | Shown in emails, Reply-To, daily summary goes here |
| `TEST_EMAIL` | an HR team member's address | Receives every email while test mode is on |
| `TEST_MODE` | leave **unset** at first | Test mode is on by default |
| `UNDO_MINUTES` | leave **unset** | Default 2 minutes (undo window) |

Do **not** copy `SPREADSHEET_ID` or `FORM_ID` from the test account.

## 4. Run setup

1. Select `setup` → **Run**.
2. **Review permissions** → choose the HR mailbox → **Allow**. The permissions are: Sheets, Forms, send email, Calendar events, run triggers, see your email address.
3. The setup message shows the **application form link**. Put this link on the careers page.
4. Check **Triggers**: 5 triggers (processPending every 5 minutes, sendReminders hourly, dailySummary daily ~6 PM, On edit, On form submit).

## 5. Test in test mode (all emails go to `TEST_EMAIL`)

Run the checklist in [`TESTING.md`](TESTING.md) with fake candidates. At minimum:

1. Submit the form → new row, "Application received" email.
2. Round 1 – Scheduled with a date and interviewer → Meet link and invite.
3. Rejected → rejection email, meeting cancelled.
4. Selected – Offer → tick approvals → offer and announcement.
5. Next morning: the daily summary email.

Delete the test rows afterwards (and their Email log rows).

## 6. Go live

1. Pilot with **one job role** for a week. Keep test mode on for the first day and read every email.
2. Set Script Property `TEST_MODE` = `false`.
3. From now on, candidates and interviewers receive emails and calendar invitations.

## Rollback

- To stop all emails immediately: Script Property `TEST_MODE` = `true` (everything goes to `TEST_EMAIL` again), or delete the `processPending` trigger.
- To stop applications: Google Form → Responses → turn off **Accepting responses**.
