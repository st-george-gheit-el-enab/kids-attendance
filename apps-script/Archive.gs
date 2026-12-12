// Delete archive (2026-12-02). Additive file: reads «أرشيف الحذف» and adds three
// admin actions (archList / archRestore / archPurge) plus closeAccount_, the shared
// "close an account for good" path used by delete-requests and self-delete.
// Existing writers (deleteKid / deleteUser / purgeRun / bulkDelete) keep their
// 4-column rows: group = clustered by (مصدر + time proximity), type = classified
// from مصدر/هدف. New writes from this file add group/type columns.
const TAB_ARCH = 'أرشيف الحذف';
const ARCH_HEAD = ['وقت', 'مصدر', 'هدف', 'الصف', 'المجموعة', 'النوع'];
const ARCH_ACTIONS = ['archList', 'archRestore', 'archPurge'];

function archSheet_() {
  const sh = ensureTab(TAB_ARCH, ARCH_HEAD);
  // older rows have 4 columns; add the two new headers once
  try { if (String(sh.getRange(1, 5).getValue()) !== 'المجموعة') sh.getRange(1, 5, 1, 2).setValues([['المجموعة', 'النوع']]); } catch (e) {}
  return sh;
}

function archTypeOf_(src, target) {
  if (String(target || '').indexOf('@ ' + TAB.classes) !== -1) return 'family';
  if (String(target || '').indexOf('@ ' + TAB.users) !== -1) return 'user';
  if (String(target || '').indexOf('@ ' + TAB.kids) !== -1) return 'kid';
  if (String(target || '').indexOf('حساب ولي أمر ') === 0) return 'user';
  if (src === 'حذف طفل') return 'kid';
  if (src === 'حذف مستخدم') return 'user';
  if (src === 'حذف أسرة' || src === TAB.classes) return 'family';
  if (src === TAB.kids) return 'kid';
  if (src === 'المسابقات' || src === 'نقاط المسابقات') return 'comp';
  if (src === 'حذف مسابقة' || String(target || '').indexOf('@ ' + CT2.c) !== -1) return 'contest';
  if (src === 'حذف فعالية') return 'event';
  return 'other';
}

function archRead_() {
  const sh = archSheet_();
  const v = sh.getDataRange().getValues();
  const rows = [];
  for (let i = 1; i < v.length; i++) {
    const r = v[i];
    if (!r[0]) continue;
    rows.push({ row: i + 1, time: String(r[0]), src: String(r[1] || ''), target: String(r[2] || ''), json: String(r[3] || ''), group: String(r[4] || ''), type: String(r[5] || '') });
  }
  return { sh: sh, rows: rows };
}

// Cluster rows into restorable groups: explicit group column wins; otherwise rows
// with the same مصدر within 90 seconds of each other belong to one batch.
function archGroups_(rows) {
  rows.forEach(x => { if (!x.type) x.type = archTypeOf_(x.src, x.target); });
  const groups = {};
  const order = [];
  rows.forEach(x => { if (x.group) { if (!groups[x.group]) { groups[x.group] = []; order.push(x.group); } groups[x.group].push(x); } });
  const loose = rows.filter(x => !x.group).sort((a, b) => a.time < b.time ? -1 : 1);
  let cur = null, curKey = '', curT = 0;
  loose.forEach(x => {
    const t = Date.parse(x.time) || 0;
    if (!cur || x.src !== curKey || Math.abs(t - curT) > 90000) {
      curKey = x.src; curT = t; cur = [];
      const gid = x.time + '|' + x.src;
      groups[gid] = cur; order.push(gid);
    }
    curT = t;
    cur.push(x);
  });
  return order.map(gid => {
    const items = groups[gid].sort((a, b) => a.time < b.time ? -1 : 1);
    const pri = ['family', 'kid', 'user', 'comp', 'other'];
    let rep = items[0];
    items.forEach(x => { if (pri.indexOf(x.type) < pri.indexOf(rep.type)) rep = x; });
    return { id: gid, time: rep.time, type: rep.type, count: items.length, items: items, rep: rep };
  }).sort((a, b) => a.time < b.time ? 1 : -1);
}

