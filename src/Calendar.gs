/**
 * Calendar.gs
 * Creates, moves and cancels interview events with Google Meet links.
 *
 * Needs the "Google Calendar API" advanced service turned on in the
 * Apps Script project (Services > + > Google Calendar API). Its global
 * name in code is "Calendar".
 *
 * Test mode: events are created on the script owner's calendar with a
 * Meet link, but NO guests are added and NO invitations are sent, so a
 * real candidate or interviewer can never receive one during testing.
 */

const CALENDAR_ID = 'primary';
const DEFAULT_DURATION_MIN = 45;

/**
 * Checks the fields an interview needs. Throws "Missing value for: ..."
 * (which marks the row Flagged) if anything is missing or wrong.
 */
function checkInterviewFields_(row) {
  const problems = [];
  if (!(row.interview_datetime instanceof Date)) problems.push('interview_datetime');
  if (!String(row.interviewer_email || '').trim()) problems.push('interviewer_email');
  if (problems.length) throw new Error('Missing value for: ' + problems.join(', '));
  if (row.interview_datetime.getTime() < Date.now()) {
    throw new Error('Missing value for: interview_datetime (date is in the past)');
  }
}

/**
 * Creates the event for this round, or moves the existing one if HR
 * changed the time. Returns { id, meetLink, startIso, rescheduled }.
 */
function upsertInterviewEvent_(row, round) {
  const start = row.interview_datetime;
  const minutes = parseInt(row.interview_duration_min, 10) || DEFAULT_DURATION_MIN;
  const end = new Date(start.getTime() + minutes * 60 * 1000);
  const startIso = start.toISOString();
  const testMode = isTestMode_();

  const guests = [String(row.email).trim(), String(row.interviewer_email).trim()];
  // Candidate and interviewer both see this text, so keep it neutral:
  // no candidate ID, phone or interviewer details. The interviewer gets
  // those in a separate email (interviewer_brief).
  const description =
    'Round ' + round + ' interview for the ' + row.role + ' role at ' + CONFIG.EMAIL.COMPANY_NAME + '.\n' +
    'Join using the Google Meet link in this invitation.\n' +
    'Questions: ' + hrContactEmail_() +
    (testMode ? '\n\nTEST MODE: guests not invited. In live use these would be invited: ' + guests.join(', ') : '');

  const resource = {
    summary: 'Round ' + round + ' interview – ' + row.name + ' – ' + row.role,
    description: description,
    start: { dateTime: startIso, timeZone: CONFIG.TIME_ZONE },
    end: { dateTime: end.toISOString(), timeZone: CONFIG.TIME_ZONE },
    attendees: testMode ? [] : guests.map(function (e) { return { email: e }; }),
    extendedProperties: { private: { candidateId: String(row.candidate_id), round: String(round) } },
    reminders: { useDefault: true },
  };
  const sendUpdates = testMode ? 'none' : 'all';

  // Same round already has an event? Move it instead of creating a second one.
  const existing = getOwnEvent_(row.calendar_event_id);
  if (existing && existing.status !== 'cancelled' &&
      existing.extendedProperties && existing.extendedProperties.private &&
      existing.extendedProperties.private.round === String(round)) {
    const sameTime = existing.start && existing.start.dateTime &&
      new Date(existing.start.dateTime).getTime() === start.getTime();
    const patched = Calendar.Events.patch(resource, CALENDAR_ID, existing.id, {
      sendUpdates: sendUpdates,
    });
    return {
      id: patched.id,
      meetLink: patched.hangoutLink || existing.hangoutLink,
      startIso: startIso,
      rescheduled: !sameTime,
    };
  }

  // New event with a Meet conference.
  resource.conferenceData = {
    createRequest: {
      requestId: String(row.candidate_id) + '-r' + round + '-' + Date.now(),
      conferenceSolutionKey: { type: 'hangoutsMeet' },
    },
  };
  let created = Calendar.Events.insert(resource, CALENDAR_ID, {
    conferenceDataVersion: 1,
    sendUpdates: sendUpdates,
  });

  // Google sometimes finishes the Meet link a moment later.
  if (!created.hangoutLink) {
    Utilities.sleep(2000);
    created = Calendar.Events.get(CALENDAR_ID, created.id);
  }
  if (!created.hangoutLink) {
    throw new Error('Calendar event created but Google did not return a Meet link yet; will retry.');
  }
  return { id: created.id, meetLink: created.hangoutLink, startIso: startIso, rescheduled: false };
}

/**
 * Cancels the candidate's upcoming interview event, if any.
 * Past events are left alone as a record. Returns true if one was cancelled.
 */
function cancelUpcomingInterview_(row) {
  const ev = getOwnEvent_(row.calendar_event_id);
  if (!ev || ev.status === 'cancelled') return false;
  const startMs = ev.start && ev.start.dateTime ? new Date(ev.start.dateTime).getTime() : 0;
  if (startMs <= Date.now()) return false;
  Calendar.Events.remove(CALENDAR_ID, ev.id, { sendUpdates: isTestMode_() ? 'none' : 'all' });
  return true;
}

/** Returns the event if it exists on the HR calendar, else null. */
function getOwnEvent_(eventId) {
  const id = String(eventId || '').trim();
  if (!id) return null;
  try {
    return Calendar.Events.get(CALENDAR_ID, id);
  } catch (err) {
    return null; // deleted by hand, or from another calendar
  }
}
