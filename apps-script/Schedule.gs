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
  if (sess.role === 'admin') return all;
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
  if (['schedGet', 'schedSet', 'excAdd', 'excDel', 'cleanGet', 'cleanSet'].indexOf(String(a)) === -1) return null;
  const sess = auth(b);
  if (!sess) return { ok: false, error: 'not_logged_in' };
  if (sess.role === 'parent') return { ok: false, error: 'no_permission' };
  if (a === 'cleanGet' || a === 'cleanSet') {
    if (sess.role !== 'admin') return { ok: false, error: 'no_permission' };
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
    return { ok: true, fam: schedLoad_(), exc: excLoad_(), mine: mine, today: today, now: cairoNow('HH:mm'), dow: Number(cairoNow('u')) % 7 };
  }
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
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
function remTeachers_(cls) {
  const out = {};
  usersActive().forEach(u => {
    if (u.role !== 'servant') return;
    if (u.leader && leaderScoped(u)) { if (leaderCovers(u, cls)) out[u.username] = true; }
    else if (famTeachersList().some(x => x.cls === cls && x.teacher === u.username)) out[u.username] = true;
  });
  return Object.keys(out);
}
function remLeaders_(cls) {
  return usersActive().filter(u => u.role === 'servant' && u.leader && leaderScoped(u) && leaderCovers(u, cls)).map(u => u.username);
}
function reminderTick() {
  const date = cairoNow('yyyy-MM-dd');
  const nowMin = hm_(cairoNow('HH:mm'));
  const dow = Number(cairoNow('u')) % 7;
  const fam = schedLoad_(); const exc = excLoad_();
  const ids = Object.keys(fam);
  if (!ids.length) return;
  const clsName = {}; classesList().forEach(c => { clsName[c.id] = c.name; });
  const kidCls = {}; table(TAB.kids).data.forEach(r => { if (r[0]) kidCls[String(r[0])] = clsIdFromName(r[2]) || String(r[2]); });
  const rec = {};
  table(TAB.att).data.forEach(r => { if (isoDate(r[0]) === date) { const c = kidCls[String(r[1])]; if (c) rec[c + '|' + attKindOf(r)] = true; } });
  const WIN = 14;
  const fire = (t) => nowMin >= t && nowMin < t + WIN;
  ids.forEach(cid => {
    (fam[cid] || []).forEach(it => {
      if (it.day !== dow || excHas_(exc, date, it.svc, cid)) return;
      const f = hm_(it.from), e = hm_(it.to);
      const checkable = it.svc !== 'hymn';
      const done = checkable && !!rec[cid + '|' + it.svc];
      const who = remTeachers_(cid);
      const nm = clsName[cid] || '';
      const tag = 'rem_' + date + '_' + cid + '_' + it.svc + '_';
      if (fire(f - 90)) notify(who, 'remind', 'تذكير بالحضور', 'خدمة ' + nm + ' الساعة ' + it.from + '. جهّز تسجيل الحضور.', tag + 'a');
      if (fire(f) && !done) notify(who, 'remind', 'الخدمة بدأت', 'خدمة ' + nm + ' بدأت. سجّل الحضور.', tag + 'b');
      if (fire(e - 15) && checkable && !done) notify(who, 'remind', 'باقي ١٥ دقيقة', 'لسه ماتسجلش حضور ' + nm + '. الخدمة بتخلص ' + it.to + '.', tag + 'c');
      if (fire(e) && checkable && !done) notify(adminNames('').concat(remLeaders_(cid)), 'noatt', 'حضور ماتسجلش', nm + ': الخدمة خلصت من غير ما يتسجل حضور. مش بتتحسب غياب.', tag + 'd');
    });
  });
}
function installReminderTrigger() {
  ScriptApp.getProjectTriggers().forEach(t => { if (t.getHandlerFunction() === 'reminderTick') ScriptApp.deleteTrigger(t); });
  ScriptApp.getProjectTriggers().forEach(t => { if (t.getHandlerFunction() === 'cleanupTick') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('reminderTick').timeBased().everyMinutes(5).create();
  ScriptApp.newTrigger('cleanupTick').timeBased().everyDays(1).atHour(3).create();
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
  ids.forEach(cid => {
    const nm = clsName[cid] || '';
    const par = [];
    (kidsByCls[cid] || []).forEach(code => parentsOfKid(code).forEach(u => par.push(u)));
    notify(par, 'cancel', 'مفيش خدمة يوم ' + dn, 'مفيش خدمة ' + sn + ' ' + dtxt + ' لأسرة ' + nm + why + ' نشوفكم في الخدمة اللي بعدها.', 'xp:' + x.id + ':' + cid);
    notify(remTeachers_(cid), 'cancel', 'اتلغت خدمة أسرتك', 'خدمة ' + sn + ' ' + dtxt + ' (' + nm + ') اتلغت' + why + ' مش هتوصلك تذكيرات اليوم ده ومش هتتحسب لسه متسجلتش.', 'xt:' + x.id + ':' + cid);
    remLeaders_(cid).forEach(u => { (leaderFams[u] = leaderFams[u] || []).push(nm); });
  });
  Object.keys(leaderFams).forEach(u => {
    const l = leaderFams[u];
    notify([u], 'cancel', l.length > 1 ? 'اتلغت خدمة ' + l.length + ' أسر' : 'اتلغت خدمة أسرة', sn + ' ' + dtxt + ': ' + l.join('، ') + (x.reason ? '. السبب: ' + x.reason : '') + '. اتلغت بواسطة: ' + (x.byName || x.by || '') + '.', 'xl:' + x.id + ':' + u);
  });
}
