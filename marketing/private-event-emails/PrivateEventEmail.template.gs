/**
 * LSP private event emails to instructors.
 *
 * A second file in collab@'s Apps Script project that already holds
 * DashboardInvite. It has NO doPost of its own: a project can have only one,
 * so doPost() in DashboardInvite hands over any request whose type is
 * 'private_event' (see DashboardInvite.routed.template.gs).
 *
 * The Supabase edge function `private-event-notify` checks who is asking,
 * reads the event from the database, builds the email, and posts it here with
 * a shared secret. This script checks it, adds the logo, and sends it from
 * collab@ to ONE person. The sender name and the reply address are fixed here.
 *
 * Entry points
 *   privateEventSetup()    creates the shared secret once and logs it. It is
 *                          not the invite secret, so either can be changed
 *                          without breaking the other.
 *   privateEventPreview()  sends one short test email to the running account
 *
 * GENERATED FILE: edit PrivateEventEmail.template.gs and run `node build.mjs`
 * in marketing/private-event-emails/. Pure ASCII.
 */

var PE_SECRET_PROP = 'privateevent|secret';
var PE_FROM_NAME = 'The Latina Sweat Project';
var PE_REPLY_TO = 'collab@latinasweatproject.com';
var PE_MAX_BODY = 200000;

var PE_LOGO_B64 = '__LOGO_B64__';

/** Returns { ok: true } only when Gmail took the email. */
function peHandle_(p) {
  var secret = PropertiesService.getScriptProperties().getProperty(PE_SECRET_PROP);
  if (!secret || p.secret !== secret) return { ok: false, error: 'Unauthorized' };
  var msg = peValidate_(p);
  if (msg) return { ok: false, error: msg };

  // One notice is sent once, even if the request arrives twice.
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return { ok: false, error: 'The mailer is busy. Try again in a minute' };
  try {
    var cache = CacheService.getScriptCache();
    var key = 'pe|' + p.noticeId;
    if (cache.get(key)) return { ok: true, repeat: true };
    peSend_(p);
    // It is sent. Nothing after this line may report a failure, or staff
    // would send it again.
    try { cache.put(key, '1', 21600); } catch (ignored) {}
    return { ok: true };
  } catch (err) {
    return { ok: false, error: String(err && err.message || err) };
  } finally {
    try { lock.releaseLock(); } catch (ignored) {}
  }
}

function peValidate_(p) {
  if (!/^[0-9a-f-]{36}$/i.test(String(p.noticeId || ''))) return 'noticeId is required';
  // One plain address: no lists, no display names.
  if (!/^[^@\s,;<>"]+@[^@\s,;<>"]+\.[^@\s,;<>"]+$/.test(String(p.to || ''))) return 'One valid email address is required';
  if (!p.subject || p.subject.length > 400 || /[\r\n]/.test(p.subject)) return 'A one-line subject is required';
  if (!p.html || !p.text) return 'The email is empty';
  if (p.html.length > PE_MAX_BODY || p.text.length > PE_MAX_BODY) return 'The email is too long';
  return '';
}

function peSend_(p) {
  GmailApp.sendEmail(p.to, p.subject, p.text, {
    name: PE_FROM_NAME,
    replyTo: PE_REPLY_TO,
    htmlBody: p.html,
    inlineImages: { lsplogo: Utilities.newBlob(Utilities.base64Decode(PE_LOGO_B64), 'image/png', 'lsp-logo.png') }
  });
}

function privateEventSetup() {
  var props = PropertiesService.getScriptProperties();
  var secret = props.getProperty(PE_SECRET_PROP);
  if (!secret) {
    secret = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
    props.setProperty(PE_SECRET_PROP, secret);
  }
  Logger.log('Set Supabase secret PRIVATE_EVENT_MAILER_SECRET to: ' + secret);
}

function privateEventPreview() {
  var me = Session.getActiveUser().getEmail();
  peSend_({
    to: me,
    subject: 'LSP event emails: test',
    text: 'The private event mailer can send from this account.',
    html: '<p><img src="cid:lsplogo" width="92" height="92" alt="The Latina Sweat Project"></p><p>The private event mailer can send from this account.</p>'
  });
  Logger.log('Test sent to ' + me);
}
