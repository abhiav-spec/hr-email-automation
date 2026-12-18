# Email templates

Live copy is in the sheet's **Email templates** tab (HR edits it there). This file is the reference copy.

Placeholders: `{Name}` `{FirstName}` `{Role}` `{CandidateId}` `{Round}` `{InterviewDate}` `{InterviewTime}` `{Duration}` `{MeetLink}` `{JoiningDate}` `{Department}` `{ReportingManager}` `{HRContact}` `{CompanyName}`.

If any placeholder in a template has no value for a candidate, the email is not sent and the row is marked Flagged.


## `application_received`

- **Status:** Applied
- **Sent to:** candidate
- **Subject:** We received your application for {Role} at {CompanyName}

```html
<p>Dear {Name},</p><p>Thank you for applying for the <b>{Role}</b> role at {CompanyName}. We have received your application (reference <b>{CandidateId}</b>).</p><p>Our HR team will review your profile and contact you by email within 5 to 7 working days.</p><p>Regards,<br>HR Team<br>{CompanyName}</p><p style="color:#666;font-size:12px">Questions? Reply to this email or write to {HRContact}.</p>
```


## `round1_invite`

- **Status:** Round 1 – Scheduled
- **Sent to:** candidate
- **Subject:** Round 1 interview for {Role} at {CompanyName}

```html
<p>Dear {Name},</p><p>We are pleased to invite you to <b>Round 1</b> of the interview process for the <b>{Role}</b> role.</p><ul><li><b>Date:</b> {InterviewDate}</li><li><b>Time:</b> {InterviewTime}</li><li><b>Duration:</b> {Duration}</li><li><b>Join on Google Meet:</b> <a href="{MeetLink}">{MeetLink}</a></li></ul><p>A calendar invite has also been sent to you. Please join a few minutes early and make sure your camera and microphone work.</p><p>If you cannot attend at this time, please reply to this email.</p><p>Regards,<br>HR Team<br>{CompanyName}</p><p style="color:#666;font-size:12px">Questions? Reply to this email or write to {HRContact}.</p>
```


## `round2_invite`

- **Status:** Round 2 – Scheduled
- **Sent to:** candidate
- **Subject:** Congratulations! Round 2 interview for {Role}

```html
<p>Dear {Name},</p><p>Congratulations on clearing Round 1. We are happy to invite you to <b>Round 2 (technical interview)</b> for the <b>{Role}</b> role.</p><ul><li><b>Date:</b> {InterviewDate}</li><li><b>Time:</b> {InterviewTime}</li><li><b>Duration:</b> {Duration}</li><li><b>Join on Google Meet:</b> <a href="{MeetLink}">{MeetLink}</a></li></ul><p>A calendar invite has also been sent to you. If you cannot attend at this time, please reply to this email.</p><p>Regards,<br>HR Team<br>{CompanyName}</p><p style="color:#666;font-size:12px">Questions? Reply to this email or write to {HRContact}.</p>
```


## `round3_invite`

- **Status:** Round 3 – Scheduled
- **Sent to:** candidate
- **Subject:** Final HR round for {Role} at {CompanyName}

```html
<p>Dear {Name},</p><p>Congratulations on clearing the technical round. We would like to invite you to the <b>final HR round</b> for the <b>{Role}</b> role.</p><ul><li><b>Date:</b> {InterviewDate}</li><li><b>Time:</b> {InterviewTime}</li><li><b>Duration:</b> {Duration}</li><li><b>Join on Google Meet:</b> <a href="{MeetLink}">{MeetLink}</a></li></ul><p>A calendar invite has also been sent to you. If you cannot attend at this time, please reply to this email.</p><p>Regards,<br>HR Team<br>{CompanyName}</p><p style="color:#666;font-size:12px">Questions? Reply to this email or write to {HRContact}.</p>
```


## `offer`

- **Status:** Selected – Offer
- **Sent to:** candidate
- **Subject:** Offer of employment: {Role} at {CompanyName}

```html
<p>Dear {Name},</p><p>We are delighted to offer you the position of <b>{Role}</b> in our <b>{Department}</b> team at {CompanyName}.</p><ul><li><b>Joining date:</b> {JoiningDate}</li><li><b>Reporting manager:</b> {ReportingManager}</li></ul><p>Your formal offer letter will be shared with you separately by our HR team. Please reply to this email to confirm your acceptance.</p><p>We look forward to welcoming you.</p><p>Regards,<br>HR Team<br>{CompanyName}</p><p style="color:#666;font-size:12px">Questions? Reply to this email or write to {HRContact}.</p>
```


## `joiner_announcement`

