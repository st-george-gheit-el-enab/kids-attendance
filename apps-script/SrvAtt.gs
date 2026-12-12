// SrvAtt.gs — teacher attendance (2026-12-03). Additive file: one new tab
// «حضور الأساتذة» plus two actions (srvAttList / srvAttSave), hooked from
// handleInner_ in file_2. Admin and أمين/أمينة خدمة only.
// Semantics: one row per (date, username) marked present/absent. Saving a date
// REPLACES that date's full mark set with what the client sends (unmarked =
// no row), so a re-save after fixing a mis-tap is clean.
const TAB_SRVATT = 'حضور الأساتذة';
const SRVATT_HEAD = ['التاريخ', 'المستخدم', 'الاسم', 'الحالة', 'سجّلها', 'وقت التسجيل', 'المصدر'];
// Source column (G): blank or 'm' = marked by a person; 'k' = auto-present because the
// teacher recorded kids attendance; 'e' = auto-absent after the service ended.
// Priority: manual beats automatic. 'k' may replace 'e'. The end-of-service tick never touches an existing row.

function srvAttToday_() {
  return Utilities.formatDate(new Date(), 'Africa/Cairo', 'yyyy-MM-dd');
}

// Sheets auto-parses ISO date strings into Date cells; normalize on read.
function srvAttDate_(x) {
  if (x instanceof Date) return Utilities.formatDate(x, 'Africa/Cairo', 'yyyy-MM-dd');
  return String(x || '').trim();
}


// Leader scope: أمين/أمينة الخدمة marks only teachers of their own stage.
// Returns null for admin (no restriction), else a {username: true} map.
function srvAttStage_(x) {
  // Stage names come from two tabs and may differ in spacing or hamza spelling.
  return String(x || '').replace(/[\u0623\u0625\u0622]/g, '\u0627').replace(/\s+/g, ' ').trim();
}

function srvAttScope_(sess) {
  if (sess.role === 'admin') return null;
  const stage = srvAttStage_(sess.leaderStage);
  const stBy = {};
  classesList().forEach(c => { stBy[String(c.id)] = srvAttStage_(c.stage); });
  const ok = {};
  table(TAB.users).data.forEach(r => {
    const un = String(r[0] || ''); if (!un) return;
    const role = String(r[2] || '').trim();
    if (role === 'مسؤول' || role === 'ولي أمر') return;
    let st = '';
    if (String(r[11] || '') === 'نعم') st = srvAttStage_(r[12]);
    else { const cid = clsIdFromName(r[3]); st = cid ? (stBy[cid] || '') : ''; }
    if (st && st === stage) ok[un] = true;
  });
  return ok;
}

function srvAttHandle(b) {
  const a = b && b.action;
  if (a !== 'srvAttList' && a !== 'srvAttSave') return null;
  const sess = auth(b);
  if (!sess) return { ok: false, error: 'not_logged_in' };
  if (sess.mustChange) return { ok: false, error: 'must_change' };
  // r509: أب كاهن reaches this screen only when the admin grants him the optional «حضور الأساتذة»
  // permission, and then read-only (a priest never writes).
  const srvPriest = !!(sess.priest && Array.isArray(sess.perms) && sess.perms.indexOf('srvatt') >= 0);
  if (!(sess.role === 'admin' || sess.leader || srvPriest)) return { ok: false, error: 'no_permission' };
  if (srvPriest && a === 'srvAttSave') return { ok: false, error: 'no_permission' };
  const date = String(b.date || '').trim() || srvAttToday_();
  // r511: the screen got a calendar like the kids' roll, so any PAST day is allowed too.
  // Future days stay rejected server-side.
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date > srvAttToday_()) return { ok: false, error: 'bad_date' };
  const scope = srvPriest ? null : srvAttScope_(sess);
  if (a === 'srvAttList') return srvAttList_(date, scope);
  return srvAttSave_(sess, date, b.marks, scope);
}

function srvAttList_(date, scope) {
  const sh = ensureTab(TAB_SRVATT, SRVATT_HEAD);
  const v = sh.getDataRange().getValues();
  const marks = {}; const src = {};
  let savedBy = '', savedAt = '';
  for (let i = 1; i < v.length; i++) {
    const r = v[i];
    if (srvAttDate_(r[0]) !== date || !r[1]) continue;
    if (scope && !scope[String(r[1])]) continue;
    marks[String(r[1])] = String(r[3]) === 'a' ? 'a' : 'p';
    src[String(r[1])] = String(r[6] || '') || 'm';
    savedBy = String(r[4] || '');
    savedAt = (r[5] instanceof Date) ? Utilities.formatDate(r[5], 'Africa/Cairo', 'yyyy-MM-dd HH:mm') : String(r[5] || '');
  }
  // r511: the calendar needs every day that already has marks (within the caller's scope).
  const days = [];
  for (let i = 1; i < v.length; i++) {
    const d = srvAttDate_(v[i][0]);
    if (!d || !v[i][1]) continue;
    if (scope && !scope[String(v[i][1])]) continue;
    if (days.indexOf(d) < 0) days.push(d);
  }
  days.sort();
  return { ok: true, date: date, marks: marks, src: src, days: days, savedBy: savedBy, savedAt: savedAt };
}

