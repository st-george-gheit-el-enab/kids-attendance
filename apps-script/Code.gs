/**
 * حضور خدمة الأطفال — JSON API on top of the private Google Sheet.
 * Deploy: script.google.com → New project → paste → Deploy → New deployment
 * → type: Web app → Execute as: Me → Who has access: Anyone → Deploy.
 * The Sheet itself stays private; every read/write goes through this script
 * with login + per-user permissions + audit logging.
 */

const SPREADSHEET_ID = 'PUT_YOUR_SHEET_ID_HERE';
const TAB = { kids: 'الأطفال', classes: 'الفصول', att: 'الحضور', users: 'المستخدمين', audit: 'سجل العمليات' };
const CLASS_IDS = { 'السماويين': 'sky', 'الملايكة': 'mint', 'الملائكة': 'mint', 'النجوم': 'yellow', 'الفرسان': 'purple' };
const CLASS_NAMES = { sky: 'السماويين', mint: 'الملائكة', yellow: 'النجوم', purple: 'الفرسان' };
const PERM_AR = {
  viewAtt: 'مشاهدة الحضور', recAtt: 'تسجيل الحضور', guardian: 'بيانات الأهالي',
  notes: 'الملاحظات الخاصة', export: 'تصدير التقارير', users: 'إدارة المستخدمين', msgs: 'إرسال رسائل',
  coins: 'إضافة الكوينز', comp: 'إدارة المسابقات',
};
const ALL_PERMS = Object.keys(PERM_AR);
// Permissions an أمين/أمينة may grant at creation: his own effective
// family-scope powers only (his rule: «يحدد صلاحياته في خدمه» inside his scope).
const LEADER_GRANTABLE = ['viewAtt', 'recAtt', 'guardian', 'notes', 'coins'];
const SESSION_TTL_DAYS = 30; // login stays valid 30 days on the same device, or until logout
const REMEMBER_TTL_DAYS = 365; // «تذكرني على الجهاز ده»: a year, still revoked by logout/password change/disable