function archSummary_(g) {
  let name = '', detail = '';
  try {
    const vals = JSON.parse(g.rep.json);
    if (g.type === 'user') { name = String(vals[1] || ''); detail = String(vals[0] || ''); }
    else if (g.type === 'kid') { name = String(vals[1] || ''); detail = String(vals[0] || ''); }
    else if (g.type === 'family') { name = String(vals[1] || ''); detail = String(vals[0] || ''); }
    else if (g.type === 'comp') { name = String(vals[1] || vals[0] || ''); }
    else if (g.type === 'contest') { name = String(vals[1] || vals[0] || ''); }
    else if (g.type === 'event') { const ev = vals.ev || {}; name = String(ev.name || ''); detail = String(ev.date || ''); }
    else { name = g.rep.src; detail = g.rep.target; }
  } catch (e) { name = g.rep.target || g.rep.src; }
  return { group: g.id, time: g.time, type: g.type, count: g.count, name: name, detail: detail, src: g.rep.src };
}

function archTargetTab_(x) {
  const m = /@ (.+)$/.exec(x.target || '');
  if (m && ss().getSheetByName(m[1])) return m[1];
  if (String(x.target || '').indexOf('حساب ولي أمر ') === 0) return TAB.users;
  const base = String(x.src || '').replace(/\s*\[(delete|strip)\]\s*$/, '');
  if (ss().getSheetByName(base)) return base;
  return '';
}

function archHandle(b) {
  const a = b && b.action;
  if (ARCH_ACTIONS.indexOf(a) === -1) return null;
  const sess = auth(b);
  if (!sess) return { ok: false, error: 'not_logged_in' };
  if (sess.mustChange) return { ok: false, error: 'must_change' };
  // 12 Dec: «المحذوفات» is optional for أب كاهن too (his «مفيش ✗» rule).
  if (sess.role !== 'admin' && !need(sess, 'archive')) return { ok: false, error: 'no_permission' };
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(800)) return { ok: false, error: 'busy' };
  try { return archRun_(a, b, sess); } finally { try { lock.releaseLock(); } catch (e) {} }
}

