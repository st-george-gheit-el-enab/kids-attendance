/**
 * Family service times, cancelled days and reminders.
 * Separate file so Code.gs only needs one hook line at the top of handle():
 *   { const r = (typeof schedHandle === 'function') ? schedHandle(b) : null; if (r) return r; }
 * Data lives in the settings tab as two JSON values (keys famSched and svcExc).
 * Nothing here touches kids, users, attendance or sess_* properties.
 * Reminders are name-free: they name the family, never a child.
 */
const SCHED_KEY = 'famSched';
const EXC_KEY = 'svcExc';

function schedLoad_() { try { const o = JSON.parse(settingGetLive(SCHED_KEY, '{}')); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } }
function excLoad_() { try { const o = JSON.parse(settingGetLive(EXC_KEY, '[]')); return Array.isArray(o) ? o : []; } catch (e) { return []; } }
function hm_(s) { const m = /^(\d{1,2}):(\d{2})$/.exec(String(s || '')); if (!m) return -1; const h = Number(m[1]), n = Number(m[2]); return h < 24 && n < 60 ? h * 60 + n : -1; }

// Class ids this user may change times / cancel for.
function schedMine_(sess) {
  const all = classesList().map(c => c.id);
  // 12 Dec: an أب كاهن granted «إعدادات الخدمة» controls it app-wide, exactly like the admin.
  if (sess.role === 'admin' || (sess.priest && need(sess, 'famtimes'))) return all;
  if (sess.role !== 'servant') return [];
  if (leaderScoped(sess)) return all.filter(id => leaderCovers(sess, id));
  const mine = famTeachersList().filter(x => x.teacher === sess.username).map(x => x.cls);
  if (sess.cls && mine.indexOf(sess.cls) === -1) mine.push(sess.cls);
  return mine.filter(id => all.indexOf(id) !== -1);
}

function schedCheckItems_(list) {
  if (!Array.isArray(list) || list.length > 6) return 'bad_items';
  const svcOk = serviceTypesList().filter(s => !s.archived).map(s => s.id);
  const seenSvc = {};
  const out = [];
  for (let i = 0; i < list.length; i++) {
    const it = list[i] || {};
    const svc = String(it.svc || ''); const day = Number(it.day);
    const f = hm_(it.from), t = hm_(it.to);
    if (svcOk.indexOf(svc) === -1) return 'bad_service';
    if (!(day >= 0 && day <= 6 && day % 1 === 0)) return 'bad_day';
    if (f < 0 || t < 0 || t <= f) return 'bad_time';
    if (seenSvc[svc]) return 'one_day_per_service';
    seenSvc[svc] = 1;
    out.push({ svc: svc, day: day, from: ('0' + Math.floor(f / 60)).slice(-2) + ':' + ('0' + (f % 60)).slice(-2), to: ('0' + Math.floor(t / 60)).slice(-2) + ':' + ('0' + (t % 60)).slice(-2) });
  }
  for (let i = 0; i < out.length; i++) for (let j = i + 1; j < out.length; j++) {
    if (out[i].day === out[j].day && hm_(out[i].from) < hm_(out[j].to) && hm_(out[j].from) < hm_(out[i].to)) return 'overlap';
  }
  return out;
}

function schedHandle(b) {
  const a = b && b.action;
  { const fr = (typeof filesHandle === 'function') ? filesHandle(b) : null; if (fr) return fr; }
  if (['schedGet', 'schedSet', 'excAdd', 'excDel', 'cleanGet', 'cleanSet', 'evGet', 'evSave', 'evCancel', 'evRemove', 'evPay', 'evMine', 'evPhotoAdd', 'evPhotoDel'].indexOf(String(a)) === -1) return null;
  const sess = auth(b);
  if (!sess) return { ok: false, error: 'not_logged_in' };
  if (sess.mustChange) return { ok: false, error: 'must_change' };
  if (a === 'evMine') return evMine_(sess);
  if (sess.role === 'parent') return { ok: false, error: 'no_permission' };
  if (a === 'cleanGet' || a === 'cleanSet') {
    // 12 Dec: «مدة حفظ الملفات» optional for أب كاهن.
    if (sess.role !== 'admin' && !need(sess, 'retention')) return { ok: false, error: 'no_permission' };
    if (a === 'cleanSet') {
      const dd = Math.max(30, Math.min(3650, Math.floor(Number(b.delDays)) || 90));
      const rr = Math.max(7, Math.min(3650, Math.floor(Number(b.retDays)) || 30));
      settingSet('del_archive_days', String(dd)); settingSet('ret_archive_days', String(rr));
      try { auditLog(sess.username, 'مدة الاحتفاظ بالأرشيف', dd + ' / ' + rr); } catch (e) {}
    }
    return { ok: true, delDays: Math.max(30, Number(settingGetLive('del_archive_days', '90')) || 90), retDays: Math.max(7, Number(settingGetLive('ret_archive_days', '30')) || 30) };
  }
  const mine = schedMine_(sess);
  const today = cairoNow('yyyy-MM-dd');
  if (a === 'schedGet') {
    return { ok: true, fam: schedLoad_(), exc: excLoad_().concat(evExc_()), mine: mine, today: today, now: cairoNow('HH:mm'), dow: Number(cairoNow('u')) % 7 };
  }
  // His 2026-11-30 answer stays for family times and cancelled services: admin or أمين خدمة only.
  // Events (الرحلات) changed on 8 Dec 2026: an ostaz may add and cancel his own family's trips,
  // so event actions pass to evHandle_, which enforces the family scope itself.
  // 12 Dec: إعدادات الخدمة — الأدمن، أمين الخدمة (مرحلته) وأب الكاهن.
  const canManage = sess.role === 'admin' || !!sess.leader || (!!sess.priest && need(sess, 'famtimes'));
  if (!canManage && (a === 'schedSet' || a === 'excAdd' || a === 'excDel')) return { ok: false, error: 'no_permission' };
  // Speed (2026-12-03): evGet only reads, so it does not take the script lock.
  if (a === 'evGet') return evHandle_(a, b, sess, mine, today);
  // Photo actions do Drive work, so they run without the outer lock; evHandle_ takes a short
  // lock around the settings write only.
  if (a === 'evPhotoAdd' || a === 'evPhotoDel') { _reqTab = {}; _reqMisc = {}; return evHandle_(a, b, sess, mine, today); }
  const lock = LockService.getScriptLock();
  // never wait 20s and throw an HTML 'Lock timeout'; fail fast with JSON
  // the app can show, so the user sees a real error instead of a dead button.
  if (!lock.tryLock(12000)) return { ok: false, error: 'busy' };
  try {
    if (a === 'schedSet') {
      const cls = String(b.cls || '');
      if (mine.indexOf(cls) === -1) return { ok: false, error: 'no_permission' };
      const items = schedCheckItems_(b.items);
      if (typeof items === 'string') return { ok: false, error: items };
      const all = schedLoad_();
      const prev = all[cls] || [];
      items.forEach(it => { const p = prev.filter(x => x.svc === it.svc)[0]; it.since = p && p.since && p.day === it.day ? p.since : today; });
      if (items.length) all[cls] = items; else delete all[cls];
      settingSet(SCHED_KEY, JSON.stringify(all));
      try { auditLog(sess.username, 'مواعيد الأسرة', cls + ': ' + items.length); } catch (e) {}
      return { ok: true, fam: all };
    }
    if (String(a).indexOf('ev') === 0) { _reqTab = {}; _reqMisc = {}; return evHandle_(a, b, sess, mine, today); }
    if (a === 'excAdd') {
      const date = String(b.date || '');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date < today) return { ok: false, error: 'bad_date' };
      const svc = String(b.svc || 'school');
      const reason = String(b.reason || '').trim().slice(0, 80);
      const cls = Array.isArray(b.cls) ? b.cls.map(String) : [];
      const wantAll = !!b.all;
      if (wantAll && sess.role !== 'admin') return { ok: false, error: 'no_permission' };
      if (!wantAll && (!cls.length || cls.some(c => mine.indexOf(c) === -1))) return { ok: false, error: 'no_permission' };
      const list = excLoad_();
      const cut = Utilities.formatDate(new Date(Date.now() - 400 * 86400000), 'Africa/Cairo', 'yyyy-MM-dd');
      const keep = list.filter(x => x.date >= cut);
      keep.push({ id: Utilities.getUuid().slice(0, 8), date: date, svc: svc, all: wantAll, cls: wantAll ? [] : cls.slice(0, 80), reason: reason, by: sess.username, byName: sess.name });
      settingSet(EXC_KEY, JSON.stringify(keep));
      try { auditLog(sess.username, 'إلغاء خدمة', date + ' ' + svc + (reason ? ' (' + reason + ')' : '')); } catch (e) {}
      try { excNotify_(keep[keep.length - 1]); } catch (e) {}
      return { ok: true, exc: keep };
    }
    if (a === 'excDel') {
      const list = excLoad_();
      const x = list.filter(e => e.id === String(b.id))[0];
      if (!x) return { ok: true, exc: list };
      if (sess.role !== 'admin' && (x.all || x.cls.some(c => mine.indexOf(c) === -1))) return { ok: false, error: 'no_permission' };
      const rest = list.filter(e => e.id !== x.id);
      settingSet(EXC_KEY, JSON.stringify(rest));
      try { auditLog(sess.username, 'رجّع خدمة ملغية', x.date + ' ' + x.svc); } catch (e) {}
      return { ok: true, exc: rest };
    }
  } finally { try { lock.releaseLock(); } catch (e) {} }
  return null;
}