function srvAttSave_(sess, date, marks, scope) {
  if (!marks || typeof marks !== 'object' || Array.isArray(marks)) return { ok: false, error: 'bad_marks' };
  const keys = Object.keys(marks);
  if (keys.length > 500) return { ok: false, error: 'too_many' };
  const nameBy = {};
  table(TAB.users).data.forEach(r => { if (r[0]) nameBy[String(r[0])] = String(r[1] || ''); });
  const now = Utilities.formatDate(new Date(), 'Africa/Cairo', 'yyyy-MM-dd HH:mm');
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(800)) return { ok: false, error: 'busy' };
  let dropped = 0, saved = 0;
  try {
    const sh = srvAttSheet_();
    const v = sh.getDataRange().getValues();
    const rowOf = {};
    for (let i = 1; i < v.length; i++) if (srvAttDate_(v[i][0]) === date && v[i][1]) rowOf[String(v[i][1])] = i;
    // r513 (his 12 Dec 07:09 decision): saving a PAST day MERGES. Only the rows whose mark
    // actually changed are touched, and a system row ('k'/'e') is never deleted or overwritten
    // by a manual save — the old behaviour replaced the whole day.
    const del = [];
    const add = [];
    const upd = [];
    keys.forEach(u => {
      const m = marks[u];
      const st = m === 'a' ? 'a' : (m === 'p' ? 'p' : null);
      if (!(u in nameBy) || (scope && !scope[u])) { dropped++; return; }
      const ex = (u in rowOf) ? v[rowOf[u]] : null;
      const exSrc = ex ? (String(ex[6] || '') || 'm') : '';
      const isManual = !ex || exSrc === 'm';
      if (m === null) { if (ex && isManual) del.push(rowOf[u]); return; }  // explicit unmark, manual rows only
      if (!st) return;
      if (!ex) { add.push([date, u, nameBy[u], st, sess.username, now, 'm']); saved++; return; }
      if (!isManual) return;                                          // a system row stays exactly as it is
      if (String(ex[3]) === st) return;                               // same manual mark, nothing to do
      upd.push([rowOf[u], st]);                                        // changed: update that row in place
      saved++;
    });
    upd.forEach(x => {
      const r = x[0] + 1;
      sh.getRange(r, 4).setValue(x[1]);
      sh.getRange(r, 5).setValue(sess.username);
      sh.getRange(r, 6).setNumberFormat('@');
      sh.getRange(r, 6).setValue(now);
      sh.getRange(r, 7).setValue('m');
    });
    del.sort((a, b) => b - a).forEach(i => sh.deleteRow(i + 1));
    if (add.length) {
      const r0 = sh.getLastRow() + 1;
      sh.getRange(r0, 1, add.length, 1).setNumberFormat('@');
      sh.getRange(r0, 6, add.length, 2).setNumberFormat('@');
      sh.getRange(r0, 1, add.length, SRVATT_HEAD.length).setValues(add);
    }
  } finally { lock.releaseLock(); }
  return { ok: true, date: date, saved: saved, dropped: dropped, savedBy: sess.username, savedAt: now };
}

function srvAttSheet_() {
  const sh = ensureTab(TAB_SRVATT, SRVATT_HEAD);
  if (!String(sh.getRange(1, 7).getValue() || '')) sh.getRange(1, 7).setValue(SRVATT_HEAD[6]);
  return sh;
}

// Writes one system row for today unless a stronger one exists. kind 'k' = present, 'e' = absent.
function srvAttAuto_(username, kind) {
  const date = srvAttToday_();
  const nameBy = {};
  table(TAB.users).data.forEach(r => { if (r[0]) nameBy[String(r[0])] = String(r[1] || ''); });
  if (!(username in nameBy)) return false;
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(800)) return false;
  try {
    const sh = srvAttSheet_();
    const v = sh.getDataRange().getValues();
    for (let i = v.length - 1; i >= 1; i--) {
      if (srvAttDate_(v[i][0]) !== date || String(v[i][1]) !== username) continue;
      const src = String(v[i][6] || '') || 'm';
      if (src === 'm') return false;                       // manual always wins
      if (kind === 'e') return false;                      // the tick never overwrites anything
      if (src === 'k') return false;                       // already present
      sh.deleteRow(i + 1);                                 // 'k' replaces auto-absent 'e'
    }
    const now = Utilities.formatDate(new Date(), 'Africa/Cairo', 'yyyy-MM-dd HH:mm');
    const r0 = sh.getLastRow() + 1;
    sh.getRange(r0, 1, 1, 1).setNumberFormat('@'); sh.getRange(r0, 6, 1, 2).setNumberFormat('@');
    sh.getRange(r0, 1, 1, SRVATT_HEAD.length).setValues([[date, username, nameBy[username], kind === 'k' ? 'p' : 'a', kind === 'k' ? 'تلقائي: سجّل حضور الأطفال' : 'تلقائي: الخدمة خلصت', now, kind]]);
    return true;
  } finally { lock.releaseLock(); }
}

