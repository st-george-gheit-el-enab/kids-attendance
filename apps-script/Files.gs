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
function filesStaffCan_(sess, x, mine) {
  if (sess.role === 'admin') return true;
  const cls = x.kind === 'kid' ? filesKidCls_(x.ref) : x.ref;
  return !!cls && mine.indexOf(cls) !== -1;
}
// Which rows a parent may see: own child's files + family files marked for parents.
function filesParentRows_(sess) {
  const kid = String(sess.kid || '');
  if (!kid) return [];
  const cls = filesKidCls_(kid);
  return filesRows_().filter(x => x.vis && ((x.kind === 'kid' && x.ref === kid) || (x.kind === 'family' && x.ref === cls)));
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
      const name = String(b.name || 'file').replace(/[\\\/:*?"<>|\r\n]/g, '_').slice(0, 80) || 'file';
      const f = filesFolder_().createFile(Utilities.newBlob(bytes, mime, name));
      ensureTab(FILES_TAB, FILES_HEAD).appendRow([f.getId(), date, kind, ref, name, mime, bytes.length, sess.name || sess.username, Utilities.formatDate(new Date(), 'Africa/Cairo', 'yyyy-MM-dd HH:mm'), b.vis ? 'نعم' : '']);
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
      if (sess.role !== 'admin' && x.by !== (sess.name || sess.username)) return { ok: false, error: 'no_permission' };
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