// ===== Reminders (time trigger every 5 minutes; install once with installReminderTrigger) =====
function excHas_(exc, date, svc, cls) { return exc.some(x => x.date === date && x.svc === svc && (x.all || x.cls.indexOf(cls) !== -1)); }
function remTeachers_(cls, pre) {
  const out = {};
  const _ua = (pre && pre.ua) || usersActive();
  const _ft = (pre && pre.ft) || famTeachersList();
  _ua.forEach(u => {
    if (u.role !== 'servant') return;
    if (u.leader && leaderScoped(u)) { if (leaderCovers(u, cls)) out[u.username] = true; }
    else if (_ft.some(x => x.cls === cls && x.teacher === u.username)) out[u.username] = true;
  });
  return Object.keys(out);
}
function remLeaders_(cls, pre) {
  return ((pre && pre.ua) || usersActive()).filter(u => u.role === 'servant' && u.leader && leaderScoped(u) && leaderCovers(u, cls)).map(u => u.username);
}
function reminderTick() {
  const date = cairoNow('yyyy-MM-dd');
  const nowMin = hm_(cairoNow('HH:mm'));
  const dow = Number(cairoNow('u')) % 7;
  try { evRemind_(date, nowMin); } catch (x) {}
  const fam = schedLoad_(); const exc = excLoad_().concat(evExc_());
  const ids = Object.keys(fam);
  if (!ids.length) { try { notifQFlushMem_(); } catch (e) {} return; }
  // Cheap first pass: nothing to send unless a service is inside a reminder window right now.
  // This is what makes a 5-minute tick cost two settings reads instead of a full sheet sweep.
  const WIN = 14;
  let due = false;
  for (let i = 0; i < ids.length && !due; i++) {
    const cid = ids[i];
    (fam[cid] || []).forEach(it => {
      if (due || it.day !== dow || excHas_(exc, date, it.svc, cid)) return;
      const f = hm_(it.from), e = hm_(it.to);
      [f - 90, f, e - 15].forEach(t => { if (t >= 0 && nowMin >= t && nowMin < t + WIN) due = true; });
    });
  }
  if (!due) { try { notifQFlushMem_(); } catch (e) {} return; }
  const clsName = {}; classesList().forEach(c => { clsName[c.id] = c.name; });
  const kidCls = {}; table(TAB.kids).data.forEach(r => { if (r[0]) kidCls[String(r[0])] = clsIdFromName(r[2]) || String(r[2]); });
  const rec = {};
  table(TAB.att).data.forEach(r => { if (isoDate(r[0]) === date) { const c = kidCls[String(r[1])]; if (c) rec[c + '|' + attKindOf(r)] = true; } });
  const _pre = { ua: usersActive(), ft: famTeachersList() };
  const fire = (t) => nowMin >= t && nowMin < t + WIN;
  ids.forEach(cid => {
    (fam[cid] || []).forEach(it => {
      if (it.day !== dow || excHas_(exc, date, it.svc, cid)) return;
      const f = hm_(it.from), e = hm_(it.to);
      const checkable = it.svc !== 'hymn';
      const done = checkable && !!rec[cid + '|' + it.svc];
      const who = remTeachers_(cid, _pre);
      const nm = clsName[cid] || '';
      const tag = 'rem_' + date + '_' + cid + '_' + it.svc + '_';
      if (fire(f - 90)) notify(who, 'remind', 'تذكير بالحضور', 'خدمة ' + nm + ' الساعة ' + it.from + '. جهّز تسجيل الحضور.', tag + 'a');
      if (fire(f) && !done) notify(who, 'remind', 'الخدمة بدأت', 'خدمة ' + nm + ' بدأت. سجّل الحضور.', tag + 'b');
      if (fire(e - 15) && checkable && !done) notify(who, 'remind', 'باقي ١٥ دقيقة', 'لسه ماتسجلش حضور ' + nm + '. الخدمة بتخلص ' + it.to + '.', tag + 'c');
    });
  });
  try { notifQFlushMem_(); } catch (e) {}
}

// «الخدمة خلصت من غير حضور»: an hourly background pass, and the same pass again the moment
// anyone opens the day log so the admin sees the state right away. Each run covers every service
// that ended since the previous run (never less than an hour, never more than six), so a missed
// run cannot silently skip a service. The tag keeps it to one message per class per service per
// day, and it goes to the supervisors plus that class's leaders only.
function noattTick_() {
  const nowMs = Date.now();
  let last = 0; try { last = Number(settingGetLive('noattLast', '0')) || 0; } catch (e) {}
  const look = Math.min(360, Math.max(60, last ? Math.round((nowMs - last) / 60000) : 60));
  const fam = schedLoad_(); const ids = Object.keys(fam);
  if (!ids.length) return 0;
  const exc = excLoad_().concat(evExc_());
  const clsName = {}; try { classesList().forEach(c => { clsName[c.id] = c.name; }); } catch (e) {}
  const kidCls = {}; table(TAB.kids).data.forEach(r => { if (r[0]) kidCls[String(r[0])] = clsIdFromName(r[2]) || String(r[2]); });
  const pre = { ua: usersActive(), ft: famTeachersList() };
  const nowMin = hm_(cairoNow('HH:mm'));
  let n = 0;
  n += noattScan_(cairoNow('yyyy-MM-dd'), nowMin, look, fam, ids, exc, clsName, kidCls, pre);
  if (nowMin < look) {
    const dt = new Date(cairoNow('yyyy-MM-dd') + 'T00:00:00Z');
    n += noattScan_(new Date(dt.getTime() - 86400000).toISOString().slice(0, 10), nowMin + 1440, look, fam, ids, exc, clsName, kidCls, pre);
  }
  try { settingSet('noattLast', String(nowMs)); } catch (e) {}
  try { notifQFlushMem_(); } catch (e) {}
  return n;
}
function noattScan_(date, nowMin, look, fam, ids, exc, clsName, kidCls, pre) {
  const dow = new Date(date + 'T12:00:00Z').getUTCDay();
  const rec = {};
  table(TAB.att).data.forEach(r => { if (isoDate(r[0]) === date) { const c = kidCls[String(r[1])]; if (c) rec[c + '|' + attKindOf(r)] = true; } });
  let n = 0;
  ids.forEach(cid => {
    (fam[cid] || []).forEach(it => {
      if (it.day !== dow || it.svc === 'hymn' || excHas_(exc, date, it.svc, cid)) return;
      const e = hm_(it.to);
      if (e < 0 || nowMin < e || nowMin - e > look) return;
      if (rec[cid + '|' + it.svc]) return;
      const nm = clsName[cid] || '';
      const tag = 'rem_' + date + '_' + cid + '_' + it.svc + '_';
      notify(adminNames('').concat(remLeaders_(cid, pre)), 'noatt', 'حضور ماتسجلش', nm + ': الخدمة خلصت من غير ما يتسجل حضور. مش بتتحسب غياب.', tag + 'd');
      n++;
    });
  });
  return n;
}
function ensureReminderTrigger_() {
  let pr; try { pr = PropertiesService.getScriptProperties(); } catch (e) { return; }
  if (pr.getProperty('remTrigV') === 'h1') return;
  // Additive only: nothing is deleted, so there is never a moment without a reminder trigger.
  const have = ScriptApp.getProjectTriggers().map(t => t.getHandlerFunction());
  if (have.indexOf('reminderTick') === -1) ScriptApp.newTrigger('reminderTick').timeBased().everyMinutes(5).create();
  if (have.indexOf('noattTick') === -1) ScriptApp.newTrigger('noattTick').timeBased().everyHours(1).create();
  if (have.indexOf('cleanupTick') === -1) ScriptApp.newTrigger('cleanupTick').timeBased().everyDays(1).atHour(3).create();
  pr.setProperty('remTrigV', 'h1');
}
function installReminderTrigger() {
  try { PropertiesService.getScriptProperties().deleteProperty('remTrigV'); } catch (e) {}
  ensureReminderTrigger_();
}