// Called by saveAttendance after kids attendance was recorded today.
function srvAttAutoPresent_(sess, date) {
  if (!sess || date !== srvAttToday_()) return;
  if (sess.role === 'parent') return;
  srvAttAuto_(sess.username, 'k');
}

// 5-minute trigger: after the last service of the day ends, anyone with a service today and no row becomes absent.
function srvAttEndTick() {
  const date = srvAttToday_();
  const nowMin = hm_(Utilities.formatDate(new Date(), 'Africa/Cairo', 'HH:mm'));
  const dow = Number(Utilities.formatDate(new Date(), 'Africa/Cairo', 'u')) % 7;
  const fam = schedLoad_(); const exc = excLoad_().concat(evExc_());
  // Runs every 5 minutes: do nothing unless a service actually ended in the last ten minutes,
  // instead of reading every user and the whole attendance sheet on every tick.
  let _due = false;
  Object.keys(fam).forEach(function (cid) { if (_due) return; (fam[cid] || []).forEach(function (it) {
    if (_due || it.day !== dow || excHas_(exc, date, it.svc, cid)) return;
    const e2 = hm_(it.to); if (e2 >= 0 && nowMin >= e2 && nowMin - e2 < 10) _due = true;
  }); });
  if (!_due) { try { notifQFlushMem_(); } catch (e) {} return 0; }
  const assign = famTeachersList();
  const due = [];
  usersActive().forEach(u => {
    if (u.role !== 'servant') return;
    const cls = {};
    assign.forEach(x => { if (x.teacher === u.username) cls[x.cls] = 1; });
    if (u.cls) cls[u.cls] = 1;
    let end = -1;
    Object.keys(cls).forEach(cid => (fam[cid] || []).forEach(it => {
      if (it.day !== dow || excHas_(exc, date, it.svc, cid)) return;
      end = Math.max(end, hm_(it.to));
    }));
    if (end >= 0 && nowMin >= end) due.push(u.username);
  });
  const _n = srvAttAutoBatch_(due, 'e');
  try { notifQFlushMem_(); } catch (e) {}
  return _n;
}
// One lock and one read of the attendance sheet for the whole tick, instead of a lock plus a
// full sheet read per servant. Same rule as srvAttAuto_: write only for a servant with no row today.
function srvAttAutoBatch_(names, kind) {
  if (!names || !names.length) return 0;
  const date = srvAttToday_();
  const nameBy = {};
  table(TAB.users).data.forEach(r => { if (r[0]) nameBy[String(r[0])] = String(r[1] || ''); });
  const want = names.filter(function (u) { return u in nameBy; });
  if (!want.length) return 0;
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(800)) return 0;
  try {
    const sh = srvAttSheet_();
    const v = sh.getDataRange().getValues();
    const have = {};
    for (let i = 1; i < v.length; i++) {
      if (srvAttDate_(v[i][0]) !== date) continue;
      const u = String(v[i][1]);
      const src = String(v[i][6] || '') || 'm';
      if (!(u in have) || src === 'm') have[u] = src;
    }
    const now = Utilities.formatDate(new Date(), 'Africa/Cairo', 'yyyy-MM-dd HH:mm');
    const add = [];
    want.forEach(function (u) {
      if (have[u] !== undefined) return;
      add.push([date, u, nameBy[u], kind === 'k' ? 'p' : 'a', kind === 'k' ? 'تلقائي: سجّل حضور الأطفال' : 'تلقائي: الخدمة خلصت', now, kind]);
    });
    if (!add.length) return 0;
    const r0 = sh.getLastRow() + 1;
    sh.getRange(r0, 1, add.length, 1).setNumberFormat('@');
    sh.getRange(r0, 6, add.length, 2).setNumberFormat('@');
    sh.getRange(r0, 1, add.length, SRVATT_HEAD.length).setValues(add);
    return add.length;
  } finally { lock.releaseLock(); }
}

function srvAttInstallTick() {
  ScriptApp.getProjectTriggers().forEach(t => { if (t.getHandlerFunction() === 'srvAttEndTick') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('srvAttEndTick').timeBased().everyMinutes(5).create();
}
