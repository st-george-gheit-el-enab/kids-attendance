// Guardian requests (2026-12-01). Additive file: one new tab and five actions.
// 2026-12-02 v7: kind delreq (guardian account-deletion request) + admin accept/reject.
// «ده مش ابني» (kind notmine) and «ابني مش ظاهر» (kind missing). The admin
// suggests a child for a «missing» request; the child is attached to the
// guardian account ONLY when that guardian answers yes. Hooked from handleInner_.
const TAB_GREQ = 'طلبات أولياء الأمور';
const GREQ_HEAD = ['id', 'النوع', 'ولي الأمر', 'كود الطفل', 'النص', 'الحالة', 'الطفل المقترح', 'أُنشئ', 'آخر تحديث', 'تعامل معاه'];
const GREQ_ACTIONS = ['greqCreate', 'greqList', 'greqPropose', 'greqAnswer', 'greqResolve', 'guardianKidSearch', 'guardianClaimKid', 'greqAdminAdd', 'guardianSibMatch'];

function greqNow_() { return Utilities.formatDate(new Date(), 'Africa/Cairo', 'yyyy-MM-dd HH:mm'); }
function greqRead_() {
  const sh = ensureTab(TAB_GREQ, GREQ_HEAD);
  const v = sh.getDataRange().getValues();
  const rows = [];
  for (let i = 1; i < v.length; i++) {
    const r = v[i];
    if (!r[0]) continue;
    // Cells may hold real Dates (Sheets auto-parses date-like appends);
    // normalize to the same 'yyyy-MM-dd HH:mm' text the sweep parses.
    const cd = r[7] instanceof Date ? Utilities.formatDate(r[7], 'Africa/Cairo', 'yyyy-MM-dd HH:mm') : String(r[7] || '');
    const up = r[8] instanceof Date ? Utilities.formatDate(r[8], 'Africa/Cairo', 'yyyy-MM-dd HH:mm') : String(r[8] || '');
    rows.push({ row: i + 1, id: String(r[0]), kind: String(r[1]), parent: String(r[2]).trim().toLowerCase(), kidCode: String(r[3] || ''), text: String(r[4] || ''), status: String(r[5] || 'open'), propKid: String(r[6] || ''), created: cd, updated: up });
  }
  return { sh: sh, rows: rows };
}
function greqKid_(code) {
  if (!code) return null;
  const kt = table(TAB.kids);
  for (let i = 0; i < kt.data.length; i++) {
    const r = kt.data[i];
    if (String(r[0]) !== String(code)) continue;
    const cid = clsIdFromName(r[2]) || String(r[2]);
    const c = classObj(cid) || {};
    return { i: i, r: r, info: { code: String(r[0]), name: String(r[1]), nameEn: String(r[14] || ''), birthday: r[3] instanceof Date ? Utilities.formatDate(r[3], 'Africa/Cairo', 'yyyy-MM-dd') : String(r[3] || ''), cls: cid, clsName: String(c.name || r[2] || ''), stage: String(c.stage || ''), year: Number(c.year || 0) || 0 } };
  }
  return null;
}
function greqOut_(x, withProp) {
  const o = { id: x.id, kind: x.kind, parent: x.parent, kidCode: x.kidCode, text: x.text, status: x.status, propKid: x.propKid, created: x.created, updated: x.updated };
  if (withProp && x.propKid) { const k = greqKid_(x.propKid); if (k) o.prop = k.info; }
  if (x.kind === 'delreq') { const acc = guardianAccountOfEmail(x.parent); o.parentName = acc ? String(acc.v[1] || '') : ''; o.kidsCount = acc ? String(acc.v[3] || '').split(',').map(s => s.trim()).filter(Boolean).length : 0; }
  return o;
}
function greqNormAr_(s) {
  return String(s || '').toLowerCase()
    .replace(/[ً-ٟـ]/g, '')
    .replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
    .replace(/[^ء-ي0-9a-z ]/g, ' ').replace(/\s+/g, ' ').trim();
}
function greqCopyAddr_(fromCode, toCode) {
  try {
    const ADN = 'عناوين الأطفال';
    const ash = ensureTab(ADN, ['الطفل', 'العنوان', 'خط العرض', 'خط الطول', 'الحالة', 'ملاحظة', 'المستخدم', 'الوقت']);
    const at = table(ADN);
    let sA = null, tRow = -1;
    for (let i = 0; i < at.data.length; i++) { if (String(at.data[i][0]) === String(fromCode)) sA = at.data[i]; if (String(at.data[i][0]) === String(toCode)) tRow = i + 2; }
    if (sA && (String(sA[1] || '') || String(sA[2] || '') || String(sA[3] || ''))) {
      if (tRow > 0) { ash.getRange(tRow, 2).setValue(String(sA[1] || '')); ash.getRange(tRow, 3).setValue(String(sA[2] || '')); ash.getRange(tRow, 4).setValue(String(sA[3] || '')); }
      else ash.appendRow([String(toCode), String(sA[1] || ''), String(sA[2] || ''), String(sA[3] || ''), String(sA[4] || ''), '', 'system', greqNow_()]);
    }
  } catch (e) {}
}
// Shared "move kid onto a guardian account" copy: guardian fields + duplicate
// columns 9/10 + shared address. Mirrors v74 linkSibling; kid data untouched.
function greqMoveKid_(sess, code, me, k) {
  const acc = guardianAccountOfEmail(me);
  if (!acc) return { ok: false, error: 'no_account' };
  const codes = String(acc.v[3]).split(',').map(s => s.trim()).filter(Boolean);
  const srcCode = codes.filter(c => c !== code)[0] || '';
  const src = greqKid_(srcCode);
  moveKidToAccount(code, me);
  const ksh = sheet(TAB.kids);
  if (src) {
    ksh.getRange(k.i + 2, 5).setValue(String(src.r[4] || ''));
    ksh.getRange(k.i + 2, 6).setValue(String(src.r[5] || ''));
    ksh.getRange(k.i + 2, 9).setValue(String(src.r[8] || ''));
    ksh.getRange(k.i + 2, 10).setValue(String(src.r[9] || ''));
    ksh.getRange(k.i + 2, 16).setValue(String(src.r[15] || ''));
    ksh.getRange(k.i + 2, 18).setValue(String(src.r[17] || ''));
  }
  ksh.getRange(k.i + 2, 17).setValue(me);
  if (srcCode) greqCopyAddr_(srcCode, code);
  return { ok: true };
}