// ===== Daily self-clean: ONLY the two archive tabs and expired logins. Never kids, families, users or attendance. =====
function cleanupTick() {
  try { sweepSessions(); } catch (e) {}
  try {
    const days = Math.max(30, Number(settingGetLive('del_archive_days', '90')) || 90);
    const sh = sheet('أرشيف الحذف');
    if (sh && sh.getLastRow() > 1) {
      const cut = new Date(Date.now() - days * 86400000).toISOString();
      const v = sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues();
      for (let i = v.length - 1; i >= 0; i--) { const t = String(v[i][0]); if (/^\d{4}-\d{2}-\d{2}T/.test(t) && t < cut) sh.deleteRow(i + 2); }
    }
  } catch (e) {}
  try { retentionPruneArchive(); } catch (e) {}
  try { if (typeof ct2AutoArchive_ === 'function') ct2AutoArchive_(); } catch (e) {}
  try { if (typeof filesPurgeTick === 'function') filesPurgeTick(); } catch (e) {}
}

// ===== Cancel-day notice: name-free, to parents, teachers and leaders of the cancelled families that have this service that day =====
function excNotify_(x) {
  const dow = Number(Utilities.formatDate(new Date(x.date + 'T12:00:00+02:00'), 'Africa/Cairo', 'u')) % 7;
  const dn = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'][dow];
  const mn = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  const p = x.date.split('-'); const dtxt = dn + ' ' + Number(p[2]) + ' ' + mn[Number(p[1]) - 1];
  let sn = x.svc === 'school' ? 'مدارس أحد' : x.svc === 'hymn' ? 'الألحان' : x.svc;
  try { serviceTypesList().forEach(st => { if (st.id === x.svc) sn = st.name; }); } catch (e) {}
  const fam = schedLoad_();
  const clsName = {}; classesList().forEach(c => { clsName[c.id] = c.name; });
  const ids = (x.all ? Object.keys(fam) : x.cls).filter(c => (fam[c] || []).some(it => it.svc === x.svc && it.day === dow));
  if (!ids.length) return;
  const why = x.reason ? ' بسبب: ' + x.reason + '.' : '.';
  const kidsByCls = {};
  table(TAB.kids).data.forEach(r => { if (r[0]) { const c = clsIdFromName(r[2]) || String(r[2]); (kidsByCls[c] = kidsByCls[c] || []).push(String(r[0])); } });
  const leaderFams = {};
  const _pre = { ua: usersActive(), ft: famTeachersList() };
  ids.forEach(cid => {
    const nm = clsName[cid] || '';
    const par = [];
    (kidsByCls[cid] || []).forEach(code => parentsOfKid(code, _pre).forEach(u => par.push(u)));
    notify(par, 'cancel', 'مفيش خدمة يوم ' + dn, 'مفيش خدمة ' + sn + ' ' + dtxt + ' لأسرة ' + nm + why + ' نشوفكم في الخدمة اللي بعدها.', 'xp:' + x.id + ':' + cid);
    notify(remTeachers_(cid), 'cancel', 'اتلغت خدمة أسرتك', 'خدمة ' + sn + ' ' + dtxt + ' (' + nm + ') اتلغت' + why + ' مش هتوصلك تذكيرات اليوم ده ومش هتتحسب لسه متسجلتش.', 'xt:' + x.id + ':' + cid);
    remLeaders_(cid, _pre).forEach(u => { (leaderFams[u] = leaderFams[u] || []).push(nm); });
  });
  Object.keys(leaderFams).forEach(u => {
    const l = leaderFams[u];
    notify([u], 'cancel', l.length > 1 ? 'اتلغت خدمة ' + l.length + ' أسر' : 'اتلغت خدمة أسرة', sn + ' ' + dtxt + ': ' + l.join('، ') + (x.reason ? '. السبب: ' + x.reason : '') + '. اتلغت بواسطة: ' + (x.byName || x.by || '') + '.', 'xl:' + x.id + ':' + u);
  });
}