function archRun_(a, b, sess) {
  const R = archRead_();
  const groups = archGroups_(R.rows);

  if (a === 'archList') {
    const f = String(b.type || 'all');
    let list = groups.map(g => archSummary_(g));
    if (f !== 'all') list = list.filter(x => x.type === f);
    const counts = { all: groups.length };
    groups.forEach(g => { counts[g.type] = (counts[g.type] || 0) + 1; });
    return { ok: true, items: list.slice(0, 100), counts: counts };
  }

  const g = groups.filter(x => x.id === String(b.group || ''))[0];
  if (!g) return { ok: false, error: 'no_group' };

  if (a === 'archPurge') {
    if (b.confirm !== true) return { ok: false, error: 'confirm_required' };
    const rows = g.items.map(x => x.row).sort((x, y) => y - x);
    rows.forEach(rw => R.sh.deleteRow(rw));
    auditLog(sess.username, 'حذف نهائي من الأرشيف', archSummary_(g).name + ' (' + rows.length + ' صف)');
    return { ok: true, purged: rows.length };
  }

  if (a === 'archRestore') {
    // parents first (families), then kids, then users, then everything else
    const pri = { family: 0, user: 1, kid: 2, contest: 3, event: 3, comp: 3, other: 4 };
    const items = g.items.slice().sort((x, y) => (pri[x.type] - pri[y.type]));
    const out = { ok: true, restored: 0, skipped: [], left: 0 };
    const doneRows = [];
    items.forEach(x => {
      let vals;
      try { vals = JSON.parse(x.json); } catch (e) { out.skipped.push({ row: x.row, reason: 'bad_json' }); return; }
      // Trips live in a settings JSON, not a tab: put the trip object back and pull
      // its photos out of the trash (only the files that still exist).
      if (x.type === 'event') {
        const ev = vals.ev || null;
        if (!ev || !ev.id) { out.skipped.push({ row: x.row, reason: 'bad_json' }); return; }
        const cur = evLoad_();
        if (cur.some(z => z.id === ev.id)) { out.skipped.push({ row: x.row, reason: 'exists', name: ev.name }); return; }
        ev.photos = (ev.photos || []).filter(fid => { try { const f = DriveApp.getFileById(fid); if (f.isTrashed()) f.setTrashed(false); return true; } catch (eP) { return false; } });
        cur.push(ev);
        settingSet(EV_KEY, JSON.stringify(cur));
        try { evRestoreSvcs_(ev.id); } catch (eS) {}
        out.restored++; doneRows.push(x.row); return;
      }
      const stripM = /\[(strip)\]/.exec(x.src);
      const tab = archTargetTab_(x);
      if (!tab) { out.skipped.push({ row: x.row, reason: 'no_tab' }); return; }
      const sh = ss().getSheetByName(tab);
      const data = sh.getDataRange().getValues();
      if (stripM) {
        // pre-edit snapshot of a row that still exists: put the stripped list back
        const hit = data.findIndex((r, i) => i > 0 && String(r[0]) === String(vals[0]));
        if (hit < 0) { out.skipped.push({ row: x.row, reason: 'no_row' }); return; }
        sh.getRange(hit + 1, 4).setValue(String(vals[3] || ''));
        out.restored++; doneRows.push(x.row); return;
      }
      // conflict checks per tab kind
      if (tab === TAB.kids && data.some((r, i) => i > 0 && String(r[0]) === String(vals[0]))) { out.skipped.push({ row: x.row, reason: 'exists', id: String(vals[0]), name: String(vals[1] || '') }); return; }
      if (tab === TAB.kids) {
        // Orphan guard: never restore a kid whose family/class row is gone
        // (skipped earlier in this run or deleted separately).
        const famId = String(vals[2] || '').trim();
        const famRows = ss().getSheetByName(TAB.classes).getDataRange().getValues();
        const famOk = !famId || famRows.some((r, i) => i > 0 && (String(r[0]) === famId || String(r[1]) === famId));
        if (!famOk) { out.skipped.push({ row: x.row, reason: 'no_family', id: String(vals[0]), name: String(vals[1] || '') }); return; }
      }
      if (tab === TAB.users && data.some((r, i) => i > 0 && String(r[0]).trim().toLowerCase() === String(vals[0]).trim().toLowerCase())) { out.skipped.push({ row: x.row, reason: 'exists', id: String(vals[0]), name: String(vals[1] || '') }); return; }
      if (tab === TAB.classes && data.some((r, i) => i > 0 && String(r[0]) === String(vals[0]))) { out.skipped.push({ row: x.row, reason: 'exists', id: String(vals[0]), name: String(vals[1] || '') }); return; }
      // generic duplicate guard: identical row already present
      const sig = JSON.stringify(vals);
      if (data.some((r, i) => i > 0 && JSON.stringify(r.map(isoDate)) === sig)) { out.skipped.push({ row: x.row, reason: 'duplicate' }); return; }
      sh.appendRow(vals);
      out.restored++; doneRows.push(x.row);
    });
    doneRows.sort((x, y) => y - x).forEach(rw => R.sh.deleteRow(rw));
    try { delete _memo['famTeachersList']; delete _memo['classesList']; } catch (e) {}
    auditLog(sess.username, 'استرجاع من الأرشيف', archSummary_(g).name + ' (رجع ' + out.restored + ' من ' + g.count + ')');
    out.left = g.count - doneRows.length;
    return out;
  }
  return null;
}

// Shared "close this account for good": archive the row, drop family assignments,
// delete the row, sign the account out everywhere. Callers do their own guards
// (last-admin, self-delete, permission) before calling this.
function closeAccount_(email, byWho) {
  const row = findUserRow(email);
  if (!row) return { ok: false, error: 'no_user' };
  const stamp = new Date().toISOString();
  archSheet_().appendRow([stamp, 'حذف مستخدم', String(row.v[0]) + ' @ ' + TAB.users, JSON.stringify(row.v.map(isoDate)), stamp + '|حذف مستخدم', 'user']);
  auditLog(byWho || 'system', 'حذف مستخدم', String(row.v[1]) + ' (' + String(row.v[0]) + ')');
  sheet(TAB.users).deleteRow(row.row);
  try {
    const shFT = ensureTab('تكليف الأسر', ['الأسرة', 'النوع', 'الاستاذ', 'الصلاحيات']);
    const vFT = shFT.getDataRange().getValues();
    for (let iFT = vFT.length - 1; iFT >= 1; iFT--) { if (String(vFT[iFT][2]) === String(row.v[0])) shFT.deleteRow(iFT + 1); }
    try { delete _memo['famTeachersList']; } catch (eM) {}
  } catch (eFT) {}
  try { revokeUserSessions(String(row.v[0]), ''); } catch (eS) {}
  return { ok: true };
}