// One request = one spreadsheet open. openById is one of the slowest
// SpreadsheetApp calls and used to run once per sheet access (hundreds of
// times per bootstrap). Apps Script globals are per-invocation, so this
// cache can never leak across requests.
let _ssCache = null;
function ss() { if (!_ssCache) _ssCache = SpreadsheetApp.openById(SPREADSHEET_ID); return _ssCache; }
// Per-invocation memo for the pure read helpers below. handle() turns it on
// for READ actions only, so a write action always works on live sheets and a
// read-then-write inside one request can never serve a stale snapshot.
let _memoOn = false;
const _memo = {};
function memoized(key, fn) {
  if (!_memoOn) return fn();
  if (!(key in _memo)) _memo[key] = fn();
  return _memo[key];
}
function sheet(name) { return ss().getSheetByName(name); }
function isoDate(v) {
  if (v instanceof Date) return Utilities.formatDate(v, 'Africa/Cairo', 'yyyy-MM-dd');
  return String(v);
}
const _tabMemo = {};
function table(name) {
  // In read actions (memo on) each tab is read at most once per request:
  // read actions never write, so the snapshot cannot go stale. ensureStaffIds
  // is the one exception and drops its tab below after writing.
  if (_memoOn && (name in _tabMemo)) return _tabMemo[name];
  const v = sheet(name).getDataRange().getValues();
  const t = { head: v[0], data: v.slice(1) };
  if (_memoOn) _tabMemo[name] = t;
  return t;
}
// Fast single-column read for ledger checks: only the needed column (rows 2..last)
// instead of the whole tab. Used by the contest hot path (claim / answer).
function colVals(sh, col) {
  const n = sh.getLastRow() - 1;
  if (n < 1) return [];
  return sh.getRange(2, col, n, 1).getValues().map(r => r[0]);
}
function sha256(s) {
  const b = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s, Utilities.Charset.UTF_8);
  return b.map(x => ('0' + (x & 255).toString(16)).slice(-2)).join('');
}
function out(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function fail(msg) { return out({ ok: false, error: msg }); }
// ---- Record retention (attendance records and their comments/notes ONLY) ----
// Scope the owner confirmed on 2026-11-25: attendance + linked comments/notes.
// NEVER touched: kids, families, users, competitions, coins, audit log.
// Safe by default: retentionPreview only counts; retentionRun refuses unless the
// setting ret_enabled is 'نعم' AND the caller echoes the exact cutoff AND types DELETE.
// No time trigger exists; automatic running needs a separate explicit decision.
const RETENTION_TABS = [
  { key: 'att', tab: 'الحضور', dateCol: 0 },
  { key: 'hymnAtt', tab: 'حضور الألحان', dateCol: 1 },
  { key: 'notes', tab: 'ملاحظات اليوم', dateCol: 0 },
  { key: 'comments', tab: 'تعليقات الأطفال', dateCol: 0 },
];
// "Older than one year" = strictly before the same calendar date one year earlier
// (29 Feb falls back to 28 Feb), so a leap year never shifts the cutoff by a day.
function retentionCutoffIso(todayIso, years, days) {
  const p = String(todayIso).split('-').map(Number);
  if (days) {
    const d0 = new Date(Date.UTC(p[0], p[1] - 1, p[2]));
    d0.setUTCDate(d0.getUTCDate() - days);
    return d0.getUTCFullYear() + '-' + ('0' + (d0.getUTCMonth() + 1)).slice(-2) + '-' + ('0' + d0.getUTCDate()).slice(-2);
  }
  const y = p[0] - (years || 1);
  let d = p[2];
  if (p[1] === 2 && d === 29 && !((y % 4 === 0 && y % 100 !== 0) || y % 400 === 0)) d = 28;
  return y + '-' + ('0' + p[1]).slice(-2) + '-' + ('0' + d).slice(-2);
}
// values[0] is the header. Returns 1-based sheet rows (>= 2) whose date is a valid
// YYYY-MM-DD strictly before cutoffIso. Rows with a missing or unreadable date are kept.
function retentionOldRows(values, dateCol, cutoffIso, toIso) {
  const out = [];
  for (let i = 1; i < values.length; i++) {
    const iso = toIso(values[i][dateCol]);
    if (/^\d{4}-\d{2}-\d{2}$/.test(iso) && iso < cutoffIso) out.push(i + 1);
  }
  return out;
}
function retentionPlan() {
  const today = Utilities.formatDate(new Date(), 'Africa/Cairo', 'yyyy-MM-dd');
  const cutoff = retentionCutoffIso(today, 1);
  const tabs = RETENTION_TABS.map(t => {
    const sh = sheet(t.tab);
    const vals = sh ? sh.getDataRange().getValues() : [];
    const rows = retentionOldRows(vals, t.dateCol, cutoff, isoDate);
    return { key: t.key, tab: t.tab, total: Math.max(0, vals.length - 1), old: rows.length };
  });
  return { today: today, cutoff: cutoff, tabs: tabs, enabled: settingGet('ret_enabled', '') === 'نعم' };
}

// Immutable staff ID (users tab, column O / index 14): S001, S002, ... Assigned once, in
// sheet order, ONLY to accounts whose cell is empty. Never rewritten, never reused
// (staffSeq only goes up). The username can change nothing here.
// Rows in OTHER tabs that belong to the legacy kids/families being replaced (read-only scan).
// mode: 'cascade' = removed by deleteClass(withKids); 'delete' = removed by purgeRun itself; 'strip' = only the legacy codes are cut from the cell.
function purgeDeps(codes, famIds, famNames) {
  const out = [];
  const KID = [['الحضور', 1, 'cascade'], ['متابعة الألحان', 0, 'cascade'], ['نقاط المسابقات', 1, 'cascade'], ['حضور الألحان', 0, 'delete'], ['تقييم الأطفال', 1, 'delete'], ['تعليقات الأطفال', 1, 'delete'], ['متابعة الغياب', 0, 'delete'], ['الكوينز', 2, 'delete'], ['إجابات المسابقات', 4, 'delete']];
  const FAM = [['مجموعات الألحان', 0, 'delete'], ['تكليف الأسر', 0, 'delete'], ['ملاحظات اليوم', 1, 'delete']];
  const scan = (tab, col, mode, test) => {
    const sh = sheet(tab); if (!sh) return;
    const v = sh.getDataRange().getValues();
    for (let i = 1; i < v.length; i++) if (test(String(v[i][col] || '').trim(), v[i])) out.push({ tab: tab, row: i + 1, mode: mode, vals: v[i].map(isoDate) });
  };
  KID.forEach(k => scan(k[0], k[1], k[2], x => codes.indexOf(x) !== -1));
  FAM.forEach(k => scan(k[0], k[1], k[2], x => famIds.indexOf(x) !== -1 || famNames.indexOf(x) !== -1));
  scan('المسابقات', 3, 'strip', (x) => x.split(',').some(c => codes.indexOf(c.trim()) !== -1));
  return out;
}
function purgeDepsSummary(deps) {
  const cnt = {}; deps.forEach(d => { const k = d.tab + ' [' + d.mode + ']'; cnt[k] = (cnt[k] || 0) + 1; });
  return { counts: cnt, total: deps.length, sig: sha256(JSON.stringify(deps.map(d => [d.tab, d.row, d.vals]))) };
}

function ensureStaffIds() {
  let lock = null;
  try {
    lock = LockService.getScriptLock();
    if (!lock.tryLock(5000)) return;
    const sh = sheet(TAB.users);
    const v = sh.getDataRange().getValues();
    const empties = [];
    let mx = 0;
    for (let i = 1; i < v.length; i++) {
      if (!v[i][0]) continue;
      const cur = String(v[i][14] || '').trim();
      if (!cur) empties.push(i + 1);
      else { const m = /^S(\d+)$/.exec(cur); if (m) mx = Math.max(mx, Number(m[1])); }
    }
    if (!empties.length) return;
    const props = PropertiesService.getScriptProperties();
    let seq = Math.max(mx, Number(props.getProperty('staffSeq') || 0));
    empties.forEach(r => { seq++; sh.getRange(r, 15).setValue('S' + ('00' + seq).slice(-3)); });
    props.setProperty('staffSeq', String(seq));
    delete _tabMemo[TAB.users]; // just-written staffIds must reach this request's user list
  } catch (err) { /* retried on the next admin load */ } finally { try { if (lock) lock.releaseLock(); } catch (e2) { /* not held */ } }
}
// Copies every doomed row to the archive tab FIRST, then deletes it bottom-up. If the copy
// fails nothing is deleted. The archive tab is never pruned by this code.
function retentionExecute(plan) {
  const removed = {};
  const arch = ensureTab('أرشيف الاحتفاظ', ['تاريخ المسح', 'التبويب', 'الصف (JSON)']);
  const stamp = Utilities.formatDate(new Date(), 'Africa/Cairo', 'yyyy-MM-dd HH:mm');
  RETENTION_TABS.forEach(t => {
    const sh = sheet(t.tab);
    if (!sh) { removed[t.key] = 0; return; }
    const vals = sh.getDataRange().getValues();
    const rows = retentionOldRows(vals, t.dateCol, plan.cutoff, isoDate);
    rows.forEach(r => arch.appendRow([stamp, t.tab, JSON.stringify(vals[r - 1].map(isoDate))]));
    for (let i = rows.length - 1; i >= 0; i--) sh.deleteRow(rows[i]);
    removed[t.key] = rows.length;
  });
  return removed;
}
// The archive is a short recovery buffer, not a second copy of the data: rows older than
// ret_archive_days (default 30) are removed from it on every auto-run, so the Sheet stays small.
// For a permanent record the owner exports the archive tab to Drive/CSV BEFORE the window ends.
function retentionPruneArchive() {
  const sh = sheet('أرشيف الاحتفاظ');
  if (!sh) return 0;
  const days = Math.max(7, Number(settingGet('ret_archive_days', '30')) || 30);
  const cutoff = retentionCutoffIso(Utilities.formatDate(new Date(), 'Africa/Cairo', 'yyyy-MM-dd'), 0, days);
  const v = sh.getDataRange().getValues();
  let n = 0;
  for (let i = v.length - 1; i >= 1; i--) {
    const iso = String(v[i][0]).slice(0, 10);
    if (/^\d{4}-\d{2}-\d{2}$/.test(iso) && iso < cutoff) { sh.deleteRow(i + 1); n++; }
  }
  return n;
}
// Entry point for a daily/weekly time trigger. NOT installed by this code. Does nothing
// unless the owner set ret_enabled to 'نعم' after final approval.
function retentionAutoRun() {
  if (settingGet('ret_enabled', '') !== 'نعم') return;
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return;
  try {
    const plan = retentionPlan();
    const removed = retentionExecute(plan);
    removed.archivePruned = retentionPruneArchive();
    auditLog('auto', 'مسح تلقائي لسجلات أقدم من ' + plan.cutoff, JSON.stringify(removed));
  } finally { lock.releaseLock(); }
}
// ---- Gender + classification rules (owner, 2026-11-25) ----
// Kids: 'ولد'/'بنت' (kids tab col M). Staff/admin: 'ذكر'/'أنثى' (users tab col P, DOB col Q).
// Families: 'ولاد'/'بنات'. A NEW assignment or save needs a complete family (stage, year except
// شباب, gender) and a known person gender that matches. Existing records are never rewritten;
// only the fields an edit actually changes are validated, so legacy rows stay editable.
function genderKey(v) {
  const x = String(v || '').trim();
  if (x === 'ولد' || x === 'ذكر' || x === 'ولاد') return 'm';
  if (x === 'بنت' || x === 'أنثى' || x === 'بنات') return 'f';
  return '';
}
var DEMO_APPLYING = false; // set only inside seedDemo; makes the demo marker part of the SAME appendRow as the entity (no second write)
var DEMO_MARK_VAL = 'تجريبي';
function classObj(id) { return classesList().filter(x => x.id === String(id))[0] || null; }
function classComplete(c) { return !!(c && c.stage && (c.stage === 'شباب' || Number(c.year) > 0) && genderKey(c.sex)); }
// '' = fine, otherwise the error code.
function assignError(personSex, clsId) {
  const c = classObj(clsId);
  if (!c) return 'bad_class';
  if (!classComplete(c)) return 'class_incomplete';
  const g = genderKey(personSex);
  if (!g) return 'person_sex_required';
  return g === genderKey(c.sex) ? '' : 'gender_mismatch';
}
function validIsoDob(v) {
  const x = String(v || '').trim();
  if (!x) return '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(x)) return null;
  const d = new Date(x + 'T00:00:00Z');
  return isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== x || x > Utilities.formatDate(new Date(), 'Africa/Cairo', 'yyyy-MM-dd') ? null : x;
}
// Bilingual names: Arabic field = Arabic letters only, English field = Latin letters only. Both required.
const AR_NAME_RE = /^[\u0621-\u063A\u0641-\u0652\u0670\u0671\u067E\u0686\u0698\u06A9\u06AF\u06CC]+(?:[ '.-][\u0621-\u063A\u0641-\u0652\u0670\u0671\u067E\u0686\u0698\u06A9\u06AF\u06CC]+)*$/;
const EN_NAME_RE = /^[A-Za-z]+(?:[ '.-][A-Za-z]+)*$/;
function cleanNm(s) { return String(s || '').replace(/\s+/g, ' ').trim(); }
function nameErr(ar, en) {
  if (!cleanNm(ar)) return 'name_ar_missing';
  if (!AR_NAME_RE.test(cleanNm(ar))) return 'name_ar_not_arabic';
  if (!cleanNm(en)) return 'name_en_missing';
  if (!EN_NAME_RE.test(cleanNm(en))) return 'name_en_not_english';
  if (cleanNm(ar).length > 80 || cleanNm(en).length > 80) return 'bad_name';
  return null;
}
function auditLog(user, action, details) {
  sheet(TAB.audit).appendRow([Utilities.formatDate(new Date(), 'Africa/Cairo', 'yyyy-MM-dd HH:mm'), user, action, details || '']);
}
// Sessions live in ScriptProperties: CacheService caps at 6 hours, which is
// what forced re-login every few hours. Properties have no TTL, so expiry is
// enforced here (30 days) and logout deletes the token (server-side revoke).
function newToken(sess, rememberDays) {
  const token = Utilities.getUuid();
  const days = rememberDays > 0 ? Math.min(rememberDays, REMEMBER_TTL_DAYS) : SESSION_TTL_DAYS;
  const rec = { sess: sess, exp: Date.now() + days * 86400000 };
  PropertiesService.getScriptProperties().setProperty('sess_' + token, JSON.stringify(rec));
  return token;
}
// Revoke every session of a user except the token making the change (password
// change must kick stolen or forgotten long-lived tokens off immediately).
function revokeUserSessions(username, exceptToken) {
  const props = PropertiesService.getScriptProperties();
  const all = props.getProperties();
  for (const k in all) {
    if (k.indexOf('sess_') !== 0) continue;
    try {
      const rec = JSON.parse(all[k]);
      if (rec && rec.sess && rec.sess.username === username && k !== 'sess_' + exceptToken) props.deleteProperty(k);
    } catch (err) {}
  }
}
function auth(b) {
  if (!b || !b.token) return null;
  const props = PropertiesService.getScriptProperties();
  const raw = props.getProperty('sess_' + b.token);
  if (!raw) return null;
  let rec;
  try { rec = JSON.parse(raw); } catch (err) { return null; }
  if (!rec.exp || rec.exp < Date.now()) { props.deleteProperty('sess_' + b.token); return null; }
  // Sliding expiry: a session in use never lapses (renewed at most once a day).
  { const newExp = Date.now() + REMEMBER_TTL_DAYS * 86400000; if (newExp - rec.exp > 86400000) { rec.exp = newExp; try { props.setProperty('sess_' + b.token, JSON.stringify(rec)); } catch (err) {} } }
  // Refresh role/perms/blocked/class from the users sheet on every call so an
  // admin's revocation (or block) takes effect immediately on live sessions.
  const ut = table(TAB.users);
  for (let i = 0; i < ut.data.length; i++) {
    const r = ut.data[i];
    if (String(r[0]) === rec.sess.username) {
      if (String(r[5]) !== 'نشط') return null;
      const fresh = sessOf({ v: r });
      rec.sess.role = fresh.role; rec.sess.cls = fresh.cls;
      rec.sess.perms = fresh.perms; rec.sess.name = fresh.name; rec.sess.nameEn = fresh.nameEn;
      rec.sess.mustChange = String(r[6]) === 'نعم';
      return rec.sess;
    }
  }
  return null;
}
function revokeToken(token) {
  if (token) PropertiesService.getScriptProperties().deleteProperty('sess_' + token);
}
function sweepSessions() {
  const props = PropertiesService.getScriptProperties();
  const all = props.getProperties();
  const now = Date.now();
  for (const k in all) {
    if (k.indexOf('sess_') !== 0) continue;
    try { const rec = JSON.parse(all[k]); if (!rec.exp || rec.exp < now) props.deleteProperty(k); } catch (err) { props.deleteProperty(k); }
  }
}
function need(sess, perm) { return sess && sess.perms.indexOf(perm) !== -1; }

// His 2026-11-26 rule (voice note 19:34): the login of a new account IS its English name.
// Lowercased, only letters/digits/single spaces kept; a taken login gets " 2", " 3"... (checked
// against ALL existing usernames, legacy wk-codes and emails included). Login matching is already
// case-insensitive and trimmed, so «Nahed Antar» typed any way works.
const DEFAULT_PASS = '123456';
function loginFromEn(nameEn) {
  const base = String(nameEn || '').toLowerCase().replace(/[^a-z0-9 ]+/g, '').replace(/\s+/g, ' ').trim();
  if (!base) return '';
  for (let n = 1; n <= 200; n++) {
    const cand = n === 1 ? base : base + ' ' + n;
    if (!findUserRow(cand)) return cand;
  }
  return '';
}
function findUserRow(username) {
  const t = table(TAB.users);
  for (let i = 0; i < t.data.length; i++) {
    if (String(t.data[i][0]).trim().toLowerCase().replace(/\s+/g, ' ') === String(username).trim().toLowerCase().replace(/\s+/g, ' ')) {
      return { row: i + 2, v: t.data[i] };
    }
  }
  return null;
}
function sessOf(row) {
  const v = row.v;
  const roleAr = String(v[2]).trim();
  const role = roleAr === 'مسؤول' ? 'admin' : (roleAr === 'ولي أمر' ? 'parent' : 'servant');
  const sess = {
    username: String(v[0]),
    name: String(v[1]),
    nameEn: String(v[18] || '').trim(),
    role: role,
    cls: role === 'parent' ? null : clsIdFromName(v[3]),
    perms: role === 'parent' ? [] : String(v[8] || '').split(',').map(s => s.trim()).filter(Boolean),
    // «أمين/أمينة خدمة» (col 12): explicit admin-set flag giving an ostaz
    // authority over the families of ONE stage + ONE branch (cols 13/14),
    // plus their assignment management. Deliberately NOT derived from the
    // users perm: a capability, not the appointment.
    leader: String(v[11] || '') === 'نعم',
    // أمين/أمينة scope: stage (col 13) + branch ولاد/بنات (col 14).
    leaderStage: String(v[12] || ''),
    leaderSex: String(v[13] || ''),
  };
  if (role === 'parent') sess.kid = String(v[3]).trim(); // col 4 holds the kid code for parents
  return sess;
}

// v12 tabs, created lazily on first use so no manual setup is needed.
function ensureTab(name, headers) {
  let sh = ss().getSheetByName(name);
  if (!sh) {
    sh = ss().insertSheet(name);
    sh.getRange(1, 1, 1, headers.length).setValues([headers]);
  }
  return sh;
}
// Simple key-value settings (v16): alert threshold etc.
function settingGet(key, def) { return memoized('settingGet:' + key, () => settingGetLive(key, def)); }
function settingGetLive(key, def) {
  const t = table(ensureTab('الإعدادات', ['المفتاح', 'القيمة']).getName());
  for (let i = 0; i < t.data.length; i++) if (String(t.data[i][0]) === key) return String(t.data[i][1]);
  return def;
}
function settingSet(key, value) {
  const sh = ensureTab('الإعدادات', ['المفتاح', 'القيمة']);
  const t = table(sh.getName());
  for (let i = 0; i < t.data.length; i++) if (String(t.data[i][0]) === key) { sh.getRange(i + 2, 2).setValue(String(value)); return; }
  sh.appendRow([key, String(value)]);
}
// One-time legacy migration (v16): fill EMPTY creator cells with the approved
// owner. Never overwrites a recorded creator; safe to re-run.
// Only the explicitly approved usernames are eligible: accounts created after
// the approval are never swept in, even if their creator cell is empty.
function migrateLegacyCreators(owner, targets) {
  const sh = sheet(TAB.users);
  const t = table(TAB.users);
  let stamped = 0;
  for (let i = 0; i < t.data.length; i++) {
    if (t.data[i][0] && targets.indexOf(String(t.data[i][0])) !== -1 && !String(t.data[i][9] || '').trim()) {
      sh.getRange(i + 2, 10).setValue(owner);
      stamped++;
    }
  }
  return stamped;
}

// Absence-follow-up acknowledgments (v16): one row per teacher-confirmed
// contact, keyed to the kid's current absence run (runStart date). An ack only
// covers that run; a later new run alerts again. History is never deleted.
const TAB_FOLLOW = 'متابعة الغياب';
function absenceAcksMap() { return memoized('absenceAcksMap', absenceAcksMapLive); }
function absenceAcksMapLive() {
  const t = table(ensureTab(TAB_FOLLOW, ['كود الطفل', 'بداية السلسلة', 'بواسطة', 'الوقت']).getName());
  const m = {};
  t.data.forEach(r => { if (r[0]) m[String(r[0])] = { runStart: String(r[1]), by: String(r[2]), at: String(r[3]) }; });
  return m;
}

// Follow-up (الافتقاد) status per absence run: one row per kid, updated in place.
// A status only counts for the run it was set on (runStart); a new absence run
// starts again as pending, exactly like the acknowledgments above.
const TAB_FOLLOW_ST = 'حالة الافتقاد';
const FOLLOW_STATUSES = ['pending', 'called', 'visited'];
function followStatusMap() { return memoized('followStatusMap', followStatusMapLive); }
function followStatusMapLive() {
  const t = table(ensureTab(TAB_FOLLOW_ST, ['كود الطفل', 'بداية السلسلة', 'الحالة', 'بواسطة', 'الوقت']).getName());
  const m = {};
  t.data.forEach(r => { if (r[0]) m[String(r[0])] = { runStart: String(r[1]), status: String(r[2] || 'pending'), by: String(r[3]), at: String(r[4]) }; });
  return m;
}

// v14: families (classes) live in the الفصول tab: [id, name, color]; seeded on first read.
const CLASS_COLORS = ['#7FB3E0', '#7FC8A9', '#F5D76E', '#C39BD3', '#F0A35E', '#8FD3E8', '#E8A0BF', '#A3C9A8'];
function classesList() { return memoized('classesList', classesListLive); }
function classesListLive() {
  const sh = ensureTab(TAB.classes, ['id', 'الاسم', 'اللون', 'الخدام', 'المرحلة', 'السنة', 'ولاد/بنات']);
  if (!String((sh.getRange(1, 5, 1, 1).getValues()[0] || [])[0] || '')) sh.getRange(1, 5, 1, 3).setValues([['المرحلة', 'السنة', 'ولاد/بنات']]);
  const t = table(TAB.classes);
  if (!t.data.length) {
    const seed = [['sky', 'السماويين', '#5BA8E8', ''], ['mint', 'الملائكة', '#4FBF9A', ''], ['yellow', 'النجوم', '#F2C84B', ''], ['purple', 'الفرسان', '#9B7EDE', '']];
    sh.getRange(2, 1, seed.length, 4).setValues(seed);
    return seed.map(r => ({ id: r[0], name: r[1], color: r[2], stage: '', year: 0, sex: '' }));
  }
  // One-time migration from the hand-made layout [name, color, servants] to [id, name, color, servants].
  const looksLegacy = !/^(sky|mint|yellow|purple|c\d+)$/.test(String(t.data[0][0]).trim());
  if (looksLegacy) {
    let mx = 0;
    const rows = t.data.filter(r => r[0]).map(r => {
      const name = String(r[0]).trim();
      let id = CLASS_IDS[name] || CLASS_IDS[name.replace('الملايكة', 'الملائكة')] || null;
      if (!id) { mx++; id = 'c' + mx; }
      return [id, name, String(r[1] || ''), String(r[2] || '')];
    });
    sh.clearContents();
    sh.getRange(1, 1, 1, 4).setValues([['id', 'الاسم', 'اللون', 'الخدام']]);
    if (rows.length) sh.getRange(2, 1, rows.length, 4).setValues(rows);
    return rows.map(r => ({ id: r[0], name: r[1], color: r[2] || '#5BA8E8', stage: '', year: 0, sex: '' }));
  }
  return t.data.filter(r => r[0]).map(r => ({ id: String(r[0]), name: String(r[1]), color: String(r[2]) || '#5BA8E8', stage: String(r[4] || ''), year: Number(r[5] || 0) || 0, sex: String(r[6] || '') }));
}
// المراحل (his fixed list): every family sits in ONE stage, one school year
// (1..6) and one branch — a year holds two families, one ولاد and one بنات,
// each named after a saint. أمين خدمة is appointed over ONE stage + ONE
// branch: أمين for ولاد of his stage, أمينة for بنات of hers.
const STAGES = ['حضانة', 'ابتدائي', 'إعدادي', 'ثانوي', 'كلية', 'شباب'];
const STAGE_YEAR_MAX = { 'حضانة': 2, 'ابتدائي': 6, 'إعدادي': 3, 'ثانوي': 3, 'كلية': 4, 'شباب': 0 };
// Per-stage year rule (Beshoy 2026-11-24): KG1/2, primary to 6, prep/secondary to 3,
// college to 4, youth = عام (year 0). Stageless legacy rows are left untouched.
function stageYearOk(st, y) {
  if (!st) return true;
  if (STAGES.indexOf(st) === -1) return false;
  y = Number(y || 0) || 0;
  if (st === 'شباب') return y === 0 || (y >= 1900 && y <= 2100); // شباب: «عام» or a cohort year (2020, 2021, ...)
  return y >= 1 && y <= STAGE_YEAR_MAX[st];
}
function clsStage(id) {
  const c = classesList().filter(x => x.id === String(id))[0];
  return c ? String(c.stage || '') : '';
}
function clsSex(id) {
  const c = classesList().filter(x => x.id === String(id))[0];
  return c ? String(c.sex || '') : '';
}
function clsIdFromName(name) {
  const n = String(name || '').trim().replace('الملايكة', 'الملائكة');
  const hit = classesList().filter(c => c.name.trim() === n)[0];
  if (hit) return hit.id;
  return CLASS_IDS[String(name || '').trim()] || null;
}
function clsNameFromId(id) {
  const hit = classesList().filter(c => c.id === String(id))[0];
  if (hit) return hit.name;
  return CLASS_NAMES[String(id)] || null;
}

function hymnsList() { return memoized('hymnsList', hymnsListLive); }
function hymnsListLive() {
  const t = table(ensureTab('الألحان', ['id', 'اللحن', 'نشط']).getName());
  return t.data.filter(r => r[0] && String(r[2]) !== 'لا').map(r => ({ id: String(r[0]), name: String(r[1]) }));
}
function hymnProgMap() { return memoized('hymnProgMap', hymnProgMapLive); }
function hymnProgMapLive() {
  const t = table(ensureTab('متابعة الألحان', ['الطفل', 'اللحن', 'التاريخ', 'بواسطة']).getName());
  const m = {};
  t.data.forEach(r => {
    if (!r[0]) return;
    const c = String(r[0]);
    m[c] = m[c] || [];
    if (m[c].indexOf(String(r[1])) === -1) m[c].push(String(r[1]));
  });
  return m;
}
function compConfig() { return memoized('compConfig', compConfigLive); }
function compConfigLive() {
  const t = table(ensureTab('المسابقة', ['المفتاح', 'القيمة']).getName());
  let name = '';
  t.data.forEach(r => { if (String(r[0]) === 'الاسم') name = String(r[1]); });
  return { name: name || 'مسابقة الخدمة' };
}

function hymnAttMap() { return memoized('hymnAttMap', hymnAttMapLive); }
function hymnAttMapLive() {
  const t = table(ensureTab('حضور الألحان', ['الطفل', 'التاريخ', 'المجموعة', 'الدرس', 'الحالة', 'بواسطة', 'المسؤول']).getName());
  const m = {};
  t.data.forEach(r => { const c = String(r[0]); (m[c] = m[c] || []).push({ d: isoDate(r[1]), group: String(r[2] || ''), lesson: String(r[3] || ''), status: String(r[4] || 'حاضر') }); });
  return m;
}
function hymnGroupsOf(code) {
  const kt = table(TAB.kids);
  let kidCls = '';
  kt.data.forEach(r => { if (String(r[0]) === code) kidCls = clsIdFromName(r[2]) || String(r[2]); });
  return hymnGroupsList().filter(g => g.cls === 'all' ? true : (g.kids.length ? g.kids.indexOf(String(code)) !== -1 : g.cls === kidCls));
}
function canMarkHymnAtt(sess, code) {
  let kidCls = '';
  table(TAB.kids).data.forEach(r => { if (String(r[0]) === code) kidCls = clsIdFromName(r[2]) || String(r[2]); });
  if (fullAccess(sess, kidCls)) return hymnGroupsOf(code).map(g => g.cls);
  // Only the family's assigned hymns ostaz (with recAtt) marks its kids —
  // being named teacher of a group no longer opens another family's kids.
  if (famAllows(sess, kidCls, 'hymn', 'recAtt') === true) return hymnGroupsOf(code).map(g => g.cls);
  return [];
}
function hymnGroupsList() { return memoized('hymnGroupsList', hymnGroupsListLive); }
function hymnGroupsListLive() {
  const t = table(ensureTab('مجموعات الألحان', ['الأسرة', 'الخادم', 'الأطفال']).getName());
  return t.data.filter(r => r[0]).map(r => ({ cls: String(r[0]), teacher: String(r[1] || ''), kids: String(r[2] || '').split(',').map(x => x.trim()).filter(Boolean) }));
}

function dayLessonsList() { return memoized('dayLessonsList', dayLessonsListLive); }
function dayLessonsListLive() {
  const t = table(ensureTab('دروس اليوم', ['التاريخ', 'المرجع', 'النوع', 'الدرس', 'بواسطة']).getName());
  return t.data.filter(r => r[0]).map(r => ({ d: isoDate(r[0]), ref: String(r[1] || ''), kind: String(r[2] || ''), lesson: String(r[3] || ''), by: String(r[4] || '') }));
}
function dayNotesList() { return memoized('dayNotesList', dayNotesListLive); }
function dayNotesListLive() {
  // Cols 5-7 added later: النوع (school|hymn, empty = general), للأهل (نعم =
  // parents may see it), الوقت. Old untyped rows stay general + staff-only.
  const t = table(ensureTab('ملاحظات اليوم', ['التاريخ', 'الأسرة', 'النص', 'بواسطة', 'النوع', 'للأهل', 'الوقت']).getName());
  return t.data.filter(r => r[0]).map((r, i) => ({ row: i + 2, d: isoDate(r[0]), cls: String(r[1] || ''), txt: String(r[2] || ''), by: String(r[3] || ''), kind: String(r[4] || ''), vis: String(r[5] || '') === 'نعم' }));
}
function kidCommentsList() { return memoized('kidCommentsList', kidCommentsListLive); }
function kidCommentsListLive() {
  // Dated per-child comments the ostaz writes so the child's parents know what
  // happened that day. Append-only: a correction is a new comment, never a
  // rewrite of what a parent may already have read.
  const t = table(ensureTab('تعليقات الأطفال', ['التاريخ', 'الطفل', 'الاسم', 'الأسرة', 'النوع', 'التعليق', 'بواسطة', 'الوقت']).getName());
  return t.data.filter(r => r[0]).map(r => ({ d: isoDate(r[0]), code: String(r[1] || ''), name: String(r[2] || ''), cls: String(r[3] || ''), kind: String(r[4] || ''), txt: String(r[5] || ''), by: String(r[6] || ''), tm: String(r[7] || '') }));
}
function kidEvalsList() { return memoized('kidEvalsList', kidEvalsListLive); }
function kidEvalsListLive() {
  // Per-meeting child evaluation by his ostaz (participation/behavior). One
  // row per (date, child, meeting type); same-day correction updates the row,
  // history is never deleted.
  const t = table(ensureTab('تقييم الأطفال', ['التاريخ', 'الطفل', 'النوع', 'التقييم', 'ملاحظة', 'بواسطة']).getName());
  return t.data.filter(r => r[0]).map(r => ({ d: isoDate(r[0]), code: String(r[1] || ''), kind: String(r[2] || 'school'), level: String(r[3] || ''), note: String(r[4] || ''), by: String(r[5] || '') }));
}

// ---- English names (his 2026-11-27 rule): families, service types, contests and hymn lessons keep their
// Arabic name where it always lived; the English name sits in its own tab, keyed by kind + id. Additive only:
// no existing column or row is touched, an empty English name just means "show the Arabic".
const TAB_NEN = 'الأسماء بالإنجليزي';
const NEN_KINDS = ['class', 'svc', 'comp', 'lesson', 'hymn'];
// Arabic display name -> English name for every account that has one (staff and
// parents). Names are already visible to whoever receives this map; it only adds
// the English spelling so English mode never falls back to Arabic names.
function staffEnMap() {
  const m = {};
  table(TAB.users).data.forEach(r => { if (r[0] && String(r[18] || '').trim() && String(r[5]) === 'نشط') m[String(r[1])] = String(r[18]).trim(); });
  return m;
}
function namesEnMap() { return memoized('namesEnMap', namesEnMapLive); }
function namesEnMapLive() {
  ensureTab(TAB_NEN, ['النوع', 'المفتاح', 'English']);
  const m = {};
  table(TAB_NEN).data.forEach(r => { if (r[0] && r[1] && String(r[2]).trim()) m[String(r[0]) + ':' + String(r[1])] = String(r[2]).trim(); });
  return m;
}
function hymnLessonNames() {
  const t = table(ensureTab('حضور الألحان', ['الطفل', 'التاريخ', 'المجموعة', 'الدرس', 'الحالة', 'بواسطة', 'المسؤول']).getName());
  const seen = {}; const out = [];
  for (let i = t.data.length - 1; i >= 0 && out.length < 80; i--) { const l = String(t.data[i][3] || '').trim(); if (l && !seen[l]) { seen[l] = 1; out.push(l); } }
  return out;
}
function compsList() { return memoized('compsList', compsListLive); }
function compsListLive() {
  // النوع: individual (أفراد، المشترك = طفل) أو family (أسر، المشترك = أسرة).
  // تايمر: نعم = كل سؤال مفتوح له ١٥ ثانية، ولول ماجاوبش يتحسب فشل.
  const sh = ensureTab('المسابقات', ['id', 'الاسم', 'الماسك', 'المشتركين', 'النوع', 'تايمر']);
  const t = table('المسابقات');
  if (!t.data.length) { sh.appendRow(['main', compConfig().name, '', '', 'individual', '']); t.data.push(['main', compConfig().name, '', '', 'individual', '']); }
  return t.data.filter(r => r[0]).map(r => ({ id: String(r[0]), name: String(r[1] || ''), owner: String(r[2] || ''), subs: String(r[3] || '').split(',').map(x => x.trim()).filter(Boolean), type: String(r[4] || '') === 'family' ? 'family' : 'individual', timer: String(r[0]) === 'main' || String(r[5] || '') === 'نعم' }));  // the single retained competition always runs the 20 s timer
}
// Question categories: stored in the sheet so admins can add/rename/delete
// them; seeded once with the exact list he specified.
const QCATS_SEED = ['معلومات عامة','تاريخ','جغرافيا','علوم','رياضة','دين مسيحي','الكتاب المقدس','شخصيات تاريخية','أدب ولغة','فن وترفيه','تكنولوجيا','اقتصاد وأعمال','ثقافة عامة','رياضيات ومنطق','طبيعة وحياة','سيارات ومواصلات','اختراعات واكتشافات','أفلام ومسلسلات','موسيقى وأغاني','ألغاز وذكاء','ثقافة مصرية','ثقافة عربية','حضارات قديمة','شخصيات مشهورة','معالم سياحية','فضاء وفلك','حيوانات ونباتات','ألعاب إلكترونية','أمثال وحكم','لغة إنجليزية','أحداث'];
function qCatsList() { return memoized('qCatsList', qCatsListLive); }
function qCatsListLive() {
  const sh = ensureTab('فئات الأسئلة', ['الاسم']);
  const t = table('فئات الأسئلة');
  if (!t.data.length) { QCATS_SEED.forEach(n => sh.appendRow([n])); return QCATS_SEED.slice(); }
  return t.data.filter(r => r[0]).map(r => String(r[0]));
}
function questionsList() { return memoized('questionsList', questionsListLive); }
function questionsListLive() {
  const t = table(ensureTab('بنك الأسئلة', ['id', 'الفئة', 'السؤال', 'اختيار 1', 'اختيار 2', 'اختيار 3', 'اختيار 4', 'رقم الإجابة', 'المسابقة', 'الجولة', 'النقاط', 'المستوى']).getName());
  return t.data.filter(r => r[0]).map(r => ({ id: String(r[0]), cat: String(r[1] || 'عامة'), q: String(r[2] || ''), choices: [String(r[3] || ''), String(r[4] || ''), String(r[5] || ''), String(r[6] || '')], answer: Number(r[7] || 0), comp: String(r[8] || ''), round: Number(r[9] || 1), pts: Number(r[10] || 5) || 5, diff: Math.max(1, Math.min(3, Number(r[11] || 1) || 1)) }));
}
// Quiz points are DERIVED from the answers ledger. Each row snapshots the
// points it awarded at write time, so editing or deleting the question later
// can never rewrite a child's earned history (rows from before per-question
// points carry no snapshot and count 5, the flat rate they were awarded at).
// The ledger is the single source of truth: a crash at any point can never
// double-count or lose an award — re-reading always yields the same totals.
function famTeachersList() { return memoized('famTeachersList', famTeachersListLive); }
function famTeachersListLive() {
  // Per assignment: which ostaz holds this family for this meeting type, and
  // with what powers — 'all' (can do everything in the family) or a CSV subset
  // of perm ids chosen by the admin or a leader ostaz. Rows written before the
  // perms column existed default to 'all' (the original grant).
  const t = table(ensureTab('تكليف الأسر', ['الأسرة', 'النوع', 'الاستاذ', 'الصلاحيات']).getName());
  return t.data.filter(r => r[0] && r[2]).map(r => ({ cls: String(r[0]), kind: String(r[1] || 'school'), teacher: String(r[2]), perms: String(r[3] || 'all') || 'all' }));
}
// Competition-access grants (his Nov 27 follow-up): extra families an ostaz
// may SEE in the competition, picked per teacher from «صلاحيات المسابقة» by
// the admin (any family) or an أمين خدمة (only families inside his
// stage+branch). Visibility only — a grant never confers attendance, kid,
// assignment or subscription powers; every mutating path keeps its own check.
function compAccessList() { return memoized('compAccessList', compAccessListLive); }
function compAccessListLive() {
  const t = table(ensureTab('صلاحيات المسابقة', ['الاستاذ', 'الأسرة']).getName());
  return t.data.filter(r => r[0] && r[1]).map(r => ({ teacher: String(r[0]), cls: String(r[1]) }));
}
function famAssignHas(sess) {
  // True when the ostaz holds ANY family assignment (cheap gate widener).
  if (!sess || sess.role !== 'servant') return false;
  const rows = famTeachersList();
  for (let i = 0; i < rows.length; i++) if (rows[i].teacher === sess.username) return true;
  return false;
}
// PRECEDENCE RULE (per the ostaz's own definition: an assigned ostaz "can do
// anything in the family, or the things his leader/admin picks"):
//  - returns TRUE/FALSE when one of his assignment rows DECIDES this action —
//    the assignment is then the exact ceiling AND floor: global perms neither
//    add to it nor are needed for it, so a family restriction can never be
//    silently bypassed by a wide global grant, and a family grant is never
//    silently denied by a narrow one;
//  - typed actions (kind given) are decided only by the same-type row: holding
//    the family for the other type confers no power in this type;
//  - untyped kid-level actions (kind null) are decided by ANY row of his for
//    the family;
//  - returns NULL when no assignment of his applies — the caller then falls
//    back to the pre-existing global-perm + class-binding rule unchanged.
// شباب leadership spans BOTH branches (his «أمين واحد لكل الشباب» 2026-11-26):
// for leaderStage 'شباب' the branch column is ignored — the one appointed
// أمين خدمة شباب covers boys' and girls' youth families alike. Every other
// stage keeps the strict stage+branch scope.
function leaderScoped(sess) {
  return !!(sess && sess.leader && sess.leaderStage && (sess.leaderStage === 'شباب' || sess.leaderSex));
}
// A scoped leader holding the legacy users permission must still stay inside his stage+branch for kid
// add/edit/delete (his «لا مينفعش» rule). An ordinary ostaz is limited to his assigned families. Admins are never restricted.
function kidScopeOk(sess, clsId) {
  if (sess && sess.role === 'servant') {
    if (leaderScoped(sess)) return leaderCovers(sess, String(clsId || ''));
    // Ordinary ostaz: only the families he is assigned to (his own service).
    const cid = String(clsId || '');
    return !!cid && famTeachersList().some(x => x.cls === cid && x.teacher === sess.username);
  }
  return true;
}
// One-time maintenance (run from the Apps Script editor, never exposed through handle):
// add the MISSING assignment row for every ordinary servant whose saved family binding has
// no row. Only adds. Never edits or deletes. A servant who already holds a row for any
// family, a leader, an admin and a servant with no real family binding are left alone.
function repairAssignments_(dry, only) {
  _memoOn = false; // always read the live sheets
  const FAM_PS3 = ['viewAtt', 'recAtt', 'guardian', 'notes', 'coins'];
  const ut = table(TAB.users);
  const rows = famTeachersList();
  const added = [], skipped = [];
  ut.data.forEach(r => {
    if (!r[0]) return;
    const uname = String(r[0]);
    if (String(r[2]).trim() !== 'خادم') return;
    if (only && only.indexOf(uname) === -1) return;
    if (String(r[11] || '') === 'نعم') { skipped.push(uname + ': leader'); return; }
    const cid = clsIdFromName(r[3]);
    if (!cid || !clsNameFromId(cid)) { skipped.push(uname + ': no family binding'); return; }
    if (rows.some(x => x.teacher === uname)) { skipped.push(uname + ': already has an assignment'); return; }
    const perms = String(r[8] || '').split(',').map(x => x.trim()).filter(Boolean);
    const fl = perms.filter(x => FAM_PS3.indexOf(x) !== -1);
    const rowPerms = fl.length === FAM_PS3.length ? 'all' : (fl.length ? fl.join(',') : 'viewAtt');
    if (!dry) {
      ensureTab('تكليف الأسر', ['الأسرة', 'النوع', 'الاستاذ', 'الصلاحيات']).appendRow([cid, 'school', uname, rowPerms]);
      auditLog('system', 'تكليف أسرة', cid + ' school → ' + uname + ' (إصلاح تلقائي)');
    }
    added.push(uname + ' → ' + cid + ' (' + clsNameFromId(cid) + ') perms=' + rowPerms);
  });
  const out = { dry: !!dry, added: added, skipped: skipped };
  Logger.log(JSON.stringify(out));
  return out;
}
function repairAssignmentsDry() { return repairAssignments_(true); }
function repairAssignmentsRun() { return repairAssignments_(false); }
// 2026-11-26 targeted repair: the two real servants with a family binding and no row.
function repairAssignmentsTargeted() { return repairAssignments_(false, ['Kamal', 'ereny@gmail.com']); }
function leaderCovers(sess, cls) {
  return !!(sess && sess.leader && sess.leaderStage && cls && clsStage(cls) === sess.leaderStage &&
    (sess.leaderStage === 'شباب' || (!!sess.leaderSex && clsSex(cls) === sess.leaderSex)));
}
function famAllows(sess, cls, kind, perm) {
  if (!sess || sess.role !== 'servant') return null;
  // STRICT LEADER SCOPE (his «لا مينفعش» 2026-11-24): an أمين/أمينة with an
  // appointed stage+branch works inside that scope ONLY — an explicit admin
  // assignment row to a family outside it grants him nothing.
  if (sess.leader && leaderScoped(sess) && cls && !leaderCovers(sess, cls)) return null;
  const rows = famTeachersList().filter(x => x.cls === cls && x.teacher === sess.username);
  if (!rows.length) return null;
  const has = r => r.perms === 'all' || r.perms.split(',').map(s => s.trim()).indexOf(perm) !== -1;
  if (kind) {
    const r = rows.filter(x => x.kind === kind)[0];
    return r ? has(r) : null;
  }
  return rows.some(has);
}
// RANKS: within ostaz there are two ranks —
//   أمين خدمة (col 12 flag + col 13 stage + col 14 branch, admin-appointed):
//     authority over every family of HIS stage and branch (أمين → ولاد of the
//     stage, أمينة → بنات), above any assignment row, assigns ostaz to those
//     families and sets their perms;
//   أستاذ عادي / تاسوني: everyone else. An ordinary ostaz is assigned ONE
//     family (school and/or hymns of the same family); nothing else is
//     reachable.
// fullAccess covers family-scoped data/actions within the leader's stage +
// branch; other service-level powers (users, settings, export, leadership
// appointments) stay admin/perm gated.
function fullAccess(sess, cls) {
  if (!sess) return false;
  if (sess.role === 'admin') return true;
  if (sess.role === 'servant' && sess.leader && cls) {
    return leaderCovers(sess, cls);
  }
  return false;
}
// FAMILY EXCLUSIVITY: EVERY family is restricted to its explicitly assigned
// ostaz, the admin, and أمين خدمة. An ordinary ostaz with no assignment row
// for a family is shut out of it entirely: global perms and the old class
// binding grant nothing, whether or not the family has other rows.
function famExcluded(sess, cls) {
  if (!sess || sess.role !== 'servant') return false;
  if (sess.leader) return !leaderCovers(sess, cls);
  return !famTeachersList().some(x => x.cls === cls && x.teacher === sess.username);
}
function quizPtsMap() { return memoized('quizPtsMap', quizPtsMapLive); }
function quizPtsMapLive() {
  const m = {}; // comp -> kid -> quiz points
  table(ensureTab('إجابات المسابقات', ['المفتاح', 'المسابقة', 'الجولة', 'السؤال', 'الطفل', 'بواسطة', 'الوقت', 'النقاط']).getName()).data.forEach(r => {
    if (!r[0]) return;
    const cid = String(r[1]); const kid = String(r[4]);
    m[cid] = m[cid] || {}; m[cid][kid] = (m[cid][kid] || 0) + (Number(r[7] || 5) || 5);
  });
  return m;
}
function compPointsMap() { return memoized('compPointsMap', compPointsMapLive); }
function compPointsMapLive() {
  const m = {};
  const t = table(ensureTab('نقاط المسابقات', ['المسابقة', 'الطفل', 'النقاط']).getName());
  t.data.forEach(r => { if (!r[0]) return; const c = String(r[0]); m[c] = m[c] || {}; m[c][String(r[1])] = Number(r[2] || 0); });
  const qz = quizPtsMap();
  for (const cid in qz) { m[cid] = m[cid] || {}; for (const kid in qz[cid]) m[cid][kid] = (m[cid][kid] || 0) + qz[cid][kid]; }
  return m;
}
function attKindOf(r) { return String(r[6] || '') || 'school'; }
function serviceTypesList() { return memoized('serviceTypesList', serviceTypesListLive); }
function serviceTypesListLive() {
  const sh = ensureTab('أنواع الخدمة', ['id', 'الاسم', 'الحالة']);
  const t = table('أنواع الخدمة');
  if (!t.data.length) {
    const seed = [['school', 'مدارس أحد', 'نشط'], ['hymn', 'الألحان', 'نشط']];
    sh.getRange(2, 1, seed.length, 3).setValues(seed);
    return seed.map(r => ({ id: r[0], name: r[1], archived: false }));
  }
  return t.data.filter(r => r[0]).map(r => ({ id: String(r[0]), name: String(r[1]), archived: String(r[2]) === 'مؤرشف' }));
}
function kidsFor(sess) { return memoized('kidsFor:' + (sess && sess.username), () => kidsForLive(sess)); }
function kidsForLive(sess) {
  const t = table(TAB.kids);
  const att = table(TAB.att);
  const mainQuizPts = (quizPtsMap()['main']) || {};
  // last 18 meeting dates, oldest → newest
  const dates = [...new Set(att.data.filter(r => attKindOf(r) === 'school').map(r => String(r[0])))].sort().slice(-18);
  const byKid = {};
  att.data.forEach(r => {
    if (attKindOf(r) !== 'school') return;
    const code = String(r[1]);
    byKid[code] = byKid[code] || {};
    byKid[code][String(r[0])] = String(r[4]) === 'حاضر' ? 'p' : 'a';
  });
  const canGuardian = need(sess, 'guardian');
  const canNotes = need(sess, 'notes');
  // Servants receive ONLY the kids of families they are explicitly assigned
  // to. Teaching a hymns group grants NO visibility by itself: the group's
  // kids belong to their own families, and family exclusivity covers them.
  // Admins and أمين خدمة receive everyone.
  let visible = null;
  const assignedCls = {};
  // A scoped أمين/أمينة sees his stage+branch families ONLY (his strict-scope
  // rule): his assignment rows to other families are inert and add nothing.
  const leaderScoped0 = sess.role === 'servant' && leaderScoped(sess);
  if (sess.role === 'servant' && !leaderScoped0) famTeachersList().forEach(x => { if (x.teacher === sess.username) assignedCls[x.cls] = true; });
  // أمين/أمينة sees every family of his stage + branch, above assignments.
  if (sess.role === 'servant' && sess.leader) classesList().forEach(c => { if (c.stage && c.sex && leaderCovers(sess, c.id)) assignedCls[c.id] = true; });
  if (sess.role !== 'admin') {
    visible = {};
    t.data.forEach(r => {
      if (!r[0]) return;
      const cid = clsIdFromName(r[2]) || String(r[2]);
      if (assignedCls[cid]) visible[String(r[0])] = true;
    });
  }
  return t.data.filter(r => r[0] && (!visible || visible[String(r[0])])).map(r => {
    const code = String(r[0]);
    const hist = dates.map(d => (byKid[code] && byKid[code][d]) || null);
    let streak = 0;
    for (let i = hist.length - 1; i >= 0 && hist[i] === 'a'; i--) streak++;
    const kid = {
      code: code,
      name: String(r[1]),
      nameEn: String(r[14] || ''),
      cls: clsIdFromName(r[2]) || String(r[2]),
      sex: String(r[12] || ''),
      birthday: r[3] instanceof Date ? Utilities.formatDate(r[3], 'Africa/Cairo', 'yyyy-MM-dd') : String(r[3]),
      guardianName: String(r[4]),
      points: (Number(r[6]) || 0) + (mainQuizPts[code] || 0),
      coins: Number(r[11]) || 0,
      hist: hist,
      streak: streak,
    };
    // Guardian data follows member visibility (his rule, voice 2026-11-26):
    // anyone authorized to SEE a member may open his record, guardian info
    // included. The visible-set filter above stays the only boundary;
    // private notes keep their own gate below.
    const faN = fullAccess(sess, kid.cls) ? true : famAllows(sess, kid.cls, null, 'notes');
    const faV = fullAccess(sess, kid.cls) ? true : famAllows(sess, kid.cls, null, 'viewAtt');
    if (faV === false) { kid.hist = []; kid.streak = 0; }
    {
      kid.guardianPhone = String(r[5]);
      kid.motherName = String(r[8] || '');
      kid.motherPhone = String(r[9] || '');
      kid.motherDob = r[15] instanceof Date ? Utilities.formatDate(r[15], 'Africa/Cairo', 'yyyy-MM-dd') : String(r[15] || '');
      kid.kidPhone = String(r[10] || '');
    }
    if ((faN === true || (faN === null && canNotes)) && r[7]) kid.note = String(r[7]);
    return kid;
  });
}

// JSONP-capable GET: needed because iPhone Safari/Chrome (WebKit) blocks the
// cross-origin redirect that /exec performs, so the app falls back to a
// <script> tag call: ?action=X&payload={...}&callback=fn
function doGet(e) {
  const p = (e && e.parameter) || {};
  const a = p.action || 'ping';
  const cb = /^[A-Za-z_$][A-Za-z0-9_$]{0,60}$/.test(p.callback || '') ? p.callback : null;
  if (a === 'ping') return respond({ ok: true, service: 'kids-attendance', time: new Date().toISOString() }, cb);
  let b = {};
  try { b = p.payload ? JSON.parse(p.payload) : {}; } catch (err) { return respond({ ok: false, error: 'bad json' }, cb); }
  b.action = a;
  return respond(handle(b), cb);
}

function doPost(e) {
  let b;
  try { b = JSON.parse(e.postData.contents); } catch (err) { return fail('bad json'); }
  return out(handle(b));
}

function respond(obj, callback) {
  const json = JSON.stringify(obj);
  if (callback) return ContentService.createTextOutput(callback + '(' + json + ');').setMimeType(ContentService.MimeType.JAVASCRIPT);
  return out(obj);
}

function applyCompPoints(cid, code, delta) {
  // Shared points write for the manual +٥ chips and the quiz runner.
  if (cid === 'main') {
    const kt = table(TAB.kids);
    for (let i = 0; i < kt.data.length; i++) {
      if (String(kt.data[i][0]) === code) {
        const nv = (Number(kt.data[i][6]) || 0) + delta;
        sheet(TAB.kids).getRange(i + 2, 7).setValue(nv);
        auditLog('-', 'نقاط مكافآت', 'إضافة ' + delta + ' نقطة لـ ' + kt.data[i][1]);
        return { ok: true, points: nv };
      }
    }
    return { ok: false, error: 'no_kid' };
  }
  const sh = ensureTab('نقاط المسابقات', ['المسابقة', 'الطفل', 'النقاط']);
  const t = table('نقاط المسابقات');
  for (let i = 0; i < t.data.length; i++) {
    if (String(t.data[i][0]) === cid && String(t.data[i][1]) === code) {
      const nv = (Number(t.data[i][2]) || 0) + delta;
      sh.getRange(i + 2, 3).setValue(nv);
      auditLog('-', 'نقاط مسابقة', cid + ': ' + delta + ' لـ ' + code);
      return { ok: true, points: nv };
    }
  }
  sh.appendRow([cid, code, delta]);
  auditLog('-', 'نقاط مسابقة', cid + ': ' + delta + ' لـ ' + code);
  return { ok: true, points: delta };
}

// ===== Notifications (v37): in-app bell + optional OneSignal push =====
// One row per (person, event) in the الإشعارات tab. Every recipient list is
// derived from the same scope rules as the rest of the app (admin = all,
// أمين = stage+branch families, ostaz = assigned families, parent = own kid).
// Push is best effort: if OneSignal is not configured or fails, the in-app
// bell still has the notification.
const TAB_NOTIF = 'الإشعارات';
const NOTIF_HEAD = ['id', 'المستخدم', 'النوع', 'العنوان', 'النص', 'مرجع', 'الوقت', 'مقروء'];
const APP_URL = 'https://st-george-gheit-el-enab.github.io/kids-attendance/';
function cairoNow(fmt) { return Utilities.formatDate(new Date(), 'Africa/Cairo', fmt || 'yyyy-MM-dd HH:mm'); }
function usersActive() {
  return table(TAB.users).data.filter(v => v[0] && String(v[5]).trim() === 'نشط').map(v => sessOf({ v: v }));
}
function familyRecipients(cls, exclude) {
  const out = {};
  usersActive().forEach(u => {
    if (u.role === 'admin') out[u.username] = true;
    else if (u.role === 'servant') {
      if (u.leader && leaderCovers(u, cls)) out[u.username] = true;
      else if (!(u.leader && leaderScoped(u)) && famTeachersList().some(x => x.cls === cls && x.teacher === u.username)) out[u.username] = true;
    }
  });
  delete out[exclude || ''];
  return Object.keys(out);
}
function parentsOfKid(code) {
  return usersActive().filter(u => u.role === 'parent' && String(u.kid) === String(code)).map(u => u.username);
}
function adminNames(exclude) {
  return usersActive().filter(u => u.role === 'admin' && u.username !== exclude).map(u => u.username);
}
function sendPush(users, title, body) {
  try {
    const props = PropertiesService.getScriptProperties();
    const appId = props.getProperty('ONESIGNAL_APP_ID'); const key = props.getProperty('ONESIGNAL_API_KEY');
    if (!appId || !key || !users.length) return;
    UrlFetchApp.fetch('https://api.onesignal.com/notifications', {
      method: 'post', contentType: 'application/json', muteHttpExceptions: true,
      headers: { Authorization: 'Key ' + key },
      payload: JSON.stringify({ app_id: appId, target_channel: 'push', include_aliases: { external_id: users.slice(0, 1000) },
        headings: { en: title, ar: title }, contents: { en: body, ar: body }, url: APP_URL }),
    });
  } catch (e) {}
}
function notify(users, type, title, body, ref) {
  const list = Array.from(new Set((users || []).filter(Boolean)));
  if (!list.length) return 0;
  const sh = ensureTab(TAB_NOTIF, NOTIF_HEAD);
  const have = {};
  if (ref) sh.getDataRange().getValues().slice(1).forEach(r => { if (String(r[5]) === ref) have[String(r[1])] = true; });
  const fresh = list.filter(u => !have[u]);
  if (!fresh.length) return 0;
  const now = cairoNow();
  const rows = fresh.map(u => [Utilities.getUuid().slice(0, 8), u, type, title, body, ref || '', now, '']);
  sh.getRange(sh.getLastRow() + 1, 1, rows.length, NOTIF_HEAD.length).setValues(rows);
  sendPush(fresh, title, body);
  return fresh.length;
}
function notifList(username) {
  const sh = ensureTab(TAB_NOTIF, NOTIF_HEAD);
  const mine = sh.getDataRange().getValues().slice(1).filter(r => String(r[1]) === username);
  const items = mine.slice(-60).reverse().map(r => ({ id: String(r[0]), type: String(r[2]), title: String(r[3]), body: String(r[4]), at: String(r[6]), read: String(r[7]) === 'نعم' }));
  return { items: items, unread: mine.filter(r => String(r[7]) !== 'نعم').length };
}
function notifMarkRead(username, ids, all) {
  const sh = ensureTab(TAB_NOTIF, NOTIF_HEAD);
  const data = sh.getDataRange().getValues();
  let n = 0;
  for (let i = 1; i < data.length; i++) {
    if (String(data[i][1]) !== username || String(data[i][7]) === 'نعم') continue;
    if (all || ids.indexOf(String(data[i][0])) !== -1) { sh.getRange(i + 1, 8).setValue('نعم'); n++; }
  }
  return n;
}
function kidRunInfo(code) {
  const att = table(TAB.att);
  const dates = [...new Set(att.data.filter(r => r[0] && attKindOf(r) === 'school').map(r => isoDate(r[0])))].sort().slice(-18);
  const byD = {};
  att.data.forEach(r => { if (r[0] && attKindOf(r) === 'school' && String(r[1]) === code) byD[isoDate(r[0])] = String(r[4]) === 'حاضر' ? 'p' : 'a'; });
  let streak = 0;
  for (let i = dates.length - 1; i >= 0 && byD[dates[i]] === 'a'; i--) streak++;
  return { streak: streak, runStart: streak > 0 ? dates[dates.length - streak] : '' };
}
function kidRow(code) { return table(TAB.kids).data.find(r => String(r[0]) === String(code)); }
function dailyNotifs() {
  const props = PropertiesService.getScriptProperties();
  const today = cairoNow('yyyy-MM-dd');
  if (props.getProperty('notifDaily') !== today) {
    props.setProperty('notifDaily', today);
    const tom = Utilities.formatDate(new Date(Date.now() + 86400000), 'Africa/Cairo', 'MM-dd');
    table(TAB.kids).data.forEach(r => {
      if (!r[0] || isoDate(r[3]).slice(5, 10) !== tom) return;
      const cls = clsIdFromName(r[2]) || String(r[2]);
      const ref = 'bd:' + r[0] + ':' + today;
      notify(familyRecipients(cls), 'birthday', 'عيد ميلاد بكرة', String(r[1]) + ' عيد ميلاده بكرة', ref);
      notify(parentsOfKid(String(r[0])), 'birthday', 'عيد ميلاد سعيد', 'بكرة عيد ميلاد ' + String(r[1]), ref);
    });
  }
  // Friday after noon: school attendance still not recorded today.
  const dow = Number(Utilities.formatDate(new Date(), 'Africa/Cairo', 'u'));
  const hour = Number(Utilities.formatDate(new Date(), 'Africa/Cairo', 'H'));
  if (dow === 5 && hour >= 12) {
    const any = table(TAB.att).data.some(r => r[0] && isoDate(r[0]) === today && attKindOf(r) === 'school');
    if (!any && table(TAB.kids).data.some(r => r[0])) notify(adminNames(''), 'noatt', 'الحضور لسه مش متسجل', 'حضور مدارس الأحد النهارده لسه مش متسجل', 'noatt:' + today);
  }
}
function notifyAfter(b, res, sess) {
  const a = b.action;
  if (!res || !res.ok || !sess) return;
  const me = sess.username;
  const famName = id => clsNameFromId(id) || id;
  if (a === 'saveAttendance' && String(b.kind || 'school') === 'school') {
    const thr = parseInt(settingGet('alertThreshold', '4'), 10) || 4;
    const date = String(b.date || '');
    Object.keys(b.marks || {}).forEach(code => {
      if (b.marks[code] !== 'a') return;
      const kr = kidRow(code); if (!kr) return;
      const cls = clsIdFromName(kr[2]) || String(kr[2]);
      notify(parentsOfKid(code), 'absent', 'غياب النهارده', String(kr[1]) + ' اتسجل غايب ' + date, 'absd:' + code + ':' + date);
      const ri = kidRunInfo(code);
      if (ri.streak >= thr) notify(familyRecipients(cls, ''), 'alert', 'طفل محتاج افتقاد', String(kr[1]) + ' غاب ' + ri.streak + ' مرات ورا بعض', 'abs:' + code + ':' + ri.runStart);
    });
  } else if ((a === 'famTeacherSet' && b.teacher && !b.remove) || a === 'famTeacherMove') {
    const to = a === 'famTeacherMove' ? b.to : b.cls;
    notify([String(b.teacher)], 'assign', 'اتكلفت بأسرة', 'اتكلفت بأسرة ' + famName(to), '');
    notify(familyRecipients(to, me).filter(u => u !== String(b.teacher)), 'assign', 'تكليف أستاذ', String(b.teacher) + ' اتكلف بأسرة ' + famName(to), '');
  } else if (a === 'setClass') {
    notify([String(b.target || b.username)], 'assign', 'اتكلفت بأسرة', 'اتكلفت بأسرة ' + famName(b.cls), '');
  } else if (a === 'addUser') {
    notify(adminNames(me), 'account', 'حساب جديد', String(b.name || b.username || '') + ' اتضاف بواسطة ' + (sess.name || me), '');
  } else if (a === 'setBlocked') {
    notify(adminNames(me), 'account', 'تغيير حالة حساب', String(b.target || b.username || '') + (b.blocked ? ' اتوقف' : ' اتفعّل'), '');
  } else if (a === 'broadcast') {
    const txt = String(b.text || '');
    if (!txt) return;
    const users = usersActive().filter(u => u.role === 'servant' || u.role === 'parent');
    const cls = b.cls ? String(b.cls) : '';
    const kidsOf = new Set(table(TAB.kids).data.filter(r => r[0] && (!cls || (clsIdFromName(r[2]) || String(r[2])) === cls)).map(r => String(r[0])));
    const to = users.filter(u => u.username !== me && (u.role === 'parent' ? kidsOf.has(String(u.kid)) : (!cls || familyRecipients(cls, '').indexOf(u.username) !== -1))).map(u => u.username);
    notify(to.concat(adminNames(me)), 'broadcast', 'رسالة من الخدمة', txt, '');
  } else if (a === 'compSubscribe' || a === 'compUnsubscribe') {
    notify(familyRecipients(String(b.code), me), 'comp', 'المسابقة', 'أسرة ' + famName(b.code) + (a === 'compSubscribe' ? ' اتضافت للمسابقة' : ' اتشالت من المسابقة'), '');
  }
}
function handle(b) {
  const a = b && b.action;
  if (a === 'notifList') {
    const s0 = auth(b);
    if (!s0) return { ok: false, error: 'not_logged_in' };
    dailyNotifs();
    return Object.assign({ ok: true }, notifList(s0.username));
  }
  if (a === 'notifRead') {
    const s = auth(b);
    if (!s) return { ok: false, error: 'not_logged_in' };
    return { ok: true, n: notifMarkRead(s.username, Array.isArray(b.ids) ? b.ids.map(String) : [], !!b.all) };
  }
  // Offline replay dedupe: a queued write carries a client-made opId. If the first
  // try landed but its reply was lost, the retry gets the same answer and writes nothing twice.
  let opKey = '';
  if (b && b.opId && b.token) {
    opKey = 'op_' + String(b.opId).slice(0, 60);
    try { if (CacheService.getScriptCache().get(opKey)) return { ok: true, dup: true }; } catch (e) {}
  }
  const res = handleCore(b);
  if (opKey && res && res.ok) { try { CacheService.getScriptCache().put(opKey, '1', 21600); } catch (e) {} }
  try {
    if (res && res.ok && a !== 'login' && a !== 'ping' && a !== 'logout' && b.token) {
      const s = auth(b);
      if (a === 'bootstrap') { dailyNotifs(); res.notifs = notifList(s.username); }
      else notifyAfter(b, res, s);
    }
  } catch (e) {}
  return res;
}

function handleCore(b) {
  const a = b.action;
  // Reads get the per-invocation memo (bootstrap used to cost 1,200+ sheet
  // API calls; writes stay on live sheets so nothing inside them goes stale.
  if (a === 'bootstrap' || a === 'dayLog' || a === 'kidDay' || a === 'exportReport' || a === 'retentionPreview') _memoOn = true;

  if (a === 'ping') return { ok: true, service: 'kids-attendance', time: new Date().toISOString() };

  if (a === 'login') {
    const uname = String(b.username || '').trim().toLowerCase();
    const props = PropertiesService.getScriptProperties();
    const lk = 'loginfail_' + uname;
    let rec0 = null;
    try { rec0 = JSON.parse(props.getProperty(lk) || 'null'); } catch (e) {}
    if (rec0 && rec0.count >= 5 && Date.now() - rec0.first < 600000) return { ok: false, error: 'too_many_attempts' };
    if (rec0 && Date.now() - rec0.first >= 600000) { rec0 = null; props.deleteProperty(lk); }
    const row = findUserRow(b.username);
    if (!row) return { ok: false, error: 'wrong_credentials' };
    if (String(row.v[5]) !== 'نشط') return { ok: false, error: 'blocked' };
    if (sha256(String(b.password || '')) !== String(row.v[7]).trim()) {
      const nr = rec0 || { count: 0, first: Date.now() };
      nr.count++;
      props.setProperty(lk, JSON.stringify(nr));
      return { ok: false, error: 'wrong_credentials' };
    }
    // A temporary password carries a 7-day expiry (users col 11). After it
    // lapses, only the creator can reset again; the temp credential is dead.
    const tempExp = String(row.v[10] || '').trim();
    if (String(row.v[6]) === 'نعم' && tempExp && Date.now() > new Date(tempExp).getTime()) return { ok: false, error: 'temp_expired' };
    if (rec0) props.deleteProperty(lk);
    const sess = sessOf(row);
    const mustChange = String(row.v[6]) === 'نعم';
    auditLog(sess.username, 'تسجيل دخول', 'دخول ناجح للتطبيق');
    try { sweepSessions(); } catch (err) {}
    // ONE DEVICE PER ACCOUNT (his Nov 27 rule): latest login wins. Every other
    // session of this account is deleted, so the older device gets not_logged_in on
    // its next call and drops to the login screen. Sessions always last the long
    // (1 year, sliding) duration: he wants people to stay logged in.
    const tokNew = newToken(sess, REMEMBER_TTL_DAYS);
    try { revokeUserSessions(sess.username, tokNew); } catch (err) {}
    return { ok: true, token: tokNew, user: sess, mustChange: mustChange };
  }

  const sess = auth(b);
  if (!sess) return { ok: false, error: 'not_logged_in' };
  // A holder of a temporary password must replace it before anything else.
  if (sess.mustChange && a !== 'changePassword' && a !== 'logout') return { ok: false, error: 'must_change' };

  if (a === 'session') return { ok: true };

  if (a === 'logout') {
    revokeToken(b.token);
    auditLog(sess.username, 'تسجيل خروج', 'خرج من التطبيق');
    return { ok: true };
  }

  if (a === 'changePassword') {
    const row = findUserRow(sess.username);
    if (!row) return { ok: false, error: 'no_user' };
    // Same throttle budget as login: 5 wrong old-password attempts per 10 min.
    const props0 = PropertiesService.getScriptProperties();
    const ck = 'chgf_' + sess.username;
    let cr = null;
    try { cr = JSON.parse(props0.getProperty(ck) || 'null'); } catch (e) {}
    if (cr && cr.count >= 5 && Date.now() - cr.first < 600000) return { ok: false, error: 'too_many_attempts' };
    if (cr && Date.now() - cr.first >= 600000) { cr = null; props0.deleteProperty(ck); }
    if (sha256(String(b.oldPassword || '')) !== String(row.v[7]).trim()) {
      const nr = cr || { count: 0, first: Date.now() };
      nr.count++;
      props0.setProperty(ck, JSON.stringify(nr));
      return { ok: false, error: 'wrong_credentials' };
    }
    if (cr) props0.deleteProperty(ck);
    const np = String(b.newPassword || '');
    if (np.length < 6) return { ok: false, error: 'weak_password' };
    const sh = sheet(TAB.users);
    sh.getRange(row.row, 8).setValue(sha256(np));
    sh.getRange(row.row, 7).setValue('لا');
    sh.getRange(row.row, 11).setValue('');
    revokeUserSessions(sess.username, b.token);
    auditLog(sess.username, 'تغيير كلمة السر', 'غيّر كلمة السر بتاعته');
    return { ok: true };
  }

  if (a === 'bootstrap') {
    // Parents get a scoped response: only their own child, nothing else.
    if (sess.role === 'parent') {
      const kt = table(TAB.kids);
      const att2 = table(TAB.att);
      const dates2 = [...new Set(att2.data.filter(r => attKindOf(r) === 'school').map(r => isoDate(r[0])))].sort().slice(-18);
      const byKid2 = {};
      att2.data.forEach(r => { if (attKindOf(r) !== 'school') return; const c = String(r[1]); byKid2[c] = byKid2[c] || {}; byKid2[c][isoDate(r[0])] = String(r[4]) === 'حاضر' ? 'p' : 'a'; });
      let kidRow = null;
      let rank = 0;
      let myPoints = 0;
      const mainQz = quizPtsMap()['main'] || {};
      const ptsOf2 = (r) => (Number(r[6]) || 0) + (mainQz[String(r[0])] || 0);
      kt.data.forEach(r => { if (String(r[0]) === sess.kid) { kidRow = r; myPoints = ptsOf2(r); } });
      if (!kidRow) return { ok: false, error: 'no_kid' };
      rank = kt.data.filter(r => r[0] && ptsOf2(r) > myPoints).length + 1;
      const prog = hymnProgMap();
      const kid = {
        code: String(kidRow[0]), name: String(kidRow[1]), cls: clsIdFromName(kidRow[2]) || String(kidRow[2]),
        birthday: kidRow[3] instanceof Date ? Utilities.formatDate(kidRow[3], 'Africa/Cairo', 'yyyy-MM-dd') : String(kidRow[3]),
        points: myPoints, rank: rank,
        hist: dates2.map(d => (byKid2[String(kidRow[0])] && byKid2[String(kidRow[0])][d]) || null),
        hymnsDone: prog[String(kidRow[0])] || [],
        coins: Number(kidRow[11]) || 0,
      };
      // Parent page extras: the ostaz assigned to the child's family (per
      // service type) and the child's own contest record. Contest top-3 names
      // are the parent's explicitly requested view of a contest her child
      // joined; no other child's private record is exposed beyond that podium.
      const nameOfU = {};
      table(TAB.users).data.forEach(r => { if (r[0]) nameOfU[String(r[0])] = String(r[1]); });
      const kidClsP = clsIdFromName(kidRow[2]) || String(kidRow[2]);
      const famStageP = clsStage(kidClsP); const famSexP = clsSex(kidClsP);
      // Assigned ostaz of the kid's family. Scoped أمين/أمينة rows outside
      // their own stage+branch are inert (his strict-scope rule) and hidden.
      const leaderInfoP = {};
      table(TAB.users).data.forEach(r => { if (r[0] && String(r[11] || '') === 'نعم') leaderInfoP[String(r[0])] = { stage: String(r[12] || ''), sex: String(r[13] || '') }; });
      kid.teachers = famTeachersList().filter(x => x.cls === kidClsP && !(leaderInfoP[x.teacher] && (leaderInfoP[x.teacher].stage !== famStageP || leaderInfoP[x.teacher].sex !== famSexP))).map(x => ({ name: nameOfU[x.teacher] || x.teacher, kind: x.kind }));
      const kidNameByCode = {};
      kt.data.forEach(r => { if (r[0]) kidNameByCode[String(r[0])] = String(r[1]); });
      const myCodeP = String(kidRow[0]);
      const kidEnByCode = {};
      kt.data.forEach(r => { if (r[0] && String(r[14] || '').trim()) kidEnByCode[String(r[0])] = String(r[14]).trim(); });
      const qpmP = quizPtsMap();
      const contestsOut = [];
      compsList().forEach(c => {
        const m = qpmP[c.id] || {};
        const mine = Number(m[myCodeP] || 0);
        if (!mine) return;
        const top3 = Object.keys(m).filter(k2 => m[k2] > 0).sort((a2, b2) => m[b2] - m[a2]).slice(0, 3).map(k2 => ({ name: kidNameByCode[k2] || k2, nameEn: kidEnByCode[k2] || '', pts: m[k2] }));
        contestsOut.push({ id: c.id, name: c.name || compConfig().name, pts: mine, top3: top3 });
      });
      kid.contests = contestsOut;
      kid.namesEn = staffEnMap();
      kid.nameEn = String(kidRow[14] || '').trim();
      // أمين/أمينة of the child's family: same stage AND same branch.
      kid.leaders = table(TAB.users).data.filter(r => String(r[11] || '') === 'نعم' && String(r[5]) === 'نشط' && String(r[12] || '') && String(r[12] || '') === famStageP && String(r[13] || '') && String(r[13] || '') === famSexP).map(r => ({ name: String(r[1]), sex: String(r[13] || '') }));
      kid.evals = kidEvalsList().filter(x => x.code === String(kidRow[0])).sort((a, b) => a.d < b.d ? 1 : -1).slice(0, 20).map(x => ({ d: x.d, kind: x.kind, level: x.level, note: x.note, by: nameOfU[x.by] || x.by }));
      const occDates = [...new Set(att2.data.filter(r => String(r[1]) === String(kidRow[0]) && attKindOf(r) === 'school').map(r => isoDate(r[0])))].sort();
      const occPresentDates = [...new Set(att2.data.filter(r => String(r[1]) === String(kidRow[0]) && attKindOf(r) === 'school' && String(r[4]) === 'حاضر').map(r => isoDate(r[0])))].sort();
      const hyRows = table(ensureTab('حضور الألحان', ['الطفل', 'التاريخ', 'المجموعة', 'الدرس', 'الحالة', 'بواسطة', 'المسؤول']).getName()).data.filter(r => String(r[0]) === String(kidRow[0]));
      const occHymnDates = [...new Set(hyRows.filter(r => String(r[4] || 'حاضر') !== 'غائب').map(r => isoDate(r[1])))].sort();
      const svcTypes = serviceTypesList();
      const occByType = {};
      svcTypes.forEach(st => {
        if (st.id === 'hymn') {
          occByType[st.id] = { all: [...new Set(hyRows.map(r => isoDate(r[1])))].sort(), present: occHymnDates };
        } else {
          const rows = att2.data.filter(r => String(r[1]) === String(kidRow[0]) && attKindOf(r) === st.id);
          occByType[st.id] = { all: [...new Set(rows.map(r => isoDate(r[0])))].sort(), present: [...new Set(rows.filter(r => String(r[4]) === 'حاضر').map(r => isoDate(r[0])))].sort() };
        }
      });
      const events = [];
      dates2.forEach(d => { const st = byKid2[String(kidRow[0])] && byKid2[String(kidRow[0])][d]; if (st === 'p') events.push({ d: d, t: 'att', txt: 'حضر الاجتماع' }); else if (st === 'a') events.push({ d: d, t: 'att', txt: 'غاب عن الاجتماع' }); });
      table(ensureTab('متابعة الألحان', ['الطفل', 'اللحن', 'التاريخ', 'بواسطة']).getName()).data.forEach(r => { if (String(r[0]) === String(kidRow[0])) events.push({ d: isoDate(r[2]), t: 'hymn', txt: 'سمّع لحن ' + String(r[1]) }); });
      table(ensureTab('حضور الألحان', ['الطفل', 'التاريخ', 'المجموعة', 'الدرس', 'الحالة', 'بواسطة', 'المسؤول']).getName()).data.forEach(r => { if (String(r[0]) === String(kidRow[0])) { const st = String(r[4] || 'حاضر'); events.push({ d: isoDate(r[1]), t: 'hymnatt', txt: (st === 'غائب' ? 'غاب عن فصل الألحان' : 'حضر فصل الألحان') + (r[3] ? ' — درس ' + String(r[3]) : '') }); } });
      dayLessonsList().forEach(l => { if (l.kind === 'مدارس' && l.ref === clsIdFromName(kidRow[2])) events.push({ d: l.d, t: 'lesson', txt: 'درس مدارس الأحد: ' + l.lesson }); });
      svcTypes.forEach(st => { if (st.id === 'school' || st.id === 'hymn') return; att2.data.forEach(r => { if (String(r[1]) === String(kidRow[0]) && attKindOf(r) === st.id) events.push({ d: isoDate(r[0]), t: 'att', txt: (String(r[4]) === 'حاضر' ? 'حضر' : 'غاب عن') + ' اجتماع ' + st.name }); }); });
      // Class day-notes reach parents ONLY when the writer marked them
      // «للأهل» — otherwise they stay servant/admin-only (free text that may
      // mention other children). The child's own comments always reach his
      // parents: that is what they are written for.
      const kidCls0 = clsIdFromName(kidRow[2]) || String(kidRow[2]);
      const commentDates = {};
      kidCommentsList().forEach(x => { if (x.code === String(kidRow[0])) { commentDates[x.d] = 1; events.push({ d: x.d, t: 'comment', txt: 'تعليق: ' + x.txt + (x.by ? ' — ' + x.by : '') }); } });
      dayNotesList().forEach(n => { if (n.vis && n.cls === kidCls0) { commentDates[n.d] = 1; events.push({ d: n.d, t: 'note', txt: (n.kind === 'hymn' ? 'الألحان: ' : n.kind === 'school' ? 'مدارس الأحد: ' : '') + n.txt }); } });
      const ct = sheet('الكوينز');
      if (ct) table('الكوينز').data.forEach(r => { if (String(r[2]) === String(kidRow[0])) events.push({ d: isoDate(r[0]).slice(0, 10), t: 'coin', txt: (Number(r[4]) > 0 ? '+' : '') + Number(r[4]) + ' كوينز' + (r[5] ? ' · ' + String(r[5]) : '') }); });
      events.sort((a, b) => String(b.d).localeCompare(String(a.d)));
      return { ok: true, user: sess, kid: kid, classes: classesList(), hymns: hymnsList(), comp: compConfig(), dates: dates2, occDates: occDates, occPresentDates: occPresentDates, occHymnDates: occHymnDates, occByType: occByType, serviceTypes: svcTypes, namesEn: namesEnMap(), commentDates: Object.keys(commentDates), events: events.slice(0, 60), today: Utilities.formatDate(new Date(), 'Africa/Cairo', 'yyyy-MM-dd') };
    }
    const resp = { ok: true, user: sess, kids: kidsFor(sess), today: Utilities.formatDate(new Date(), 'Africa/Cairo', 'yyyy-MM-dd') };
    resp.classes = classesList();
    resp.hymns = hymnsList();
    resp.hymnProg = hymnProgMap();
    resp.comp = compConfig();
    resp.comps = compsList();
    resp.hymnGroups = hymnGroupsList();
    resp.namesEn = namesEnMap();
    resp.staffNamesEn = staffEnMap();
    if (sess.role === 'admin' || need(sess, 'users')) resp.hymnLessons = hymnLessonNames();
    resp.alertThreshold = parseInt(settingGet('alertThreshold', '4'), 10) || 4;
    { const am = absenceAcksMap(); const acks = {}; (resp.kids || []).forEach(k => { if (am[String(k.code)]) acks[String(k.code)] = am[String(k.code)]; });
      resp.absenceAcks = acks; }
    { const fm = followStatusMap(); const fs = {}; (resp.kids || []).forEach(k => { if (fm[String(k.code)]) fs[String(k.code)] = fm[String(k.code)]; });
      resp.followStatus = fs; }
    { const att = hymnAttMap(); const vis = {}; (resp.kids || []).forEach(k => { if (att[String(k.code)]) vis[String(k.code)] = att[String(k.code)]; });
      resp.hymnAtt = vis; }
    if (sess.role !== 'parent') { resp.famTeachers = famTeachersList(); resp.compAccess = compAccessList(); }
    if (sess.role !== 'parent') { const visE = {}; kidsFor(sess).forEach(k => { visE[k.code] = true; }); const todayE = Utilities.formatDate(new Date(), 'Africa/Cairo', 'yyyy-MM-dd'); const te = {}; kidEvalsList().forEach(x => { if (x.d === todayE && visE[x.code]) { (te[x.code] = te[x.code] || {})[x.kind] = x.level; } }); resp.todayEvals = te; }
    resp.questions = questionsList();
    resp.qcats = qCatsList();
    { const qa = {}; table(ensureTab('إجابات المسابقات', ['المفتاح', 'المسابقة', 'الجولة', 'السؤال', 'الطفل', 'بواسطة', 'الوقت', 'النقاط']).getName()).data.forEach(r => { if (r[0]) qa[String(r[0])] = '1'; });
      resp.quizAnswers = qa; }
    { const sv = {}; table(ensureTab('أسئلة معروضة', ['المفتاح', 'المسابقة', 'السؤال', 'بواسطة', 'الوقت']).getName()).data.forEach(r => { if (r[0]) sv[String(r[0])] = '1'; });
      resp.quizServed = sv; }
    const att = table(TAB.att);
    // Exclusivity at the payload level too: an ostaz receives rows only for
    // kids visible to him (assigned families), so the stats, streaks,
    // birthdays and leaderboards he derives can never leak a family he is
    // shut out of.
    { const vis0 = {}; (resp.kids || []).forEach(k => { vis0[String(k.code)] = true; });
      resp.attendance = att.data.filter(r => r[0] && vis0[String(r[1])]).map(r => [isoDate(r[0]), String(r[1]), String(r[4]) === 'حاضر' ? 'p' : 'a', attKindOf(r)]);
      // Family contests key points by FAMILY id: a servant gets the families he can see too.
      const visFam = {};
      if (sess.role === 'servant' || sess.role === 'admin') { const caL = compAccessList(); classesList().forEach(c0 => { if (sess.role === 'admin' || kidScopeOk(sess, c0.id) || caL.some(x => x.teacher === sess.username && x.cls === c0.id)) visFam[c0.id] = true; }); }
      const cp = compPointsMap(); const cpV = {};
      for (const cid in cp) { cpV[cid] = {}; for (const code in cp[cid]) if (vis0[code] || visFam[code]) cpV[cid][code] = cp[cid][code]; }
      resp.compPoints = cpV;
      const qaV = {};
      for (const key in resp.quizAnswers) { const p = key.split('|'); if (p.length === 4 && (vis0[p[3]] || visFam[p[3]])) qaV[key] = '1'; }
      resp.quizAnswers = qaV; }
    resp.serviceTypes = serviceTypesList();
    if (need(sess, 'users') || (sess.role === 'servant' && sess.leader)) {
      if (sess.role === 'admin') ensureStaffIds();
      const ut = table(TAB.users);
      // Admin sees every account. Others: creator scope, plus for أمين/أمينة
      // the ordinary servants assigned to or bound on families inside his
      // stage+branch, so he can manage them.
      const scopeCls = {};
      if (sess.leader && sess.leaderStage) classesList().forEach(c => { if (leaderCovers(sess, c.id)) scopeCls[c.id] = true; });
      const scopeTeachers = {};
      famTeachersList().forEach(x => { if (scopeCls[x.cls]) scopeTeachers[x.teacher] = true; });
      const attT2 = table(TAB.att);
      const actBy = {};
      attT2.data.forEach(r => { if (!r[0]) return; const nm = String(r[5] || '').split(' · ')[0]; if (!nm) return; const a2 = actBy[nm] = actBy[nm] || { marks: 0, last: '' }; a2.marks++; const d2 = isoDate(r[0]); if (d2 > a2.last) a2.last = d2; });
      resp.users = ut.data.filter(r => {
        if (!r[0]) return false;
        if (sess.role === 'admin') return true;
        if (String(r[0]) === sess.username) return true;
        if (sess.role === 'servant' && leaderScoped(sess)) {
          // Strict scope list: ordinary servants of his stage+branch only —
          // never other leaders (stale in-scope bindings of an out-of-scope
          // leader are ignored), never his out-of-scope creations.
          if (String(r[2]).trim() !== 'خادم' || String(r[11] || '') === 'نعم') return false;
          const bc = clsIdFromName(r[3]);
          return (bc && scopeCls[bc]) || !!scopeTeachers[String(r[0])];
        }
        return String(r[9] || '') === sess.username || !!scopeTeachers[String(r[0])];
      }).map(r => ({
        act: actBy[String(r[1])] || { marks: 0, last: '' },
        username: String(r[0]), name: String(r[1]), nameEn: String(r[18] || ''), staffId: String(r[14] || ''), sex: String(r[15] || ''), dob: String(r[16] instanceof Date ? Utilities.formatDate(r[16], 'Africa/Cairo', 'yyyy-MM-dd') : (r[16] || '')),
        role: String(r[2]).trim() === 'مسؤول' ? 'admin' : (String(r[2]).trim() === 'ولي أمر' ? 'parent' : 'servant'),
        cls: String(r[2]).trim() === 'ولي أمر' ? null : clsIdFromName(r[3]),
        kid: String(r[2]).trim() === 'ولي أمر' ? String(r[3]).trim() : undefined,
        blocked: String(r[5]) !== 'نشط',
        perms: String(r[8] || '').split(',').map(s => s.trim()).filter(Boolean),
        leader: String(r[11] || '') === 'نعم',
        leaderStage: String(r[12] || ''),
        leaderSex: String(r[13] || ''),
      }));
      const at = table(TAB.audit);
      resp.audit = at.data.filter(r => r[0]).slice(-80).reverse().map(r => [String(r[0]), String(r[1]), String(r[2]), String(r[3])]);
    }
    return resp;
  }

  if (a === 'ackAbsence') {
    if (!need(sess, 'viewAtt')) return { ok: false, error: 'no_permission' };
    const code = String(b.code || '');
    if (!code) return { ok: false, error: 'no_kid' };
    // Scope: servants may only acknowledge kids in their own family.
    const scoped = kidsFor(sess);
    const kid = scoped.find(k => String(k.code) === code);
    if (!kid) return { ok: false, error: 'no_permission' };
    // Recompute current run server-side; reject stale acknowledgments.
    const att = table(TAB.att);
    const dates = [...new Set(att.data.filter(r => r[0] && attKindOf(r) === 'school').map(r => isoDate(r[0])))].sort().slice(-18);
    const byD = {};
    att.data.forEach(r => { if (r[0] && attKindOf(r) === 'school' && String(r[1]) === code) byD[isoDate(r[0])] = String(r[4]) === 'حاضر' ? 'p' : 'a'; });
    const hist = dates.map(d => byD[d] || null);
    let streak = 0;
    for (let i = hist.length - 1; i >= 0 && hist[i] === 'a'; i--) streak++;
    const runStart = streak > 0 ? dates[dates.length - streak] : '';
    if (!runStart || String(b.runStart || '') !== runStart) return { ok: false, error: 'stale_run' };
    // A hymns-only teacher (kid stripped) may not acknowledge attendance alerts.
    if (sess.role !== 'admin' && kid && kid.hist && kid.hist.length === 0) return { ok: false, error: 'no_permission' };
    ensureTab(TAB_FOLLOW, ['كود الطفل', 'بداية السلسلة', 'بواسطة', 'الوقت']).appendRow([code, runStart, sess.username, Utilities.formatDate(new Date(), 'Africa/Cairo', 'yyyy-MM-dd HH:mm')]);
    auditLog(sess.username, 'تم التواصل مع الأهل', code + ' (سلسلة من ' + runStart + ')');
    return { ok: true, runStart: runStart };
  }

  if (a === 'followSet') {
    // Admin: any kid. Ostaz / أمين: only kids of families in his attendance
    // scope (kidsFor already applies assignment and leader scope).
    if (!need(sess, 'viewAtt')) return { ok: false, error: 'no_permission' };
    const code = String(b.code || '');
    const status = String(b.status || '');
    if (!code) return { ok: false, error: 'no_kid' };
    if (FOLLOW_STATUSES.indexOf(status) === -1) return { ok: false, error: 'bad_status' };
    const kidF = kidsFor(sess).find(k => String(k.code) === code);
    if (!kidF) return { ok: false, error: 'no_permission' };
    if (sess.role !== 'admin' && kidF.hist && kidF.hist.length === 0) return { ok: false, error: 'no_permission' };
    const attF = table(TAB.att);
    const datesF = [...new Set(attF.data.filter(r => r[0] && attKindOf(r) === 'school').map(r => isoDate(r[0])))].sort().slice(-18);
    const byDF = {};
    attF.data.forEach(r => { if (r[0] && attKindOf(r) === 'school' && String(r[1]) === code) byDF[isoDate(r[0])] = String(r[4]) === 'حاضر' ? 'p' : 'a'; });
    const histF = datesF.map(d => byDF[d] || null);
    let stF = 0;
    for (let i = histF.length - 1; i >= 0 && histF[i] === 'a'; i--) stF++;
    const runF = stF > 0 ? datesF[datesF.length - stF] : '';
    if (!runF || String(b.runStart || '') !== runF) return { ok: false, error: 'stale_run' };
    const shF = ensureTab(TAB_FOLLOW_ST, ['كود الطفل', 'بداية السلسلة', 'الحالة', 'بواسطة', 'الوقت']);
    const tF = table(TAB_FOLLOW_ST);
    const stamp = Utilities.formatDate(new Date(), 'Africa/Cairo', 'yyyy-MM-dd HH:mm');
    let rowF = -1;
    for (let i = 0; i < tF.data.length; i++) if (String(tF.data[i][0]) === code) { rowF = i; break; }
    if (rowF >= 0) shF.getRange(rowF + 2, 1, 1, 5).setValues([[code, runF, status, sess.username, stamp]]);
    else shF.appendRow([code, runF, status, sess.username, stamp]);
    auditLog(sess.username, 'حالة الافتقاد', code + ' → ' + status + ' (سلسلة من ' + runF + ')');
    return { ok: true, runStart: runF, status: status };
  }

  if (a === 'migrateLegacyCreators') {
    if (sess.role !== 'admin') return { ok: false, error: 'no_permission' };
    const owner = String(b.owner || 'beshoy.adel').trim();
    const orow = findUserRow(owner);
    if (!orow) return { ok: false, error: 'no_such_user' };
    const or2 = table(TAB.users).data[orow.row - 2];
    if (String(or2[2]).trim() !== 'مسؤول') return { ok: false, error: 'owner_not_admin' };
    if (String(or2[5]) !== 'نشط') return { ok: false, error: 'owner_blocked' };
    const targets = Array.isArray(b.targets) ? b.targets.map(x => String(x).trim()).filter(Boolean) : [];
    if (!targets.length) return { ok: false, error: 'no_targets' };
    const n = migrateLegacyCreators(owner, targets);
    if (n > 0) auditLog(sess.username, 'ترحيل ملكية الحسابات', 'تعيين المنشئ ' + owner + ' لـ ' + n + ' حساب قديم (' + targets.join(', ') + ')');
    return { ok: true, stamped: n };
  }

  if (a === 'setAlertThreshold') {
    if (sess.role !== 'admin') return { ok: false, error: 'no_permission' };
    const v = parseInt(String(b.value), 10);
    if (!isFinite(v) || v < 2 || v > 10) return { ok: false, error: 'bad_value' };
    settingSet('alertThreshold', v);
    auditLog(sess.username, 'إعداد تنبيه الغياب', 'التنبيه بعد ' + v + ' غيابات متتالية');
    return { ok: true, value: v };
  }

  if (a === 'saveAttendance') {
    if (sess.role !== 'admin' && !sess.leader && !famAssignHas(sess)) return { ok: false, error: 'no_permission' };
    const date = String(b.date || '');
    const marks = b.marks || {};
    if (!date) return { ok: false, error: 'no_date' };
    const kind0 = String(b.kind || 'school');
    const kt = table(TAB.kids);
    const kidByCode = {};
    kt.data.forEach(r => { if (r[0]) kidByCode[String(r[0])] = { name: String(r[1]), cls: String(r[2]) }; });
    if (sess.role !== 'admin') {
        // Per kid: an assignment row for (its family, this type) decides
        // exactly; otherwise the old global-perm + class-binding rule applies.
        const bad = Object.keys(marks).filter(c => {
            if (!kidByCode[c]) return false;
            const kc = clsIdFromName(kidByCode[c].cls) || kidByCode[c].cls;
            // أمين/أمينة of the family's stage+branch, or his own assignment
            // row for (family, type) — no global-perm or class-binding fallback.
            if (fullAccess(sess, kc)) return false;
            const fa = famAllows(sess, kc, kind0 === 'hymn' ? 'hymn' : (kind0 === 'school' ? 'school' : null), 'recAtt');
            return fa !== true;
        });
        if (bad.length) return { ok: false, error: 'no_permission' };
    }
    const kind = String(b.kind || 'school');
    if (kind === 'hymn') return { ok: false, error: 'bad_kind' };
    let kindName = 'مدارس أحد';
    if (kind !== 'school') {
      const stf = serviceTypesList().filter(x => x.id === kind && !x.archived)[0];
      if (!stf) return { ok: false, error: 'bad_kind' };
      kindName = stf.name;
    }
    const sh = sheet(TAB.att);
    const all = sh.getDataRange().getValues();
    const keep = [all[0]].concat(all.slice(1).filter(r => !(isoDate(r[0]) === date && marks[String(r[1])] !== undefined && attKindOf(r) === kind)));
    // Attendance rows carry the service type in column 7; older rows without
    // it are Sunday-school rows.
    if (keep[0].length < 7) keep[0] = keep[0].concat(['النوع']);
    for (let i = 1; i < keep.length; i++) { while (keep[i].length < 7) keep[i].push(''); }
    const now = Utilities.formatDate(new Date(), 'Africa/Cairo', 'yyyy-MM-dd HH:mm');
    Object.keys(marks).forEach(code => {
      const k = kidByCode[code];
      if (!k) return;
      keep.push([date, code, k.name, k.cls, marks[code] === 'a' ? 'غائب' : 'حاضر', sess.name + ' · ' + now, kind === 'school' ? '' : kind]);
    });
    sh.clearContents();
    sh.getRange(1, 1, keep.length, keep[0].length).setValues(keep);
    const present = Object.keys(marks).filter(c => marks[c] !== 'a').length;
    auditLog(sess.username, 'تحضير حضور', kindName + ' ' + date + ': ' + present + ' حاضر / ' + (Object.keys(marks).length - present) + ' غائب');
    return { ok: true };
  }

  // Account management scope (his rules, 2026-11-24): the admin manages
  // EVERY account («ادمن بيضيف ويعدل ويحذف كله ناس»). A servant holding the
  // users permission manages accounts he created himself. An أمين/أمينة
  // manages the ORDINARY servants of his stage+branch scope only — never
  // another leader, an admin, a parent, or himself («امين بيعمل حاجة خاصة ب
  // استاذه بس»). Legacy rows with no recorded creator are manageable by the
  // admin; by no one else until ownership is stamped.
  const leaderManagesUser = (row) => {
    if (sess.role !== 'servant' || !leaderScoped(sess)) return false;
    const uname = String(row.v[0]);
    if (uname === sess.username) return false;
    if (String(row.v[2]).trim() !== 'خادم') return false;
    if (String(row.v[11] || '') === 'نعم') return false;
    const bound = clsIdFromName(String(row.v[3] || ''));
    if (bound && leaderCovers(sess, bound)) return true;
    return famTeachersList().some(x => x.teacher === uname && leaderCovers(sess, x.cls));
  };
  // The families a servant is bound to RIGHT NOW (his users.cls binding plus
  // his famTeachers assignments). Parent-account management hangs on this
  // current binding, not on stale creator status.
  const myFamIds = () => {
    const ids = [];
    if (sess.cls) ids.push(sess.cls);
    famTeachersList().forEach(x => { if (x.teacher === sess.username && ids.indexOf(x.cls) === -1) ids.push(x.cls); });
    return ids;
  };
  const kidInMyFamilies = (kidCode) => {
    const kRow = table(TAB.kids).data.find(r => String(r[0]) === String(kidCode));
    if (!kRow) return false;
    const kc = clsIdFromName(String(kRow[2] || ''));
    return !!kc && myFamIds().indexOf(kc) !== -1;
  };
  const canManageUser = (row) => {
    if (sess.role === 'admin') return true;
    // Strict scope: for a scoped أمين/أمينة the creator/users-permission path
    // is closed — he manages his in-scope ordinary servants and nothing else.
    if (sess.role === 'servant' && leaderScoped(sess)) return leaderManagesUser(row);
    if (!need(sess, 'users')) return false;
    const creator = String(row.v[9] || '');
    if (creator === '' || creator !== sess.username) return false;
    // Parent accounts (his «خلي لو عطاله صلاحيه بردو يقدر», 2026-11-25):
    // the creator manages a parent account only while the linked kid is
    // still in one of his own families.
    if (String(row.v[2]).trim() === 'ولي أمر') return kidInMyFamilies(String(row.v[3] || ''));
    return true;
  };

  if (a === 'setPerms') {
    if (!need(sess, 'users')) return { ok: false, error: 'no_permission' };
    const row = findUserRow(b.target || b.username);
    if (!row) return { ok: false, error: 'no_user' };
    // No self-service: you can never edit your own permissions.
    if (String(row.v[0]) === sess.username) return { ok: false, error: 'cannot_edit_self' };
    if (!canManageUser(row)) return { ok: false, error: 'no_permission' };
    const targetIsAdmin = String(row.v[2]).trim() === 'مسؤول';
    // Only an admin may touch another admin's permissions.
    if (targetIsAdmin && sess.role !== 'admin') return { ok: false, error: 'no_permission' };
    const perms = (b.perms || []).filter(p => ALL_PERMS.indexOf(p) !== -1);
    // A non-admin manager can only grant permissions they hold themselves.
    if (sess.role !== 'admin' && perms.some(p => sess.perms.indexOf(p) === -1)) return { ok: false, error: 'no_permission' };
    const sh = sheet(TAB.users);
    sh.getRange(row.row, 9).setValue(perms.join(','));
    sh.getRange(row.row, 5).setValue(perms.map(p => PERM_AR[p]).join('، '));
    auditLog(sess.username, 'تعديل صلاحيات', 'صلاحيات ' + row.v[1] + ': ' + perms.map(p => PERM_AR[p]).join('، '));
    return { ok: true };
  }

  if (a === 'setRole') {
    // Role changes are admin-only: a users-permission servant must never
    // appoint admins or change roles (escalation path).
    if (sess.role !== 'admin') return { ok: false, error: 'no_permission' };
    const row = findUserRow(b.target || b.username);
    if (!row) return { ok: false, error: 'no_user' };
    if (!canManageUser(row)) return { ok: false, error: 'no_permission' };
    const newRole = String(b.role) === 'admin' ? 'مسؤول' : 'خادم';
    sheet(TAB.users).getRange(row.row, 3).setValue(newRole);
    if (newRole === 'مسؤول') {
      sheet(TAB.users).getRange(row.row, 4).setValue('كل الفصول');
      sheet(TAB.users).getRange(row.row, 9).setValue(ALL_PERMS.join(','));
      sheet(TAB.users).getRange(row.row, 5).setValue(ALL_PERMS.map(p => PERM_AR[p]).join('، '));
    }
    auditLog(sess.username, 'تغيير دور', row.v[1] + ' → ' + newRole);
    return { ok: true };
  }

  if (a === 'setBlocked') {
    const row = findUserRow(b.target || b.username);
    if (!row) return { ok: false, error: 'no_user' };
    if (String(row.v[2]).trim() === 'مسؤول' && sess.role !== 'admin') return { ok: false, error: 'no_permission' };
    if (row.v[0] === sess.username) return { ok: false, error: 'cannot_block_self' };
    if (!canManageUser(row)) return { ok: false, error: 'no_permission' };
    sheet(TAB.users).getRange(row.row, 6).setValue(b.blocked ? 'موقوف مؤقتًا' : 'نشط');
    auditLog(sess.username, b.blocked ? 'إيقاف مستخدم' : 'فك إيقاف مستخدم', String(row.v[1]));
    return { ok: true };
  }

  if (a === 'setClass') {
    const row = findUserRow(b.target || b.username);
    if (!row) return { ok: false, error: 'no_user' };
    if (String(row.v[2]).trim() === 'مسؤول' && sess.role !== 'admin') return { ok: false, error: 'no_permission' };
    if (!canManageUser(row)) return { ok: false, error: 'no_permission' };
    // Data integrity: column 4 of a PARENT row stores the parent→kid linkage,
    // not a class binding. Never let a class assignment overwrite it.
    if (String(row.v[2]).trim() === 'ولي أمر') return { ok: false, error: 'no_permission' };
    const name = b.cls ? clsNameFromId(b.cls) : null;
    if (b.cls && !name) return { ok: false, error: 'bad_class' };
    // An أمين/أمينة (managing by scope, without the users permission) may only
    // bind his servant to a family inside the same stage+branch.
    if (sess.role !== 'admin' && !need(sess, 'users') && sess.leader && b.cls && !leaderCovers(sess, b.cls)) return { ok: false, error: 'no_permission' };
    if (b.cls) { const ge = assignError(row.v[15], b.cls); if (ge) return { ok: false, error: ge === 'person_sex_required' ? 'staff_sex_required' : ge }; }
    // His Nov 27 rule: the family picked here must change the REAL assignment
    // (تكليف الأسر), not only the old binding column. Admin: any family. Anyone
    // else: only families inside his own stage+branch (أمين/أمينة), both for the
    // family being left and the family being joined. The servant's other
    // families are never touched.
    let moved = '';
    if (b.cls && String(row.v[2]).trim() === 'خادم' && String(row.v[11] || '') !== 'نعم') {
      if (sess.role !== 'admin' && !fullAccess(sess, String(b.cls))) return { ok: false, error: 'no_permission' };
      const uname = String(row.v[0]);
      const newCid = String(b.cls);
      const oldCid = clsIdFromName(row.v[3]) || '';
      const shA = ensureTab('تكليف الأسر', ['الأسرة', 'النوع', 'الاستاذ', 'الصلاحيات']);
      const tA = table('تكليف الأسر');
      const idxOf = (cid) => { for (let i = 0; i < tA.data.length; i++) if (String(tA.data[i][0]) === cid && String(tA.data[i][1] || 'school') === 'school' && String(tA.data[i][2]) === uname) return i; return -1; };
      const iNew = idxOf(newCid);
      const iOld = oldCid && oldCid !== newCid ? idxOf(oldCid) : -1;
      const oldMovable = iOld >= 0 && (sess.role === 'admin' || fullAccess(sess, oldCid));
      if (iNew >= 0) {
        if (oldMovable) { shA.deleteRow(iOld + 2); moved = oldCid + ' → ' + newCid; }
      } else if (oldMovable) {
        shA.getRange(iOld + 2, 1).setValue(newCid); moved = oldCid + ' → ' + newCid;
      } else {
        const FAM_PS4 = ['viewAtt', 'recAtt', 'guardian', 'notes', 'coins'];
        const pl = String(row.v[8] || '').split(',').map(x => x.trim()).filter(x => FAM_PS4.indexOf(x) !== -1);
        shA.appendRow([newCid, 'school', uname, pl.length === FAM_PS4.length ? 'all' : (pl.length ? pl.join(',') : 'viewAtt')]);
        moved = '+ ' + newCid;
      }
      try { delete _memo['famTeachersList']; } catch (eM) {}
      if (moved) auditLog(sess.username, 'تكليف أسرة', moved + ' school − ' + uname + ' (من شاشة المستخدمين)');
    }
    sheet(TAB.users).getRange(row.row, 4).setValue(name || 'كل الفصول');
    auditLog(sess.username, 'تعيين فصل', row.v[1] + ' → ' + (name || 'كل الفصول'));
    return { ok: true };
  }

  if (a === 'setLeader') {
    // أمين/أمينة خدمة appointment: admin only (the owner keeps this control).
    // Scoped to ONE stage + ONE branch (ولاد/بنات): authority over exactly the
    // families of that stage and branch, plus their assignment management.
    if (sess.role !== 'admin') return { ok: false, error: 'no_permission' };
    const row = findUserRow(b.target || b.username);
    if (!row) return { ok: false, error: 'no_user' };
    const roleAr = String(row.v[2]).trim();
    if (roleAr === 'مسؤول' || roleAr === 'ولي أمر') return { ok: false, error: 'bad_role' };
    if (b.on) {
      const st = String(b.stage || ''); const sx = String(b.sex || '');
      if (STAGES.indexOf(st) === -1) return { ok: false, error: 'bad_stage' };
      if (sx !== 'ولاد' && sx !== 'بنات') return { ok: false, error: 'bad_sex' };
      if (!genderKey(row.v[15])) return { ok: false, error: 'staff_sex_required' };
      if (genderKey(row.v[15]) !== genderKey(sx)) return { ok: false, error: 'gender_mismatch' };
      sheet(TAB.users).getRange(row.row, 13).setValue(st);
      sheet(TAB.users).getRange(row.row, 14).setValue(sx);
    } else {
      sheet(TAB.users).getRange(row.row, 13).setValue('');
      sheet(TAB.users).getRange(row.row, 14).setValue('');
    }
    sheet(TAB.users).getRange(row.row, 12).setValue(b.on ? 'نعم' : '');
    auditLog(sess.username, 'تعيين أمين خدمة', row.v[1] + (b.on ? (' → أمين خدمة ' + String(b.stage || '') + ' ' + String(b.sex || '')) : ' → ليس أمين خدمة'));
    return { ok: true };
  }

  if (a === 'addUser') {
    // أمين/أمينة may create an ordinary ostaz/tasoni account for ONE family
    // inside his stage+branch scope: servant role only, target family must be
    // in his fullAccess scope, perms forced to the ordinary defaults.
    // STRICT SCOPE: a scoped أمين/أمينة always creates through the scoped
    // path — a legacy users permission must never widen him beyond his
    // stage+branch (his «لا مينفعش» rule).
    const leaderScopedCreate = sess.role === 'servant' && leaderScoped(sess);
    if (!need(sess, 'users') && !leaderScopedCreate) return { ok: false, error: 'no_permission' };
    // His 2026-11-26 rule: login = the typed English name (auto " 2" suffix on a clash); password 123456, forced change.
    // The server derives it; the client sends no username. The demo seed still passes its own.
    let uname = String(b.username || '').trim();
    if (!DEMO_APPLYING && String(b.role) !== 'parent') {
      const ne0 = nameErr(b.name, b.nameEn); if (ne0) return { ok: false, error: ne0 };
      uname = loginFromEn(b.nameEn);
      if (!uname) return { ok: false, error: 'name_en_missing' };
    }
    if (!uname) return { ok: false, error: 'bad_username' };
    if (findUserRow(uname)) return { ok: false, error: 'username_taken' };
    const temp = DEMO_APPLYING ? String(b.tempPassword || DEFAULT_PASS) : DEFAULT_PASS;
    const newDob = validIsoDob(b.dob);
    if (newDob === null) return { ok: false, error: 'bad_dob' };
    if (String(b.role) !== 'parent') {
      { const ne = nameErr(b.name, b.nameEn); if (ne) return { ok: false, error: ne }; }
      if (!genderKey(b.sex)) return { ok: false, error: 'staff_sex_required' };
      if (b.cls) { const ge = assignError(b.sex, b.cls); if (ge) return { ok: false, error: ge === 'person_sex_required' ? 'staff_sex_required' : ge }; }
    }
    const sexCell = genderKey(b.sex) === 'm' ? 'ذكر' : genderKey(b.sex) === 'f' ? 'أنثى' : '';
    if (leaderScopedCreate) {
      if (String(b.role) === 'parent' || String(b.role) === 'admin') return { ok: false, error: 'no_permission' };
      const tgtC = String(b.cls || '');
      if (!tgtC || !fullAccess(sess, tgtC)) return { ok: false, error: 'no_permission' };
    }
    if (String(b.role) === 'parent') {
      const kidCode = String(b.kid || '').trim();
      if (!kidCode) return { ok: false, error: 'no_kid' };
      if (!table(TAB.kids).data.some(r => String(r[0]) === kidCode)) return { ok: false, error: 'no_kid' };
      // A users-perm ordinary servant creates parent accounts only for kids
      // currently in his own family («أهالي أطفال أسرته»). Admin: any kid.
      if (sess.role !== 'admin' && !kidInMyFamilies(kidCode)) return { ok: false, error: 'no_permission' };
      sheet(TAB.users).appendRow([
        uname, String(b.name), 'ولي أمر', kidCode,
        'متابعة ابنه فقط', 'نشط', 'نعم', sha256(temp), '', sess.username,
        '', '', '', '', '', sexCell, newDob,
      ]);
      ensureStaffIds();
      auditLog(sess.username, 'إضافة ولي أمر', b.name + ' (' + uname + ') لـ ' + kidCode);
      return { ok: true, username: uname, password: DEFAULT_PASS };
    }
    // Creating another admin (or granting permissions you do not hold) is admin-only.
    if (String(b.role) === 'admin' && sess.role !== 'admin') return { ok: false, error: 'no_permission' };
    // Creator picks the new ostaz's permissions (his «لما ادمن او امين خدمه
    // يصيف استاذ يحدد صلاحياته»). An أمين/أمينة grants only family-scope
    // powers; a users-perm creator only powers he holds; admin anything.
    const perms = (Array.isArray(b.perms) && b.perms.length ? b.perms : ['viewAtt', 'recAtt']).filter(p => ALL_PERMS.indexOf(p) !== -1);
    if (leaderScopedCreate && perms.some(p => LEADER_GRANTABLE.indexOf(p) === -1)) return { ok: false, error: 'no_permission' };
    if (!leaderScopedCreate && sess.role !== 'admin' && perms.some(p => sess.perms.indexOf(p) === -1)) return { ok: false, error: 'no_permission' };
    const clsName = b.cls ? (clsNameFromId(b.cls) || 'كل الفصول') : 'كل الفصول';
    sheet(TAB.users).appendRow([
      uname, cleanNm(b.name), String(b.role) === 'admin' ? 'مسؤول' : 'خادم', clsName,
      perms.map(p => PERM_AR[p]).join('، '), 'نشط', 'نعم', sha256(temp), perms.join(','), sess.username,
      '', '', '', '', '', sexCell, newDob,
    ].concat([DEMO_APPLYING && b.demoMark ? DEMO_MARK_VAL : '', cleanNm(b.nameEn)]));
    // A servant's visible family comes ONLY from an assignment row (تكليف الأسر).
    // Picking the family in the add form must create that row, otherwise the new
    // servant logs in and sees no family, no kids, no attendance.
    if (String(b.role) !== 'admin' && b.cls && clsNameFromId(b.cls)) {
      const FAM_PS2 = ['viewAtt', 'recAtt', 'guardian', 'notes', 'coins'];
      const fl = perms.filter(p => FAM_PS2.indexOf(p) !== -1);
      const rowPerms = fl.length === FAM_PS2.length ? 'all' : (fl.length ? fl.join(',') : 'viewAtt');
      ensureTab('تكليف الأسر', ['الأسرة', 'النوع', 'الاستاذ', 'الصلاحيات']).appendRow([String(b.cls), 'school', uname, rowPerms]);
      try { delete _memo['famTeachersList']; } catch (eM) {}
      auditLog(sess.username, 'تكليف أسرة', String(b.cls) + ' school → ' + uname + ' (عند الإنشاء)');
    }
    ensureStaffIds();
    auditLog(sess.username, 'إضافة مستخدم', b.name + ' (' + uname + ')');
    return { ok: true, username: uname, password: DEFAULT_PASS };
  }

  if (a === 'kidEvalSet') {
    // Ostaz evaluates a child of his own family (or أمين within his
    // stage+branch) for one meeting day: 3-level scale + optional note.
    if (sess.role !== 'admin' && sess.role !== 'servant') return { ok: false, error: 'no_permission' };
    const kt0 = table(TAB.kids);
    const kRow = kt0.data.find(r => String(r[0]) === String(b.code));
    if (!kRow) return { ok: false, error: 'no_kid' };
    const kcE = clsIdFromName(kRow[2]) || String(kRow[2]);
    const kindE = String(b.kind || 'school');
    if (!fullAccess(sess, kcE) && famAllows(sess, kcE, kindE, 'recAtt') !== true) return { ok: false, error: 'no_permission' };
    const lv = String(b.level || '');
    if (['يحتاج تشجيع', 'كويس', 'ممتاز'].indexOf(lv) === -1) return { ok: false, error: 'bad_level' };
    const dE = String(b.date || '').slice(0, 10) || Utilities.formatDate(new Date(), 'Africa/Cairo', 'yyyy-MM-dd');
    const shE = ensureTab('تقييم الأطفال', ['التاريخ', 'الطفل', 'النوع', 'التقييم', 'ملاحظة', 'بواسطة']);
    const tE = table('تقييم الأطفال');
    for (let i = 0; i < tE.data.length; i++) {
      if (isoDate(tE.data[i][0]) === dE && String(tE.data[i][1]) === String(b.code) && String(tE.data[i][2] || 'school') === kindE) {
        shE.getRange(i + 2, 4).setValue(lv);
        shE.getRange(i + 2, 5).setValue(String(b.note || ''));
        shE.getRange(i + 2, 6).setValue(sess.username);
        auditLog(sess.username, 'تقييم طفل', String(b.code) + ' ' + dE + ' ' + kindE + ' → ' + lv);
        return { ok: true };
      }
    }
    shE.appendRow([dE, String(b.code), kindE, lv, String(b.note || ''), sess.username]);
    auditLog(sess.username, 'تقييم طفل', String(b.code) + ' ' + dE + ' ' + kindE + ' → ' + lv);
    return { ok: true };
  }

  if (a === 'addPoints') {
    if (sess.role !== 'admin' && !(sess.role === 'servant' && sess.leader) && !need(sess, 'recAtt')) return { ok: false, error: 'no_permission' };
    const kt = table(TAB.kids);
    for (let i = 0; i < kt.data.length; i++) {
      if (String(kt.data[i][0]) === String(b.code)) {
        if (!fullAccess(sess, clsIdFromName(kt.data[i][2]) || String(kt.data[i][2]))) {
          const kc0 = clsIdFromName(kt.data[i][2]) || String(kt.data[i][2]);
          if (famAllows(sess, kc0, null, 'recAtt') !== true) return { ok: false, error: 'no_permission' };
        }
        const nv = (Number(kt.data[i][6]) || 0) + Number(b.delta || 0);
        sheet(TAB.kids).getRange(i + 2, 7).setValue(nv);
        auditLog(sess.username, 'نقاط مكافآت', 'إضافة ' + b.delta + ' نقطة لـ ' + kt.data[i][1]);
        return { ok: true, points: nv };
      }
    }
    return { ok: false, error: 'no_kid' };
  }

  if (a === 'addHymn') {
    if (!need(sess, 'users')) return { ok: false, error: 'no_permission' };
    const nm = String(b.name || '').trim();
    if (!nm) return { ok: false, error: 'no_name' };
    const sh = ensureTab('الألحان', ['id', 'اللحن', 'نشط']);
    const t = table('الألحان');
    let mx = 0;
    t.data.forEach(r => { const m = /^h(\d+)$/.exec(String(r[0])); if (m) mx = Math.max(mx, Number(m[1])); });
    const id = 'h' + (mx + 1);
    sh.appendRow([id, nm, 'نعم']);
    auditLog(sess.username, 'إضافة لحن', nm);
    return { ok: true, id: id };
  }

  if (a === 'deleteHymn') {
    if (!need(sess, 'users')) return { ok: false, error: 'no_permission' };
    const sh = ensureTab('الألحان', ['id', 'اللحن', 'نشط']);
    const t = table('الألحان');
    for (let i = 0; i < t.data.length; i++) {
      if (String(t.data[i][0]) === String(b.id)) {
        auditLog(sess.username, 'حذف لحن', String(t.data[i][1]));
        sh.deleteRow(i + 2);
        return { ok: true };
      }
    }
    return { ok: false, error: 'no_hymn' };
  }

  if (a === 'setHymnDone') {
    const code = String(b.code || '');
    // Hymn recitations are scoped like attendance: admin, the servant of the
    // kid's family, or the hymns teacher assigned to that kid's group.
    if (sess.role !== 'admin') {
      const kt0 = table(TAB.kids);
      let kidCls = '';
      kt0.data.forEach(r => { if (String(r[0]) === code) kidCls = clsIdFromName(r[2]) || String(r[2]); });
      if (!fullAccess(sess, kidCls) && famAllows(sess, kidCls, 'hymn', 'recAtt') !== true) return { ok: false, error: 'no_permission' };
    }
    const hymn = String(b.hymn || '');
    if (!code || !hymn) return { ok: false, error: 'missing' };
    const sh = ensureTab('متابعة الألحان', ['الطفل', 'اللحن', 'التاريخ', 'بواسطة']);
    const t = table('متابعة الألحان');
    const rows = [];
    for (let i = 0; i < t.data.length; i++) {
      if (String(t.data[i][0]) === code && String(t.data[i][1]) === hymn) rows.push(i + 2);
    }
    if (b.done) {
      if (!rows.length) {
        sh.appendRow([code, hymn, Utilities.formatDate(new Date(), 'Africa/Cairo', 'yyyy-MM-dd'), sess.name]);
        auditLog(sess.username, 'تسميع لحن', hymn + ' لـ ' + code);
      }
    } else {
      for (let i = rows.length - 1; i >= 0; i--) sh.deleteRow(rows[i]);
      if (rows.length) auditLog(sess.username, 'إلغاء تسميع لحن', hymn + ' لـ ' + code);
    }
    return { ok: true };
  }

  if (a === 'setCompName') {
    if (!need(sess, 'users')) return { ok: false, error: 'no_permission' };
    const sh = ensureTab('المسابقة', ['المفتاح', 'القيمة']);
    const t = table('المسابقة');
    for (let i = 0; i < t.data.length; i++) {
      if (String(t.data[i][0]) === 'الاسم') { sh.getRange(i + 2, 2).setValue(String(b.name || '')); auditLog(sess.username, 'تغيير اسم المسابقة', String(b.name || '')); return { ok: true }; }
    }
    sh.appendRow(['الاسم', String(b.name || '')]);
    auditLog(sess.username, 'تغيير اسم المسابقة', String(b.name || ''));
    return { ok: true };
  }

  if (a === 'resetPassword') {
    // Forgotten password: an admin (or the account's creator, with the users
    // permission) resets to a fresh temporary password shown ONCE here. The
    // old password is invalidated and never revealed; the holder must change
    // it at next login. Current/changed passwords are never readable.
    if (!need(sess, 'users')) return { ok: false, error: 'no_permission' };
    const row = findUserRow(b.target || b.username);
    if (!row) return { ok: false, error: 'no_user' };
    if (String(row.v[2]).trim() === 'مسؤول' && sess.role !== 'admin') return { ok: false, error: 'no_permission' };
    if (!canManageUser(row)) return { ok: false, error: 'no_permission' };
    const temp = (Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '')).slice(0, 16);
    sheet(TAB.users).getRange(row.row, 8).setValue(sha256(temp));
    sheet(TAB.users).getRange(row.row, 7).setValue('نعم');
    sheet(TAB.users).getRange(row.row, 11).setValue(new Date(Date.now() + 7 * 86400000).toISOString());
    // Invalidate live sessions of that user so the old password's sessions die too.
    try {
      const props = PropertiesService.getScriptProperties();
      props.getKeys().forEach(k => {
        if (k.indexOf('sess_') !== 0) return;
        try { const rec = JSON.parse(props.getProperty(k) || ''); if (rec && rec.sess && rec.sess.username === String(row.v[0])) props.deleteProperty(k); } catch (e) {}
      });
    } catch (e) {}
    auditLog(sess.username, 'إعادة تعيين باسورد', String(row.v[1]) + ' (' + String(row.v[0]) + ')');
    return { ok: true, tempPassword: temp };
  }
  if (a === 'setHymnAtt') {
    // Hymns-class session attendance (Coptic hymns class at church). Session
    // identity is child + date + group, so a kid in two hymns groups the same
    // day gets two independent records. Scoped to admin or the assigned group
    // teacher holding recAtt.
    const code = String(b.code || '');
    const date = String(b.date || Utilities.formatDate(new Date(), 'Africa/Cairo', 'yyyy-MM-dd'));
    const markable = code ? canMarkHymnAtt(sess, code) : [];
    if (!code || !markable.length) return { ok: false, error: 'no_perm' };
    let grp = String(b.group || '');
    if (!grp) {
      if (markable.length > 1) return { ok: false, error: 'ambiguous_group', groups: markable };
      grp = markable[0];
    }
    if (markable.indexOf(grp) < 0) return { ok: false, error: 'no_perm' };
    const sh = ensureTab('حضور الألحان', ['الطفل', 'التاريخ', 'المجموعة', 'الدرس', 'الحالة', 'بواسطة', 'المسؤول']);
    const t = table('حضور الألحان');
    const rows = [];
    for (let i = 0; i < t.data.length; i++) if (String(t.data[i][0]) === code && isoDate(t.data[i][1]) === date && String(t.data[i][2]) === grp) rows.push(i + 2);
    const lesson = String(b.lesson || '');
    if (b.clear === true) {
      rows.reverse().forEach(rn => sh.deleteRow(rn));
      if (rows.length) auditLog(sess.username, 'إلغاء تسجيل ألحان', code + ' ' + date + ' ' + grp);
      return { ok: true };
    }
    const status = b.present === false ? 'غائب' : 'حاضر';
    // responsible = assigned group teacher at write time (may differ from
    // the recorder, e.g. an admin marking for an absent teacher)
    let resp = '';
    hymnGroupsList().forEach(g => { if (g.cls === grp) resp = g.teacher; });
    if (rows.length) {
      sh.getRange(rows[0], 4).setValue(lesson);
      sh.getRange(rows[0], 5).setValue(status);
      sh.getRange(rows[0], 6).setValue(sess.name);
      sh.getRange(rows[0], 7).setValue(resp);
    } else {
      sh.appendRow([code, date, grp, lesson, status, sess.name, resp]);
    }
    auditLog(sess.username, 'تحضير ألحان ' + status, code + ' ' + date + ' ' + grp + (lesson ? ' ' + lesson : ''));
    return { ok: true };
  }
  if (a === 'setDayLesson') {
    // The lesson taught that day: kind مدارس scoped to the servant's own
    // class, kind ألحان scoped to the group's assigned teacher. Admin: any.
    const d = String(b.date || '');
    const kind = String(b.kind || 'مدارس');
    const ref = String(b.ref || (sess.cls || ''));
    const lesson = String(b.lesson || '');
    if (!d || !ref || !lesson) return { ok: false, error: 'missing' };
    let allowed = fullAccess(sess, ref);
    if (!allowed && kind === 'مدارس') allowed = famAllows(sess, ref, 'school', 'recAtt') === true;
    if (!allowed && kind === 'ألحان') allowed = famAllows(sess, ref, 'hymn', 'recAtt') === true;
    if (!allowed) return { ok: false, error: 'no_perm' };
    const sh = ensureTab('دروس اليوم', ['التاريخ', 'المرجع', 'النوع', 'الدرس', 'بواسطة']);
    const t = table('دروس اليوم');
    for (let i = 0; i < t.data.length; i++) {
      if (isoDate(t.data[i][0]) === d && String(t.data[i][1]) === ref && String(t.data[i][2]) === kind) {
        sh.getRange(i + 2, 4).setValue(lesson);
        auditLog(sess.username, 'تعديل درس اليوم', d + ' ' + ref + ': ' + lesson);
        return { ok: true };
      }
    }
    sh.appendRow([d, ref, kind, lesson, sess.name]);
    auditLog(sess.username, 'درس اليوم', d + ' ' + ref + ': ' + lesson);
    return { ok: true };
  }
  if (a === 'addDayNote') {
    // What happened today in this family's Sunday school / hymns meeting,
    // written by its ostaz. kind: school|hymn|'' (general). vis: whether
    // parents may see it — the writer (or admin) decides, per the owner.
    const d = String(b.date || '');
    const cls = String(b.cls || (sess.cls || ''));
    const txt = String(b.txt || '').trim();
    const kind = ['school', 'hymn'].indexOf(String(b.kind || '')) !== -1 ? String(b.kind) : '';
    const vis = b.vis ? 'نعم' : '';
    if (!d || !cls || !txt) return { ok: false, error: 'missing' };
    if (!fullAccess(sess, cls)) {
      const fa = famAllows(sess, cls, kind || null, 'notes');
      if (fa !== true) return { ok: false, error: 'no_perm' };
    }
    ensureTab('ملاحظات اليوم', ['التاريخ', 'الأسرة', 'النص', 'بواسطة', 'النوع', 'للأهل', 'الوقت'])
      .appendRow([d, cls, txt, sess.name, kind, vis, Utilities.formatDate(new Date(), 'Africa/Cairo', 'yyyy-MM-dd HH:mm')]);
    auditLog(sess.username, 'ملاحظة يوم', d + ' ' + cls + (kind ? ' ' + kind : '') + (vis ? ' (للأهل)' : ''));
    return { ok: true };
  }
  if (a === 'dayNoteVis') {
    // Flip the parents-can-see flag on an existing day note. Admin always;
    // an ostaz when his assignment for that family carries notes, or he holds
    // the global notes perm for his own class.
    const row = Number(b.row || 0);
    const t = table(ensureTab('ملاحظات اليوم', ['التاريخ', 'الأسرة', 'النص', 'بواسطة', 'النوع', 'للأهل', 'الوقت']).getName());
    const rec = t.data[row - 2];
    if (!row || !rec || !rec[0]) return { ok: false, error: 'no_note' };
    const cls = String(rec[1] || ''); const kind = String(rec[4] || '');
    if (!fullAccess(sess, cls)) {
      const fa = famAllows(sess, cls, kind || null, 'notes');
      if (fa !== true) return { ok: false, error: 'no_perm' };
    }
    sheet('ملاحظات اليوم').getRange(row, 6).setValue(b.on ? 'نعم' : '');
    auditLog(sess.username, 'ظهور ملاحظة للأهل', String(rec[0]) + ' ' + cls + (b.on ? ' → يشوفها الأهل' : ' → مخفية عن الأهل'));
    return { ok: true };
  }
  if (a === 'kidCommentAdd') {
    // A dated comment on one child so his parents know what happened that day.
    const d = String(b.date || '');
    const code = String(b.code || '');
    const txt = String(b.txt || '').trim();
    const kind = ['school', 'hymn'].indexOf(String(b.kind || '')) !== -1 ? String(b.kind) : '';
    if (!d || !code || !txt) return { ok: false, error: 'missing' };
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return { ok: false, error: 'bad_date' };
    const kt = table(TAB.kids);
    let kr = null;
    kt.data.forEach(r => { if (String(r[0]) === code) kr = r; });
    if (!kr) return { ok: false, error: 'no_kid' };
    const kc = clsIdFromName(kr[2]) || String(kr[2]);
    if (!fullAccess(sess, kc)) {
      const fa = famAllows(sess, kc, kind || null, 'notes');
      if (fa !== true) return { ok: false, error: 'no_perm' };
    }
    ensureTab('تعليقات الأطفال', ['التاريخ', 'الطفل', 'الاسم', 'الأسرة', 'النوع', 'التعليق', 'بواسطة', 'الوقت'])
      .appendRow([d, code, String(kr[1]), kc, kind, txt, sess.name, Utilities.formatDate(new Date(), 'Africa/Cairo', 'yyyy-MM-dd HH:mm')]);
    auditLog(sess.username, 'تعليق على طفل', d + ' ' + kr[1]);
    return { ok: true };
  }
  if (a === 'dayLog') {
    // Date-driven day record: lessons, responsible people, present/absent
    // and notes — scoped to the servant's own class (plus taught hymns
    // groups); admins see everything. Never exposed to parent accounts.
    const d = String(b.date || '');
    if (!d) return { ok: false, error: 'no_date' };
    if (sess.role === 'parent') return { ok: false, error: 'no_perm' };
    if (sess.role !== 'admin' && !sess.leader && !famAssignHas(sess)) return { ok: false, error: 'no_perm' };
    const kt = table(TAB.kids);
    const nameOf = {}; const clsOf = {};
    kt.data.forEach(r => { if (r[0]) { nameOf[String(r[0])] = String(r[1]); clsOf[String(r[0])] = clsIdFromName(r[2]) || String(r[2]); } });
    // An ostaz's day log covers every family assigned to him — except one
    // whose assignment withholds viewAtt; أمين/أمينة covers his stage+branch.
    let myClsSet = null;
    if (sess.role !== 'admin') {
      myClsSet = {};
      if (sess.leader) classesList().forEach(c => { if (c.stage && c.sex && leaderCovers(sess, c.id)) myClsSet[c.id] = true; });
      famTeachersList().forEach(x => { if (x.teacher === sess.username) myClsSet[x.cls] = true; });
      Object.keys(myClsSet).forEach(c => { if (fullAccess(sess, c)) return; if (famAllows(sess, c, null, 'viewAtt') !== true) delete myClsSet[c]; });
    }
    const myCls = sess.role === 'admin' ? null : sess.cls;
    const attT = table(TAB.att);
    const att = [];
    attT.data.forEach(r => {
      if (String(r[0]) !== d) return;
      const c = String(r[1]); const kc = clsOf[c] || String(r[3]);
      if (myClsSet && !myClsSet[kc]) return;
      att.push({ code: c, name: nameOf[c] || String(r[2]), cls: kc, status: String(r[4]), by: String(r[5] || '') });
    });
    const hymnAtt = [];
    table(ensureTab('حضور الألحان', ['الطفل', 'التاريخ', 'المجموعة', 'الدرس', 'الحالة', 'بواسطة', 'المسؤول']).getName()).data.forEach(r => {
      if (isoDate(r[1]) !== d) return;
      const c = String(r[0]); const kc = clsOf[c] || '';
      const grp = String(r[2] || '');
      if (myClsSet && !myClsSet[kc]) return;
      hymnAtt.push({ code: c, name: nameOf[c] || c, cls: kc, group: grp, lesson: String(r[3] || ''), status: String(r[4] || 'حاضر'), by: String(r[5] || ''), resp: String(r[6] || '') });
    });
    const lessons = dayLessonsList().filter(l => l.d === d && (!myClsSet || myClsSet[l.ref]));
    const notes = dayNotesList().filter(n => n.d === d && (!myClsSet || myClsSet[n.cls]));
    const comments = kidCommentsList().filter(x => x.d === d && (!myClsSet || myClsSet[x.cls]));
    return { ok: true, date: d, lessons: lessons, att: att, hymnAtt: hymnAtt, notes: notes, comments: comments };
  }
  if (a === 'kidDay') {
    // Parent own-child day detail for ANY historical date: attendance status
    // ('none' when nothing was logged — never implied absence), Sunday-school
    // lesson for the kid's class, hymns attendance/lesson for that kid, coins
    // earned that day, and the day's teacher evaluations. Class day-notes
    // stay excluded (servant/admin only).
    if (sess.role !== 'parent') return { ok: false, error: 'no_perm' };
    const d = String(b.date || '');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return { ok: false, error: 'bad_date' };
    const kt2 = table(TAB.kids);
    let kr = null;
    kt2.data.forEach(r => { if (String(r[0]) === sess.kid) kr = r; });
    if (!kr) return { ok: false, error: 'no_kid' };
    const code = String(kr[0]);
    const kidCls = clsIdFromName(kr[2]) || String(kr[2]);
    const nameOfUd = {};
    table(TAB.users).data.forEach(r => { if (r[0]) nameOfUd[String(r[0])] = String(r[1]); });
    let status = 'none';
    let by = '';
    const statuses = {};
    table(TAB.att).data.forEach(r => { if (isoDate(r[0]) === d && String(r[1]) === code) { const kd2 = attKindOf(r); statuses[kd2] = { status: String(r[4]) === 'حاضر' ? 'p' : 'a', by: String(r[5] || '') }; if (kd2 === 'school') { status = statuses[kd2].status; by = statuses[kd2].by; } } });
    const kidGroups = hymnGroupsOf(code).map(g => g.cls);
    const hymns = [];
    table(ensureTab('حضور الألحان', ['الطفل', 'التاريخ', 'المجموعة', 'الدرس', 'الحالة', 'بواسطة', 'المسؤول']).getName()).data.forEach(r => {
      if (String(r[0]) === code && isoDate(r[1]) === d) { const g = String(r[2] || ''); const rp = String(r[6] || ''); hymns.push({ group: clsNameFromId(g) || g, lesson: String(r[3] || ''), status: String(r[4] || 'حاضر'), resp: nameOfUd[rp] || rp }); }
    });
    const lessons = dayLessonsList().filter(l => l.d === d && ((l.kind === 'مدارس' && l.ref === kidCls) || (l.kind === 'ألحان' && kidGroups.indexOf(l.ref) >= 0)));
    const coins = [];
    if (sheet('الكوينز')) table('الكوينز').data.forEach(r => { if (String(r[2]) === code && isoDate(r[0]).slice(0, 10) === d) coins.push({ pts: Number(r[4]) || 0, reason: String(r[5] || '') }); });
    // What the parents are meant to know about that day: comments on their
    // own child (always visible to them — that is their purpose) plus the
    // family's day notes the writer marked «للأهل».
    const comments = kidCommentsList().filter(x => x.d === d && x.code === code).map(x => ({ kind: x.kind, txt: x.txt, by: x.by }));
    const dayNotes = dayNotesList().filter(n => n.d === d && n.cls === kidCls && n.vis).map(n => ({ kind: n.kind, txt: n.txt, by: n.by }));
    // Teacher evaluations of this child on this day (level + parent-visible
    // note) - part of the day's recorded updates the parent can see.
    const evals = kidEvalsList().filter(x => x.d === d && x.code === code).map(x => ({ kind: x.kind, level: x.level, note: x.note, by: nameOfUd[x.by] || x.by }));
    return { ok: true, date: d, status: status, by: by, statuses: statuses, hymns: hymns, lessons: lessons, coins: coins, comments: comments, dayNotes: dayNotes, evals: evals };
  }

  if (a === 'setHymnGroup') {
    if (!need(sess, 'users')) return { ok: false, error: 'no_permission' };
    const clsId = String(b.cls || '');
    if (!clsId) return { ok: false, error: 'no_class' };
    const sh = ensureTab('مجموعات الألحان', ['الأسرة', 'الخادم', 'الأطفال']);
    const t = table('مجموعات الألحان');
    const kidsCsv = (b.kids || []).join(', ');
    for (let i = 0; i < t.data.length; i++) {
      if (String(t.data[i][0]) === clsId) {
        sh.getRange(i + 2, 2).setValue(String(b.teacher || ''));
        sh.getRange(i + 2, 3).setValue(kidsCsv);
        auditLog(sess.username, 'تعيين مجموعة ألحان', clsId + ' → ' + String(b.teacher || '') + ' (' + (b.kids || []).length + ' طفل)');
        return { ok: true };
      }
    }
    sh.appendRow([clsId, String(b.teacher || ''), kidsCsv]);
    auditLog(sess.username, 'تعيين مجموعة ألحان', clsId + ' → ' + String(b.teacher || '') + ' (' + (b.kids || []).length + ' طفل)');
    return { ok: true };
  }

  if (a === 'compAdd') {
    if (sess.role !== 'admin' && sess.role !== 'servant') return { ok: false, error: 'no_permission' };
    compsList(); // seeds 'main' on an empty tab
    const sh = sheet('المسابقات');
    const id = 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    const cType = String(b.type) === 'family' ? 'family' : 'individual';
    sh.appendRow([id, String(b.name || 'مسابقة جديدة'), String(b.owner || ''), '', cType, b.timer ? 'نعم' : '']);
    auditLog(sess.username, 'إضافة مسابقة', String(b.name || ''));
    return { ok: true, id: id };
  }

  if (a === 'compEdit') {
    if (sess.role !== 'admin' && sess.role !== 'servant') return { ok: false, error: 'no_permission' };
    const t = table('المسابقات');
    for (let i = 0; i < t.data.length; i++) {
      if (String(t.data[i][0]) === String(b.id)) {
        const sh = sheet('المسابقات');
        if (b.name !== undefined) sh.getRange(i + 2, 2).setValue(String(b.name));
        if (b.owner !== undefined) sh.getRange(i + 2, 3).setValue(String(b.owner));
        if (b.type !== undefined) sh.getRange(i + 2, 5).setValue(String(b.type) === 'family' ? 'family' : 'individual');
        if (b.timer !== undefined) sh.getRange(i + 2, 6).setValue(b.timer ? 'نعم' : '');
        auditLog(sess.username, 'تعديل مسابقة', String(b.name || t.data[i][1]));
        return { ok: true };
      }
    }
    return { ok: false, error: 'no_comp' };
  }

  if (a === 'compDelete') {
    if (sess.role !== 'admin' && sess.role !== 'servant') return { ok: false, error: 'no_permission' };
    if (String(b.id) === 'main') return { ok: false, error: 'main_comp_locked' };
    const t = table('المسابقات');
    for (let i = 0; i < t.data.length; i++) {
      if (String(t.data[i][0]) === String(b.id)) {
        auditLog(sess.username, 'حذف مسابقة', String(t.data[i][1]));
        sheet('المسابقات').deleteRow(i + 2);
        const pt = sheet('نقاط المسابقات');
        if (pt) { const pv = pt.getDataRange().getValues(); for (let j = pv.length - 1; j >= 1; j--) if (String(pv[j][0]) === String(b.id)) pt.deleteRow(j + 1); }
        return { ok: true };
      }
    }
    return { ok: false, error: 'no_comp' };
  }

  if (a === 'compAccessSet') {
    // Competition-visibility grants, his Nov 27 follow-up: the admin manages
    // them for any ostaz and any family; an أمين خدمة only for families
    // inside his stage+branch (never any family on the site). The grant is
    // visibility-only — it widens what the ostaz SEES in the competition,
    // never what he can do there.
    const canAllA = sess.role === 'admin';
    const canLeadA = sess.role === 'servant' && leaderScoped(sess);
    if (!canAllA && !canLeadA) return { ok: false, error: 'no_permission' };
    const teacherA = String(b.teacher || '');
    const clsA = String(b.cls || '');
    if (!clsNameFromId(clsA)) return { ok: false, error: 'no_class' };
    if (canLeadA && !leaderCovers(sess, clsA)) return { ok: false, error: 'no_permission' };
    const urowA = table(TAB.users).data.filter(r => String(r[0]) === teacherA)[0];
    if (!urowA || String(urowA[2]).trim() !== 'خادم') return { ok: false, error: 'no_user' };
    const shA = ensureTab('صلاحيات المسابقة', ['الاستاذ', 'الأسرة']);
    const tA = table(shA.getName());
    const grantA = b.grant !== false && !b.remove;
    if (grantA) {
      if (!tA.data.some(r => String(r[0]) === teacherA && String(r[1]) === clsA)) shA.appendRow([teacherA, clsA]);
    } else {
      for (let iA = tA.data.length - 1; iA >= 0; iA--) if (String(tA.data[iA][0]) === teacherA && String(tA.data[iA][1]) === clsA) shA.deleteRow(iA + 2);
    }
    try { delete _memo['compAccessList']; } catch (eM) {}
    auditLog(sess.username, grantA ? 'صلاحية مسابقة' : 'إلغاء صلاحية مسابقة', teacherA + ' / ' + String(clsNameFromId(clsA)));
    return { ok: true };
  }

  if (a === 'compSubscribe' || a === 'compUnsubscribe') {
    if (sess.role !== 'admin' && sess.role !== 'servant') return { ok: false, error: 'no_permission' };
    const t = table('المسابقات');
    for (let i = 0; i < t.data.length; i++) {
      if (String(t.data[i][0]) === String(b.id)) {
        // His Nov 27 rule: the admin subscribes any family/kid; an أمين خدمة
        // only what sits inside his stage+branch; an ordinary ostaz only a
        // family assigned to him. kidScopeOk already encodes both scopes —
        // for a family contest the code IS the family, for an individual
        // contest resolve the kid's family first.
        if (sess.role !== 'admin') {
          const ctype = String(t.data[i][4] || '') === 'family' ? 'family' : 'individual';
          let famId = String(b.code || '');
          if (ctype !== 'family') {
            famId = '';
            table(TAB.kids).data.forEach(r => { if (String(r[0]) === String(b.code)) famId = clsIdFromName(r[2]) || String(r[2]); });
          }
          if (!famId || !kidScopeOk(sess, famId)) return { ok: false, error: 'no_permission' };
        }
        const subs = String(t.data[i][3] || '').split(',').map(x => x.trim()).filter(Boolean);
        const ix = subs.indexOf(String(b.code));
        // The main contest with NO participants means "everyone" (auto). A non-admin
        // (أمين or ostaz adding his own family) must never flip that for the whole
        // service: not by subscribing the first participant, not by removing the last.
        if (sess.role !== 'admin' && String(b.id) === 'main') {
          if (a === 'compSubscribe' && !subs.length) return { ok: false, error: 'auto_all' };
          if (a === 'compUnsubscribe' && ix >= 0 && subs.length === 1) return { ok: false, error: 'auto_all' };
        }
        if (a === 'compSubscribe' && ix < 0) subs.push(String(b.code));
        if (a === 'compUnsubscribe' && ix >= 0) subs.splice(ix, 1);
        sheet('المسابقات').getRange(i + 2, 4).setValue(subs.join(', '));
        auditLog(sess.username, a === 'compSubscribe' ? 'اشتراك في مسابقة' : 'إلغاء اشتراك', String(t.data[i][1]) + ' / ' + String(b.code));
        return { ok: true };
      }
    }
    return { ok: false, error: 'no_comp' };
  }

  if (a === 'exportReport') {
    // Attendance export source: export-permission holders only, servants
    // scoped to their own class (admins get everything). Parents never.
    if (!need(sess, 'export') && sess.role !== 'admin') return { ok: false, error: 'no_permission' };
    // Scope: admin and أمين خدمة get everything; an ostaz gets his bound
    // class plus his assigned families, minus any family he is shut out of.
    const scopedCls = {};
    if (sess.role === 'admin') { classesList().forEach(c => { scopedCls[c.id] = true; }); }
    else {
      if (sess.leader) classesList().forEach(c => { if (c.stage && c.sex && leaderCovers(sess, c.id)) scopedCls[c.id] = true; });
      if (!leaderScoped(sess)) famTeachersList().forEach(x => { if (x.teacher === sess.username) scopedCls[x.cls] = true; });
    }
    const kt = table(TAB.kids);
    const kids = [];
    kt.data.forEach(r => {
      if (!r[0]) return;
      const kc = clsIdFromName(r[2]) || String(r[2]);
      if (!scopedCls[kc]) return;
      kids.push({ code: String(r[0]), name: String(r[1]), cls: kc });
    });
    const inScope = {};
    kids.forEach(k => { inScope[k.code] = true; });
    const att = [];
    table(TAB.att).data.forEach(r => {
      if (!r[0] || !inScope[String(r[1])]) return;
      att.push({ d: isoDate(r[0]), code: String(r[1]), status: String(r[4]), kind: attKindOf(r) });
    });
    auditLog(sess.username, 'تصدير تقرير', kids.length + ' طفل، ' + att.length + ' سجل');
    return { ok: true, kids: kids, att: att };
  }

  if (a === 'famTeacherSet') {
    // A family can have SEVERAL ostaz per meeting type (school/hymns), each
    // with his own powers the admin or an أمين خدمة defines: 'all' or a
    // selected subset. Rows are keyed by (family, type, ostaz): setting an
    // existing triple updates that ostaz's powers; remove:true deletes just
    // him; an empty teacher clears the whole (family, type) slot.
    if (sess.role !== 'admin' && !sess.leader) return { ok: false, error: 'no_permission' };
    const cls = String(b.cls || ''); const kind = String(b.kind || 'school'); const teacher = String(b.teacher || '');
    if (!cls || (kind !== 'school' && kind !== 'hymn')) return { ok: false, error: 'bad_request' };
    // أمين/أمينة manages assignments inside his stage + branch only.
    if (sess.role !== 'admin' && !fullAccess(sess, cls)) return { ok: false, error: 'no_permission' };
    // The strict-scope rule also binds WHO may be assigned: an أمين/أمينة
    // appointed to a stage+branch can never be placed as ordinary ostaz on a
    // family outside it, not even by the admin.
    if (teacher && b.remove !== true) {
      const tuG = table(TAB.users).data.filter(r => String(r[0]) === teacher)[0];
      if (tuG) { const ge = assignError(tuG[15], cls); if (ge) return { ok: false, error: ge === 'person_sex_required' ? 'staff_sex_required' : ge }; }
    }
    if (teacher) {
      const tu0 = table(TAB.users).data.filter(r => String(r[0]) === teacher)[0];
      if (tu0 && String(tu0[11] || '') === 'نعم' && String(tu0[12] || '') && String(tu0[13] || '') && !(clsStage(cls) === String(tu0[12]) && clsSex(cls) === String(tu0[13]))) return { ok: false, error: 'leader_scope' };
    }
    const sh = ensureTab('تكليف الأسر', ['الأسرة', 'النوع', 'الاستاذ', 'الصلاحيات']);
    const t = table('تكليف الأسر');
    const matchRow = (i) => String(t.data[i][0]) === cls && String(t.data[i][1] || 'school') === kind;
    if (teacher && b.remove === true) {
      for (let i = t.data.length - 1; i >= 0; i--) {
        if (matchRow(i) && String(t.data[i][2]) === teacher) { sh.deleteRow(i + 2); }
      }
      auditLog(sess.username, 'إزالة تكليف', cls + ' ' + kind + ' − ' + teacher);
      return { ok: true };
    }
    if (!teacher) {
      for (let i = t.data.length - 1; i >= 0; i--) { if (matchRow(i)) sh.deleteRow(i + 2); }
      auditLog(sess.username, 'تكليف أسرة', cls + ' ' + kind + ' → بدون');
      return { ok: true };
    }
    let perms = 'all';
    // Family-scoped powers only (contests belong to the rank, not to a
    // family grant). Callers are already limited to admin and أمين خدمة, so
    // no delegation ceiling is needed here.
    const FAM_PS = ['viewAtt', 'recAtt', 'guardian', 'notes', 'coins'];
    if (b.perms !== undefined && b.perms !== 'all') {
      const list = (Array.isArray(b.perms) ? b.perms : String(b.perms).split(',')).map(s => String(s).trim()).filter(p => FAM_PS.indexOf(p) !== -1);
      if (!list.length) return { ok: false, error: 'bad_perms' };
      perms = list.join(',');
    }
    // His Nov 27 rule: an ordinary ostaz may hold SEVERAL families when the
    // admin or his أمين خدمة adds them — the old one-family-per-ostaz limit
    // is gone. The caller is always an admin or أمين here (gated above), and
    // an أمين stays inside his stage+branch (fullAccess check above).
    const trow = findUserRow(teacher);
    if (!trow) return { ok: false, error: 'no_user' };
    const permAr = perms === 'all' ? 'الكل' : perms.split(',').map(p => PERM_AR[p]).join('، ');
    for (let i = 0; i < t.data.length; i++) {
      if (matchRow(i) && String(t.data[i][2]) === teacher) {
        sh.getRange(i + 2, 4).setValue(perms);
        auditLog(sess.username, 'تكليف أسرة', cls + ' ' + kind + ' → ' + teacher + ' (' + permAr + ')');
        return { ok: true };
      }
    }
    sh.appendRow([cls, kind, teacher, perms]);
    auditLog(sess.username, 'تكليف أسرة', cls + ' ' + kind + ' → ' + teacher + ' (' + permAr + ')');
    return { ok: true };
  }

  if (a === 'famTeacherMove') {
    // One-tap move of an ostaz's assignment from one family to another, keeping his
    // powers. Admin: any two families. أمين/أمينة: both families inside his stage+branch.
    if (sess.role !== 'admin' && !sess.leader) return { ok: false, error: 'no_permission' };
    const from = String(b.from || ''); const to = String(b.to || ''); const kind = String(b.kind || 'school'); const teacher = String(b.teacher || '');
    if (!from || !to || !teacher || from === to || (kind !== 'school' && kind !== 'hymn')) return { ok: false, error: 'bad_request' };
    if (sess.role !== 'admin' && (!fullAccess(sess, from) || !fullAccess(sess, to))) return { ok: false, error: 'no_permission' };
    const tuM = findUserRow(teacher);
    if (!tuM) return { ok: false, error: 'no_user' };
    const geM = assignError(tuM.v[15], to);
    if (geM) return { ok: false, error: geM === 'person_sex_required' ? 'staff_sex_required' : geM };
    if (String(tuM.v[11] || '') === 'نعم' && String(tuM.v[12] || '') && String(tuM.v[13] || '') && !(clsStage(to) === String(tuM.v[12]) && clsSex(to) === String(tuM.v[13]))) return { ok: false, error: 'leader_scope' };
    const shM = ensureTab('تكليف الأسر', ['الأسرة', 'النوع', 'الاستاذ', 'الصلاحيات']);
    const tM = table('تكليف الأسر');
    const rowAt = (cid) => { for (let i = 0; i < tM.data.length; i++) if (String(tM.data[i][0]) === cid && String(tM.data[i][1] || 'school') === kind && String(tM.data[i][2]) === teacher) return i; return -1; };
    const iF = rowAt(from);
    if (iF < 0) return { ok: false, error: 'no_assignment' };
    if (rowAt(to) >= 0) shM.deleteRow(iF + 2); else shM.getRange(iF + 2, 1).setValue(to);
    try { delete _memo['famTeachersList']; } catch (eM) {}
    auditLog(sess.username, 'نقل تكليف', from + ' → ' + to + ' ' + kind + ' − ' + teacher);
    return { ok: true };
  }

  if (a === 'quizClaim') {
    // Atomic display claim: the CLIENT sends its shuffled candidate list, the
    // SERVER under one script lock picks the first not-yet-served candidate
    // and marks it served in the same critical section. Two concurrent
    // sessions with overlapping pools can never be handed the same question:
    // the second lock holder skips what the first just claimed. Contests are
    // open to every ostaz.
    if (sess.role !== 'admin' && sess.role !== 'servant') return { ok: false, error: 'no_permission' };
    const cid = String(b.comp || '');
    const qids = (b.qids || []).map(x => String(x)).filter(x => x);
    if (!cid || !qids.length) return { ok: false, error: 'bad_request' };
    const lock = LockService.getScriptLock();
    if (!lock.tryLock(10000)) return { ok: false, error: 'busy' };
    try {
      const sh = ensureTab('أسئلة معروضة', ['المفتاح', 'المسابقة', 'السؤال', 'بواسطة', 'الوقت']);
      const served = {};
      colVals(sh, 1).forEach(v => { if (v) served[String(v)] = 1; });
      for (let qi = 0; qi < qids.length; qi++) {
        const key = cid + '|' + qids[qi];
        if (!served[key]) {
          sh.appendRow([key, cid, qids[qi], sess.username, Utilities.formatDate(new Date(), 'Africa/Cairo', 'yyyy-MM-dd HH:mm')]);
          return { ok: true, qid: qids[qi] };
        }
      }
      return { ok: false, error: 'exhausted' };
    } finally {
      lock.releaseLock();
    }
  }

  if (a === 'quizServe') {
    // Mark a question as DISPLAYED in a contest. The shown-questions ledger is
    // what guarantees "no question appears twice in the same contest": it
    // survives reloads and re-entry because it lives in the sheet, and the
    // play screen filters it out of every pool it offers. Append-only,
    // idempotent — re-marking the same (contest, question) is a no-op.
    if (sess.role !== 'admin' && sess.role !== 'servant') return { ok: false, error: 'no_permission' };
    const cid = String(b.comp || ''); const qid = String(b.qid || '');
    if (!cid || !qid) return { ok: false, error: 'bad_request' };
    const key = cid + '|' + qid;
    const lock = LockService.getScriptLock();
    if (!lock.tryLock(10000)) return { ok: false, error: 'busy' };
    try {
      const sh = ensureTab('أسئلة معروضة', ['المفتاح', 'المسابقة', 'السؤال', 'بواسطة', 'الوقت']);
      const t = table('أسئلة معروضة');
      for (let i = 0; i < t.data.length; i++) {
        if (String(t.data[i][0]) === key) return { ok: true, dup: true };
      }
      sh.appendRow([key, cid, qid, sess.username, Utilities.formatDate(new Date(), 'Africa/Cairo', 'yyyy-MM-dd HH:mm')]);
      return { ok: true };
    } finally {
      lock.releaseLock();
    }
  }

  if (a === 'quizAnswer') {
    // Quiz runner scoring: dedupe per (contest, round, question, CHILD) —
    // several kids can legitimately answer the same question, each once.
    // The answers ledger is checked and written before points move, under a
    // script lock, so a repeat tap, a revisited question, a restarted round
    // or two concurrent recorders can never award the same kid twice.
    // The ledger row is the audit source (who won, who recorded, when).
    if (sess.role !== 'admin' && sess.role !== 'servant') return { ok: false, error: 'no_permission' };
    const cid = String(b.comp || ''); const qid = String(b.qid || '');
    const rnd = Number(b.round || 0); const kidCode = String(b.code || '');
    if (!cid || !qid || !rnd || !kidCode) return { ok: false, error: 'bad_request' };
    if (sess.role !== 'admin') {
      const kt0 = table(TAB.kids);
      let okKid = false;
      kt0.data.forEach(r => {
        if (String(r[0]) !== kidCode) return;
        const kc0 = clsIdFromName(r[2]) || String(r[2]);
        if (fullAccess(sess, kc0) || famAllows(sess, kc0, null, 'recAtt') === true) okKid = true;
      });
      // Family contests: the code can be a FAMILY id instead of a kid —
      // allowed when the servant records for that family.
      if (!okKid && (fullAccess(sess, kidCode) || famAllows(sess, kidCode, null, 'recAtt') === true)) okKid = true;
      if (!okKid) return { ok: false, error: 'no_permission' };
    }
    const key = cid + '|' + rnd + '|' + qid + '|' + kidCode;
    const lock = LockService.getScriptLock();
    if (!lock.tryLock(10000)) return { ok: false, error: 'busy' };
    try {
      // The ledger row IS the award: totals are derived from it at read time,
      // so there is no second write to lose or double. One write, idempotent.
      const sh = ensureTab('إجابات المسابقات', ['المفتاح', 'المسابقة', 'الجولة', 'السؤال', 'الطفل', 'بواسطة', 'الوقت', 'النقاط']);
      { const keys = colVals(sh, 1); for (let i = 0; i < keys.length; i++) { if (String(keys[i]) === key) return { ok: false, error: 'already_answered', kid: kidCode }; } }
      // Snapshot the awarded points NOW: later question edits/deletions must
      // not move totals that were already earned. Only the id and points
      // columns of the bank are read (not the whole tab).
      let awardPts = 5;
      { const bsh = sheet('بنك الأسئلة'); const bn = bsh.getLastRow() - 1;
        if (bn > 0) { const ids = bsh.getRange(2, 1, bn, 1).getValues(); for (let i = 0; i < ids.length; i++) { if (String(ids[i][0]) === qid) { awardPts = Number(bsh.getRange(i + 2, 11).getValue() || 5) || 5; break; } } } }
      sh.appendRow([key, cid, rnd, qid, kidCode, sess.username, Utilities.formatDate(new Date(), 'Africa/Cairo', 'yyyy-MM-dd HH:mm'), awardPts]);
      auditLog(sess.username, 'إجابة مسابقة', cid + ' ج' + rnd + ' ' + qid + ' → ' + kidCode);
      return { ok: true };
    } finally {
      lock.releaseLock();
    }
  }

  if (a === 'compPoints') {
    // Points for a kid are FAMILY-scoped: only his family's assigned ostaz
    // (with recAtt), أمين خدمة or the admin moves them.
    let kidCls = '';
    table(TAB.kids).data.forEach(r => { if (String(r[0]) === String(b.code)) kidCls = clsIdFromName(r[2]) || String(r[2]); });
    if (!fullAccess(sess, kidCls) && famAllows(sess, kidCls, null, 'recAtt') !== true) return { ok: false, error: 'no_permission' };
    return applyCompPoints(String(b.comp), String(b.code), Number(b.delta || 0));
  }

  if (a === 'questionAdd') {
    if (sess.role !== 'admin' && sess.role !== 'servant') return { ok: false, error: 'no_permission' };
    const sh = ensureTab('بنك الأسئلة', ['id', 'الفئة', 'السؤال', 'اختيار 1', 'اختيار 2', 'اختيار 3', 'اختيار 4', 'رقم الإجابة', 'المسابقة', 'الجولة', 'النقاط', 'المستوى']);
    const id = 'q' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    const ch = b.choices || [];
    const qpts = Math.max(1, Math.min(1000, Number(b.pts || 5) || 5));
    const qdiff = Math.max(1, Math.min(3, Number(b.diff || 1) || 1));
    sh.appendRow([id, String(b.cat || 'عامة'), String(b.q || ''), String(ch[0] || ''), String(ch[1] || ''), String(ch[2] || ''), String(ch[3] || ''), Number(b.answer || 0), String(b.comp || ''), Number(b.round || 1), qpts, qdiff]);
    auditLog(sess.username, 'إضافة سؤال', String(b.q || '').slice(0, 60));
    return { ok: true, id: id };
  }

  if (a === 'questionEdit') {
    if (sess.role !== 'admin' && sess.role !== 'servant') return { ok: false, error: 'no_permission' };
    const sh = ensureTab('بنك الأسئلة', ['id', 'الفئة', 'السؤال', 'اختيار 1', 'اختيار 2', 'اختيار 3', 'اختيار 4', 'رقم الإجابة', 'المسابقة', 'الجولة', 'النقاط', 'المستوى']);
    const t = table('بنك الأسئلة');
    for (let i = 0; i < t.data.length; i++) {
      if (String(t.data[i][0]) === String(b.id)) {
        const ch = b.choices || [];
        const qpts = Math.max(1, Math.min(1000, Number(b.pts || 5) || 5));
        const qdiff = Math.max(1, Math.min(3, Number(b.diff || 1) || 1));
        sh.getRange(i + 2, 2, 1, 11).setValues([[String(b.cat || 'عامة'), String(b.q || ''), String(ch[0] || ''), String(ch[1] || ''), String(ch[2] || ''), String(ch[3] || ''), Number(b.answer || 0), String(b.comp || ''), Number(b.round || 1), qpts, qdiff]]);
        auditLog(sess.username, 'تعديل سؤال', String(b.q || '').slice(0, 60));
        return { ok: true };
      }
    }
    return { ok: false, error: 'no_question' };
  }

  if (a === 'questionDelete') {
    if (sess.role !== 'admin' && sess.role !== 'servant') return { ok: false, error: 'no_permission' };
    const sh = sheet('بنك الأسئلة');
    if (!sh) return { ok: false, error: 'no_question' };
    const t = table('بنك الأسئلة');
    for (let i = 0; i < t.data.length; i++) {
      if (String(t.data[i][0]) === String(b.id)) {
        auditLog(sess.username, 'حذف سؤال', String(t.data[i][2]).slice(0, 60));
        sh.deleteRow(i + 2);
        return { ok: true };
      }
    }
    return { ok: false, error: 'no_question' };
  }

  if (a === 'qcatAdd') {
    if (sess.role !== 'admin' && sess.role !== 'servant') return { ok: false, error: 'no_permission' };
    const name = String(b.name || '').trim();
    if (!name) return { ok: false, error: 'empty_name' };
    const cats = qCatsList();
    if (cats.some(c => c === name)) return { ok: false, error: 'dup_cat' };
    sheet('فئات الأسئلة').appendRow([name]);
    auditLog(sess.username, 'إضافة فئة أسئلة', name);
    return { ok: true };
  }

  if (a === 'qcatEdit') {
    if (sess.role !== 'admin' && sess.role !== 'servant') return { ok: false, error: 'no_permission' };
    const oldN = String(b.old || '').trim();
    const name = String(b.name || '').trim();
    if (!oldN || !name) return { ok: false, error: 'empty_name' };
    const cats = qCatsList();
    if (cats.indexOf(oldN) < 0) return { ok: false, error: 'no_cat' };
    if (oldN !== name && cats.some(c => c === name)) return { ok: false, error: 'dup_cat' };
    const sh = sheet('فئات الأسئلة');
    const t = table('فئات الأسئلة');
    for (let i = 0; i < t.data.length; i++) { if (String(t.data[i][0]) === oldN) { sh.getRange(i + 2, 1).setValue(name); break; } }
    // Rename propagates to every question in the bank so nothing is orphaned.
    const qsh = sheet('بنك الأسئلة');
    if (qsh) {
      const qt = table('بنك الأسئلة');
      for (let i = 0; i < qt.data.length; i++) { if (String(qt.data[i][1]) === oldN) qsh.getRange(i + 2, 2).setValue(name); }
    }
    auditLog(sess.username, 'تعديل فئة أسئلة', oldN + ' → ' + name);
    return { ok: true };
  }

  if (a === 'qcatDelete') {
    if (sess.role !== 'admin' && sess.role !== 'servant') return { ok: false, error: 'no_permission' };
    const name = String(b.name || '').trim();
    const cats = qCatsList();
    if (cats.indexOf(name) < 0) return { ok: false, error: 'no_cat' };
    const qsh = sheet('بنك الأسئلة');
    const qt = table('بنك الأسئلة');
    const qRows = [];
    for (let i = 0; i < qt.data.length; i++) { if (String(qt.data[i][1]) === name) qRows.push(i + 2); }
    const count = qRows.length;
    const mode = String(b.mode || '');
    if (count > 0 && qsh) {
      if (mode === 'move') {
        // Transfer FIRST: every question is retagged before the category row
        // is touched, so a failure here can never strand questions.
        const target = String(b.moveTo || '').trim();
        if (!target || target === name || cats.indexOf(target) < 0) return { ok: false, error: 'bad_target' };
        qRows.forEach(r => qsh.getRange(r, 2).setValue(target));
        auditLog(sess.username, 'نقل أسئلة فئة', name + ' → ' + target + ' (' + count + ')');
      } else if (mode === 'with_questions') {
        for (let i = qRows.length - 1; i >= 0; i--) qsh.deleteRow(qRows[i]);
        auditLog(sess.username, 'حذف أسئلة فئة', name + ' (' + count + ' سؤال)');
      } else {
        return { ok: false, error: 'cat_has_questions', count: count };
      }
    }
    const sh = sheet('فئات الأسئلة');
    const t = table('فئات الأسئلة');
    for (let i = 0; i < t.data.length; i++) { if (String(t.data[i][0]) === name) { sh.deleteRow(i + 2); break; } }
    auditLog(sess.username, 'حذف فئة أسئلة', name);
    return { ok: true, moved: mode === 'move' ? count : 0, deleted: mode === 'with_questions' ? count : 0 };
  }

  if (a === 'addKid') {
    if (!need(sess, 'users')) return { ok: false, error: 'no_permission' };
    if (!b.cls) return { ok: false, error: 'no_class' };
    if (!kidScopeOk(sess, b.cls)) return { ok: false, error: 'no_permission' };
    { const ge = assignError(b.sex, b.cls); if (ge) return { ok: false, error: ge === 'person_sex_required' ? 'kid_sex_required' : ge }; }
    { const ne = nameErr(b.name, b.nameEn); if (ne) return { ok: false, error: ne }; }
    const mDob = validIsoDob(b.motherDob);
    if (mDob === null) return { ok: false, error: 'bad_mother_dob' };
    // Optional guardian-account fields (his 2026-11-26 ask): the mother's English
    // name goes to the account's English-name cell; an email, when given, IS the
    // login (lowercased). Both validated BEFORE any write; blank = old behaviour.
        const mEn = cleanNm(b.motherNameEn);
    if (mEn && (mEn.length > 80 || !EN_NAME_RE.test(mEn))) return { ok: false, error: 'name_en_not_english' };
    if (!(DEMO_APPLYING && b.demoMark)) {
      // His 2026-11-26 rule: the mother's Arabic name, English name, email and phone are REQUIRED
      // (her birth date stays optional). Checked before any write.
      const me = nameErr(b.motherName, b.motherNameEn); if (me) return { ok: false, error: 'mother_' + me };
      if (!String(b.motherPhone || '').replace(/\D/g, '')) return { ok: false, error: 'mother_phone_missing' };
    }
    const kt = table(TAB.kids);
    let mx = 0;
    kt.data.forEach(r => { const m = /^K(\d+)$/.exec(String(r[0])); if (m) mx = Math.max(mx, Number(m[1])); });
    // Never reuse a code, even after the newest kid was deleted: the coins ledger keeps rows by code.
    const props = PropertiesService.getScriptProperties();
    const next = Math.max(mx, Number(props.getProperty('kidSeq') || 0)) + 1;
    props.setProperty('kidSeq', String(next));
    const code = 'K' + ('00' + next).slice(-3);
    const clsName = b.cls ? (clsNameFromId(b.cls) || String(b.cls)) : '';
    if (!clsName) return { ok: false, error: 'no_class' };
    // His 2026-11-26 rule: every new child gets a guardian login automatically,
    // bound to his code. Account display name: guardian name, else mother name,
    // else a child-linked label («ولي أمر <child>») - a child is never left
    // without his guardian account. Username derives from the code but is
    // collision-checked against ALL existing usernames (manual accounts share
    // the namespace); suffixes -2..-10 are tried before giving up. Everything
    // is resolved BEFORE the first write: if no username is free the add fails
    // cleanly and no orphan child row is ever created. Random temp password,
    // must-change on first login, NO expiry (valid until she changes it; his 2026-11-26 ask) - the same shape as a manually
    // created parent account. The password travels only in this response to
    // the users-perm caller: never logged, never stored (only its sha256),
    // never cached. The demo seed creates its own accounts, so it skips this.
    let uname = '';
    if (!(DEMO_APPLYING && b.demoMark)) {
      // His 2026-11-26 voice-note rule: the guardian login IS the guardian's English name (auto " 2" on a clash).
      uname = loginFromEn(mEn);
      if (!uname) return { ok: false, error: 'mother_name_en_missing' }; // before any write: no orphan child
    }
    sheet(TAB.kids).appendRow([code, cleanNm(b.name), clsName, String(b.birthday || ''), String(b.guardianName || b.motherName || ''), String(b.guardianPhone || b.motherPhone || ''), 0, '', String(b.motherName || ''), String(b.motherPhone || ''), String(b.kidPhone || ''), 0, genderKey(b.sex) === 'm' ? 'ولد' : 'بنت'].concat([DEMO_APPLYING && b.demoMark ? DEMO_MARK_VAL : '', cleanNm(b.nameEn), mDob]));
    let parentAccount = null;
    if (uname) {
      const gName = String(b.motherName || b.guardianName || '').trim() || ('ولي أمر ' + cleanNm(b.name));
      const temp = DEFAULT_PASS;
      sheet(TAB.users).appendRow([
        uname, gName, 'ولي أمر', code,
        'متابعة ابنه فقط', 'نشط', 'نعم', sha256(temp), '', sess.username,
        '', '', '', '', '', '', '', '', mEn,
      ]);
      ensureStaffIds();
      parentAccount = { username: uname, password: temp };
    }
    auditLog(sess.username, 'إضافة طفل', String(b.name || '') + ' (' + code + ')' + (parentAccount ? ' + حساب ولي أمر ' + parentAccount.username : ''));
    return { ok: true, code: code, parentAccount: parentAccount };
  }

  if (a === 'editKid') {
    if (!need(sess, 'users')) return { ok: false, error: 'no_permission' };
    const kt = table(TAB.kids);
    for (let i = 0; i < kt.data.length; i++) {
      if (String(kt.data[i][0]) === String(b.code)) {
        const sh = sheet(TAB.kids);
        // Validate BEFORE any write. Only a changed family or changed gender triggers the rule.
        const curClsId = clsIdFromName(kt.data[i][2]) || '';
        const curSex = String(kt.data[i][12] || '');
        const newClsId = b.cls !== undefined ? String(b.cls || '') : curClsId;
        const newSex = b.sex !== undefined ? String(b.sex || '') : curSex;
        if (!kidScopeOk(sess, curClsId) || (b.cls !== undefined && !kidScopeOk(sess, newClsId))) return { ok: false, error: 'no_permission' };
        if ((b.cls !== undefined && newClsId !== curClsId) || (b.sex !== undefined && genderKey(newSex) !== genderKey(curSex))) {
          if (newClsId) { const ge = assignError(newSex, newClsId); if (ge) return { ok: false, error: ge === 'person_sex_required' ? 'kid_sex_required' : ge }; }
        }
        if (b.sex !== undefined && b.sex !== '' && !genderKey(b.sex)) return { ok: false, error: 'bad_sex' };
        if (b.birthday !== undefined && b.birthday !== '' && validIsoDob(b.birthday) === null && /^\d{4}-/.test(String(b.birthday))) return { ok: false, error: 'bad_dob' };
        if (b.sex !== undefined) sh.getRange(i + 2, 13).setValue(genderKey(b.sex) === 'm' ? 'ولد' : genderKey(b.sex) === 'f' ? 'بنت' : '');
        if (b.name !== undefined || b.nameEn !== undefined) {
          const ne = nameErr(b.name !== undefined ? b.name : kt.data[i][1], b.nameEn !== undefined ? b.nameEn : kt.data[i][14]);
          if (ne) return { ok: false, error: ne };
        }
        let mdNew;
        if (b.motherDob !== undefined) { mdNew = validIsoDob(b.motherDob); if (mdNew === null) return { ok: false, error: 'bad_mother_dob' }; }
        if (b.name !== undefined) sh.getRange(i + 2, 2).setValue(cleanNm(b.name));
        if (b.nameEn !== undefined) sh.getRange(i + 2, 15).setValue(cleanNm(b.nameEn));
        if (mdNew !== undefined) sh.getRange(i + 2, 16).setValue(mdNew);
        if (b.cls !== undefined) {
          const cur = String(kt.data[i][2]).trim();
          if (b.cls) sh.getRange(i + 2, 3).setValue(clsNameFromId(b.cls) || String(b.cls));
          else if (cur) return { ok: false, error: 'cannot_unassign' }; // unassigning happens only via family deletion
        }
        if (b.birthday !== undefined) sh.getRange(i + 2, 4).setValue(String(b.birthday));
        if (b.guardianName !== undefined) sh.getRange(i + 2, 5).setValue(String(b.guardianName));
        if (b.guardianPhone !== undefined) sh.getRange(i + 2, 6).setValue(String(b.guardianPhone));
        if (b.motherName !== undefined) sh.getRange(i + 2, 9).setValue(String(b.motherName));
        if (b.motherPhone !== undefined) sh.getRange(i + 2, 10).setValue(String(b.motherPhone));
        if (b.kidPhone !== undefined) sh.getRange(i + 2, 11).setValue(String(b.kidPhone));
        auditLog(sess.username, 'تعديل طفل', String(b.name || kt.data[i][1]) + ' (' + b.code + ')');
        return { ok: true };
      }
    }
    return { ok: false, error: 'no_kid' };
  }

  // Full per-child removal (his 2026-11-26 rule: deleting a child removes his
  // linked data AND his guardian login, coins included). Every removed row is
  // copied to أرشيف الحذف first - the same safety net as the family purge, so a
  // mistake is recoverable (removal from the working tabs, NOT erasure: the
  // archive keeps the rows). A guardian account listing several kid codes keeps
  // the siblings' codes and stays active; only an account bound to this child
  // alone is deleted. parentMode 'block' keeps the legacy bulk-purge behavior
  // (suspend the account instead of deleting it). Reads are fresh per tab so
  // multi-kid loops never act on stale row numbers.
  function cascadeKidDelete(code, parentMode) {
    const arch = ensureTab('أرشيف الحذف', ['وقت', 'مصدر', 'هدف', 'الصف']);
    const stamp = new Date().toISOString();
    const KIDTABS = [['الحضور', 1], ['متابعة الألحان', 0], ['نقاط المسابقات', 1], ['حضور الألحان', 0], ['تقييم الأطفال', 1], ['تعليقات الأطفال', 1], ['متابعة الغياب', 0], ['الكوينز', 2], ['إجابات المسابقات', 4]];
    let removed = 0;
    KIDTABS.forEach(kt2 => {
      const sh = sheet(kt2[0]); if (!sh) return;
      const v = sh.getDataRange().getValues();
      const rows = [];
      for (let i = 1; i < v.length; i++) if (String(v[i][kt2[1]] || '').trim() === code) rows.push(i + 1);
      rows.forEach(rn => arch.appendRow([stamp, 'حذف طفل', code + ' @ ' + kt2[0], JSON.stringify(v[rn - 1].map(isoDate))]));
      for (let i = rows.length - 1; i >= 0; i--) { sh.deleteRow(rows[i]); removed++; }
    });
    // Competition subscriber lists only lose this code.
    const cs = sheet('المسابقات');
    if (cs) { const sv = cs.getDataRange().getValues(); for (let j = 1; j < sv.length; j++) { const subs = String(sv[j][3] || '').split(',').map(x => x.trim()).filter(x => x && x !== code); cs.getRange(j + 1, 4).setValue(subs.join(', ')); } }
    // Guardian logins: an account bound to this child alone is archived and
    // deleted; a shared account keeps the siblings' codes and stays.
    const ush = sheet(TAB.users);
    const uv = ush.getDataRange().getValues();
    let removedParents = 0;
    for (let j = uv.length - 1; j >= 1; j--) {
      if (String(uv[j][2] || '').trim() !== 'ولي أمر') continue;
      const codes = String(uv[j][3] || '').split(',').map(x => x.trim()).filter(Boolean);
      if (codes.indexOf(code) === -1) continue;
      if (codes.length > 1) { ush.getRange(j + 1, 4).setValue(codes.filter(x => x !== code).join(', ')); continue; }
      if (parentMode === 'block') { ush.getRange(j + 1, 6).setValue('موقوف'); continue; }
      arch.appendRow([stamp, 'حذف طفل', 'حساب ولي أمر ' + String(uv[j][0]), JSON.stringify(uv[j].map(isoDate))]);
      ush.deleteRow(j + 1); removedParents++;
    }
    return { removed: removed, removedParents: removedParents };
  }

  if (a === 'deleteKid') {
    if (!need(sess, 'users')) return { ok: false, error: 'no_permission' };
    const kt = table(TAB.kids);
    for (let i = 0; i < kt.data.length; i++) {
      if (String(kt.data[i][0]) === String(b.code)) {
        if (!kidScopeOk(sess, clsIdFromName(kt.data[i][2]) || String(kt.data[i][2]))) return { ok: false, error: 'no_permission' };
        const kidName = String(kt.data[i][1]);
        const code = String(b.code);
        const res = cascadeKidDelete(code);
        sheet('أرشيف الحذف').appendRow([new Date().toISOString(), 'حذف طفل', code + ' @ ' + TAB.kids, JSON.stringify(kt.data[i].map(isoDate))]);
        auditLog(sess.username, 'حذف طفل', kidName + ' (' + code + ')' + (res.removedParents ? ' — اتحذف ' + res.removedParents + ' حساب ولي أمر' : ''));
        sheet(TAB.kids).deleteRow(i + 2);
        return { ok: true, removedParents: res.removedParents };
      }
    }
    return { ok: false, error: 'no_kid' };
  }

  if (a === 'deleteUser') {
    const row = findUserRow(b.target || b.username);
    if (!row) return { ok: false, error: 'no_user' };
    if (String(row.v[2]).trim() === 'مسؤول' && sess.role !== 'admin') return { ok: false, error: 'no_permission' };
    if (String(row.v[0]) === sess.username) return { ok: false, error: 'cannot_delete_self' };
    if (!canManageUser(row)) return { ok: false, error: 'no_permission' };
    auditLog(sess.username, 'حذف مستخدم', String(row.v[1]) + ' (' + String(row.v[0]) + ')');
    sheet(TAB.users).deleteRow(row.row);
    // Drop the deleted account's family assignments too, so no orphan rows stay in تكليف الأسر.
    try {
      const shFT = ensureTab('تكليف الأسر', ['الأسرة', 'النوع', 'الاستاذ', 'الصلاحيات']);
      const vFT = shFT.getDataRange().getValues();
      for (let iFT = vFT.length - 1; iFT >= 1; iFT--) { if (String(vFT[iFT][2]) === String(row.v[0])) shFT.deleteRow(iFT + 1); }
      try { delete _memo['famTeachersList']; } catch (eM) {}
    } catch (eFT) {}
    return { ok: true };
  }

  if (a === 'editUser') {
    // Edit ordinary profile data of a manageable account. Today: the display
    // name. Login usernames are immutable ids; class binding moves via
    // setClass; perms/role/password stay on their own stricter gates.
    const row = findUserRow(b.target || b.username);
    if (!row) return { ok: false, error: 'no_user' };
    if (!canManageUser(row)) return { ok: false, error: 'no_permission' };
    const isParentRow = String(row.v[2]).trim() === 'ولي أمر';
    // Name fields are validated only when a name is being changed (a gender/DOB-only edit sends no name).
    const nameTouched = b.name !== undefined || b.nameEn !== undefined;
    const nm = cleanNm(b.name !== undefined ? b.name : row.v[1]);
    if (nameTouched) {
      if (isParentRow) { if (!nm || nm.length > 80) return { ok: false, error: 'bad_name' }; }
      else { const ne = nameErr(nm, b.nameEn !== undefined ? b.nameEn : row.v[18]); if (ne) return { ok: false, error: ne }; }
    }
    if (b.sex !== undefined) {
      if (!genderKey(b.sex)) return { ok: false, error: 'bad_sex' };
      // Changing gender must not leave him on a family of the other gender.
      const bound = String(row.v[2]).trim() === 'ولي أمر' ? '' : clsIdFromName(row.v[3]);
      if (bound && genderKey(classObj(bound) && classObj(bound).sex) && genderKey(classObj(bound).sex) !== genderKey(b.sex)) return { ok: false, error: 'gender_mismatch' };
    }
    let dobNew;
    if (b.dob !== undefined) { dobNew = validIsoDob(b.dob); if (dobNew === null) return { ok: false, error: 'bad_dob' }; }
    if (nameTouched) sheet(TAB.users).getRange(row.row, 2).setValue(nm);
    if (!isParentRow && b.nameEn !== undefined) sheet(TAB.users).getRange(row.row, 19).setValue(cleanNm(b.nameEn));
    if (b.sex !== undefined) sheet(TAB.users).getRange(row.row, 16).setValue(genderKey(b.sex) === 'm' ? 'ذكر' : 'أنثى');
    if (dobNew !== undefined) sheet(TAB.users).getRange(row.row, 17).setValue(dobNew);
    auditLog(sess.username, 'تعديل بيانات مستخدم', String(row.v[0]) + ': الاسم → ' + nm);
    return { ok: true };
  }

  if (a === 'broadcast') {
    if (!need(sess, 'msgs')) return { ok: false, error: 'no_permission' };
    auditLog(sess.username, 'تجهيز رسالة', 'لأهالي ' + (b.cls ? (clsNameFromId(b.cls) || b.cls) : 'كل الفصول') + ' (إرسال يدوي)');
    return { ok: true };
  }

  if (a === 'addCoins') {
    // Coins: global coins perm (class-bound) OR a family assignment carrying
    // the coins power. When the ostaz is an assignee of the kid's family, the
    // assignment decides exactly — a wide global grant cannot bypass a family
    // restriction, and a family grant needs no global perm behind it.
    if (sess.role !== 'admin' && !sess.leader && !famAssignHas(sess)) return { ok: false, error: 'no_permission' };
    // Serialized so two simultaneous deductions cannot race past the balance
    // check; a deduction larger than the balance is REJECTED, never clamped,
    // so the ledger rows always sum exactly to the stored balance.
    const _lk = (typeof LockService !== 'undefined' && LockService.getScriptLock) ? LockService.getScriptLock() : null;
    if (_lk) { try { if (_lk.waitLock) _lk.waitLock(10000); else if (_lk.tryLock) _lk.tryLock(10000); } catch (eLock) {} }
    try {
      const kt = table(TAB.kids);
      for (let i = 0; i < kt.data.length; i++) {
        if (String(kt.data[i][0]) === String(b.code)) {
          const kc = clsIdFromName(kt.data[i][2]);
          if (!fullAccess(sess, kc)) {
            const fa = famAllows(sess, kc, null, 'coins');
            if (fa !== true) return { ok: false, error: 'no_permission' };
          }
          const cur = Number(kt.data[i][11]) || 0;
          // Atomic compare-and-deduct inside the lock: callers that confirmed a
          // specific shown balance pass it as `expected`; a mismatch means a
          // concurrent change, so nothing is written and the fresh balance is
          // returned for a renewed confirmation.
          if (b.expected !== undefined && b.expected !== null && Number(b.expected) !== cur) return { ok: false, error: 'balance_changed', coins: cur };
          const delta = Number(b.delta || 0);
          const nv = cur + delta;
          if (nv < 0) return { ok: false, error: 'insufficient_coins', coins: cur };
          sheet(TAB.kids).getRange(i + 2, 12).setValue(nv);
          // Auditable coins ledger: every grant/spend is a row (who, kid, delta, reason, balance after).
          ensureTab('الكوينز', ['التاريخ', 'بواسطة', 'كود الطفل', 'اسم الطفل', 'التغيير', 'السبب', 'الرصيد بعد'])
            .appendRow([Utilities.formatDate(new Date(), 'Africa/Cairo', 'yyyy-MM-dd HH:mm'), sess.username, String(b.code), String(kt.data[i][1]), delta, String(b.reason || ''), nv]);
          auditLog(sess.username, 'كوينز', (delta >= 0 ? 'إضافة ' : 'خصم ') + Math.abs(delta) + ' كوين ' + (delta >= 0 ? 'لـ ' : 'من ') + kt.data[i][1] + (b.reason ? ' (' + b.reason + ')' : ''));
          return { ok: true, coins: nv };
        }
      }
      return { ok: false, error: 'no_kid' };
    } finally {
      if (_lk) { try { _lk.releaseLock(); } catch (eRel) {} }
    }
  }

  if (a === 'seedDemo') {
    // Applies the synthetic DEMO population by reusing the normal addClass/addKid/addUser/setLeader
    // rules (so every gender/stage/assignment check still runs). Admin only, explicit confirm word.
    // Idempotent: anything that already exists (family name, kid name+family, username) is skipped.
    // Existing records are never edited or deleted. Each new account gets a random temporary password
    // nobody sees, so no account is blank or guessable; an admin uses "reset password" to get access.
    if (sess.role !== 'admin') return { ok: false, error: 'no_permission' };
    if (String(b.confirm || '') !== 'DEMO_SEED') return { ok: false, error: 'confirm_required' };
    const sd = b.seed || {};
    const fams0 = Array.isArray(sd.families) ? sd.families : [], kids0 = Array.isArray(sd.kids) ? sd.kids : [], staff0 = Array.isArray(sd.staff) ? sd.staff : [];
    if (!fams0.length || fams0.length > 60 || kids0.length > 200 || staff0.length > 100) return { ok: false, error: 'bad_seed' };
    // Pre-validate the whole seed in memory first: nothing is written when any rule is violated.
    const fById = {}; fams0.forEach(f => { fById[f.id] = f; });
    const problems = [];
    const sameSex = (x, y) => genderKey(x) && genderKey(x) === genderKey(y);
    kids0.forEach(k => { const f = fById[k.cls]; if (!f) problems.push('kid_no_family:' + k.name); else if (!sameSex(k.sex, f.sex)) problems.push('kid_mismatch:' + k.name); });
    staff0.forEach(u => { if (u.role === 'servant') { const f = fById[u.cls]; if (!f) problems.push('staff_no_family:' + u.username); else if (!sameSex(u.sex, f.sex)) problems.push('staff_mismatch:' + u.username); } });
    kids0.forEach(k => { const e = nameErr(k.name, k.nameEn); if (e) problems.push(e + ':' + k.name); });
    staff0.forEach(u => { const e = nameErr(u.name, u.nameEn); if (e) problems.push(e + ':' + u.username); });
    if (new Set(fams0.map(f => String(f.name))).size !== fams0.length) problems.push('duplicate_family_names');
    if (problems.length) return { ok: false, error: 'seed_invalid', problems: problems.slice(0, 10) };
    const res = { ok: true, families: 0, kids: 0, users: 0, leaders: 0, skipped: 0, errors: [] };
    const idMap = {};
    // Stable provenance marker «تجريبي» (kids col 14, families col 8, users col 18) so a later cleanup targets ONLY demo rows.
    // The marker «تجريبي» is written inside the same appendRow as the entity itself (DEMO_APPLYING + demoMark), never as a second write.
    // Resumable, not transactional: a crash midway leaves already-written rows in place (each marked as soon as written);
    // running seedDemo again skips them and finishes the rest.
    DEMO_APPLYING = true;
    try {
    fams0.forEach(f => {
      const ex = classesList().filter(x => String(x.name) === String(f.name))[0];
      if (ex) { idMap[f.id] = ex.id; res.skipped++; return; }
      const r = handle({ action: 'addClass', demoMark: true, token: b.token, name: f.name, stage: f.stage, year: f.year, sex: f.sex, color: f.color });
      if (r && r.ok) { idMap[f.id] = r.id; res.families++; } else res.errors.push('family:' + f.name + ':' + (r && r.error));
    });
    kids0.forEach(k => {
      const cid = idMap[k.cls]; if (!cid) return;
      const cname = clsNameFromId(cid);
      if (table(TAB.kids).data.some(r => String(r[1]) === String(k.name) && String(r[2]) === String(cname))) { res.skipped++; return; }
      const r = handle({ action: 'addKid', demoMark: true, token: b.token, name: k.name, nameEn: k.nameEn, cls: cid, sex: k.sex, birthday: k.dob });
      if (r && r.ok) { res.kids++; } else res.errors.push('kid:' + k.name + ':' + (r && r.error));
    });
    staff0.forEach(u => {
      if (findUserRow(u.username)) { res.skipped++; return; }
      const temp = (Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '')).slice(0, 16);
      const r = handle({ action: 'addUser', demoMark: true, token: b.token, username: u.username, name: u.name, nameEn: u.nameEn, role: u.role, cls: u.role === 'servant' ? idMap[u.cls] : null, sex: u.sex, dob: u.dob || '', perms: u.role === 'admin' ? ALL_PERMS : (u.perms || ['viewAtt', 'recAtt']).filter(p => ALL_PERMS.indexOf(p) !== -1), tempPassword: temp });
      if (!(r && r.ok)) { res.errors.push('user:' + u.username + ':' + (r && r.error)); return; }
      res.users++;
      if (u.leader) { const l = handle({ action: 'setLeader', token: b.token, target: u.username, on: true, stage: u.leaderStage, sex: u.leaderSex }); if (l && l.ok) res.leaders++; else res.errors.push('leader:' + u.username + ':' + (l && l.error)); }
    });
    } catch (e) {
      res.ok = false; res.error = 'partial'; res.errors.push('exception:' + String(e && e.message || e).slice(0, 120));
    } finally { DEMO_APPLYING = false; }
    auditLog(sess.username, 'بيانات تجريبية', 'أسر ' + res.families + '، أطفال ' + res.kids + '، حسابات ' + res.users + (res.ok ? '' : ' (ناقصة، شغّلها تاني)'));
    res.errors = res.errors.slice(0, 10);
    return res;
  }

  if (a === 'purgePreview' || a === 'purgeRun') {
    // Bulk removal of OLD data, in two reviewable steps. Admin only. Targets:
    //   oldCompetitions: every competition except «main», with its points rows (question bank is never touched)
    //   oldFamilies: every family WITHOUT the demo marker, with its kids (same cascade as deleteClass+withKids)
    // purgePreview is read-only and returns the counts, the ids and a planHash. purgeRun needs the same planHash
    // (so it only runs what was reviewed), the confirm word DELETE, and copies every row it is about to delete
    // into the archive tab «أرشيف الحذف» FIRST. Stops at the first failure; safe to run again.
    if (sess.role !== 'admin') return { ok: false, error: 'no_permission' };
    const tg = String(b.target || '');
    if (tg !== 'oldCompetitions' && tg !== 'oldFamilies') return { ok: false, error: 'bad_target' };
    let ids = [], info = {};
    if (tg === 'oldCompetitions') {
      const ct = table('المسابقات');
      ids = ct.data.filter(r => r[0] && String(r[0]) !== 'main').map(r => String(r[0]));
      const pt = sheet('نقاط المسابقات');
      const pv = pt ? pt.getDataRange().getValues() : [];
      info = { competitions: ids.length, pointRows: pv.slice(1).filter(r => ids.indexOf(String(r[0])) !== -1).length, names: ct.data.filter(r => ids.indexOf(String(r[0])) !== -1).map(r => String(r[1])).slice(0, 10) };
    } else {
      // NARROW: only the family ids and kid codes the admin explicitly passes (reviewed legacy list). Absence of the
      // demo marker proves nothing, so nothing is selected implicitly. Accounts are never touched.
      const want = Array.isArray(b.ids) ? b.ids.map(String) : [];
      const wantKids = Array.isArray(b.kidCodes) ? b.kidCodes.map(String).sort() : null;
      if (!want.length || !wantKids) return { ok: false, error: 'explicit_ids_required' };
      const ft = table(TAB.classes);
      const fam = ft.data.filter(r => want.indexOf(String(r[0])) !== -1);
      if (fam.length !== want.length) return { ok: false, error: 'unknown_family' };
      if (fam.some(r => String(r[7] || '') === 'تجريبي')) return { ok: false, error: 'marked_demo_family_refused' };
      ids = fam.map(r => String(r[0]));
      const names = fam.map(r => String(r[1]));
      const kt = table(TAB.kids);
      const kidRows = kt.data.filter(r => names.indexOf(String(r[2])) !== -1);
      const codes = kidRows.map(r => String(r[0])).sort();
      if (codes.join() !== wantKids.join()) return { ok: false, error: 'kids_mismatch', actual: codes };
      const av = sheet(TAB.att).getDataRange().getValues();
      info = { families: ids.length, kids: kidRows.length, kidCodes: codes, attendanceRows: av.slice(1).filter(r => codes.indexOf(String(r[1])) !== -1).length, familyNames: names, linkedParentAccounts: table(TAB.users).data.filter(r => String(r[2]).trim() === 'ولي أمر' && codes.indexOf(String(r[3]).trim()) !== -1).map(r => String(r[0])) };
      const depsP = purgeDeps(codes, ids, names); const dsum = purgeDepsSummary(depsP); info.dependents = dsum.counts; info.dependentRows = dsum.total; info.depSig = dsum.sig; info.archiveRows = ids.length + kidRows.length + dsum.total;
    }
    const planHash = sha256(tg + '|' + ids.slice().sort().join(',') + '|' + (info.kidCodes || []).join(',') + '|' + (info.depSig || '') + '|' + JSON.stringify(info.dependents || {}));
    if (a === 'purgePreview') return { ok: true, target: tg, ids: ids, info: info, planHash: planHash };
    if (String(b.confirm || '') !== 'DELETE') return { ok: false, error: 'confirm_required' };
    if (String(b.planHash || '') !== planHash) return { ok: false, error: 'plan_changed' };
    // deleting a kid would suspend his linked parent accounts: never implicit, the caller must list them explicitly
    if (tg === 'oldFamilies' && info.linkedParentAccounts.length && JSON.stringify((b.allowSuspend || []).map(String).sort()) !== JSON.stringify(info.linkedParentAccounts.slice().sort())) return { ok: false, error: 'linked_accounts_need_explicit_list', accounts: info.linkedParentAccounts };
    const arch = ensureTab('أرشيف الحذف', ['وقت', 'مصدر', 'هدف', 'الصف']);
    const stamp = new Date().toISOString();
    const archive = (src, row) => arch.appendRow([stamp, src, tg, JSON.stringify(row)]);
    const out = { ok: true, target: tg, deleted: 0, archived: 0, errors: [] };
    if (tg === 'oldCompetitions') {
      const ct = table('المسابقات');
      const pt = sheet('نقاط المسابقات');
      const pv = pt ? pt.getDataRange().getValues() : [];
      ids.forEach(id => {
        ct.data.filter(r => String(r[0]) === id).forEach(r => { archive('المسابقات', r); out.archived++; });
        pv.slice(1).filter(r => String(r[0]) === id).forEach(r => { archive('نقاط المسابقات', r); out.archived++; });
      });
      for (let i = 0; i < ids.length; i++) {
        const r = handle({ action: 'compDelete', token: b.token, id: ids[i] });
        if (r && r.ok) out.deleted++; else { out.ok = false; out.errors.push(ids[i] + ':' + (r && r.error)); break; }
      }
    } else {
      const ft = table(TAB.classes);
      const kt = table(TAB.kids);
      // EVERY row that will disappear or change is archived first: families, kids and all dependent rows (attendance, hymn,
      // points, evaluations, comments, coin ledger, contest answers, hymn groups, assignments, notes, subscriber lists).
      ids.forEach(id => {
        const frow = ft.data.filter(r => String(r[0]) === id)[0];
        archive(TAB.classes, frow); out.archived++;
        kt.data.filter(r => String(r[2]) === String(frow[1])).forEach(r => { archive(TAB.kids, r); out.archived++; });
      });
      const deps = purgeDeps(info.kidCodes, ids, info.familyNames);
      deps.forEach(d => { archive(d.tab + ' [' + d.mode + ']', d.vals); out.archived++; });
      out.dependents = info.dependents;
      // A code is never reused, even if every kid row is gone before the next addKid.
      const mxC = Math.max(0, ...table(TAB.kids).data.map(r => { const m = /^K(\d+)$/.exec(String(r[0])); return m ? Number(m[1]) : 0; }));
      const pr = PropertiesService.getScriptProperties();
      pr.setProperty('kidSeq', String(Math.max(Number(pr.getProperty('kidSeq') || 0), mxC)));
      // Delete only what deleteClass does not cascade: bottom-up per tab so row numbers stay valid.
      const byTab = {};
      deps.filter(d => d.mode === 'delete').forEach(d => { (byTab[d.tab] = byTab[d.tab] || []).push(d.row); });
      Object.keys(byTab).forEach(tab => { const sh = sheet(tab); byTab[tab].sort((x, y) => y - x).forEach(rw => { sh.deleteRow(rw); out.deleted++; }); });
      deps.filter(d => d.mode === 'strip').forEach(d => {
        const sh = sheet(d.tab);
        const left = String(d.vals[3] || '').split(',').map(x => x.trim()).filter(x => x && info.kidCodes.indexOf(x) === -1);
        sh.getRange(d.row, 4).setValue(left.join(', '));
      });
      for (let i = 0; i < ids.length; i++) {
        // Bulk purge keeps its own established semantics: linked parent accounts
        // are SUSPENDED (the allowSuspend guard list above), never deleted here.
        const r = handle({ action: 'deleteClass', token: b.token, id: ids[i], withKids: true, parentMode: 'block' });
        if (r && r.ok) out.deleted++; else { out.ok = false; out.errors.push(ids[i] + ':' + (r && r.error)); break; }
      }
    }
    auditLog(sess.username, 'حذف جماعي', tg + ': ' + out.deleted + ' (أرشيف ' + out.archived + ')');
    return out;
  }

  if (a === 'demoCleanupPreview') {
    // Read-only: counts and ids of rows carrying the demo marker. Deletes nothing.
    if (sess.role !== 'admin') return { ok: false, error: 'no_permission' };
    const mk = (tab, ix, idIx) => table(tab).data.filter(r => String(r[ix] || '') === 'تجريبي').map(r => String(r[idIx]));
    const f = mk(TAB.classes, 7, 0), k = mk(TAB.kids, 13, 0), u = mk(TAB.users, 17, 0);
    return { ok: true, families: f.length, kids: k.length, users: u.length, sample: { families: f.slice(0, 5), kids: k.slice(0, 5), users: u.slice(0, 5) } };
  }

  if (a === 'addClass') {
    if (!need(sess, 'users')) return { ok: false, error: 'no_permission' };
    const nm = String(b.name || '').trim();
    if (!nm) return { ok: false, error: 'no_name' };
    // His no-duplicate-names rule (2026-11-26): a family name is unique across
    // ALL stages, nursery through youth — kids and servants bind by name.
    if (classesList().some(c => String(c.name || '').trim() === nm)) return { ok: false, error: 'name_taken' };
    if (!String(b.stage || '').trim() || !String(b.sex || '').trim() || (String(b.stage).trim() !== 'شباب' && !Number(b.year))) return { ok: false, error: 'stage_required' }; // every family needs stage, year and boys/girls
    const sh = ensureTab(TAB.classes, ['id', 'الاسم', 'اللون']);
    classesList(); // seeds defaults on an empty tab
    const t = table(TAB.classes);
    let mx = 0;
    t.data.forEach(r => { const m = /^c(\d+)$/.exec(String(r[0])); if (m) mx = Math.max(mx, Number(m[1])); });
    const id = 'c' + (mx + 1);
    const color = String(b.color || '') || CLASS_COLORS[t.data.length % CLASS_COLORS.length];
    const stA = String(b.stage || ''); const sxA = String(b.sex || ''); const yrA = Number(b.year || 0) || 0;
    if (stA && STAGES.indexOf(stA) === -1) return { ok: false, error: 'bad_stage' };
    if (sxA && sxA !== 'ولاد' && sxA !== 'بنات') return { ok: false, error: 'bad_sex' };
    if (!stageYearOk(stA, yrA)) return { ok: false, error: 'bad_year' };
    sh.appendRow([id, nm, color, '', stA, yrA || '', sxA].concat(DEMO_APPLYING && b.demoMark ? [DEMO_MARK_VAL] : []));
    auditLog(sess.username, 'إضافة أسرة', nm);
    return { ok: true, id: id, color: color };
  }

  if (a === 'editClass') {
    if (!need(sess, 'users')) return { ok: false, error: 'no_permission' };
    if (!String(b.stage || '').trim() || !String(b.sex || '').trim() || (String(b.stage).trim() !== 'شباب' && !Number(b.year))) return { ok: false, error: 'stage_required' }; // every family needs stage, year and boys/girls
    const t = table(TAB.classes);
    for (let i = 0; i < t.data.length; i++) {
      if (String(t.data[i][0]) === String(b.id)) {
        const sh = sheet(TAB.classes);
        const oldName = String(t.data[i][1]);
        const newName = b.name !== undefined && String(b.name).trim() ? String(b.name).trim() : oldName;
        if (newName !== oldName && classesList().some(c => String(c.name || '').trim() === newName)) return { ok: false, error: 'name_taken' };
        const curStage = String(t.data[i][4] || ''); const curYear = Number(t.data[i][5] || 0) || 0;
        const nextStage = b.stage !== undefined ? String(b.stage || '') : curStage;
        const nextYear = b.year !== undefined ? (Number(b.year || 0) || 0) : curYear;
        if (nextStage && STAGES.indexOf(nextStage) === -1) return { ok: false, error: 'bad_stage' };
        if (!stageYearOk(nextStage, nextYear)) return { ok: false, error: 'bad_year' };
        if (b.color !== undefined) sh.getRange(i + 2, 3).setValue(String(b.color));
        if (b.stage !== undefined) sh.getRange(i + 2, 5).setValue(nextStage);
        if (b.year !== undefined) sh.getRange(i + 2, 6).setValue(nextYear || '');
        if (b.sex !== undefined) { const sx2 = String(b.sex || ''); if (sx2 && sx2 !== 'ولاد' && sx2 !== 'بنات') return { ok: false, error: 'bad_sex' }; sh.getRange(i + 2, 7).setValue(sx2); }
        if (newName !== oldName) {
          sh.getRange(i + 2, 2).setValue(newName);
          // kids and servants reference the class by name: move them over
          const kt = table(TAB.kids);
          const ksh = sheet(TAB.kids);
          kt.data.forEach((r, j) => { if (String(r[2]).trim() === oldName) ksh.getRange(j + 2, 3).setValue(newName); });
          const ut = table(TAB.users);
          const ush = sheet(TAB.users);
          ut.data.forEach((r, j) => { if (String(r[3]).trim() === oldName) ush.getRange(j + 2, 4).setValue(newName); });
        }
        auditLog(sess.username, 'تعديل أسرة', oldName + (newName !== oldName ? ' → ' + newName : ''));
        return { ok: true };
      }
    }
    return { ok: false, error: 'no_class' };
  }

  if (a === 'retentionPreview') {
    if (sess.role !== 'admin') return { ok: false, error: 'no_permission' };
    const plan = retentionPlan(); // read-only: counts only, nothing is deleted
    return { ok: true, cutoff: plan.cutoff, enabled: plan.enabled, tabs: plan.tabs.map(t => ({ key: t.key, total: t.total, old: t.old })) };
  }
  if (a === 'retentionRun') {
    if (sess.role !== 'admin') return { ok: false, error: 'no_permission' };
    const plan = retentionPlan();
    if (!plan.enabled) return { ok: false, error: 'retention_disabled' };
    if (String(b.confirm) !== 'DELETE' || String(b.cutoff) !== plan.cutoff) return { ok: false, error: 'confirm_mismatch' };
    const removed = retentionExecute(plan);
    auditLog(sess.username, 'مسح سجلات أقدم من ' + plan.cutoff, JSON.stringify(removed));
    return { ok: true, cutoff: plan.cutoff, removed: removed };
  }

  if (a === 'deleteClass') {
    if (!need(sess, 'users')) return { ok: false, error: 'no_permission' };
    const t = table(TAB.classes);
    if (!b.withKids) return { ok: false, error: 'kids_required' }; // a kid may never be left without a family
    const dcLock = LockService.getScriptLock();
    if (!dcLock.tryLock(20000)) return { ok: false, error: 'busy' }; // auto-released at the end of the execution on any failure
    const row = t.data.filter(r => String(r[0]) === String(b.id))[0];
    if (!row) return { ok: false, error: 'no_class' };
    const id = String(row[0]);
    // Only mode: family + all its kids (no child may exist without a family). Each kid is
    // cascaded exactly like deleteKid (all linked rows archived then removed, coins
    // included, guardian logins deleted unless shared with siblings). ORDER IS THE
    // INVARIANT: kid rows go first, the family row goes LAST, so a failure part-way
    // leaves the family in place with fewer kids and never a kid pointing at a missing
    // family. Safe to retry. The lock stops two admins racing.
    const kt = table(TAB.kids);
    const ksh = sheet(TAB.kids);
    let unassigned = 0;
    let removedKids = 0;
    let removedParents = 0;
    if (b.withKids) {
      const doomed = [];
      for (let i = 0; i < kt.data.length; i++) {
        if ((clsIdFromName(kt.data[i][2]) || String(kt.data[i][2])) === id) doomed.push({ code: String(kt.data[i][0]), name: String(kt.data[i][1]), row: kt.data[i] });
      }
      doomed.forEach(kd => {
        // parentMode 'block' is passed only by the bulk family purge, which keeps
        // its established suspend-the-account semantics; a direct family deletion
        // follows the approved child rule and deletes the sole-bound account.
        const res = cascadeKidDelete(kd.code, b.parentMode === 'block' ? 'block' : 'delete');
        removedParents += res.removedParents;
        sheet('أرشيف الحذف').appendRow([new Date().toISOString(), 'حذف أسرة', kd.code + ' @ ' + TAB.kids, JSON.stringify(kd.row.map(isoDate))]);
      });
      for (let i = kt.data.length - 1; i >= 0; i--) {
        if ((clsIdFromName(kt.data[i][2]) || String(kt.data[i][2])) === id) { ksh.deleteRow(i + 2); removedKids++; }
      }
    }
    for (let i = 0; i < t.data.length; i++) {
      if (String(t.data[i][0]) === id) {
        auditLog(sess.username, 'حذف أسرة', String(row[1]) + (b.withKids ? ' (اتحذف ' + removedKids + ' طفل' + (b.parentMode === 'block' ? ' واتقفل حسابات أولياء الأمور المرتبطة' : ' و ' + removedParents + ' حساب ولي أمر') + ')' : ' (أصبح ' + unassigned + ' طفل بدون أسرة)'));
        sheet(TAB.classes).deleteRow(i + 2);
        dcLock.releaseLock();
        return { ok: true, unassigned: unassigned, removedKids: removedKids, removedParents: removedParents };
      }
    }
    return { ok: false, error: 'no_class' };
  }

  if (a === 'nameEnSet') {
    if (sess.role !== 'admin' && !need(sess, 'users')) return { ok: false, error: 'no_permission' };
    const kind = String(b.kind || ''); const key = String(b.key || '').trim(); const en = String(b.en || '').trim().slice(0, 80);
    if (NEN_KINDS.indexOf(kind) === -1 || !key) return { ok: false, error: 'bad_args' };
    const sh = ensureTab(TAB_NEN, ['النوع', 'المفتاح', 'English']);
    const t = table(TAB_NEN);
    let row = -1;
    for (let i = 0; i < t.data.length; i++) { if (String(t.data[i][0]) === kind && String(t.data[i][1]) === key) { row = i + 2; break; } }
    if (row > 0) sh.getRange(row, 3).setValue(en); else if (en) sh.appendRow([kind, key, en]);
    auditLog(sess.username, 'اسم إنجليزي', kind + ':' + key + ' → ' + en);
    return { ok: true };
  }

  if (a === 'addServiceType') {
    if (!need(sess, 'users')) return { ok: false, error: 'no_permission' };
    const nm = String(b.name || '').trim();
    if (!nm) return { ok: false, error: 'no_name' };
    const sh = ensureTab('أنواع الخدمة', ['id', 'الاسم', 'الحالة']);
    serviceTypesList(); // seeds defaults on an empty tab
    const t = table('أنواع الخدمة');
    let mx = 0;
    t.data.forEach(r => { const m = /^st(\d+)$/.exec(String(r[0])); if (m) mx = Math.max(mx, Number(m[1])); });
    const id = 'st' + (mx + 1);
    sh.appendRow([id, nm, 'نشط']);
    auditLog(sess.username, 'إضافة نوع خدمة', nm);
    return { ok: true, id: id };
  }

  if (a === 'editServiceType') {
    if (!need(sess, 'users')) return { ok: false, error: 'no_permission' };
    const t = table('أنواع الخدمة');
    for (let i = 0; i < t.data.length; i++) {
      if (String(t.data[i][0]) === String(b.id)) {
        const sh = sheet('أنواع الخدمة');
        const oldName = String(t.data[i][1]);
        const newName = b.name !== undefined && String(b.name).trim() ? String(b.name).trim() : oldName;
        if (newName !== oldName) sh.getRange(i + 2, 2).setValue(newName);
        if (b.archived !== undefined) sh.getRange(i + 2, 3).setValue(b.archived ? 'مؤرشف' : 'نشط');
        auditLog(sess.username, 'تعديل نوع خدمة', oldName + (newName !== oldName ? ' → ' + newName : '') + (b.archived === true ? ' (أرشفة)' : (b.archived === false ? ' (استعادة)' : '')));
        return { ok: true };
      }
    }
    return { ok: false, error: 'no_type' };
  }

  if (a === 'deleteServiceType') {
    if (!need(sess, 'users')) return { ok: false, error: 'no_permission' };
    const id = String(b.id || '');
    const t = table('أنواع الخدمة');
    const row = t.data.filter(r => String(r[0]) === id)[0];
    if (!row) return { ok: false, error: 'no_type' };
    // Attendance history is never deleted. A type with records is archived:
    // it leaves the selectors, every recorded day stays readable. Only a
    // type with zero records is removed outright.
    let records = 0;
    if (id === 'hymn') {
      records = table(ensureTab('حضور الألحان', ['الطفل', 'التاريخ', 'المجموعة', 'الدرس', 'الحالة', 'بواسطة', 'المسؤول']).getName()).data.filter(r => r[0]).length;
    } else {
      table(TAB.att).data.forEach(r => { if (r[0] && attKindOf(r) === id) records++; });
    }
    if (records > 0) {
      const sh = sheet('أنواع الخدمة');
      for (let i = 0; i < t.data.length; i++) {
        if (String(t.data[i][0]) === id) { sh.getRange(i + 2, 3).setValue('مؤرشف'); break; }
      }
      auditLog(sess.username, 'أرشفة نوع خدمة', String(row[1]) + ' (' + records + ' سجل محفوظ)');
      return { ok: true, archived: true, records: records };
    }
    for (let i = 0; i < t.data.length; i++) {
      if (String(t.data[i][0]) === id) {
        auditLog(sess.username, 'حذف نوع خدمة', String(row[1]));
        sheet('أنواع الخدمة').deleteRow(i + 2);
        return { ok: true, archived: false };
      }
    }
    return { ok: false, error: 'no_type' };
  }

  return { ok: false, error: 'unknown action' };
}
