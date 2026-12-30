/**
 * LSP Dashboard invite emails.
 *
 * The Supabase edge function `marketing-users` creates (or refreshes) a
 * dashboard account, asks Supabase for a one-time "set your password" link
 * WITHOUT letting Supabase send its own plain email, and POSTs the details
 * here. This web app sends the themed invite from collab@ with step by step
 * login instructions.
 *
 * Lives as the file DashboardInvite in collab@'s Apps Script project "Move
 * Crew Volunteer Draft" (already authorized for Gmail), which is deployed as a
 * web app for this file's doPost: Execute as Me, Who has access: Anyone.
 * This must stay the ONLY doPost in that project. Every request must
 * carry the shared secret stored in Script Properties under DI_SECRET_PROP,
 * the same value as the Supabase secret DASHBOARD_INVITE_SECRET.
 *
 * PROPOSED VERSION: the only change from the live file is in doPost(). It
 * reads p.type first and hands 'private_event' to peHandle_() in the file
 * PrivateEventEmail. A request without a type is an invite and runs exactly
 * the code it ran before.
 *
 * Entry points
 *   doPost(e)              the web app (called by the edge functions)
 *   dashInviteSetup()      creates the shared secret once and logs it
 *   dashInvitePreview()    sends ONE sample invite to the running account
 *
 * GENERATED FILE: edit DashboardInvite.routed.template.gs and run
 * `node build.mjs` in marketing/private-event-emails/. The logo is embedded as base64 so the
 * email never depends on remote images. Pure ASCII.
 */

var DI_SECRET_PROP = 'dashinvite|secret';
var DI_FROM_NAME = 'LSP Dashboard';
var DI_REPLY_TO = 'collab@latinasweatproject.com';
var DI_SITE_URL = 'https://latinasweatproject.com';
var DI_LOGIN_URL = 'https://latinasweatproject.com/admin';
var DI_LOGIN_LABEL = 'latinasweatproject.com/admin';
var DI_FORGOT_URL = 'https://latinasweatproject.com/admin/marketing/forgot-password';

var DI_C = {
  page: '#F3EEEA', card: '#FFFFFF', band: '#1E1E1E', gold: '#FFBD59',
  ink: '#1E1E1E', body: '#3A3532', muted: '#6F6760', rule: '#E4DDD6', foot: '#F7F3EF'
};
var DI_FONT = "'Helvetica Neue', Helvetica, Arial, sans-serif";
var DI_SERIF = "Fraunces, Georgia, 'Times New Roman', serif";

var DI_LOGO_B64 = '__LOGO_B64__';

/* ======================================================================
 * Web app
 * ==================================================================== */

