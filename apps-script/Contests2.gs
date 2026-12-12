
// Contests v2: a self-contained module (own tabs, own actions). Hooked from handleCore by one line.
const CT2 = { c: 'مسابقات٢', p: 'مشتركون٢', q: 'أسئلة٢', s: 'نقاط٢' };
const CT2_H = {
  c: ['id', 'الاسم', 'النوع', 'الحالة', 'أنشئت', 'بواسطة'],
  p: ['المسابقة', 'المرجع', 'الاسم'],
  q: ['id', 'الفئة', 'المستوى', 'النقاط', 'السؤال', 'الصحيحة', 'خطأ١', 'خطأ٢', 'خطأ٣'],
  s: ['المسابقة', 'السؤال', 'اللاعب', 'النقاط', 'الوقت', 'بواسطة'],
};
function ct2Tab_(k) {
  let sh = ss().getSheetByName(CT2[k]);
  if (!sh) { sh = ss().insertSheet(CT2[k]); sh.getRange(1, 1, 1, CT2_H[k].length).setValues([CT2_H[k]]); }
  return sh;
}
const _ct2Mem = {};
function ct2Rows_(k) {
  if (_ct2Mem[k]) return _ct2Mem[k];
  const sh = ct2Tab_(k);
  const n = sh.getLastRow() - 1;
  if (n < 1) return (_ct2Mem[k] = []);
  return (_ct2Mem[k] = sh.getRange(2, 1, n, CT2_H[k].length).getValues());
}
function ct2DelRows_(k, pred) {
  const sh = ct2Tab_(k);
  const v = ct2Rows_(k);
  delete _ct2Mem[k];
  let removed = 0;
  for (let i = v.length - 1; i >= 0; i--) if (pred(v[i])) { sh.deleteRow(i + 2); removed++; }
  return removed;
}
function ct2Names_(mode) {
  const m = {};
  if (mode === 'family') table(TAB.classes).data.forEach(r => { m[String(r[0])] = String(r[1]); });
  else table(TAB.kids).data.forEach(r => { m[String(r[0])] = String(r[1]); });
  return m;
}
function ct2KidCount_(refs) {
  const want = {}; refs.forEach(x => { want[x] = 0; });
  table(TAB.kids).data.forEach(r => {
    const c = clsIdFromName(r[2]) || String(r[2]);
    if (c in want) want[c]++;
  });
  return want;
}
function ct2Board_(cid, mode) {
  const names = ct2Names_(mode);
  const parts = ct2Rows_('p').filter(r => String(r[0]) === cid);
  const pts = {};
  let asked = 0; const seenQ = {};
  ct2Rows_('s').forEach(r => {
    if (String(r[0]) !== cid) return;
    if (!seenQ[String(r[1])]) { seenQ[String(r[1])] = 1; asked++; }
    const p = String(r[2]);
    if (p) pts[p] = (pts[p] || 0) + Number(r[3] || 0);
  });
  const kc = mode === 'family' ? ct2KidCount_(parts.map(r => String(r[1]))) : null;
  const board = parts.map(r => {
    const ref = String(r[1]);
    const o = { ref: ref, name: names[ref] || String(r[2]), pts: pts[ref] || 0 };
    if (kc) o.kids = kc[ref] || 0;
    return o;
  });
  board.sort((a, b) => b.pts - a.pts || (a.name < b.name ? -1 : 1));
  return { board: board, asked: asked };
}
function ct2BoardResp_(id, cur, mode, mgr, can) {
  const bd = ct2Board_(id, mode);
  const used = {};
  ct2Rows_('s').forEach(r => { if (String(r[0]) === id) used[String(r[1])] = 1; });
  const cats = {};
  ct2Rows_('q').forEach(r => {
    const c = String(r[1]), l = Number(r[2]);
    if (!cats[c]) cats[c] = { cat: c, tot: [0, 0, 0], left: [0, 0, 0] };
    if (l >= 1 && l <= 3) { cats[c].tot[l - 1]++; if (!used[String(r[0])]) cats[c].left[l - 1]++; }
  });
  return { ok: true, contest: { id: id, name: String(cur[1]), mode: mode, finished: String(cur[3]) === 'finished' }, board: bd.board, asked: bd.asked, cats: Object.keys(cats).map(k => cats[k]), mgr: mgr, can: can };
}
function ct2DrawQ_(id, cat, lvl, skip) {
  const used = {};
  ct2Rows_('s').forEach(r => { if (String(r[0]) === id) used[String(r[1])] = 1; });
  (Array.isArray(skip) ? skip : []).forEach(x => { used[String(x)] = 1; });
  const pool = ct2Rows_('q').filter(r => String(r[1]) === cat && Number(r[2]) === lvl && !used[String(r[0])]);
  if (!pool.length) return { ok: true, empty: true };
  const r = pool[Math.floor(Math.random() * pool.length)];
  const ch = [String(r[5]), String(r[6]), String(r[7]), String(r[8])].map(t => ({ t: t, ok: t === String(r[5]) }));
  for (let i = ch.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const x = ch[i]; ch[i] = ch[j]; ch[j] = x; }
  return { ok: true, q: { id: String(r[0]), cat: cat, level: lvl, pts: Number(r[3]), q: String(r[4]), choices: ch.map(c => c.t), correct: ch.findIndex(c => c.ok) }, left: pool.length - 1 };
}
function ct2Can_(sess) { return { create: true, play: true, finish: true, reset: true }; }
// Scope: every role can do everything, but only inside the families it can see (kidScopeOk: admin all, أمين his stage+branch, أستاذ his assigned families).
function ct2KidCls_() {
  const m = {};
  table(TAB.kids).data.forEach(r => { m[String(r[0])] = clsIdFromName(r[2]) || String(r[2]); });
  return m;
}
// Who sees a contest (his 12:13 rule): an admin and an أب كاهن see every contest;
// an أمين خدمة sees the contests of his stages; an ostaz sees ANY contest one of his
// own families is in, whether he created it or not. No grants, no «صلاحيات المسابقة».
function ct2RefOk_(sess, mode, ref, kc) {
  if (sess.role === 'admin') return true;
  return mode === 'family' ? kidScopeOk(sess, ref) : kidScopeOk(sess, kc[ref] || '');
}
function ct2Access_(sess, c, parts, kc) {
  if (sess.role === 'admin') return true;
  if (sess.priest) return true;
  if (String(c[5]) === sess.username) return true;
  const mine = parts.filter(r => String(r[0]) === String(c[0]));
  if (!mine.length) return false;
  // أمين الخدمة: contests of his stages (his 12:13 rule). Stage only — a leader's
  // branch/sex filter is for attendance, not for who may see a contest.
  if (sess.leader) {
    const stg = cls => String(clsStage(cls) || '');
    const inStage = cls => { const st = stg(cls); if (!st) return false; return sess.leaderStage === 'كل المراحل' ? true : st === sess.leaderStage; };
    return mine.some(r => inStage(String(c[2]) === 'family' ? String(r[1]) : String(kc[r[1]] || '')));
  }
  return mine.some(r => ct2RefOk_(sess, String(c[2]), String(r[1]), kc));
}
// Auto-archive (his 12:13 rule): a finished contest older than two weeks leaves the list
// on its own and waits in «أرشيف الحذف» where it can be restored. A contest listed in the
// ct2Keep setting is never moved (the current «عيد ميلاد» is kept for now).
function ct2AutoArchive_() {
  const days = 14;
  let keep = [];
  try { keep = JSON.parse(settingGet('ct2Keep', '[]')) || []; } catch (e) {}
  const cut = Date.now() - days * 86400000;
  const cs = ct2Rows_('c').slice();
  const olds = cs.filter(r => {
    if (String(r[3]) !== 'finished') return false;
    if (keep.indexOf(String(r[0])) !== -1) return false;
    const t = Date.parse(String(r[4] || ''));
    return t && t < cut;
  });
  if (!olds.length) return 0;
  let moved = 0;
  olds.forEach(c => {
    const id = String(c[0]);
    const st = new Date().toISOString();
    const grp = st + '|أرشفة مسابقة';
    const rows = [];
    ['c', 'p', 's'].forEach(k => {
      ct2Rows_(k).forEach(r => {
        if (String(r[0]) !== id) return;
        rows.push([st, 'أرشفة مسابقة', String(c[1]) + ' @ ' + CT2[k], JSON.stringify(r.map(isoDate)), grp, 'contest']);
      });
    });
    try {
      if (rows.length) { const sh = archSheet_(); sh.getRange(sh.getLastRow() + 1, 1, rows.length, 6).setValues(rows); }
      ct2DelRows_('s', r => String(r[0]) === id);
      ct2DelRows_('p', r => String(r[0]) === id);
      ct2DelRows_('c', r => String(r[0]) === id);
      moved++;
      try { auditLog('system', 'أرشفة مسابقة', String(c[1]) + ' (عدّى عليها أكتر من أسبوعين)'); } catch (x) {}
    } catch (e) {}
  });
  return moved;
}
function ct2Handle_(b, a) {
  if (['ct2List', 'ct2Board', 'ct2Save', 'ct2Delete', 'ct2Reset', 'ct2Draw', 'ct2Award', 'ct2Undo', 'ct2Finish', 'ct2QList', 'ct2QAdd', 'ct2QEdit', 'ct2QDel', 'ct2QCatRename', 'ct2QCatDel'].indexOf(a) === -1) return null;
  if (a === 'ct2List' || a === 'ct2Board') _memoOn = true;
  const sess = auth(b);
  if (!sess) return { ok: false, error: 'not_logged_in' };
  if (sess.role === 'parent') return { ok: false, error: 'forbidden' };
  const can = ct2Can_(sess);
  const mgr = can.play || can.create || can.finish || can.reset;
  const writes = a !== 'ct2List' && a !== 'ct2Board' && a !== 'ct2QList';
    let lock = null;
  if (writes) { lock = LockService.getScriptLock(); lock.waitLock(800); }
  try {
    let _kc = null; const kcf = () => (_kc || (_kc = ct2KidCls_()));
    const crow = id => ct2Rows_('c').filter(r => String(r[0]) === id)[0];
    if (a === 'ct2List') {
      try { ct2AutoArchive_(); } catch (eAA) {}
      const parts0 = ct2Rows_('p');
      const cs = ct2Rows_('c').filter(r => String(r[3]) !== 'deleted' && ct2Access_(sess, r, parts0, (sess.role === 'admin' ? null : kcf())));
      const out = cs.map(r => {
        const mode = String(r[2]);
        const bd = ct2Board_(String(r[0]), mode);
        return { id: String(r[0]), name: String(r[1]), mode: mode, finished: String(r[3]) === 'finished', n: bd.board.length, asked: bd.asked, top: bd.board.slice(0, 3) };
      });
      return { ok: true, contests: out, mgr: mgr, can: can };
    }
    if (a === 'ct2QList' || a === 'ct2QAdd' || a === 'ct2QEdit' || a === 'ct2QDel' || a === 'ct2QCatRename' || a === 'ct2QCatDel') {
      const LVR = [[1, 5], [6, 10], [11, 15]];
      const qsh = ct2Tab_('q');
      const qrows = () => ct2Rows_('q');
      const clean = (v, n) => String(v == null ? '' : v).trim().slice(0, n);
      if (a === 'ct2QList') {
        return { ok: true, qs: qrows().map(r => ({ id: String(r[0]), cat: String(r[1]), lvl: Number(r[2]), pts: Number(r[3]), q: String(r[4]), ok: String(r[5]), w: [String(r[6]), String(r[7]), String(r[8])] })) };
      }
      if (a === 'ct2QAdd' || a === 'ct2QEdit') {
        const cat = clean(b.cat, 60), lvl = Number(b.lvl), q = clean(b.q, 300), okA = clean(b.ok, 120);
        const w = (Array.isArray(b.w) ? b.w : []).map(x => clean(x, 120));
        if (!cat || !q || !okA || w.length !== 3 || w.some(x => !x)) return { ok: false, error: 'bad_question' };
        if (!(lvl >= 1 && lvl <= 3)) return { ok: false, error: 'bad_level' };
        const pts = Math.max(LVR[lvl - 1][0], Math.min(LVR[lvl - 1][1], Math.round(Number(b.pts) || LVR[lvl - 1][0])));
        const qid = String(b.id || '');
        if (qrows().some(r => String(r[1]) === cat && String(r[4]) === q && String(r[0]) !== qid)) return { ok: false, error: 'dup_q' };
        if (a === 'ct2QAdd') {
          let maxN = 0;
          qrows().forEach(r => { const m = /^q(\d+)$/.exec(String(r[0])); if (m) maxN = Math.max(maxN, Number(m[1])); });
          const nid = 'q' + (maxN + 1);
          const rg = qsh.getRange(qsh.getLastRow() + 1, 1, 1, 9); rg.setNumberFormat('@'); rg.setValues([[nid, cat, lvl, pts, q, okA, w[0], w[1], w[2]]]);
          delete _ct2Mem['q'];
          auditLog(sess.username, 'مسابقة (جديدة): سؤال جديد', cat + ' · ' + nid);
          return { ok: true, id: nid };
        }
        const rows = qrows();
        for (let i = 0; i < rows.length; i++) if (String(rows[i][0]) === qid) {
          const rg = qsh.getRange(i + 2, 2, 1, 8); rg.setNumberFormat('@'); rg.setValues([[cat, lvl, pts, q, okA, w[0], w[1], w[2]]]);
          delete _ct2Mem['q'];
          auditLog(sess.username, 'مسابقة (جديدة): تعديل سؤال', cat + ' · ' + qid);
          return { ok: true };
        }
        return { ok: false, error: 'no_question' };
      }
      if (a === 'ct2QDel') {
        const n = ct2DelRows_('q', r => String(r[0]) === String(b.id || ''));
        if (n) auditLog(sess.username, 'مسابقة (جديدة): حذف سؤال', String(b.id));
        return { ok: n > 0, error: n ? undefined : 'no_question' };
      }
      if (a === 'ct2QCatRename') {
        const o = clean(b.old, 60), nn = clean(b.name, 60);
        if (!o || !nn) return { ok: false, error: 'bad_name' };
        const rows = qrows(); let n = 0;
        for (let i = 0; i < rows.length; i++) if (String(rows[i][1]) === o) { qsh.getRange(i + 2, 2).setValue(nn); n++; }
        delete _ct2Mem['q'];
        auditLog(sess.username, 'مسابقة (جديدة): تعديل فئة', o + ' > ' + nn + ' · ' + n);
        return { ok: true, n: n };
      }
      const cn = ct2DelRows_('q', r => String(r[1]) === clean(b.name, 60));
      auditLog(sess.username, 'مسابقة (جديدة): حذف فئة', clean(b.name, 60) + ' · ' + cn);
      return { ok: true, n: cn };
    }
    const id = String(b.id || '');
    if (a === 'ct2Save') {
      const name = String(b.name || '').trim().slice(0, 60);
      const mode = b.mode === 'family' ? 'family' : 'individual';
      let refs = Array.isArray(b.refs) ? b.refs.map(String) : [];
      refs = refs.filter((x, i) => x && refs.indexOf(x) === i);
      if (!name) return { ok: false, error: 'no_name' };
      if (mode === 'family' && refs.length < 2) return { ok: false, error: 'few_families' };
      if (mode === 'individual' && refs.length < 1) return { ok: false, error: 'few_players' };
      const names = ct2Names_(mode);
      if (refs.some(x => !(x in names))) return { ok: false, error: 'bad_ref' };
      if (refs.some(x => !ct2RefOk_(sess, mode, x, (sess.role === 'admin' ? null : kcf())))) return { ok: false, error: 'out_of_scope' };
      let cid = id;
      if (cid) {
        const cur = crow(cid);
        if (!cur || String(cur[3]) === 'deleted' || !ct2Access_(sess, cur, ct2Rows_('p'), (sess.role === 'admin' ? null : kcf()))) return { ok: false, error: 'no_contest' };
        if (String(cur[2]) !== mode && ct2Rows_('s').some(r => String(r[0]) === cid)) return { ok: false, error: 'mode_locked' };
        const sh = ct2Tab_('c');
        const rows = ct2Rows_('c');
        for (let i = 0; i < rows.length; i++) if (String(rows[i][0]) === cid) sh.getRange(i + 2, 2, 1, 2).setValues([[name, mode]]);
        ct2DelRows_('p', r => String(r[0]) === cid);
      } else {
        cid = 'ct' + Utilities.getUuid().replace(/-/g, '').slice(0, 8);
        ct2Tab_('c').appendRow([cid, name, mode, 'active', Utilities.formatDate(new Date(), 'Africa/Cairo', 'yyyy-MM-dd HH:mm'), sess.username]);
      }
      const ps = ct2Tab_('p');
      if (refs.length) ps.getRange(ps.getLastRow() + 1, 1, refs.length, 3).setValues(refs.map(x => [cid, x, names[x]]));
      auditLog(sess.username, 'مسابقة (جديدة): حفظ', name + ' · ' + mode + ' · ' + refs.length);
      return { ok: true, id: cid };
    }
    const cur = crow(id);
    if (!cur || String(cur[3]) === 'deleted' || !ct2Access_(sess, cur, ct2Rows_('p'), (sess.role === 'admin' ? null : kcf()))) return { ok: false, error: 'no_contest' };
    const mode = String(cur[2]);
    if (a === 'ct2Board') return ct2BoardResp_(id, cur, mode, mgr, can);
    if (a === 'ct2Delete') {
      // Archive FIRST (12 Dec): a deleted contest must be restorable from «أرشيف الحذف»
      // exactly like users/families/kids — contest row, its families and its points.
      const stA = new Date().toISOString();
      const grpA = stA + '|حذف مسابقة';
      const archA = [];
      ['c', 'p', 's'].forEach(k => {
        ct2Rows_(k).forEach(r => {
          if (String(r[0]) !== id) return;
          archA.push([stA, 'حذف مسابقة', String(cur[1]) + ' @ ' + CT2[k], JSON.stringify(r.map(isoDate)), grpA, 'contest']);
        });
      });
      try {
        if (archA.length) { const shA = archSheet_(); shA.getRange(shA.getLastRow() + 1, 1, archA.length, 6).setValues(archA); }
      } catch (eA) { return { ok: false, error: 'archive_failed' }; }
      const removed = ct2DelRows_('s', r => String(r[0]) === id);
      ct2DelRows_('p', r => String(r[0]) === id);
      ct2DelRows_('c', r => String(r[0]) === id);
      auditLog(sess.username, 'مسابقة (جديدة): حذف', String(cur[1]) + ' · ' + removed);
      return { ok: true };
    }
    if (a === 'ct2Reset') {
      const removed = ct2DelRows_('s', r => String(r[0]) === id);
      { const sh0 = ct2Tab_('c'); const rw = ct2Rows_('c'); for (let i = 0; i < rw.length; i++) if (String(rw[i][0]) === id) sh0.getRange(i + 2, 4).setValue('active'); }
      auditLog(sess.username, 'مسابقة (جديدة): بدء من جديد', String(cur[1]) + ' · ' + removed);
      return { ok: true, removed: removed };
    }
    if (a === 'ct2Finish') {
      const fin = !!b.finished;
      const sh = ct2Tab_('c');
      const rows = ct2Rows_('c');
      for (let i = 0; i < rows.length; i++) if (String(rows[i][0]) === id) sh.getRange(i + 2, 4).setValue(fin ? 'finished' : 'active');
      auditLog(sess.username, fin ? 'مسابقة (جديدة): إنهاء' : 'مسابقة (جديدة): إعادة فتح', String(cur[1]));
      return { ok: true, finished: fin };
    }
    if ((a === 'ct2Draw' || a === 'ct2Award' || a === 'ct2Undo' || a === 'ct2Reset') && String(cur[3]) === 'finished') return { ok: false, error: 'finished' };
    if (a === 'ct2Draw') return ct2DrawQ_(id, String(b.cat || ''), Number(b.level), b.skip);
    if (a === 'ct2Award') {
      const qid = String(b.qid || '');
      let refs = Array.isArray(b.refs) ? b.refs.map(String) : (b.ref ? [String(b.ref)] : []);
      refs = refs.filter((x, i) => x && refs.indexOf(x) === i);
      const q = ct2Rows_('q').filter(r => String(r[0]) === qid)[0];
      if (!q) return { ok: false, error: 'no_question' };
      if (ct2Rows_('s').some(r => String(r[0]) === id && String(r[1]) === qid)) return { ok: false, error: 'already_used' };
      const pr = ct2Rows_('p');
      if (refs.some(x => !pr.some(r => String(r[0]) === id && String(r[1]) === x))) return { ok: false, error: 'bad_ref' };
      const now = Utilities.formatDate(new Date(), 'Africa/Cairo', 'yyyy-MM-dd HH:mm:ss');
      const rowsOut = refs.length ? refs.map(x => [id, qid, x, Number(q[3]), now, sess.username]) : [[id, qid, '', 0, now, sess.username]];
      const sh = ct2Tab_('s');
      sh.getRange(sh.getLastRow() + 1, 1, rowsOut.length, 6).setValues(rowsOut);
      delete _ct2Mem['s'];
      const res = { ok: true, pts: refs.length ? Number(q[3]) : 0, n: refs.length };
      if (b.next && b.next.cat) { res.board = ct2BoardResp_(id, cur, mode, mgr, can); res.draw = ct2DrawQ_(id, String(b.next.cat), Number(b.next.level), null); }
      return res;
    }
    if (a === 'ct2Undo') {
      const sh = ct2Tab_('s');
      const v = ct2Rows_('s');
      let lastQ = null, n = 0;
      for (let i = v.length - 1; i >= 0; i--) {
        if (String(v[i][0]) !== id) continue;
        if (lastQ === null) lastQ = String(v[i][1]);
        if (String(v[i][1]) === lastQ) { sh.deleteRow(i + 2); n++; }
      }
      delete _ct2Mem['s'];
      return { ok: true, undone: n > 0 };
    }
    return { ok: false, error: 'unknown action' };
  } finally { if (lock) lock.releaseLock(); }
}
// Seeding helpers (run from the editor, never exposed as actions).
function ct2AddQs_(rows) {
  const sh = ct2Tab_('q');
  const have = {};
  let maxN = 0;
  ct2Rows_('q').forEach(r => { have[String(r[1]) + '|' + String(r[4])] = 1; const m = /^q(\d+)$/.exec(String(r[0])); if (m) maxN = Math.max(maxN, Number(m[1])); });
  const out = [];
  rows.forEach(x => {
    if (have[x[0] + '|' + x[3]]) return;
    maxN++;
    out.push(['q' + maxN, x[0], x[1], x[2], x[3], x[4], x[5], x[6], x[7]]);
  });
  if (out.length) sh.getRange(sh.getLastRow() + 1, 1, out.length, 9).setValues(out);
  return out.length;
}
function ct2SeedContest_() {
  const have = ct2Rows_('c').some(r => String(r[1]) === 'عيد ميلاد');
  if (have) return 0;
  ct2Tab_('c').appendRow(['ct' + Utilities.getUuid().replace(/-/g, '').slice(0, 8), 'عيد ميلاد', 'family', 'active', Utilities.formatDate(new Date(), 'Africa/Cairo', 'yyyy-MM-dd HH:mm'), 'system']);
  ct2Tab_('p'); ct2Tab_('q'); ct2Tab_('s');
  return 1;
}
