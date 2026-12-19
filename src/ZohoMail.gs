/**
 * ZohoMail.gs
 * Sends emails through the company's Zoho Mail account (for example
 * careers@atavishaala.com) using the Zoho Mail REST API, instead of Gmail.
 *
 * Switched on by the Script Property MAIL_PROVIDER = zoho.
 *
 * Script Properties used (set by HR / the admin, never committed to GitHub):
 *   ZOHO_DC             data centre: "in" (India) or "com" (US). Default "in".
 *   ZOHO_FROM           sender address, e.g. careers@atavishaala.com
 *   ZOHO_CLIENT_ID      from the Zoho API Console (Self Client)
 *   ZOHO_CLIENT_SECRET  from the Zoho API Console (Self Client)
 *   ZOHO_GRANT_CODE     one-time code from the Self Client; zohoConnect()
 *                       swaps it for a refresh token and then deletes it
 *   ZOHO_REFRESH_TOKEN  saved by zohoConnect()
 *   ZOHO_ACCOUNT_ID     saved by zohoConnect()
 *
 * Self Client scope to generate the code with:
 *   ZohoMail.messages.CREATE,ZohoMail.accounts.READ
 */

const ZOHO_SCOPE = 'ZohoMail.messages.CREATE,ZohoMail.accounts.READ';

function zohoProps_() {
  return PropertiesService.getScriptProperties();
}

/** True when emails should go through Zoho Mail. */
function useZoho_() {
  return String(zohoProps_().getProperty('MAIL_PROVIDER') || '').toLowerCase() === 'zoho';
}

function zohoDc_() {
  const dc = String(zohoProps_().getProperty('ZOHO_DC') || 'in').trim().replace(/^\./, '');
  return dc;
}

function zohoAccountsUrl_() { return 'https://accounts.zoho.' + zohoDc_(); }
function zohoMailUrl_() { return 'https://mail.zoho.' + zohoDc_(); }

function zohoRequired_(name) {
  const v = zohoProps_().getProperty(name);
  if (!v || !String(v).trim()) throw new Error('Zoho Mail is not set up: Script Property ' + name + ' is missing.');
  return String(v).trim();
}

/**
 * One-time setup, run by hand from the editor after HR has put
 * ZOHO_CLIENT_ID, ZOHO_CLIENT_SECRET, ZOHO_FROM and a fresh ZOHO_GRANT_CODE
 * into Script Properties. Swaps the code for a refresh token, finds the
 * Zoho account ID of ZOHO_FROM, and saves both. The code expires within
 * minutes, so run this straight after generating it.
 */
function zohoConnect() {
  const props = zohoProps_();
  const res = UrlFetchApp.fetch(zohoAccountsUrl_() + '/oauth/v2/token', {
    method: 'post',
    payload: {
      grant_type: 'authorization_code',
      client_id: zohoRequired_('ZOHO_CLIENT_ID'),
      client_secret: zohoRequired_('ZOHO_CLIENT_SECRET'),
      code: zohoRequired_('ZOHO_GRANT_CODE'),
    },
    muteHttpExceptions: true,
  });
  const body = JSON.parse(res.getContentText() || '{}');
  if (!body.refresh_token) {
    throw new Error('Zoho did not return a refresh token (' + (body.error || res.getResponseCode()) +
      '). Generate a new code in the Zoho API Console and run zohoConnect again within a few minutes.');
  }
  props.setProperty('ZOHO_REFRESH_TOKEN', body.refresh_token);
  props.deleteProperty('ZOHO_GRANT_CODE');
  CacheService.getScriptCache().put('zoho_access_token', body.access_token, 50 * 60);

  const accountId = zohoFindAccountId_(body.access_token);
  props.setProperty('ZOHO_ACCOUNT_ID', accountId);
  Logger.log('Zoho Mail connected. Account ID saved for ' + zohoRequired_('ZOHO_FROM') + '.');
}