function doPost(e) {
  var out;
  try {
    var p = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    // Private event emails have their own secret and checks.
    if (p.type === 'private_event') {
      return ContentService.createTextOutput(JSON.stringify(peHandle_(p))).setMimeType(ContentService.MimeType.JSON);
    }
    var secret = PropertiesService.getScriptProperties().getProperty(DI_SECRET_PROP);
    if (!secret || p.secret !== secret) {
      out = { ok: false, error: 'Unauthorized' };
    } else {
      var msg = diValidate_(p);
      if (msg) {
        out = { ok: false, error: msg };
      } else {
        diSend_(p);
        out = { ok: true };
      }
    }
  } catch (err) {
    out = { ok: false, error: String(err && err.message || err) };
  }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

function diValidate_(p) {
  if (!p.email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(p.email)) return 'A valid email is required';
  if (!p.actionLink || !/^https:\/\//.test(p.actionLink)) return 'actionLink is required';
  if (p.kind !== 'invite' && p.kind !== 'reinvite') return 'kind must be invite or reinvite';
  return '';
}

/* ======================================================================
 * Setup and preview
 * ==================================================================== */

function dashInviteSetup() {
  var props = PropertiesService.getScriptProperties();
  var secret = props.getProperty(DI_SECRET_PROP);
  if (!secret) {
    secret = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
    props.setProperty(DI_SECRET_PROP, secret);
  }
  Logger.log('Set Supabase secret DASHBOARD_INVITE_SECRET to: ' + secret);
}

function dashInvitePreview() {
  var me = Session.getActiveUser().getEmail();
  diSend_({
    kind: 'invite',
    email: me,
    fullName: 'Sample Person',
    inviterName: 'Staff Sample',
    role: 'member',
    modules: [
      { label: 'Marketing', description: 'Marketing projects, kanban, and publishing calendar.' },
      { label: 'Fundraising', description: 'Donation history, donor relationships, and the grant/major-donor pipeline.' },
      { label: 'Board Projects', description: 'Administrative project tracker with tasks and due dates.' }
    ],
    actionLink: DI_LOGIN_URL,
    linkDays: 7
  });
  Logger.log('Preview sent to ' + me);
}

/* ======================================================================
 * Build and send
 * ==================================================================== */

function diSend_(p) {
  var m = diModel_(p);
  var opts = {
    name: DI_FROM_NAME,
    replyTo: DI_REPLY_TO,
    htmlBody: diHtml_(m, 'cid:dilogo'),
    inlineImages: { dilogo: Utilities.newBlob(Utilities.base64Decode(DI_LOGO_B64), 'image/png', 'lsp-logo.png') }
  };
  GmailApp.sendEmail(p.email, m.subject, diText_(m), opts);
}

function diFirstName_(name, email) {
  var n = String(name || '').trim();
  if (n && n.indexOf('@') < 0) return n.split(/\s+/)[0];
  return '';
}

function diModel_(p) {
  var first = diFirstName_(p.fullName, p.email);
  var inviter = diFirstName_(p.inviterName, '');
  var re = p.kind === 'reinvite';
  var allAccess = p.role === 'superuser';
  var days = Number(p.linkDays) || 0;

  var lead;
  if (re) {
    lead = 'Here is a fresh link to set up your login for the LSP Dashboard, the private workspace where the Latina Sweat Project team plans and tracks its work. If an earlier invite link stopped working, use this one instead. It takes about two minutes.';
  } else {
    lead = (inviter ? inviter + ' invited you to' : 'You have been invited to') +
      ' the LSP Dashboard, the private workspace where the Latina Sweat Project team plans and tracks its work. Setting up your login takes about two minutes.';
  }

  return {
    subject: re
      ? 'LSP Dashboard: your new login link' + (first ? ', ' + first : '')
      : 'LSP Dashboard: you\'re invited' + (first ? ', ' + first : ''),
    preheader: re ? 'A fresh link to set your password and sign in.' : 'Set your password and sign in to the team dashboard.',
    headline: re ? 'Your new login link' : 'Welcome to the LSP Dashboard',
    greeting: first ? 'Hi ' + first + ',' : 'Hi,',
    lead: lead,
    email: p.email,
    allAccess: allAccess,
    modules: allAccess ? [] : (p.modules || []),
    actionLink: p.actionLink,
    linkNote: days ? 'This button works for ' + (days === 1 ? '1 day' : days + ' days') + '.' : '',
    steps: [
      { title: 'Tap Set my password', body: 'It opens the dashboard\'s "Choose a New Password" page in your browser.' },
      { title: 'Choose your password', body: 'Check your name, type a password of at least 8 characters twice, and tap Update Password.' },
      { title: 'Sign in', body: 'Tap Back to Sign In and use ' + p.email + ' with your new password. Next time, go straight to ' + DI_LOGIN_LABEL + ' (worth a bookmark).' }
    ]
  };
}

function diEsc_(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function diP_(px, color, extra) {
  return 'margin:0;font-family:' + DI_FONT + ';font-size:' + px + 'px;line-height:1.6;color:' + color + ';' + (extra || '');
}

function diHtml_(m, logoSrc) {
  var h = [];
  h.push('<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">');
  h.push('<meta name="color-scheme" content="light only"><meta name="supported-color-schemes" content="light only">');
  h.push('<title>' + diEsc_(m.subject) + '</title>');
  h.push('<style>@media only screen and (max-width:620px){.di-pad{padding-left:24px!important;padding-right:24px!important}.di-h1{font-size:28px!important}.di-btn a{display:block!important}}</style>');
  h.push('</head><body style="margin:0;padding:0;background-color:' + DI_C.page + ';">');
  h.push('<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">' + diEsc_(m.preheader) + '</div>');
  h.push('<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="' + DI_C.page + '" style="background-color:' + DI_C.page + ';"><tr><td align="center" style="padding:28px 12px;">');
  h.push('<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;background-color:' + DI_C.card + ';">');

  // Logo
  h.push('<tr><td align="center" bgcolor="' + DI_C.card + '" style="padding:28px 40px 22px 40px;">');
  h.push('<a href="' + DI_SITE_URL + '" target="_blank" style="text-decoration:none;display:inline-block;"><img src="' + logoSrc + '" width="92" height="92" alt="The Latina Sweat Project" style="display:block;width:92px;height:92px;border:0;"></a></td></tr>');

  // Dark band, same look as the dashboard's sign-in panels
  h.push('<tr><td class="di-pad" bgcolor="' + DI_C.band + '" style="background-color:' + DI_C.band + ';padding:34px 48px 36px 48px;">');
  h.push('<p style="' + diP_(12, DI_C.gold, 'font-weight:700;letter-spacing:2px;text-transform:uppercase;') + '">The Latina Sweat Project</p>');
  h.push('<h1 class="di-h1" style="margin:12px 0 0 0;font-family:' + DI_SERIF + ';font-size:34px;line-height:1.15;font-weight:400;color:#FFFFFF;">' + diEsc_(m.headline) + '</h1>');
  h.push('</td></tr>');

  // Body
  h.push('<tr><td class="di-pad" style="padding:36px 48px 8px 48px;">');
  h.push('<p style="' + diP_(17, DI_C.ink) + '">' + diEsc_(m.greeting) + '</p>');
  h.push('<p style="' + diP_(17, DI_C.body, 'margin-top:14px;') + '">' + diEsc_(m.lead) + '</p>');

  // Button
  h.push('<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:30px 0 0 0;"><tr><td class="di-btn" bgcolor="' + DI_C.gold + '" style="background-color:' + DI_C.gold + ';border-radius:6px;">');
  h.push('<a href="' + diEsc_(m.actionLink) + '" target="_blank" style="display:inline-block;padding:16px 34px;font-family:' + DI_FONT + ';font-size:17px;font-weight:700;line-height:1.2;color:' + DI_C.ink + ';text-decoration:none;border-radius:6px;text-align:center;">Set my password</a>');
  h.push('</td></tr></table>');
  if (m.linkNote) h.push('<p style="' + diP_(14, DI_C.muted, 'margin-top:12px;') + '">' + diEsc_(m.linkNote) + '</p>');
  h.push('</td></tr>');

  // How to log in
  h.push('<tr><td class="di-pad" style="padding:30px 48px 0 48px;">');
  h.push('<p style="margin:0 0 4px 0;font-family:' + DI_SERIF + ';font-size:22px;line-height:1.3;color:' + DI_C.ink + ';">How to log in</p>');
  h.push('<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">');
  for (var i = 0; i < m.steps.length; i++) {
    var s = m.steps[i];
    h.push('<tr><td valign="top" width="44" style="padding:16px 0 16px 0;border-top:1px solid ' + (i ? DI_C.rule : 'transparent') + ';font-family:' + DI_SERIF + ';font-size:28px;line-height:1;color:' + DI_C.ink + ';">' + (i + 1) + '</td>');
    h.push('<td valign="top" style="padding:16px 0 16px 0;border-top:1px solid ' + (i ? DI_C.rule : 'transparent') + ';">');
    h.push('<p style="' + diP_(16, DI_C.ink, 'font-weight:700;') + '">' + diEsc_(s.title) + '</p>');
    h.push('<p style="' + diP_(15, DI_C.body, 'margin-top:4px;') + '">' + diEsc_(s.body) + '</p></td></tr>');
  }
  h.push('</table></td></tr>');

  // Access
  h.push('<tr><td class="di-pad" style="padding:26px 48px 0 48px;">');
  h.push('<p style="margin:0 0 4px 0;font-family:' + DI_SERIF + ';font-size:22px;line-height:1.3;color:' + DI_C.ink + ';">What you can open</p>');
  if (m.allAccess) {
    h.push('<p style="' + diP_(15, DI_C.body, 'margin-top:10px;') + '">You have full access to every part of the dashboard, including inviting and managing team accounts.</p>');
  } else if (!m.modules.length) {
    h.push('<p style="' + diP_(15, DI_C.body, 'margin-top:10px;') + '">An admin will turn on the sections you need. If something is missing after you sign in, reply to this email.</p>');
  } else {
    h.push('<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">');
    for (var j = 0; j < m.modules.length; j++) {
      var mod = m.modules[j];
      h.push('<tr><td style="padding:12px 0;border-top:1px solid ' + (j ? DI_C.rule : 'transparent') + ';">');
      h.push('<p style="' + diP_(16, DI_C.ink, 'font-weight:700;') + '">' + diEsc_(mod.label) + '</p>');
      if (mod.description) h.push('<p style="' + diP_(15, DI_C.body, 'margin-top:2px;') + '">' + diEsc_(mod.description) + '</p>');
      h.push('</td></tr>');
    }
    h.push('</table>');
  }
  h.push('</td></tr>');

  // Expired link help
  h.push('<tr><td class="di-pad" style="padding:30px 48px 40px 48px;">');
  h.push('<p style="margin:0 0 8px 0;font-family:' + DI_SERIF + ';font-size:22px;line-height:1.3;color:' + DI_C.ink + ';">If the button stops working</p>');
  h.push('<p style="' + diP_(15, DI_C.body) + '">Go to <a href="' + DI_FORGOT_URL + '" target="_blank" style="color:' + DI_C.ink + ';font-weight:700;text-decoration:underline;">the password reset page</a>, enter ' + diEsc_(m.email) + ', and a new link arrives by email. The same page works any time you forget your password.</p>');
  h.push('</td></tr>');

  // Footer
  h.push('<tr><td class="di-pad" bgcolor="' + DI_C.foot + '" style="background-color:' + DI_C.foot + ';padding:22px 48px 26px 48px;">');
  h.push('<p style="' + diP_(13, DI_C.muted) + '">Questions? Reply to this email or write to <a href="mailto:' + DI_REPLY_TO + '" style="color:' + DI_C.muted + ';">' + DI_REPLY_TO + '</a>.</p>');
  h.push('<p style="' + diP_(13, DI_C.muted, 'margin-top:8px;') + '">You are getting this because a Latina Sweat Project admin added ' + diEsc_(m.email) + ' to the team dashboard. If that seems wrong, you can ignore this email.</p>');
  h.push('</td></tr>');

  h.push('</table></td></tr></table></body></html>');
  return h.join('');
}

function diText_(m) {
  var t = [];
  t.push(m.greeting, '', m.lead, '', 'Set my password: ' + m.actionLink);
  if (m.linkNote) t.push(m.linkNote);
  t.push('', 'HOW TO LOG IN');
  for (var i = 0; i < m.steps.length; i++) t.push((i + 1) + '. ' + m.steps[i].title + '. ' + m.steps[i].body);
  t.push('', 'WHAT YOU CAN OPEN');
  if (m.allAccess) t.push('Every part of the dashboard, including inviting and managing team accounts.');
  else if (!m.modules.length) t.push('An admin will turn on the sections you need.');
  else for (var j = 0; j < m.modules.length; j++) t.push('- ' + m.modules[j].label + (m.modules[j].description ? ': ' + m.modules[j].description : ''));
  t.push('', 'IF THE BUTTON STOPS WORKING', 'Go to ' + DI_FORGOT_URL + ', enter ' + m.email + ', and a new link arrives by email.', '', 'Questions? Reply to this email or write to ' + DI_REPLY_TO + '.');
  return t.join('\n');
}
