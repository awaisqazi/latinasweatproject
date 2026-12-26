/**
 * LSP grant folders and grants calendar.
 *
 * One standalone Apps Script project in the shared Google account, named
 * "LSP Grant Folders". Every few minutes it asks the website's database for
 * work and does three things:
 *
 *   1. FOLDER. When a grant turns Viable in the dashboard (or someone presses
 *      "Make the folder"), it creates a Drive folder for that grant and copies
 *      everything in the "Templates" folder into it, filled in with what the
 *      dashboard knows: dates, fit, how to apply, contacts, checklist.
 *   2. CHECKLIST. A box ticked in the folder's checklist is ticked in the
 *      dashboard, and the other way round.
 *   3. CALENDAR. Funder deadlines, team dates and open checklist steps become
 *      all-day events in one Google Calendar. Events people add by hand are
 *      never touched.
 *
 * To change what a new folder contains, edit the files in the Templates
 * folder. No code change is needed. {{WORDS}} in double braces are filled in;
 * the list is in README.md.
 *
 * It shares nothing by itself. grantFoldersShare() shares the main folder and
 * the calendar with the people listed in the script's properties.
 *
 * No secret is stored here: it proves who it is with a token signed by Google.
 * Setup, turning off, and fixing problems: README.md. ASCII only.
 */

var GF = {
  endpoint: 'https://jcseaxtvsozylsbmykka.supabase.co/functions/v1/grants-sync',
  tz: 'America/Chicago',
  rootName: 'LSP Grant Folders',
  templatesName: 'Templates',
  calendarName: 'LSP Grants and Fundraising',
  calendarAbout: 'Funder deadlines, team dates and open checklist steps, kept in step with the dashboard. Change a date in the dashboard, not here. Events you add yourself are left alone.',
  everyMinutes: 10,
  maxFoldersPerRun: 4,
  maxTries: 5,
  maxCalendarChanges: 150,
  maxCalendarSeconds: 180,   // Google stops a run after 6 minutes; the next run goes on
  daysBack: 60,
  checklistTab: 'Checklist',
  checklistFirstRow: 5,
  attachmentsTab: 'Attachments',
  attachmentsFirstRow: 5
};

var GF_K = {
  root: 'gf|root',
  calendar: 'gf|calendar',
  folder: 'gf|folder|',   // + grant id: its Drive folder
  file: 'gf|file|',       // + grant id | template id: the copy, once filled in
  sheet: 'gf|sheet|',     // + grant id: the checklist file
  seen: 'gf|seen|',       // + grant id: what the checklist looked like last time
  calendarSeen: 'gf|calendarSeen',
  editors: 'gf|editors',  // comma separated, may edit folders and the calendar
  viewers: 'gf|viewers'   // comma separated, may see the calendar
};

var GF_COLORS = {
  deadline: '11', expected: '4', opens: '10', session: '7', decision: '3',
  report: '6', event: '9', team: '8', todo: '5'
};

/* ===== Run these by hand ================================================ */

// First time: finds or makes the main folder, the Templates folder and the calendar.
// Safe to run again. Shares nothing.
function grantFoldersSetup() {
  var root = gfRoot_(true);
  var templates = gfChildFolder_(root, GF.templatesName) || root.createFolder(GF.templatesName);
  var calendar = gfCalendar_(true);
  console.log('Main folder: ' + root.getUrl());
  console.log('Templates: ' + templates.getUrl() + ' (' + gfTemplates_(templates).length + ' files)');
  console.log('Calendar: ' + calendar.getId());
  grantFoldersPair();
}

// Prints the id this script identifies itself with. It is not a secret. The
// website accepts the script once this id is in its settings.
function grantFoldersPair() {
  var claims = gfClaims_(ScriptApp.getIdentityToken());
  console.log('Account: ' + claims.email);
  console.log('Script id for the website settings (grants_sync_audience): ' + claims.aud);
}

// Says what the next run would do. Changes nothing anywhere.
function grantFoldersPreview() {
  var feed = gfCall_({ action: 'feed' });
  feed.grants.forEach(function (g) {
    if (gfWantsFolder_(g)) console.log('Would make a folder: ' + g.name);
  });
  var plan = gfCalendarPlan_(gfExistingEvents_(gfCalendar_(false)), feed.calendar, gfToday_());
  console.log('Calendar: ' + plan.create.length + ' to add, ' + plan.update.length + ' to change, ' + plan.remove.length + ' to remove.');
  plan.create.slice(0, 200).forEach(function (i) { console.log(i.date + '  ' + i.title); });
}

