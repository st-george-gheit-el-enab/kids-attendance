// Guardian requests (2026-12-01). Additive file: one new tab and five actions.
// «ده مش ابني» (kind notmine) and «ابني مش ظاهر» (kind missing). The admin
// suggests a child for a «missing» request; the child is attached to the
// guardian account ONLY when that guardian answers yes. Hooked from handleInner_.
const TAB_GREQ = 'طلبات أولياء الأمور';
const GREQ_HEAD = ['id', 'النوع', 'ولي الأمر', 'كود الطفل', 'النص', 'الحالة', 'الطفل المقترح', 'أُنشئ', 'آخر تحديث', 'تعامل معاه'];
const GREQ_ACTIONS = ['greqCreate', 'greqList', 'greqPropose', 'greqAnswer', 'greqResolve'];

function greqNow_() { return Utilities.formatDate(new Date(), 'Africa/Cairo', 'yyyy-MM-dd HH:mm'); }
function greqRead_() {
  const sh = ensureTab(TAB_GREQ, GREQ_HEAD);
  const v = sh.getDataRange().getValues();
  const rows = [];
  for (let i = 1; i < v.length; i++) {
    const r = v[i];
    if (!r[0]) continue;
    rows.push({ row: i + 1, id: String(r[0]), kind: String(r[1]), parent: String(r[2]).trim().toLowerCase(), kidCode: String(r[3] || ''), text: String(r[4] || ''), status: String(r[5] || 'open'), propKid: String(r[6] || ''), created: String(r[7] || ''), updated: String(r[8] || '') });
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
  return o;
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
    } else return { ok: false, error: 'bad_kind' };
    const id = 'G' + Date.now().toString(36) + String(Math.floor(Math.random() * 900) + 100);
    R.sh.appendRow([id, kind, me, code, text, 'open', '', now, now, '']);
    auditLog(me, kind === 'notmine' ? 'بلاغ: ده مش ابني' : 'طلب: ابني مش ظاهر', id + (code ? ' ' + code : ''));
    return { ok: true, id: id };
  }

  if (a === 'greqList') {
    if (isParent) return { ok: true, reqs: R.rows.filter(x => x.parent === me && x.status !== 'done').map(x => greqOut_(x, true)) };
    if (!staff) return { ok: false, error: 'no_permission' };
    return { ok: true, reqs: R.rows.filter(x => x.status !== 'done').map(x => greqOut_(x, true)) };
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
    R.sh.getRange(x.row, 6, 1, 5).setValues([['waiting', k.info.code, x.created, now, sess.username]]);
    auditLog(sess.username, 'اقتراح طفل لولي أمر', x.id + ' ← ' + k.info.code + ' لـ ' + x.parent);
    return { ok: true };
  }

  if (a === 'greqAnswer') {
    if (!isParent) return { ok: false, error: 'no_permission' };
    const x = find();
    if (!x || x.parent !== me) return { ok: false, error: 'no_request' };
    if (x.status !== 'waiting' || !x.propKid) return { ok: false, error: 'bad_state' };
    if (b.yes !== true) {
      R.sh.getRange(x.row, 6, 1, 4).setValues([['declined', x.propKid, x.created, now]]);
      auditLog(me, 'ولي الأمر قال لأ', x.id + ' ' + x.propKid);
      return { ok: true, status: 'declined' };
    }
    const k = greqKid_(x.propKid);
    if (!k) return { ok: false, error: 'no_kid' };
    const acc = guardianAccountOfEmail(me);
    if (!acc) return { ok: false, error: 'no_account' };
    const codes = String(acc.v[3]).split(',').map(s => s.trim()).filter(Boolean);
    const srcCode = codes.filter(c => c !== k.info.code)[0] || '';
    const src = greqKid_(srcCode);
    moveKidToAccount(k.info.code, me);
    const ksh = sheet(TAB.kids);
    if (src) {
      ksh.getRange(k.i + 2, 5).setValue(String(src.r[4] || ''));
      ksh.getRange(k.i + 2, 6).setValue(String(src.r[5] || ''));
      ksh.getRange(k.i + 2, 16).setValue(String(src.r[15] || ''));
      ksh.getRange(k.i + 2, 18).setValue(String(src.r[17] || ''));
    }
    ksh.getRange(k.i + 2, 17).setValue(me);
    R.sh.getRange(x.row, 6, 1, 4).setValues([['accepted', x.propKid, x.created, now]]);
    auditLog(me, 'ولي الأمر أكد إن ده ابنه', x.id + ' ' + x.propKid);
    return { ok: true, status: 'accepted' };
  }

  if (a === 'greqResolve') {
    if (!staff) return { ok: false, error: 'no_permission' };
    const x = find();
    if (!x) return { ok: false, error: 'no_request' };
    const op = String(b.op || 'close');
    if (op === 'again') {
      if (x.kind !== 'missing') return { ok: false, error: 'bad_state' };
      R.sh.getRange(x.row, 6, 1, 4).setValues([['open', '', x.created, now]]);
      return { ok: true };
    }
    R.sh.getRange(x.row, 6, 1, 5).setValues([['done', x.propKid, x.created, now, sess.username]]);
    auditLog(sess.username, 'قفل طلب ولي أمر', x.id);
    return { ok: true };
  }
  return null;
}