function greqPhoneNat_(v) {
  let d = String(v || '').replace(/\D/g, '');
  while (d.length > 10 && d.indexOf('0') === 0) d = d.slice(1);
  if (d.length >= 12 && d.indexOf('20') === 0) d = d.slice(2);
  if (d.length === 11 && d.indexOf('0') === 0) d = d.slice(1);
  return d;
}
function guardReqHandle(b) {
  const a = b && b.action;
  if (GREQ_ACTIONS.indexOf(a) === -1) return null;
  const sess = auth(b);
  if (!sess) return { ok: false, error: 'not_logged_in' };
  if (sess.mustChange) return { ok: false, error: 'must_change' };
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try { return guardReqRun_(a, b, sess); } finally { try { lock.releaseLock(); } catch (e) {} }
}
function guardReqRun_(a, b, sess) {
  const me = String(sess.username).trim().toLowerCase();
  const isParent = sess.role === 'parent';
  const staff = !isParent && canSibling(sess);
  const R = greqRead_();
  const find = id => R.rows.filter(x => x.id === String(b.id || ''))[0] || null;
  const now = greqNow_();

  if (a === 'greqCreate') {
    if (!isParent) return { ok: false, error: 'no_permission' };
    const kind = String(b.kind || '');
    let code = '', text = '';
    if (kind === 'notmine') {
      code = String(b.kidCode || '');
      if ((sess.kids || []).indexOf(code) === -1) return { ok: false, error: 'no_kid' };
      const dup = R.rows.filter(x => x.parent === me && x.kind === 'notmine' && x.kidCode === code && x.status === 'open')[0];
      if (dup) return { ok: true, id: dup.id, dup: true };
    } else if (kind === 'missing') {
      text = String(b.text || '').replace(/[ \t]+/g, ' ').trim().slice(0, 400);
      if (text.length < 3) return { ok: false, error: 'bad_text' };
      if (R.rows.filter(x => x.parent === me && x.kind === 'missing' && x.status !== 'done').length >= 5) return { ok: false, error: 'too_many' };
    } else if (kind === 'delreq') {
      const accD = guardianAccountOfEmail(me);
      if (!accD || !String(accD.v[3] || '').trim()) return { ok: false, error: 'no_kids_use_selfdelete' };
      const dupD = R.rows.filter(x => x.parent === me && x.kind === 'delreq' && x.status === 'open')[0];
      if (dupD) return { ok: true, id: dupD.id, dup: true };
    } else return { ok: false, error: 'bad_kind' };
    const id = 'G' + Date.now().toString(36) + String(Math.floor(Math.random() * 900) + 100);
    // Text format first: Sheets auto-parses date-like strings into Date cells
    // (skewing created by the sheet tz); keep them as literal text.
    const rgN = R.sh.getRange(R.sh.getLastRow() + 1, 1, 1, 10); rgN.setNumberFormat('@'); rgN.setValues([[id, kind, me, code, text, 'open', '', now, now, '']]);
    auditLog(me, kind === 'notmine' ? 'بلاغ: ده مش ابني' : 'طلب: ابني مش ظاهر', id + (code ? ' ' + code : ''));
    if (kind === 'delreq') { const accN = guardianAccountOfEmail(me); notify(adminNames(''), 'delreq', 'طلب حذف حساب', String(accN ? accN.v[1] : me) + ' طلب حذف حسابه', 'delreq:' + id); }
    return { ok: true, id: id };
  }

  if (a === 'greqList') {
    if (isParent) return { ok: true, reqs: R.rows.filter(x => x.parent === me && x.status !== 'done').map(x => greqOut_(x, true)) };
    if (!staff) return { ok: false, error: 'no_permission' };
    // Scope (2026-12-02 review): a request names a parent (email) and often a
    // kid. Admin / users-perm see all. An ordinary ostaz sees a request only
    // when its kid belongs to a family in his scope; a «missing» request with
    // no kid yet stays visible (he is the one who finds the kid) but with the
    // parent's email masked.
    const seeAll = sess.role === 'admin' || need(sess, 'users');
    const inScope = x => {
      const kc = x.kidCode || x.propKid || '';
      if (!kc) return 'nokid';
      const k = greqKid_(kc);
      return (k && kidScopeOk(sess, k.info.cls)) ? 'yes' : 'no';
    };
    const rows = R.rows.filter(x => {
      if (x.status === 'done') return false;
      if (seeAll) return true;
      return inScope(x) !== 'no';
    });
    return { ok: true, reqs: rows.map(x => { const o = greqOut_(x, true); if (!seeAll && inScope(x) === 'nokid') o.parent = String(x.parent).slice(0, 2) + '\u2026'; return o; }) };
  }

  if (a === 'greqPropose') {
    if (!staff) return { ok: false, error: 'no_permission' };
    const x = find();
    if (!x || x.kind !== 'missing') return { ok: false, error: 'no_request' };
    if (x.status !== 'open' && x.status !== 'declined' && x.status !== 'waiting') return { ok: false, error: 'bad_state' };
    const k = greqKid_(String(b.kid || ''));
    if (!k) return { ok: false, error: 'no_kid' };
    if (!kidScopeOk(sess, k.info.cls)) return { ok: false, error: 'no_permission' };
    if (normGuardianEmail(k.r[16]) === x.parent) return { ok: false, error: 'already_his' };
    const rgW = R.sh.getRange(x.row, 6, 1, 5); rgW.setNumberFormat('@'); rgW.setValues([['waiting', k.info.code, x.created, now, sess.username]]);
    auditLog(sess.username, 'اقتراح طفل لولي أمر', x.id + ' ← ' + k.info.code + ' لـ ' + x.parent);
    return { ok: true };
  }

  if (a === 'greqAnswer') {
    if (!isParent) return { ok: false, error: 'no_permission' };
    const x = find();
    if (!x || x.parent !== me) return { ok: false, error: 'no_request' };
    if (x.status !== 'waiting' || !x.propKid) return { ok: false, error: 'bad_state' };
    if (b.yes !== true) {
      const rgW = R.sh.getRange(x.row, 6, 1, 4); rgW.setNumberFormat('@'); rgW.setValues([['declined', x.propKid, x.created, now]]);
      auditLog(me, 'ولي الأمر قال لأ', x.id + ' ' + x.propKid);
      return { ok: true, status: 'declined' };
    }
    const k = greqKid_(x.propKid);
    if (!k) return { ok: false, error: 'no_kid' };
    const mv = greqMoveKid_(sess, k.info.code, me, k);
    if (!mv.ok) return mv;
    const rgW = R.sh.getRange(x.row, 6, 1, 4); rgW.setNumberFormat('@'); rgW.setValues([['accepted', x.propKid, x.created, now]]);
    auditLog(me, 'ولي الأمر أكد إن ده ابنه', x.id + ' ' + x.propKid);
    return { ok: true, status: 'accepted' };
  }

  if (a === 'greqResolve') {
    if (!staff) return { ok: false, error: 'no_permission' };
    const x = find();
    if (!x) return { ok: false, error: 'no_request' };
    // Same scope as greqList: closing someone else's out-of-scope request is
    // refused (2026-12-02 review). «missing» with no kid yet: admin/users only.
    if (!(sess.role === 'admin' || need(sess, 'users'))) {
      const kcR = x.kidCode || x.propKid || '';
      const kR = kcR ? greqKid_(kcR) : null;
      if (!kR || !kidScopeOk(sess, kR.info.cls)) return { ok: false, error: 'no_permission' };
    }
    const op = String(b.op || 'close');
    if (x.kind === 'delreq') {
      if (op !== 'accept' && op !== 'reject') return { ok: false, error: 'must_decide' };
      if (x.status !== 'open') return { ok: false, error: 'bad_state' };
      if (op === 'accept') {
        const rc = closeAccount_(x.parent, sess.username);
        if (!rc.ok) return rc;
        auditLog(sess.username, 'قبول طلب حذف حساب', x.id + ' لـ ' + x.parent);
        const rgW = R.sh.getRange(x.row, 6, 1, 5); rgW.setNumberFormat('@'); rgW.setValues([['done', '', x.created, now, sess.username]]);
        PropertiesService.getScriptProperties().deleteProperty('delreq_ntf_' + x.id);
        PropertiesService.getScriptProperties().deleteProperty('delreq_warn27_' + x.id);
        greqDismissNotifs_(x.id);
        notify([x.parent], 'delreq', 'طلب حذف حسابك', 'اتقبّل طلبك واتقفل حسابك نهائيًا', '');
        return { ok: true, closed: true };
      }
      auditLog(sess.username, 'رفض طلب حذف حساب', x.id + ' لـ ' + x.parent);
      const rgW = R.sh.getRange(x.row, 6, 1, 5); rgW.setNumberFormat('@'); rgW.setValues([['done', '', x.created, now, sess.username]]);
      PropertiesService.getScriptProperties().deleteProperty('delreq_ntf_' + x.id);
      PropertiesService.getScriptProperties().deleteProperty('delreq_warn27_' + x.id);
      greqDismissNotifs_(x.id);
      notify([x.parent], 'delreq', 'طلب حذف حسابك', 'اترفض طلبك وحسابك شغال عادي', '');
      return { ok: true, rejected: true };
    }
    if (op === 'again') {
      if (x.kind !== 'missing') return { ok: false, error: 'bad_state' };
      const rgW = R.sh.getRange(x.row, 6, 1, 4); rgW.setNumberFormat('@'); rgW.setValues([['open', '', x.created, now]]);
      return { ok: true };
    }
    const rgW = R.sh.getRange(x.row, 6, 1, 5); rgW.setNumberFormat('@'); rgW.setValues([['done', x.propKid, x.created, now, sess.username]]);
    auditLog(sess.username, 'قفل طلب ولي أمر', x.id);
    return { ok: true };
  }


  if (a === 'guardianKidSearch') {
    // Parent searches for his child by name (fuzzy) or his own phone. Results
    // are masked until he confirms: first two letters + age + family only.
    if (!isParent) return { ok: false, error: 'no_permission' };
    const raw = String(b.q || '').trim();
    const digits = raw.replace(/\D/g, '');
    const isPhone = digits.length >= 6;
    const q = greqNormAr_(raw);
    if (!isPhone && q.length < 2) return { ok: false, error: 'bad_q' };
    const mine = sess.kids || [];
    const kt = table(TAB.kids);
    const out = [];
    for (let i = 0; i < kt.data.length && out.length < 8; i++) {
      const r = kt.data[i];
      const code = String(r[0]);
      if (mine.indexOf(code) !== -1) continue;
      let hit = false;
      if (isPhone) hit = String(r[5] || '').replace(/\D/g, '').indexOf(digits.replace(/^0+/, '') || digits) !== -1;
      else { const nm = greqNormAr_(r[1]); const toks = q.split(' ').filter(Boolean); hit = nm.indexOf(q) !== -1 || toks.every(tk => nm.indexOf(tk) !== -1); }
      if (!hit) continue;
      const g = greqKid_(code);
      const first = String(r[1] || '').trim().split(/\s+/)[0] || '';
      let age = '';
      if (g && g.info.birthday) { const by = parseInt(g.info.birthday.slice(0, 4), 10); if (by > 1900) age = String(Math.max(0, new Date().getFullYear() - by)); }
      out.push({ kid: code, mask: first.slice(0, 2) + '…', age: age, clsName: g ? g.info.clsName : String(r[2] || '') });
    }
    return { ok: true, matches: out };
  }

  if (a === 'guardianClaimKid') {
    // Parent confirms "this is my child": the kid joins his account now, and
    // the claim is recorded (trace row + audit). Kid data stays untouched.
    if (!isParent) return { ok: false, error: 'no_permission' };
    const code = String(b.kid || '');
    if (!code || (sess.kids || []).indexOf(code) !== -1) return { ok: false, error: 'no_kid' };
    const k = greqKid_(code);
    if (!k) return { ok: false, error: 'no_kid' };
    if (normGuardianEmail(k.r[16]) === me) return { ok: false, error: 'already_his' };
    const mv = greqMoveKid_(sess, code, me, k);
    if (!mv.ok) return mv;
    const id = 'G' + Date.now().toString(36) + String(Math.floor(Math.random() * 900) + 100);
    R.sh.appendRow([id, 'claim', me, code, '', 'done', code, now, now, me]);
    auditLog(me, 'ولي الأمر ضاف طفل لحسابه بنفسه', id + ' ' + code);
    return { ok: true };
  }

  if (a === 'greqAdminAdd') {
    // Staff asks to add a kid to a guardian account. Nothing moves until the
    // guardian answers yes (greqAnswer handles kind 'addoffer').
    if (!staff) return { ok: false, error: 'no_permission' };
    const k = greqKid_(String(b.kid || ''));
    if (!k) return { ok: false, error: 'no_kid' };
    if (!kidScopeOk(sess, k.info.cls)) return { ok: false, error: 'no_permission' };
    const pemail = String(b.parent || '').trim().toLowerCase();
    const acc = guardianAccountOfEmail(pemail);
    if (!acc) return { ok: false, error: 'no_account' };
    const codes = String(acc.v[3]).split(',').map(s => s.trim()).filter(Boolean);
    if (codes.indexOf(k.info.code) !== -1) return { ok: false, error: 'already_his' };
    const dup = R.rows.filter(x => x.kind === 'addoffer' && x.parent === pemail && x.propKid === k.info.code && x.status === 'waiting')[0];
    if (dup) return { ok: true, id: dup.id, dup: true };
    const id = 'G' + Date.now().toString(36) + String(Math.floor(Math.random() * 900) + 100);
    R.sh.appendRow([id, 'addoffer', pemail, '', '', 'waiting', k.info.code, now, now, sess.username]);
    auditLog(sess.username, 'طلب إضافة طفل لحساب ولي أمر', id + ' ' + k.info.code + ' لـ ' + pemail);
    return { ok: true, id: id };
  }

  if (a === 'guardianSibMatch') {
    // Staff-side suggestion while adding/editing: exact email or phone match,
    // else fuzzy guardian Arabic-name match. Returns the possible sibling.
    if (!staff) return { ok: false, error: 'no_permission' };
    const email = String(b.email || '').trim().toLowerCase();
    const phone = String(b.phone || '').replace(/\D/g, '');
    const phN = greqPhoneNat_(phone);
    const qn = greqNormAr_(b.nameAr || '');
    const excl = String(b.excludeKid || '');
    const kt = table(TAB.kids);
    let best = null, how = '';
    for (let i = 0; i < kt.data.length; i++) {
      const r = kt.data[i];
      const code = String(r[0]);
      if (code === excl) continue;
      const em = normGuardianEmail(r[16]);
      if (email && em && em === email) { best = r; how = 'email'; break; }
      if (phN && phN.length >= 10 && greqPhoneNat_(r[5]) === phN) { best = r; how = 'phone'; break; }
      if (!best && qn.length >= 6) { const gn = greqNormAr_(r[4]); const toks = qn.split(' ').filter(x => x.length > 1); if (toks.length >= 2 && toks.every(tk => gn.indexOf(tk) !== -1)) { best = r; how = 'name'; } }
    }
    if (!best) return { ok: true, match: null };
    const g = greqKid_(String(best[0]));
    let age = '';
    if (g && g.info.birthday) { const by = parseInt(g.info.birthday.slice(0, 4), 10); if (by > 1900) age = String(Math.max(0, new Date().getFullYear() - by)); }
    return { ok: true, match: { code: String(best[0]), name: String(best[1] || ''), clsName: g ? g.info.clsName : String(best[2] || ''), age: age, by: how, email: normGuardianEmail(best[16]) || String(best[16] || '').trim().toLowerCase(), gname: String(best[4] || ''), gnameEn: String(best[17] || ''), phone: String(best[5] || '') } };
  }
  return null;
}