function grantFoldersTurnOn() {
  grantFoldersTurnOff();
  ScriptApp.newTrigger('grantFoldersRun').timeBased().everyMinutes(GF.everyMinutes).create();
  console.log('On. It runs every ' + GF.everyMinutes + ' minutes.');
}

function grantFoldersTurnOff() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'grantFoldersRun') ScriptApp.deleteTrigger(t);
  });
}

// Shares the main folder (edit) and the calendar with the people listed in the
// properties gf|editors and gf|viewers. Google emails each new person once.
function grantFoldersShare() {
  var props = PropertiesService.getScriptProperties();
  var editors = gfEmails_(props.getProperty(GF_K.editors));
  var viewers = gfEmails_(props.getProperty(GF_K.viewers));
  var root = gfRoot_(false);
  var has = root.getEditors().map(function (u) { return u.getEmail().toLowerCase(); });
  editors.forEach(function (e) { if (has.indexOf(e) < 0) root.addEditor(e); });
  var id = gfCalendar_(false).getId();
  editors.forEach(function (e) { gfShareCalendar_(id, e, 'writer'); });
  viewers.forEach(function (e) { if (editors.indexOf(e) < 0) gfShareCalendar_(id, e, 'reader'); });
  console.log('Folder and calendar: ' + editors.length + ' people. Calendar only: ' + viewers.length + '.');
}

/* ===== The scheduled run ================================================ */

function grantFoldersRun() {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(1000)) return;
  try {
    var feed = gfCall_({ action: 'feed' });
    var made = 0;
    feed.grants.forEach(function (g) {
      if (!gfWantsFolder_(g) || made >= GF.maxFoldersPerRun) return;
      made += 1;
      gfMakeFolder_(g, feed.documents);
    });
    feed.grants.forEach(function (g) {
      if (!g.folder || g.folder.status !== 'ready') return;
      try { gfSyncChecklist_(g); } catch (e) { console.error('Checklist, ' + g.name + ': ' + e); }
    });
    gfSyncCalendar_(feed.calendar);
  } finally {
    lock.releaseLock();
  }
}

/* ===== Folders ========================================================== */

function gfWantsFolder_(g) {
  if (!g.folder) return false;
  if (g.folder.status === 'requested') return true;
  return g.folder.status === 'error' && g.folder.attempts < GF.maxTries;
}

function gfMakeFolder_(g, documents) {
  var props = PropertiesService.getScriptProperties();
  try {
    var root = gfRoot_(false);
    var templates = gfChildFolder_(root, GF.templatesName);
    var sources = templates ? gfTemplates_(templates) : [];
    if (!sources.length) throw new Error('The Templates folder is empty or missing.');

    // Remembered right away, so a run that stops halfway carries on here.
    var folder = gfOpenFolder_(props.getProperty(GF_K.folder + g.id));
    if (!folder) {
      folder = root.createFolder(gfFolderName_(g.name));
      props.setProperty(GF_K.folder + g.id, folder.getId());
    }
    var subs = templates.getFolders();
    while (subs.hasNext()) {
      var name = subs.next().getName();
      if (!gfChildFolder_(folder, name)) folder.createFolder(name);
    }

    var values = gfValues_(g, folder.getUrl());
    var files = sources.map(function (source) {
      var key = GF_K.file + g.id + '|' + source.getId();
      var copy = gfOpenFile_(props.getProperty(key));
      if (!copy) {
        var title = source.getName() + ' - ' + g.short_name;
        gfTrashHalfMade_(folder, title);
        copy = source.makeCopy(title, folder);
        gfFill_(copy, g, values, documents);
        props.setProperty(key, copy.getId());
      }
      if (gfIsChecklist_(copy)) props.setProperty(GF_K.sheet + g.id, copy.getId());
      return { name: source.getName(), url: copy.getUrl() };
    });

    gfCall_({ action: 'folder', prospect_id: g.id, ok: true, folder_url: folder.getUrl(), files: files });
    console.log('Folder ready: ' + g.name);
  } catch (e) {
    console.error('Folder, ' + g.name + ': ' + e);
    gfCall_({ action: 'folder', prospect_id: g.id, ok: false, error: String(e && e.message || e) });
  }
}