- **Status:** Selected – Offer
- **Sent to:** departments
- **Subject:** New joiner: {Name} joins {Department} as {Role}

```html
<p>Dear colleagues,</p><p>We are pleased to announce that <b>{Name}</b> will be joining {CompanyName} as <b>{Role}</b> in the <b>{Department}</b> team.</p><ul><li><b>Joining date:</b> {JoiningDate}</li><li><b>Reporting manager:</b> {ReportingManager}</li></ul><p>Please join us in giving {FirstName} a warm welcome.</p><p>Regards,<br>HR Team<br>{CompanyName}</p><p style="color:#666;font-size:12px">Questions? Reply to this email or write to {HRContact}.</p>
```


## `rejection`

- **Status:** Rejected
- **Sent to:** candidate
- **Subject:** Your application for {Role} at {CompanyName}

```html
<p>Dear {Name},</p><p>Thank you for your interest in the <b>{Role}</b> role and for the time you spent with us during the hiring process.</p><p>After careful consideration, we have decided not to move forward with your application at this stage. This was not an easy decision.</p><p>We will keep your profile on file and may contact you about future openings that match your experience. We wish you every success.</p><p>Regards,<br>HR Team<br>{CompanyName}</p><p style="color:#666;font-size:12px">Questions? Reply to this email or write to {HRContact}.</p>
```


## `on_hold`

- **Status:** On hold
- **Sent to:** candidate
- **Subject:** Update on your application for {Role}

```html
<p>Dear {Name},</p><p>Thank you for your patience. Your application for the <b>{Role}</b> role is currently on hold while we complete our review.</p><p>We will update you by email as soon as we have a decision.</p><p>Regards,<br>HR Team<br>{CompanyName}</p><p style="color:#666;font-size:12px">Questions? Reply to this email or write to {HRContact}.</p>
```


## `interview_reminder`

- **Status:** (reminder)
- **Sent to:** candidate
- **Subject:** Reminder: your Round {Round} interview tomorrow

```html
<p>Dear {Name},</p><p>This is a friendly reminder of your <b>Round {Round}</b> interview for the <b>{Role}</b> role.</p><ul><li><b>Date:</b> {InterviewDate}</li><li><b>Time:</b> {InterviewTime}</li><li><b>Join on Google Meet:</b> <a href="{MeetLink}">{MeetLink}</a></li></ul><p>We look forward to speaking with you.</p><p>Regards,<br>HR Team<br>{CompanyName}</p><p style="color:#666;font-size:12px">Questions? Reply to this email or write to {HRContact}.</p>
```


## `withdrawal_confirmation`

- **Status:** Withdrawn
- **Sent to:** candidate
- **Subject:** Your application for {Role} has been withdrawn

```html
<p>Dear {Name},</p><p>As requested, we have withdrawn your application for the <b>{Role}</b> role. Any scheduled interview has been cancelled.</p><p>Thank you for your interest in {CompanyName}. You are welcome to apply again in the future.</p><p>Regards,<br>HR Team<br>{CompanyName}</p><p style="color:#666;font-size:12px">Questions? Reply to this email or write to {HRContact}.</p>
```


## `interviewer_brief`

- **Status:** Round 1/2/3 – Scheduled (sent together with the candidate invite)
- **Sent to:** interviewer (`interviewer_email` column), never the candidate
- **Subject:** Interview assigned: {Name} – Round {Round} – {Role}
- **Extra placeholders:** {CandidateEmail}, {Phone}, {CVLink} (Phone and CVLink show "Not provided" if empty)

```html
<p>Hello,</p><p>You have been assigned to take the <b>Round {Round}</b> interview for the <b>{Role}</b> role. Details are below.</p><p><b>Candidate</b></p><ul><li><b>Name:</b> {Name}</li><li><b>Candidate ID:</b> {CandidateId}</li><li><b>Email:</b> {CandidateEmail}</li><li><b>Phone:</b> {Phone}</li><li><b>Role applied for:</b> {Role}</li><li><b>CV:</b> <a href="{CVLink}">{CVLink}</a></li></ul><p><b>Interview</b></p><ul><li><b>Round:</b> Round {Round}</li><li><b>Date:</b> {InterviewDate}</li><li><b>Time:</b> {InterviewTime}</li><li><b>Duration:</b> {Duration}</li><li><b>Google Meet:</b> <a href="{MeetLink}">{MeetLink}</a></li></ul><p>This meeting is already on your Google Calendar. Please review the CV before the interview and share your feedback with HR afterwards.</p><p>If you cannot take this interview at this time, please reply to this email so HR can reschedule.</p><p>Regards,<br>HR Team<br>{CompanyName}</p>
```