// ==== delreq sweep (2026-12-02, his voice note 18:44): daily time-driven pass.
// 1) An open delreq older than 30 days auto-accepts: the guardian account closes
//    permanently, kids stay as designed, and closeAccount_ lands the row in
//    «أرشيف الحذف».
// 2) Every still-open delreq re-notifies the admins once per Cairo day so the
//    request is not missed (ScriptProperties marker per request, no duplicates).
// 3) Day 27: the guardian gets a one-time «حسابك هيتقفل بعد ٣ أيام» warning
//    (approved by him via main 19:37), deduped per request, cleared on close.
const DELREQ_DAYS = 30;
// 2026-12-02 v13 (Muse review): DST-safe created parsing, script lock, per-request
// try/catch, dedupe key written only after a successful notify, row-id re-verify
// before closing or writing, dedupe keys cleared on close, audit before notify.
function delreqSweep_() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) return { skipped: 'locked' };
  try {
    const R = greqRead_();
    const props = PropertiesService.getScriptProperties();
    const today = Utilities.formatDate(new Date(), 'Africa/Cairo', 'yyyy-MM-dd');
    const now = greqNow_();
    const out = { expired: [], reminded: 0, errors: [] };
    R.rows.filter(x => x.kind === 'delreq' && x.status === 'open').forEach(x => {
      try {
        let t = NaN;
        try { t = Utilities.parseDate(String(x.created), 'Africa/Cairo', 'yyyy-MM-dd HH:mm').getTime(); } catch (e) { t = NaN; }
        if (isNaN(t)) {
          auditLog('auto-30d', 'تعذر قراءة تاريخ طلب حذف', x.id + ' — created="' + String(x.created) + '" (اتخطّى)');
          return;
        }
        const ageDays = (Date.now() - t) / 86400000;
        const k = 'delreq_ntf_' + x.id;
        if (ageDays >= DELREQ_DAYS) {
          // Re-verify the live row before closing: same id, still open, same
          // parent — the close targets THIS request's guardian, never a stale read.
          const cur = greqRead_().rows.filter(y => y.id === x.id)[0];
          if (!cur || cur.status !== 'open') return;
          const rc = closeAccount_(cur.parent, 'auto-30d');
          if (rc.ok || rc.error === 'no_user') {
            auditLog('auto-30d', 'قفل تلقائي لطلب حذف حساب', cur.id + ' لـ ' + cur.parent + (rc.ok ? '' : ' (الحساب مش موجود أصلاً)'));
            const rgW = R.sh.getRange(cur.row, 6, 1, 5); rgW.setNumberFormat('@'); rgW.setValues([['done', '', cur.created, now, 'auto-30d']]);
            props.deleteProperty(k);
            props.deleteProperty('delreq_warn27_' + cur.id);
            greqDismissNotifs_(cur.id);
            if (rc.ok) notify([cur.parent], 'delreq', 'طلب حذف حسابك', 'عدت ٣٠ يوم من غير رد — اتقفل حسابك نهائيًا', '');
            out.expired.push(cur.id);
          }
          return;
        }
        if (ageDays >= DELREQ_DAYS - 3) {
          // Day-27 one-time guardian warning (approved by him via main, 19:37):
          // the account closes in 3 days unless the admin answers. Deduped once
          // per request; key written only after a successful notify, cleared on close.
          const kw = 'delreq_warn27_' + x.id;
          if (props.getProperty(kw) !== '1') {
            const sentW = notify([x.parent], 'delreq', 'طلب حذف حسابك', 'حسابك هيتقفل بعد ٣ أيام', '');
            if (sentW > 0) { props.setProperty(kw, '1'); out.warned27 = (out.warned27 || 0) + 1; }
          }
        }
        if (props.getProperty(k) === today) return;
        const acc = guardianAccountOfEmail(x.parent);
        // ref carries the day so notify's (user, ref) dedupe allows one reminder
        // per request per day; the client matches refs starting with 'delreq:'.
        // Dedupe key is written only after notify actually delivered a fresh row.
        const sent = notify(adminNames(''), 'delreq', 'طلب حذف حساب', 'فاكر: ' + String(acc ? acc.v[1] : x.parent) + ' لسه مستني رد على طلب حذف حسابه', 'delreq:' + x.id + '#' + today);
        if (sent > 0) { props.setProperty(k, today); out.reminded++; }
      } catch (e) {
        out.errors.push(x.id + ': ' + String(e));
      }
    });
    return out;
  } finally {
    lock.releaseLock();
  }
}

// Remove the admin mirror notifications of a resolved delreq: the creation
// notice (ref «delreq:<id>») and the daily reminders («delreq:<id>#<date>»).
// Guardian notifications carry no ref, so they are never touched.
function greqDismissNotifs_(id) {
  try {
    const sh = ensureTab(TAB_NOTIF, NOTIF_HEAD);
    const vals = sh.getDataRange().getValues();
    const pfx = 'delreq:' + id;
    for (let i = vals.length - 1; i >= 1; i--) {
      const ref = String(vals[i][5] || '');
      if (ref === pfx || ref.indexOf(pfx + '#') === 0) sh.deleteRow(i + 1);
    }
  } catch (e) { /* mirror cleanup is best-effort */ }
}
// Run once by hand from the editor; safe to re-run (replaces the old trigger).
function delreqSweepInstall() {
  ScriptApp.getProjectTriggers().forEach(t => { if (t.getHandlerFunction() === 'delreqSweep_') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('delreqSweep_').timeBased().everyDays(1).atHour(9).nearMinute(15).create();
}