// A copy that was made but not filled in before a run stopped.
function gfTrashHalfMade_(folder, title) {
  var left = folder.getFilesByName(title);
  while (left.hasNext()) left.next().setTrashed(true);
}

function gfFill_(file, g, values, documents) {
  var type = file.getMimeType();
  if (type === MimeType.GOOGLE_DOCS) gfFillDoc_(file.getId(), g, values);
  if (type === MimeType.GOOGLE_SHEETS) gfFillSheet_(file.getId(), g, values, documents);
}

function gfFillDoc_(id, g, values) {
  var doc = DocumentApp.openById(id);
  var parts = [doc.getBody(), doc.getHeader(), doc.getFooter()].filter(Boolean);
  gfFillList_(doc.getBody(), '{{DATES}}', gfDateLines_(g));
  gfFillList_(doc.getBody(), '{{CHECKLIST}}', gfStepLines_(g));
  parts.forEach(function (part) {
    Object.keys(values).forEach(function (key) { gfReplaceWord_(part, key, values[key]); });
  });
  doc.saveAndClose();
}

// replaceText() reads "$" in the new text as a pattern, and grants are full of
// dollar signs. So put the text in, then take the word out.
function gfReplaceWord_(part, key, value) {
  var pattern = '\\{\\{' + key + '\\}\\}';
  for (var hit = part.findText(pattern); hit; hit = part.findText(pattern)) {
    var text = hit.getElement().asText();
    var end = hit.getEndOffsetInclusive();
    text.insertText(end + 1, value);
    text.deleteText(hit.getStartOffset(), end);
  }
}

// The paragraph holding the word becomes one bullet per line.
function gfFillList_(body, word, items) {
  var hit = body.findText(word.replace(/[{}]/g, '\\$&'));
  if (!hit) return;
  var paragraph = hit.getElement().getParent();
  var at = body.getChildIndex(paragraph);
  items.forEach(function (text, i) {
    body.insertListItem(at + i, text).setGlyphType(DocumentApp.GlyphType.BULLET);
  });
  paragraph.removeFromParent();
}

function gfFillSheet_(id, g, values, documents) {
  var book = SpreadsheetApp.openById(id);
  Object.keys(values).forEach(function (key) {
    book.createTextFinder('{{' + key + '}}').replaceAllWith(values[key]);
  });
  var checklist = book.getSheetByName(GF.checklistTab);
  if (checklist) gfAppendSteps_(checklist, g, g.steps);
  var attachments = book.getSheetByName(GF.attachmentsTab);
  if (attachments) gfAppendDocuments_(attachments, documents || []);
  SpreadsheetApp.flush();
}

function gfAppendDocuments_(sheet, documents) {
  if (!documents.length) return;
  var first = Math.max(sheet.getLastRow() + 1, GF.attachmentsFirstRow);
  var rows = documents.map(function (d) {
    return [d.title, d.status === 'current' ? 'Ready' : 'Check before sending', false, false, ''];
  });
  sheet.getRange(first, 3, rows.length, 2).insertCheckboxes();
  sheet.getRange(first, 1, rows.length, 5).setValues(rows);
}

/* ===== Checklist, both ways ============================================= */

// Columns: Done, Step, Due, Who, Details, Notes, then two hidden ones: the step
// as the dashboard names it, and the tick both sides last agreed on.
function gfAppendSteps_(sheet, g, steps) {
  if (!steps.length) return;
  var first = Math.max(sheet.getLastRow() + 1, GF.checklistFirstRow);
  var rows = steps.map(function (s) {
    return [s.done, s.step, s.due ? gfDay_(s.due) : '', g.owner || '', s.detail, '', s.step, s.done];
  });
  // Checkboxes first: adding them clears the value underneath.
  sheet.getRange(first, 1, rows.length, 1).insertCheckboxes();
  sheet.getRange(first, 1, rows.length, 8).setValues(rows);
  sheet.getRange(first, 3, rows.length, 1).setNumberFormat('mmm d, yyyy');
}

