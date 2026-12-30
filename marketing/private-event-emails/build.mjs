// Builds the two Apps Script files (embeds the logo), checks the router, and
// writes proofs/ for a browser check:   node build.mjs
// PRIVACY: this repo is public. Every name and event below is invented.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { buildEmail } from '../../supabase/functions/private-event-notify/email.ts';

const here = dirname(fileURLToPath(import.meta.url));
const logo = readFileSync(join(here, 'logo-184.png')).toString('base64');
const read = (name) => {
  const src = readFileSync(join(here, `${name}.template.gs`), 'utf8').replace('__LOGO_B64__', logo);
  if (/[^\x00-\x7e\n]/.test(src)) throw new Error(`Non-ASCII character in ${name}`);
  return src;
};
const invite = read('DashboardInvite.routed');
const mailer = read('PrivateEventEmail');
mkdirSync(join(here, 'dist'), { recursive: true });
writeFileSync(join(here, 'dist', 'DashboardInvite.gs'), invite);
writeFileSync(join(here, 'dist', 'PrivateEventEmail.gs'), mailer);

/* ---- router check, with stand-ins for Google's services ---- */
const sent = [];
const cache = new Map();
let cacheDown = false;
const ctx = {
  PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => ({ 'dashinvite|secret': 'INVITE', 'privateevent|secret': 'EVENT' })[k] }) },
  ContentService: { MimeType: { JSON: 1 }, createTextOutput: (t) => ({ setMimeType: () => JSON.parse(t) }) },
  LockService: { getScriptLock: () => ({ tryLock: () => true, releaseLock() {} }) },
  CacheService: { getScriptCache: () => ({ get: (k) => cache.get(k), put: (k, v) => { if (cacheDown) throw new Error('cache down'); cache.set(k, v); } }) },
  Utilities: { base64Decode: () => [], newBlob: () => ({}) },
  GmailApp: { sendEmail: (...a) => sent.push(a) },
};
vm.createContext(ctx);
vm.runInContext(`${invite}\n${mailer}`, ctx);
const post = (p) => ctx.doPost({ postData: { contents: JSON.stringify(p) } });
const event = { type: 'private_event', secret: 'EVENT', noticeId: '00000000-0000-4000-8000-000000000001', to: 'ana@example.com', subject: 'S', html: '<p>H</p>', text: 'T' };
const inviteBody = { secret: 'INVITE', kind: 'invite', email: 'new@example.com', fullName: 'Sample Person', role: 'member', modules: [], actionLink: 'https://example.invalid/x' };
const check = (name, cond) => { if (!cond) throw new Error(`Router check failed: ${name}`); };
check('an invite still goes out', post(inviteBody).ok && sent.length === 1 && sent[0][0] === 'new@example.com');
check('an event email goes out', post(event).ok && sent.length === 2 && sent[1][3].replyTo === 'collab@latinasweatproject.com');
check('the same notice is not sent twice', post(event).ok && sent.length === 2);
check('the invite secret does not open event emails', !post({ ...event, secret: 'INVITE' }).ok);
check('the event secret does not open invites', !post({ ...inviteBody, secret: 'EVENT' }).ok);
check('one address only', !post({ ...event, noticeId: '00000000-0000-4000-8000-000000000002', to: 'a@example.com,b@example.com' }).ok);
check('nothing extra was sent', sent.length === 2);
cacheDown = true;
check('sent but not remembered still counts as sent', post({ ...event, noticeId: '00000000-0000-4000-8000-000000000003' }).ok === true && sent.length === 3);

/* ---- proofs ---- */
const base = {
  event_name: 'Acme Demo Wellness Day', date: '2027-03-06', start: '10:00', minutes: 45, arrive_minutes: 15, stay_minutes: 15,
  format: 'Yoga Flow', place: 'Off site', address: '100 Invented Plaza, 12th floor, Chicago', in_class: false, guests: 35,
  audience: ['beginners', 'spanish'], bring: 'A speaker. The client has mats.', note: 'Check in at the front desk and ask for the events team.\nThe room has no mirrors.', with: ['Bea Muestra'],
};
const state = { cause: null, ask: true, name: 'Ana Prueba', to: 'ana@example.com', details: base, previous: null };
mkdirSync(join(here, 'proofs'), { recursive: true });
for (const [name, s] of [
  ['assign', { ...state, kind: 'assign' }],
  ['update', { ...state, kind: 'update', details: { ...base, date: '2027-03-13', start: '11:00' }, previous: base }],
  ['cancel', { ...state, kind: 'cancel', cause: 'event_cancelled', ask: false }],
  ['cancel-one', { ...state, kind: 'cancel', cause: 'not_needed', ask: false }],
  ['details-only', { ...state, kind: 'assign', ask: false }],
  ['bare', { ...state, kind: 'assign', details: { ...base, place: 'Event space', address: null, guests: null, audience: [], bring: null, note: null, with: [] } }],
]) {
  const m = buildEmail(s);
  writeFileSync(join(here, 'proofs', `${name}.html`), m.html.replace('cid:lsplogo', `data:image/png;base64,${logo}`));
  writeFileSync(join(here, 'proofs', `${name}.txt`), `${m.subject}\n\n${m.text}\n`);
}
console.log('Router checks passed. Built dist/ and proofs/.');