// ===== Events: trips, contests, holidays. Families, times, price and payments. Data in settings key svcEvents. =====
const EV_KEY = 'svcEvents';
// When an event is cancelled or deleted, give back the services it cancelled. Set to false to keep them cancelled.
const EV_RESTORE = true;
function evLoad_() { try { const o = JSON.parse(settingGetLive(EV_KEY, '[]')); return Array.isArray(o) ? o : []; } catch (e) { return []; } }
function evDow_(iso) { return Number(Utilities.formatDate(new Date(iso + 'T12:00:00+02:00'), 'Africa/Cairo', 'u')) % 7; }
// An event that overlaps a family's regular service counts as a cancelled service for that family that day.
function evExc_() {
  const out = [];
  try {
    const fam = schedLoad_();
    evLoad_().forEach(e => {
      if (e.cancelled) return;
      const dow = evDow_(e.date);
      (e.cls || []).forEach(c => {
        const t = (e.times && e.times[c]) || { from: e.from, to: e.to };
        (fam[c] || []).forEach(it => { if (it.day === dow && hm_(t.from) < hm_(it.to) && hm_(it.from) < hm_(t.to)) out.push({ id: 'ev:' + e.id + ':' + c + ':' + it.svc, date: e.date, svc: it.svc, all: false, cls: [c], reason: e.name, by: 'event', byName: 'فعالية' }); });
      });
    });
  } catch (x) {}
  return out;
}
function evConflicts_(c) {
  const fam = schedLoad_(); const dow = evDow_(c.date); const out = []; const exc = excLoad_();
  c.cls.forEach(cid => { const t = (c.times && c.times[cid]) || { from: c.from, to: c.to }; (fam[cid] || []).forEach(it => { if (it.day === dow && hm_(t.from) < hm_(it.to) && hm_(it.from) < hm_(t.to) && !excHas_(exc, c.date, it.svc, cid)) out.push(cid + ':' + it.svc); }); });
  return out;
}
// Cancel the chosen conflicting services for the event day (same record and notice as the cancel-day feature).
function evCancelSvcs_(ev, keys, sess, quiet) {
  const bySvc = {};
  keys.forEach(k => { const p = String(k).split(':'); if (p.length === 2) (bySvc[p[1]] = bySvc[p[1]] || []).push(p[0]); });
  const list = excLoad_(); const added = [];
  Object.keys(bySvc).forEach(svc => { const x = { id: Utilities.getUuid().slice(0, 8), date: ev.date, svc: svc, all: false, cls: bySvc[svc], reason: ev.name, by: sess.username, byName: sess.name, evId: ev.id }; list.push(x); added.push(x); });
  if (!added.length) return;
  settingSet(EXC_KEY, JSON.stringify(list));
  added.forEach(x => { try { auditLog(sess.username, 'إلغاء خدمة', x.date + ' ' + x.svc + ' (' + x.reason + ')'); } catch (e) {} if (!quiet) { try { excNotify_(x); } catch (e) {} } });
}
function evRestoreSvcs_(evId) {
  if (!EV_RESTORE) return;
  const list = excLoad_(); const rest = list.filter(x => x.evId !== evId);
  if (rest.length !== list.length) settingSet(EXC_KEY, JSON.stringify(rest));
}
// Parents see only their own child's trip info: when, going or not, paid amount.
function evMine_(sess) {
  if (sess.role !== 'parent') return { ok: false, error: 'no_permission' };
  const kid = String(sess.kid || ''); let kc = '';
  table(TAB.kids).data.forEach(r => { if (String(r[0]) === kid) kc = clsIdFromName(r[2]) || String(r[2]); });
  if (!kc) return { ok: true, events: [] };
  const cut = Utilities.formatDate(new Date(Date.now() - 14 * 86400000), 'Africa/Cairo', 'yyyy-MM-dd');
  const out = evLoad_().filter(e => e.date >= cut && (e.cls || []).indexOf(kc) !== -1).map(e => { const t = (e.times && e.times[kc]) || { from: e.from, to: e.to }; return { id: e.id, name: e.name, desc: e.desc || '', type: e.type, date: e.date, endDate: e.endDate || e.date, from: t.from, to: t.to, price: e.price || 0, going: !(e.off && e.off[kid]), paid: (e.pay && e.pay[kid]) || 0, cancelled: !!e.cancelled, reason: e.reason || '', photos: (e.photos || []).slice(0, 6) }; });
  return { ok: true, events: out };
}
function evClean_(raw, allIds) {
  const e = raw || {};
  const name = String(e.name || '').trim().slice(0, 60);
  if (!name) return 'bad_name';
  const type = ['trip', 'contest', 'holiday', 'other'].indexOf(e.type) !== -1 ? e.type : 'other';
  const date = String(e.date || '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return 'bad_date';
  // One trip = a start (date + time) and an end (date + time). The end may be a later day (بيات).
  const endDate = /^\d{4}-\d{2}-\d{2}$/.test(String(e.endDate || '')) ? String(e.endDate) : date;
  if (endDate < date) return 'bad_date';
  const f = hm_(e.from), t = hm_(e.to);
  if (f < 0 || t < 0) return 'bad_time';
  if (endDate === date && t <= f) return 'bad_time';
  const cls = (Array.isArray(e.cls) ? e.cls.map(String) : []).filter((c, i, a) => a.indexOf(c) === i && allIds.indexOf(c) !== -1).slice(0, 80);
  if (!cls.length) return 'no_families';
  const times = {};
  cls.forEach(c => { const x = e.times && e.times[c]; if (x && hm_(x.from) >= 0 && hm_(x.to) > hm_(x.from)) times[c] = { from: String(x.from), to: String(x.to) }; });
  const price = Math.max(0, Math.min(100000, Math.round(Number(e.price) || 0)));
  // His 8 Dec 2026 rule: every trip is paid, so a trip without a per-person price is not a trip.
  // The old screen never sent an end day, so it keeps working unchanged; the new form always sends
  // endDate, and only that path requires the price.
  if (type === 'trip' && price <= 0 && !!e.endDate) return 'bad_price';
  return { name: name, desc: String(e.desc || '').trim().slice(0, 120), type: type, date: date, endDate: endDate, from: String(e.from), to: String(e.to), stages: (Array.isArray(e.stages) ? e.stages.map(x => String(x).slice(0, 20)) : []).slice(0, 8), cls: cls, times: times, price: price };
}
function evFmtT_(hm) { const n = hm_(hm); if (n < 0) return hm; const h = Math.floor(n / 60), m = n % 60; const h12 = h % 12 === 0 ? 12 : h % 12; return h12 + ':' + ('0' + m).slice(-2) + (h >= 12 ? ' م' : ' ص'); }
function evDateTxt_(iso) {
  const dn = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'][evDow_(iso)];
  const mn = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  const p = iso.split('-'); return dn + ' ' + Number(p[2]) + ' ' + mn[Number(p[1]) - 1];
}
// kind: create | change | cancel | removed. Name-free: family names only, never a child.
// the recipient fan-out no longer runs inside the save. The save writes ONE job row and
// returns; the every-minute notifQueueFlush trigger expands it (evNotifyOrig_) and sends.
function evNotify_(e, kind, ids, reason, by) {
  if (!ids || !ids.length) return;
  try {
    const job = { id: e.id, name: e.name, date: e.date, endDate: e.endDate, from: e.from, to: e.to, price: e.price, desc: e.desc, times: e.times || {}, kind: kind, ids: ids, reason: reason || "", by: by || "" };
    notifQueueTab_().appendRow([cairoNow(), "", "evfan", "trip", JSON.stringify(job), "", 0]);
  } catch (x) {}
}
function evNotifyOrig_(e, kind, ids, reason, by) {
  if (!ids || !ids.length) return;
  const clsName = {}; classesList().forEach(c => { clsName[c.id] = c.name; });
  const kidsByCls = {};
  table(TAB.kids).data.forEach(r => { if (r[0]) { const c = clsIdFromName(r[2]) || String(r[2]); (kidsByCls[c] = kidsByCls[c] || []).push(String(r[0])); } });
  const _pre = { ua: usersActive(), ft: famTeachersList() };
  const stamp = Date.now();
  const what = e.name + ' ' + evDateTxt_(e.date);
  const leaderFams = {};
  ids.forEach(cid => {
    const nm = clsName[cid] || '';
    const t = (e.times && e.times[cid]) || { from: e.from, to: e.to };
    const endIso = e.endDate || e.date;
    const when = evDateTxt_(e.date) + ' من ' + evFmtT_(t.from) + (endIso !== e.date ? ' إلى ' + evDateTxt_(endIso) + ' ' + evFmtT_(t.to) : ' إلى ' + evFmtT_(t.to));
    const price = e.price ? ' السعر ' + e.price + ' جنيه للفرد.' : '';
    let pT, pB, tT, tB;
    if (kind === 'create') { pT = 'فعالية جديدة: ' + e.name; pB = e.name + (e.desc ? ' (' + e.desc + ')' : '') + ': ' + when + ' لأسرة ' + nm + '.' + price; tT = 'فعالية لأسرتك'; tB = pB; }
    else if (kind === 'change') { pT = 'اتغيرت فعالية ' + e.name; pB = 'فعالية ' + e.name + ' لأسرة ' + nm + ' بقت: ' + when + '.' + price; tT = 'اتغيرت فعالية لأسرتك'; tB = pB; }
    else if (kind === 'cancel') { pT = 'اتلغت فعالية ' + e.name; pB = 'اتلغت فعالية ' + what + ' لأسرة ' + nm + (reason ? ' بسبب: ' + reason : '') + '.'; tT = 'اتلغت فعالية لأسرتك'; tB = pB; }
    else { pT = 'تعديل في فعالية ' + e.name; pB = 'أسرة ' + nm + ' مبقتش ضمن فعالية ' + what + '.'; tT = pT; tB = pB; }
    const par = []; (kidsByCls[cid] || []).forEach(code => parentsOfKid(code).forEach(u => par.push(u)));
    const ref = 'ev' + kind + ':' + e.id + ':' + stamp + ':' + cid;
    notify(par, 'event', pT, pB, ref + 'p');
    notify(remTeachers_(cid, _pre), 'event', tT, tB, ref + 't');
    remLeaders_(cid).forEach(u => { (leaderFams[u] = leaderFams[u] || []).push(nm); });
  });
  Object.keys(leaderFams).forEach(u => {
    const l = leaderFams[u];
    const head = kind === 'create' ? 'فعالية جديدة: ' : kind === 'change' ? 'اتغيرت فعالية: ' : kind === 'cancel' ? 'اتلغت فعالية: ' : 'تعديل في فعالية: ';
    notify([u], 'event', head + e.name, what + ' (' + evFmtT_(e.from) + ' - ' + evFmtT_(e.to) + '): ' + l.join('، ') + (reason ? '. السبب: ' + reason : '') + (by ? '. بواسطة: ' + by : '') + '.', 'evl' + kind + ':' + e.id + ':' + stamp + ':' + u);
  });
}
// Trip permissions (his 12 Dec 11:58 brief): «يعمل رحلات» and «يشوف الرحلات» are two optional
// permissions for ostaz / أمين خدمة / أب كاهن; an admin always has both. A creator can always see
// his own trips. The legacy single 'events' grant keeps working and means both.
function evPerms_(sess) {
  const admin = !!sess && sess.role === 'admin';
  const has = k => !!sess && (sess.perms || []).indexOf(k) !== -1;
  const legacy = has('events');
  return { add: admin || legacy || has('tripAdd'), view: admin || legacy || has('tripView') || has('tripAdd') };
}
function evHandle_(a, b, sess, mine, today) {
  // Speed (2026-12-03): the events read for an admin needs neither the class list nor the kids sheet; skip those two reads there.
  // The priest follows everything, like an admin (his 8 Dec 2026 brief). Writes are still his own to make.
  const broad = sess.role === 'admin' || !!sess.priest;
  const allIds = (a === 'evGet' && broad) ? [] : classesList().map(c => c.id);
  const isAdmin = sess.role === 'admin';
  const list = evLoad_();
  const kidCls = {};
  if (!(a === 'evGet' && broad)) table(TAB.kids).data.forEach(r => { if (r[0]) kidCls[String(r[0])] = clsIdFromName(r[2]) || String(r[2]); });
  const inMine = c => mine.indexOf(c) !== -1;
  if (a === 'evGet') {
    const ep = evPerms_(sess);
    if (sess.role !== 'admin' && !ep.view) return { ok: false, error: 'no_permission' };
    const out = list.filter(e => broad || (e.cls || []).some(inMine)).map(e => {
      if (broad) return e;
      const copy = JSON.parse(JSON.stringify(e)); const pay = {}, off = {};
      Object.keys(e.pay || {}).forEach(k => { if (inMine(kidCls[k])) pay[k] = e.pay[k]; });
      Object.keys(e.off || {}).forEach(k => { if (inMine(kidCls[k])) off[k] = 1; });
      copy.pay = pay; copy.off = off; return copy;
    });
    return { ok: true, events: out, mine: mine };
  }
  if (a === 'evSave') {
    // Creating a trip needs «يعمل رحلات» (an admin always has it; an old 'events' grant counts).
    if (!evPerms_(sess).add) return { ok: false, error: 'no_permission' };
    const c = evClean_(b.ev, allIds);
    if (typeof c === 'string') return { ok: false, error: c };
    if (!broad && c.cls.some(x => !inMine(x))) return { ok: false, error: 'no_permission' };
    const conf = evConflicts_(c);
    const want = Array.isArray(b.cancelSvc) ? b.cancelSvc.map(String) : [];
    if (conf.some(k => want.indexOf(k) === -1)) return { ok: false, error: 'conflict' };
    if (conf.some(k => !broad && !inMine(k.split(':')[0]))) return { ok: false, error: 'no_permission' };
  const id = String((b.ev && b.ev.id) || '');
    const cid = String(b.cid || '').trim().slice(0, 40);
    if (!id && cid) { const dup = list.filter(e => String(e.cid || '') === cid)[0]; if (dup) return { ok: true, id: dup.id, dup: true, rev: Number(dup.rev) || 0 }; }
    const old = id ? list.filter(e => e.id === id)[0] : null;
    if (id && !old) return { ok: false, error: 'not_found' };
    // A retry after a lost reply must not overwrite an edit another session saved: the form
    // carries the revision it opened, and a newer stored revision is refused, not overwritten.
    if (old && b.exp !== undefined && b.exp !== null && String(b.exp) !== '') {
      if ((Number(old.rev) || 0) !== (Number(b.exp) || 0)) return { ok: false, error: 'changed', rev: Number(old.rev) || 0 };
    }
    if (old && !broad && (old.cls || []).some(x => !inMine(x))) return { ok: false, error: 'no_permission' };
    if (old && old.cancelled) return { ok: false, error: 'cancelled' };
    let ev, kind = 'create', removed = [];
    if (old) {
      ev = Object.assign({}, old, c);
      ev.rev = (Number(old.rev) || 0) + 1;
      const same = old.name === c.name && old.date === c.date && old.from === c.from && old.to === c.to && old.price === c.price && JSON.stringify(old.cls) === JSON.stringify(c.cls) && JSON.stringify(old.times || {}) === JSON.stringify(c.times);
      kind = same ? '' : 'change';
      removed = (old.cls || []).filter(x => c.cls.indexOf(x) === -1);
      const next = list.map(e => e.id === id ? ev : e);
      settingSet(EV_KEY, JSON.stringify(next));
    } else {
      ev = Object.assign({ id: Utilities.getUuid().slice(0, 8), pay: {}, off: {}, by: sess.username, byName: sess.name }, c);
      ev.rev = 1;
      if (cid) ev.cid = cid;
      list.push(ev);
      settingSet(EV_KEY, JSON.stringify(list.slice(-300))); }
    if (conf.length) { try { evCancelSvcs_(ev, conf, sess, !!b.noNotify); } catch (x) {} }
    try { auditLog(sess.username, old ? 'تعديل فعالية' : 'فعالية جديدة', ev.name + ' ' + ev.date); } catch (x) {}
    // «حفظ بدون إشعارات» (his 12 Dec 12:01 brief): the same save, with every notice skipped.
    if (!b.noNotify) { try { if (kind) evNotify_(ev, kind, ev.cls, '', sess.name); if (removed.length) evNotify_(ev, 'removed', removed, '', sess.name); } catch (x) {} }
    return { ok: true, id: ev.id, rev: Number(ev.rev) || 0 };
  }
  if (a === 'evPhotoAdd' || a === 'evPhotoDel') {
    const pid = String(b.id || '');
    const pe = list.filter(x => x.id === pid)[0];
    if (!pe) return { ok: false, error: 'not_found' };
    if (!broad && (pe.cls || []).some(x => !inMine(x))) return { ok: false, error: 'no_permission' };
    const photos = Array.isArray(pe.photos) ? pe.photos.slice() : [];
    // The Drive work (upload / trash) runs outside the script lock; the lock is taken only
    // for the short settings write, and the trip list is re-read inside it.
    if (a === 'evPhotoDel') {
      const fid = String(b.photo || '');
      if (photos.indexOf(fid) === -1) return { ok: true, photos: photos };
      const rest = photos.filter(x => x !== fid);
      const lk1 = LockService.getScriptLock();
      if (!lk1.tryLock(10000)) return { ok: false, error: 'busy' };
      try {
        const fresh = evLoad_(); const fe = fresh.filter(x => x.id === pid)[0];
        if (fe) { fe.photos = rest; settingSet(EV_KEY, JSON.stringify(fresh)); }
      } finally { lk1.releaseLock(); }
      try { DriveApp.getFileById(fid).setTrashed(true); } catch (x) {}
      try { const sh = ensureTab(FILES_TAB, FILES_HEAD); filesRows_().filter(r => r.id === fid).map(r => r.row).sort((p1, q1) => q1 - p1).forEach(rr => sh.deleteRow(rr)); } catch (x) {}
      try { auditLog(sess.username, 'حذف صورة رحلة', pe.name); } catch (x) {}
      return { ok: true, photos: rest };
    }
    if (photos.length >= 6) return { ok: false, error: 'too_many' };
    const mime = String(b.mime || '');
    if (!/^image\//.test(mime) || !FILES_MIME.test(mime)) return { ok: false, error: 'bad_type' };
    let bytes; try { bytes = Utilities.base64Decode(String(b.data || '')); } catch (x) { return { ok: false, error: 'bad_data' }; }
    if (!bytes.length || bytes.length > FILES_MAX_BYTES) return { ok: false, error: 'too_big' };
    if (!filesSniffOk_(mime, bytes)) return { ok: false, error: 'bad_type' };
    const nm = String(b.name || 'trip.jpg').replace(/[\\\/:*?"<>|\r\n]/g, '_').slice(0, 80) || 'trip.jpg';
    const f = filesFolder_().createFile(Utilities.newBlob(bytes, mime, nm));
    const lk2 = LockService.getScriptLock();
    if (!lk2.tryLock(10000)) { try { f.setTrashed(true); } catch (x) {} return { ok: false, error: 'busy' }; }
    try {
      const fresh = evLoad_(); const fe = fresh.filter(x => x.id === pid)[0];
      if (fe) { fe.photos = (Array.isArray(fe.photos) ? fe.photos.slice() : []).concat([f.getId()]); settingSet(EV_KEY, JSON.stringify(fresh)); }
    } finally { lk2.releaseLock(); }
    ensureTab(FILES_TAB, FILES_HEAD).appendRow([f.getId(), pe.date, 'event', pe.id, nm, mime, bytes.length, sess.username, Utilities.formatDate(new Date(), 'Africa/Cairo', 'yyyy-MM-dd HH:mm'), 'نعم']);
    try { auditLog(sess.username, 'صورة رحلة', pe.name); } catch (x) {}
    return { ok: true, id: f.getId(), photos: photos.concat([f.getId()]) };
  }
  const id = String(b.id || '');
  const e = list.filter(x => x.id === id)[0];
  if (!e) return { ok: false, error: 'not_found' };
  if (a === 'evCancel') {
    if (!evPerms_(sess).add) return { ok: false, error: 'no_permission' };
    if (!broad && (e.cls || []).some(x => !inMine(x))) return { ok: false, error: 'no_permission' };
    if (e.cancelled) return { ok: true };
    e.cancelled = true; e.reason = String(b.reason || '').trim().slice(0, 80);
    settingSet(EV_KEY, JSON.stringify(list));
    try { evRestoreSvcs_(e.id); } catch (x) {}
    try { auditLog(sess.username, 'إلغاء فعالية', e.name + ' ' + e.date); } catch (x) {}
    try { evNotify_(e, 'cancel', e.cls, e.reason, sess.name); } catch (x) {}
    return { ok: true };
  }
  if (a === 'evRemove') {
    if (!isAdmin) return { ok: false, error: 'no_permission' };
    // Archive FIRST (12 Dec) so a deleted trip can come back from «أرشيف الحذف»:
    // the whole trip object is kept, photos included (they go to the trash, not away).
    try {
      const stE = new Date().toISOString();
      const shE = archSheet_();
      shE.getRange(shE.getLastRow() + 1, 1, 1, 6).setValues([[stE, 'حذف فعالية', e.name + ' ' + e.date, JSON.stringify({ ev: e }), stE + '|حذف فعالية', 'event']]);
    } catch (xE) { return { ok: false, error: 'archive_failed' }; }
    // A deleted trip takes its photos with it: leaving the Drive files and their ملفات الأهل rows behind
    // shows up as orphan files nobody can open.
    try { evPhotosWipe_(e.photos); } catch (x) {}
    settingSet(EV_KEY, JSON.stringify(list.filter(x => x.id !== id)));
    try { evRestoreSvcs_(e.id); } catch (x) {}
    try { auditLog(sess.username, 'حذف فعالية', e.name + ' ' + e.date); } catch (x) {}
    return { ok: true };
  }
  if (a === 'evPay') {
    const kid = String(b.kid || ''); const kc = kidCls[kid];
    if (!kc || (e.cls || []).indexOf(kc) === -1 || (!isAdmin && !inMine(kc))) return { ok: false, error: 'no_permission' };
    e.pay = e.pay || {}; e.off = e.off || {};
    // A retry after a lost reply must never overwrite a newer payment another session saved:
    // the request carries the amount it saw (exp), and a mismatch is refused, not applied.
    if (b.paid !== undefined && b.paid !== null && b.exp !== undefined && b.exp !== null) {
      const nowPaid = Math.max(0, Math.round(Number(e.pay[kid] || 0) || 0));
      if (nowPaid !== Math.max(0, Math.round(Number(b.exp) || 0))) return { ok: false, error: 'changed', paid: nowPaid };
    }
    if (b.paid !== undefined && b.paid !== null) { const v = Math.max(0, Math.min(100000, Math.round(Number(b.paid) || 0))); if (v) e.pay[kid] = v; else delete e.pay[kid]; }
    if (b.going !== undefined && b.going !== null) { if (b.going) delete e.off[kid]; else e.off[kid] = 1; }
    settingSet(EV_KEY, JSON.stringify(list));
    try { auditLog(sess.username, 'دفعة فعالية', e.name + ' ' + kid); } catch (x) {}
    return { ok: true, pay: e.pay[kid] || 0, going: !e.off[kid] };
  }
  return { ok: false, error: 'bad_action' };
}

// Trip payment reminder to parents: 3 days and 1 day before, about 10:00 Cairo, only if the child is going and has not paid in full.
function evRemind_(date, nowMin) {
  if (!(nowMin >= 600 && nowMin < 614)) return;
  const evs = evLoad_().filter(e => !e.cancelled && e.type === 'trip' && e.price > 0);
  if (!evs.length) return;
  const kidCls = {};
  table(TAB.kids).data.forEach(r => { if (r[0]) kidCls[String(r[0])] = clsIdFromName(r[2]) || String(r[2]); });
  evs.forEach(e => {
    const left = Math.round((Date.parse(e.date + 'T12:00:00Z') - Date.parse(date + 'T12:00:00Z')) / 86400000);
    if (left !== 3 && left !== 1) return;
    Object.keys(kidCls).forEach(k => {
      if ((e.cls || []).indexOf(kidCls[k]) === -1 || (e.off && e.off[k])) return;
      const paid = Number((e.pay && e.pay[k]) || 0);
      if (paid >= e.price) return;
      const rest = e.price - paid;
      notify(parentsOfKid(k), 'event', 'تذكير دفع رحلة ' + e.name, 'باقي ' + rest + ' جنيه على ' + e.name + ' (' + evDateTxt_(e.date) + ').' + (paid ? ' اتدفع ' + paid + ' من ' + e.price + '.' : '') + ' من فضلكم تسليمها للأستاذ.', 'evrem:' + e.id + ':' + left + ':' + k);
    });
  });
}
/**
 * Parents' files: staff upload photos/PDFs for one child or one family, parents
 * of that child download them. Files live in ONE private Drive folder owned by
 * the script owner (never shared by link). Every read goes through this script,
 * which checks the role first. Index tab 'ملفات الأهل'. A daily job deletes
 * only files from this folder (and their index rows) older than the retention
 * setting (default 3 months). The sweep covers EVERY file in the app's file folder, indexed or not. Never touches kids, users, attendance or backups.
 */
const FILES_TAB = 'ملفات الأهل';
const FILES_HEAD = ['معرف الملف', 'التاريخ', 'النطاق', 'المرجع', 'الاسم', 'النوع', 'الحجم', 'بواسطة', 'الوقت', 'للأهل'];
const FILES_MAX_BYTES = 8 * 1024 * 1024;

// Magic-byte check: the payload's first bytes must match its declared type
// (2026-12-02 review), so an HTML/SVG/EXE renamed to .png can't be stored and
// served to parents as an image. Types with no reliable signature pass.
function filesSniffOk_(mime, bytes) {
  if (!bytes || !bytes.length) return false;
  const b = i => bytes[i] & 0xFF;
  const is = (...vals) => vals.every((v, i) => b(i) === v);
  const str = (off, t) => { for (let i = 0; i < t.length; i++) { if (b(off + i) !== t.charCodeAt(i)) return false; } return true; };
  switch (mime) {
    case 'image/jpeg': return is(0xFF, 0xD8, 0xFF);
    case 'image/png': return is(0x89, 0x50, 0x4E, 0x47);
    case 'image/gif': return str(0, 'GIF8');
    case 'image/webp': return str(0, 'RIFF') && str(8, 'WEBP');
    case 'image/heic':
    case 'image/heif': return str(4, 'ftyp');
    case 'application/pdf': return str(0, '%PDF');
    case 'audio/wav': return str(0, 'RIFF') && str(8, 'WAVE');
    case 'audio/mpeg': return str(0, 'ID3') || (b(0) === 0xFF && (b(1) & 0xE0) === 0xE0);
    case 'audio/mp4':
    case 'audio/x-m4a':
    case 'audio/aac': return str(4, 'ftyp') || (b(0) === 0xFF && (b(1) & 0xF0) === 0xF0);
    case 'application/msword': return is(0xD0, 0xCF, 0x11, 0xE0) || str(0, 'PK\x03\x04');
    case 'application/vnd.openxmlformats-officedocument.wordprocessingml.document':
    case 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet':
    case 'application/vnd.openxmlformats-officedocument.presentationml.presentation': return str(0, 'PK\x03\x04');
    default: return true;
  }
}
const FILES_MIME = /^(image\/(jpeg|png|webp|gif|heic|heif)|application\/pdf|text\/plain|audio\/(mpeg|mp4|x-m4a|aac|wav)|application\/vnd\.openxmlformats-officedocument\.(wordprocessingml\.document|spreadsheetml\.sheet|presentationml\.presentation)|application\/msword)$/;

function filesFolder_() {
  const id = String(settingGetLive('files_folder_id', '') || '');
  if (id) { try { const f = DriveApp.getFolderById(id); if (!f.isTrashed()) return f; } catch (e) {} }
  const f = DriveApp.createFolder('حضور الأطفال - ملفات الأهل (لا تحذف)');
  settingSet('files_folder_id', f.getId());
  return f;
}
function filesRows_() {
  const sh = ensureTab(FILES_TAB, FILES_HEAD);
  const n = sh.getLastRow();
  if (n < 2) return [];
  return sh.getRange(2, 1, n - 1, FILES_HEAD.length).getValues().map((r, i) => ({
    row: i + 2, id: String(r[0]), d: isoDate(r[1]), kind: String(r[2]), ref: String(r[3]), name: String(r[4]), mime: String(r[5]),
    size: Number(r[6]) || 0, by: String(r[7]), at: String(r[8]), vis: String(r[9]) === 'نعم'
  })).filter(x => x.id);
}
function filesKidCls_(code) {
  let c = '';
  table(TAB.kids).data.forEach(r => { if (String(r[0]) === String(code)) c = clsIdFromName(r[2]) || String(r[2]); });
  return c;
}
function filesPub_(x) { return { id: x.id, d: x.d, kind: x.kind, ref: x.ref, name: x.name, mime: x.mime, size: x.size, by: x.by, at: x.at, vis: x.vis }; }
// Can this staff session see/manage a row?
// Trash a trip's photos and delete their ملفات الأهل rows.
function evPhotosWipe_(photos) {
  const ids = Array.isArray(photos) ? photos.slice() : [];
  if (!ids.length) return;
  ids.forEach(function (fid) { try { DriveApp.getFileById(fid).setTrashed(true); } catch (x) {} });
  try {
    const sh = ensureTab(FILES_TAB, FILES_HEAD);
    filesRows_().filter(function (r) { return ids.indexOf(r.id) !== -1; }).map(function (r) { return r.row; }).sort(function (p1, q1) { return q1 - p1; }).forEach(function (rr) { sh.deleteRow(rr); });
  } catch (x) {}
}
function filesEvent_(id) {
  const l = evLoad_();
  for (let i = 0; i < l.length; i++) if (l[i].id === id) return l[i];
  return null;
}
function filesStaffCan_(sess, x, mine) {
  if (sess.role === 'admin' || sess.priest) return true;
  // Trip photos belong to the whole trip: only someone who can edit every family on it may manage them.
  if (x.kind === 'event') { const e = filesEvent_(x.ref); return !!e && (e.cls || []).length > 0 && (e.cls || []).every(c => mine.indexOf(c) !== -1); }
  const cls = x.kind === 'kid' ? filesKidCls_(x.ref) : x.ref;
  return !!cls && mine.indexOf(cls) !== -1;
}
// Which rows a parent may see: own child's files + family files marked for parents.
function filesParentRows_(sess) {
  const kid = String(sess.kid || '');
  if (!kid) return [];
  const cls = filesKidCls_(kid);
  const evOk = {};
  try { evLoad_().forEach(e => { if (!e.cancelled && (e.cls || []).indexOf(cls) !== -1) evOk[e.id] = 1; }); } catch (e2) {}
  return filesRows_().filter(x => x.vis && ((x.kind === 'kid' && x.ref === kid) || (x.kind === 'family' && x.ref === cls) || (x.kind === 'event' && !!evOk[x.ref])));
}
function filesStray_(cutIso, indexed) {
  // Files sitting in the app's folder that the index does not know: same retention applies, whatever their type.
  const out = []; const it = filesFolder_().getFiles();
  while (it.hasNext()) {
    const f = it.next(); const id = f.getId();
    if (indexed[id]) continue;
    if (Utilities.formatDate(f.getDateCreated(), 'Africa/Cairo', 'yyyy-MM-dd') < cutIso) out.push({ f: f, size: f.getSize() });
  }
  return out;
}
function filesPurge_() {
  const months = Math.max(1, Math.min(120, Math.floor(Number(settingGetLive('files_ret_months', '3'))) || 3));
  const d = new Date(); d.setMonth(d.getMonth() - months);
  const cut = Utilities.formatDate(d, 'Africa/Cairo', 'yyyy-MM-dd');
  const sh = ensureTab(FILES_TAB, FILES_HEAD);
  const rows = filesRows_().filter(x => x.d && x.d < cut);
  const folder = filesFolder_(); let n = 0;
  rows.sort((a, b) => b.row - a.row).forEach(x => {
    try { const f = DriveApp.getFileById(x.id); let inside = false; const ps = f.getParents(); while (ps.hasNext()) { if (ps.next().getId() === folder.getId()) inside = true; } if (inside) f.setTrashed(true); } catch (e) {}
    sh.deleteRow(x.row); n++;
  });
  try { const idx = {}; filesRows_().forEach(x => { idx[x.id] = true; }); filesStray_(cut, idx).forEach(x => { try { x.f.setTrashed(true); n++; } catch (e) {} }); } catch (eS) {}
  return n;
}
function filesPurgeTick() { try { filesPurge_(); } catch (e) {} }

function filesHandle(b) {
  const a = b && b.action;
  if (['fileUpload', 'fileList', 'fileGet', 'fileVis', 'fileDel', 'fileDays', 'fileRetGet', 'fileRetSet'].indexOf(String(a)) === -1) return null;
  const sess = auth(b);
  if (!sess) return { ok: false, error: 'not_logged_in' };
  if (sess.mustChange) return { ok: false, error: 'must_change' };
  const isParent = sess.role === 'parent';
  if (a === 'fileRetGet' || a === 'fileRetSet') {
    if (sess.role !== 'admin') return { ok: false, error: 'no_permission' };
    if (a === 'fileRetSet') {
      const m = Math.floor(Number(b.months));
      if (!(m >= 1 && m <= 120)) return { ok: false, error: 'bad_months' };
      settingSet('files_ret_months', String(m));
      try { auditLog(sess.username, 'مدة حفظ الملفات', String(m) + ' شهر'); } catch (e) {}
    }
    const months = Math.max(1, Math.min(120, Math.floor(Number(settingGetLive('files_ret_months', '3'))) || 3));
    const test = Math.max(1, Math.min(120, Math.floor(Number(b.preview)) || months));
    const d = new Date(); d.setMonth(d.getMonth() - test);
    const cut = Utilities.formatDate(d, 'Africa/Cairo', 'yyyy-MM-dd');
    const all = filesRows_(); const old = all.filter(x => x.d && x.d < cut);
    let sOld = [], sAll = [];
    try { const idx = {}; all.forEach(x => { idx[x.id] = true; }); sOld = filesStray_(cut, idx); sAll = filesStray_('9999-12-31', idx); } catch (eS) {}
    return { ok: true, months: months, total: all.length + sAll.length, old: old.length + sOld.length, oldBytes: old.reduce((s, x) => s + x.size, 0) + sOld.reduce((s, x) => s + x.size, 0), bytes: all.reduce((s, x) => s + x.size, 0) + sAll.reduce((s, x) => s + x.size, 0) };
  }
  if (isParent) {
    if (a === 'fileList') return { ok: true, files: filesParentRows_(sess).map(filesPub_) };
    if (a === 'fileGet') {
      const id = String(b.id || '');
      const x = filesParentRows_(sess).filter(r => r.id === id)[0];
      if (!x) return { ok: false, error: 'no_permission' };
      try { const bl = DriveApp.getFileById(id).getBlob(); return { ok: true, name: x.name, mime: x.mime, data: Utilities.base64Encode(bl.getBytes()) }; } catch (e) { return { ok: false, error: 'file_missing' }; }
    }
    return { ok: false, error: 'no_permission' };
  }
  const mine = schedMine_(sess);
  if (a === 'fileList') {
    const d = String(b.date || '');
    const rows = filesRows_().filter(x => (!d || x.d === d) && filesStaffCan_(sess, x, mine));
    rows.sort((p, q) => (q.at > p.at ? 1 : -1));
    return { ok: true, files: rows.slice(0, 300).map(filesPub_), mine: mine };
  }
  if (a === 'fileDays') {
    const seen = {}; filesRows_().forEach(x => { if (x.d && filesStaffCan_(sess, x, mine)) seen[x.d] = (seen[x.d] || 0) + 1; });
    return { ok: true, days: seen };
  }
  if (a === 'fileGet') {
    const id = String(b.id || '');
    const x = filesRows_().filter(r => r.id === id)[0];
    if (!x || !filesStaffCan_(sess, x, mine)) return { ok: false, error: 'no_permission' };
    try { const bl = DriveApp.getFileById(id).getBlob(); return { ok: true, name: x.name, mime: x.mime, data: Utilities.base64Encode(bl.getBytes()) }; } catch (e) { return { ok: false, error: 'file_missing' }; }
  }
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    if (a === 'fileUpload') {
      const date = String(b.date || '');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return { ok: false, error: 'bad_date' };
      const kind = String(b.kind || '') === 'family' ? 'family' : 'kid';
      const ref = String(b.ref || '');
      const cls = kind === 'kid' ? filesKidCls_(ref) : ref;
      if (!ref || !cls) return { ok: false, error: 'bad_target' };
      if (sess.role !== 'admin' && mine.indexOf(cls) === -1) return { ok: false, error: 'no_permission' };
      const mime = String(b.mime || '');
      if (!FILES_MIME.test(mime)) return { ok: false, error: 'bad_type' };
      let bytes;
      try { bytes = Utilities.base64Decode(String(b.data || '')); } catch (e) { return { ok: false, error: 'bad_data' }; }
      if (!bytes.length || bytes.length > FILES_MAX_BYTES) return { ok: false, error: 'too_big' };
      if (!filesSniffOk_(mime, bytes)) return { ok: false, error: 'bad_type' };
      const name = String(b.name || 'file').replace(/[\\\/:*?"<>|\r\n]/g, '_').slice(0, 80) || 'file';
      const f = filesFolder_().createFile(Utilities.newBlob(bytes, mime, name));
      ensureTab(FILES_TAB, FILES_HEAD).appendRow([f.getId(), date, kind, ref, name, mime, bytes.length, sess.username, Utilities.formatDate(new Date(), 'Africa/Cairo', 'yyyy-MM-dd HH:mm'), b.vis ? 'نعم' : '']);
      try { auditLog(sess.username, 'رفع ملف', date + ' ' + kind + ' ' + ref + (b.vis ? ' (للأهل)' : '')); } catch (e) {}
      return { ok: true, id: f.getId() };
    }
    const id = String(b.id || '');
    const x = filesRows_().filter(r => r.id === id)[0];
    if (!x || !filesStaffCan_(sess, x, mine)) return { ok: false, error: 'no_permission' };
    if (a === 'fileVis') {
      ensureTab(FILES_TAB, FILES_HEAD).getRange(x.row, 10).setValue(b.on ? 'نعم' : '');
      try { auditLog(sess.username, 'ظهور ملف للأهل', x.name + (b.on ? ' → يشوفه الأهل' : ' → مخفي')); } catch (e) {}
      return { ok: true };
    }
    if (a === 'fileDel') {
      // Only the uploader or an admin removes a file. It goes to the Drive bin (30-day recovery).
      // New rows carry the username; legacy rows carried the display name — accept both (2026-12-02).
      if (sess.role !== 'admin' && x.by !== sess.username && x.by !== (sess.name || sess.username)) return { ok: false, error: 'no_permission' };
      try { DriveApp.getFileById(id).setTrashed(true); } catch (e) {}
      ensureTab(FILES_TAB, FILES_HEAD).deleteRow(x.row);
      try { auditLog(sess.username, 'حذف ملف', x.name); } catch (e) {}
      return { ok: true };
    }
  } finally { try { lock.releaseLock(); } catch (e) {} }
  return { ok: false, error: 'unknown' };
}

// Run once from the editor to approve Drive and trigger access for this script.
function authorizeAll() {
  DriveApp.getRootFolder();
  ScriptApp.getProjectTriggers();
  return 'ok';
}

// Ported from production Version 148 (2026-12-10 pull). Production queues the
// family-event notification as a job row here; the repo's evNotify_ writes the
// same row inline, so this stays available for the queued path.
function notifJobQueue_(e, kind, ids, reason, by) {
  if (!ids || !ids.length) return 0;
  const job = { id: String((e && e.id) || ""), kind: String(kind || ""), ids: (ids || []).map(String), reason: String(reason || ""), by: String(by || "") };
  _QROWS_.push([cairoNow(), "", "evfan", "trip", JSON.stringify(job), "evfan:" + job.id + ":" + job.kind, 0]);
  return 1;
}

// The hourly trigger is created as 'noattTick' (see ensureReminderTrigger_), but the work lives in
// noattTick_. Without a plain-named entry point the hourly run dies in under two seconds with
// «Script function not found: noattTick», which is why the background pass only ever ran from the
// day-log path. This wrapper is the name the trigger calls.
function noattTick() { return noattTick_(); }