function gfSyncChecklist_(g) {
  var props = PropertiesService.getScriptProperties();
  var file = gfOpenFile_(props.getProperty(GF_K.sheet + g.id));
  if (!file) return;
  // Opening a sheet is slow, so do it only when one side changed.
  var state = gfHash_(JSON.stringify(g.steps));
  if (props.getProperty(GF_K.seen + g.id) === state + '|' + file.getLastUpdated().getTime()) return;

  var sheet = SpreadsheetApp.openById(file.getId()).getSheetByName(GF.checklistTab);
  if (!sheet) return;
  var last = sheet.getLastRow();
  var rows = last < GF.checklistFirstRow ? [] : sheet.getRange(GF.checklistFirstRow, 1, last - GF.checklistFirstRow + 1, 8).getValues();
  var plan = gfChecklistPlan_(rows, g.steps);

  plan.toDashboard.forEach(function (t) {
    gfCall_({ action: 'tick', prospect_id: g.id, step: t.step, done: t.done });
  });
  plan.toSheet.forEach(function (c) {
    sheet.getRange(GF.checklistFirstRow + c.row, c.column).setValue(c.column === 3 && c.value ? gfDay_(c.value) : c.value);
  });
  gfAppendSteps_(sheet, g, plan.add);
  SpreadsheetApp.flush();
  // After a tick went to the dashboard, look again next time.
  var settled = plan.toDashboard.length ? 'again' : state;
  props.setProperty(GF_K.seen + g.id, settled + '|' + DriveApp.getFileById(file.getId()).getLastUpdated().getTime());
}

// Pure: compares the sheet with the dashboard. A box someone changed in the
// sheet wins; otherwise the dashboard does. Rows people added are ignored.
function gfChecklistPlan_(rows, steps) {
  var plan = { toDashboard: [], toSheet: [], add: [] };
  var byStep = {};
  rows.forEach(function (r, i) { if (r[6]) byStep['s:' + r[6]] = i; });
  steps.forEach(function (s) {
    var row = byStep['s:' + s.step];
    if (row === undefined) { plan.add.push(s); return; }
    var inSheet = rows[row][0] === true;
    var agreed = rows[row][7] === true;
    if (inSheet !== agreed) {
      if (inSheet !== s.done) plan.toDashboard.push({ step: s.step, done: inSheet });
      plan.toSheet.push({ row: row, column: 8, value: inSheet });
    } else if (s.done !== agreed) {
      plan.toSheet.push({ row: row, column: 1, value: s.done });
      plan.toSheet.push({ row: row, column: 8, value: s.done });
    }
    if (gfIso_(rows[row][2]) !== (s.due || '')) plan.toSheet.push({ row: row, column: 3, value: s.due || '' });
  });
  return plan;
}

/* ===== Calendar ========================================================= */

function gfSyncCalendar_(items) {
  var props = PropertiesService.getScriptProperties();
  var today = gfToday_();
  var state = today + gfHash_(JSON.stringify(items));
  if (props.getProperty(GF_K.calendarSeen) === state) return;
  var calendar = gfCalendar_(false);
  var existing = gfExistingEvents_(calendar);
  var plan = gfCalendarPlan_(existing, items, today);
  var left = GF.maxCalendarChanges;
  var stop = Date.now() + GF.maxCalendarSeconds * 1000;
  var waiting = 0;
  function go() {
    if (left > 0 && Date.now() < stop) { left -= 1; return true; }
    waiting += 1;
    return false;
  }

  plan.create.forEach(function (i) {
    if (!go()) return;
    var made = calendar.createAllDayEvent(i.title, gfDay_(i.date), { description: i.description });
    made.setColor(GF_COLORS[i.kind] || GF_COLORS.team);
    made.setTag('gfKey', i.key).setTag('gfHash', gfItemHash_(i));
  });
  plan.update.forEach(function (u) {
    if (!go()) return;
    u.event.setTitle(u.item.title).setDescription(u.item.description);
    if (u.date !== u.item.date) u.event.setAllDayDate(gfDay_(u.item.date));
    u.event.setColor(GF_COLORS[u.item.kind] || GF_COLORS.team);
    u.event.setTag('gfHash', gfItemHash_(u.item));
  });
  plan.remove.forEach(function (event) {
    if (!go()) return;
    event.deleteEvent();
  });
  if (waiting) console.log('Calendar: ' + waiting + ' left for the next run.');
  else props.setProperty(GF_K.calendarSeen, state);
}