/** Finds the Zoho Mail account ID whose address matches ZOHO_FROM. */
function zohoFindAccountId_(accessToken) {
  const res = UrlFetchApp.fetch(zohoMailUrl_() + '/api/accounts', {
    headers: { Authorization: 'Zoho-oauthtoken ' + accessToken },
    muteHttpExceptions: true,
  });
  const body = JSON.parse(res.getContentText() || '{}');
  const accounts = body.data || [];
  if (!accounts.length) throw new Error('Zoho returned no mail accounts (HTTP ' + res.getResponseCode() + ').');
  const from = zohoRequired_('ZOHO_FROM').toLowerCase();
  const match = accounts.find(function (a) {
    const addrs = [a.primaryEmailAddress, a.mailboxAddress, a.incomingUserName]
      .concat((a.emailAddress || []).map(function (e) { return e.mailId; }))
      .filter(Boolean).map(function (e) { return String(e).toLowerCase(); });
    return addrs.indexOf(from) !== -1;
  });
  return String((match || accounts[0]).accountId);
}

/** Returns a valid access token, refreshing it from the refresh token when needed. */
function zohoAccessToken_() {
  const cache = CacheService.getScriptCache();
  const cached = cache.get('zoho_access_token');
  if (cached) return cached;
  const res = UrlFetchApp.fetch(zohoAccountsUrl_() + '/oauth/v2/token', {
    method: 'post',
    payload: {
      grant_type: 'refresh_token',
      client_id: zohoRequired_('ZOHO_CLIENT_ID'),
      client_secret: zohoRequired_('ZOHO_CLIENT_SECRET'),
      refresh_token: zohoRequired_('ZOHO_REFRESH_TOKEN'),
    },
    muteHttpExceptions: true,
  });
  const body = JSON.parse(res.getContentText() || '{}');
  if (!body.access_token) {
    throw new Error('Zoho Mail sign-in failed (' + (body.error || res.getResponseCode()) +
      '). The Zoho connection may have been removed; run zohoConnect again.');
  }
  // Zoho access tokens last 1 hour; keep a margin.
  cache.put('zoho_access_token', body.access_token, 50 * 60);
  return body.access_token;
}

/**
 * Sends one email through Zoho Mail. "to" may be one address or several
 * separated by commas. Throws on any failure (the caller logs and retries).
 */
function zohoSendEmail_(to, subject, html) {
  const accountId = zohoRequired_('ZOHO_ACCOUNT_ID');
  const res = UrlFetchApp.fetch(zohoMailUrl_() + '/api/accounts/' + accountId + '/messages', {
    method: 'post',
    contentType: 'application/json',
    headers: { Authorization: 'Zoho-oauthtoken ' + zohoAccessToken_() },
    payload: JSON.stringify({
      fromAddress: zohoRequired_('ZOHO_FROM'),
      toAddress: to,
      subject: subject,
      content: html,
      mailFormat: 'html',
    }),
    muteHttpExceptions: true,
  });
  const code = res.getResponseCode();
  if (code === 429) throw new Error(QUOTA_ERROR_PREFIX + 'Zoho sending limit reached; will retry later.');
  if (code === 401) CacheService.getScriptCache().remove('zoho_access_token');
  if (code < 200 || code >= 300) {
    let reason = res.getContentText();
    try {
      const b = JSON.parse(reason);
      reason = (b.data && (b.data.moreInfo || b.data.errorCode)) || (b.status && b.status.description) || reason;
    } catch (ignore) {}
    throw new Error('Zoho Mail send failed (HTTP ' + code + '): ' + String(reason).slice(0, 300));
  }
}

/** Manual check from the editor: sends one test email to TEST_EMAIL (or the owner) through Zoho. */
function zohoTestSend() {
  const to = zohoProps_().getProperty('TEST_EMAIL') || Session.getEffectiveUser().getEmail();
  zohoSendEmail_(to, '[TEST] Zoho Mail connection works',
    '<p>This test email was sent by the HR email automation through Zoho Mail (' +
    escapeHtml_(zohoRequired_('ZOHO_FROM')) + ').</p>');
  Logger.log('Zoho test email sent to ' + to);
}