// Only events this script made carry the tag. Everything else is invisible to it.
function gfExistingEvents_(calendar) {
  var from = new Date(Date.now() - (GF.daysBack + 1) * 864e5);
  var to = new Date(Date.now() + 3 * 365 * 864e5);
  return calendar.getEvents(from, to).map(function (event) {
    var key = event.getTag('gfKey');
    if (!key) return null;
    return {
      key: key, hash: event.getTag('gfHash'), title: event.getTitle(),
      date: event.isAllDayEvent() ? gfIso_(event.getAllDayStartDate()) : '', event: event
    };
  }).filter(Boolean);
}

// Pure: what to add, change and remove. A finished to-do disappears; past
// deadlines stay as a record. A to-do that is already late is not added.
function gfCalendarPlan_(existing, items, today) {
  var from = gfIso_(new Date(gfDay_(today).getTime() - GF.daysBack * 864e5));
  var plan = { create: [], update: [], remove: [] };
  var have = {};
  existing.forEach(function (e) {
    if (have[e.key]) plan.remove.push(e.event); else have[e.key] = e;
  });
  var wanted = {};
  items.forEach(function (i) {
    wanted[i.key] = true;
    if (i.date < from) return;
    var e = have[i.key];
    if (!e && i.kind === 'todo' && i.date < today) return;
    if (!e) plan.create.push(i);
    else if (e.hash !== gfItemHash_(i) || e.date !== i.date || e.title !== i.title) plan.update.push({ event: e.event, date: e.date, item: i });
  });
  Object.keys(have).forEach(function (key) { if (!wanted[key]) plan.remove.push(have[key].event); });
  return plan;
}

function gfItemHash_(i) { return gfHash_([i.date, i.title, i.kind, i.description].join('\n')); }

/* ===== Words filled in ================================================== */

// Pure. Every key can be used in a template as {{KEY}}. An empty value says so
// in words, so a gap is visible instead of silent.
function gfValues_(g, folderUrl) {
  var none = 'Not in the dashboard yet';
  var ask = g.ask_amount ? '$' + String(Math.round(g.ask_amount)).replace(/\B(?=(\d{3})+(?!\d))/g, ',') : (g.suggested_ask || none);
  var next = (g.dates || []).filter(function (d) { return d.kind === 'Due' && d.date >= gfToday_(); })[0];
  var values = {
    FUNDER: g.name,
    SHORT_NAME: g.short_name,
    OWNER: g.owner || 'No owner yet',
    STAGE: g.stage,
    ASK: ask,
    TYPICAL: g.typical_grant_range,
    NEXT_DEADLINE: next ? gfLong_(next.date) + ', ' + next.label + (next.expected ? ' (expected, not published)' : '') : (g.deadlines || none),
    DEADLINES: g.deadlines,
    PROCESS: g.application_process,
    FIT: g.fit_rationale,
    GIVING: g.recent_relevant_giving,
    PEOPLE: g.key_people,
    CONTACT: g.contact_info,
    AREAS: (g.focus_areas || []).join(', '),
    WEBSITE: g.website,
    NEXT_STEP: g.next_action,
    FOLDER: folderUrl
  };
  Object.keys(values).forEach(function (k) { values[k] = String(values[k] || none).trim(); });
  return values;
}

function gfDateLines_(g) {
  var lines = (g.dates || []).map(function (d) {
    return gfLong_(d.date) + ': ' + (d.kind ? d.kind + ', ' : '') + d.label + (d.expected ? ' (expected, check the funder\'s page)' : '');
  });
  return lines.length ? lines : [g.deadlines || 'No dates in the dashboard yet'];
}

function gfStepLines_(g) {
  var lines = (g.steps || []).filter(function (s) { return !s.done; }).map(function (s) {
    return s.step + (s.due ? ' (' + gfLong_(s.due) + ')' : '');
  });
  return lines.length ? lines : ['No open steps'];
}

function gfFolderName_(name) {
  return String(name).replace(/[\\\/]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120);
}

/* ===== Small helpers ==================================================== */

function gfCall_(body) {
  var response = UrlFetchApp.fetch(GF.endpoint, {
    method: 'post',
    contentType: 'application/json',
    headers: { Authorization: 'Bearer ' + ScriptApp.getIdentityToken() },
    payload: JSON.stringify(body),
    muteHttpExceptions: true
  });
  var answer = {};
  try { answer = JSON.parse(response.getContentText()); } catch (e) { /* reported below */ }
  if (response.getResponseCode() !== 200 || !answer.ok) {
    throw new Error('The website said no to "' + body.action + '": ' + response.getResponseCode() + ' ' + (answer.reason || ''));
  }
  return answer;
}

function gfRoot_(create) {
  var props = PropertiesService.getScriptProperties();
  var root = gfOpenFolder_(props.getProperty(GF_K.root));
  if (root) return root;
  if (!create) throw new Error('Run grantFoldersSetup first.');
  // Use the folder already in this account's My Drive, if there is one.
  root = gfChildFolder_(DriveApp.getRootFolder(), GF.rootName) || DriveApp.createFolder(GF.rootName);
  props.setProperty(GF_K.root, root.getId());
  return root;
}

function gfCalendar_(create) {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty(GF_K.calendar);
  var calendar = id ? CalendarApp.getCalendarById(id) : null;
  if (calendar) return calendar;
  if (!create) throw new Error('Run grantFoldersSetup first.');
  calendar = CalendarApp.createCalendar(GF.calendarName, { summary: GF.calendarAbout, timeZone: GF.tz });
  props.setProperty(GF_K.calendar, calendar.getId());
  return calendar;
}

// Tells the website where the folder and calendar are, for its links.
function grantFoldersSaveLinks() {
  gfCall_({ action: 'links', calendar_id: gfCalendar_(false).getId(), folder_url: gfRoot_(false).getUrl() });
}

function gfShareCalendar_(id, email, role) {
  Calendar.Acl.insert({ role: role, scope: { type: 'user', value: email } }, id);
}

function gfTemplates_(folder) {
  var list = [];
  var files = folder.getFiles();
  while (files.hasNext()) list.push(files.next());
  return list.sort(function (a, b) { return a.getName() < b.getName() ? -1 : 1; });
}

function gfIsChecklist_(file) {
  return file.getMimeType() === MimeType.GOOGLE_SHEETS
    && Boolean(SpreadsheetApp.openById(file.getId()).getSheetByName(GF.checklistTab));
}

function gfChildFolder_(folder, name) {
  var found = folder.getFoldersByName(name);
  return found.hasNext() ? found.next() : null;
}

function gfOpenFolder_(id) {
  if (!id) return null;
  try { var f = DriveApp.getFolderById(id); return f.isTrashed() ? null : f; } catch (e) { return null; }
}

function gfOpenFile_(id) {
  if (!id) return null;
  try { var f = DriveApp.getFileById(id); return f.isTrashed() ? null : f; } catch (e) { return null; }
}

function gfEmails_(text) {
  return String(text || '').split(/[,\s]+/).map(function (e) { return e.toLowerCase(); })
    .filter(function (e) { return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e); });
}

function gfClaims_(token) {
  var part = token.split('.')[1];
  return JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(part + '==='.slice((part.length + 3) % 4))).getDataAsString());
}

function gfToday_() { return Utilities.formatDate(new Date(), GF.tz, 'yyyy-MM-dd'); }

// "2027-01-08" as that day in Chicago (noon, so no time zone can move it).
function gfDay_(iso) {
  var p = String(iso).split('-').map(Number);
  return new Date(p[0], p[1] - 1, p[2], 12);
}

function gfIso_(value) {
  if (!value) return '';
  if (typeof value === 'string') return /^\d{4}-\d\d-\d\d$/.test(value) ? value : 'text';
  return Utilities.formatDate(value, GF.tz, 'yyyy-MM-dd');
}

function gfLong_(iso) { return Utilities.formatDate(gfDay_(iso), GF.tz, 'MMM d, yyyy'); }

function gfHash_(text) {
  var h = 2166136261;
  for (var i = 0; i < text.length; i += 1) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(36);
}
