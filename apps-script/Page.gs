// Page.gs — C1.8 (2026-12-02): server-paged admin lists, 15 per page.
// Only the admin list screens page; bootstrap still carries the full data for
// the attendance/day-log/stats/contest screens and the offline path.
// kind=kids: reuses kidsFor (same visibility rules as bootstrap).
// kind=users: reuses usersListFor_ (extracted verbatim from bootstrap).
const PAGE_PER = 15;

// A mobile cell read back from the sheet: a number cell loses its leading +, so it is put back.
function phoneCellText_(v) {
  const s = String(v === undefined || v === null ? '' : v).trim();
  const d = s.replace(/[^0-9]/g, '');
  if (!d) return '';
  return '+' + d;
}

function pageHandle(b) {
  const a = b && b.action;
  if (a !== 'pageList') return null;
  const sess = auth(b);
  if (!sess) return { ok: false, error: 'not_logged_in' };
  if (sess.mustChange) return { ok: false, error: 'must_change' };
  const kind = String(b.kind || '');
  if (kind === 'kids') return pageKidsList_(sess, b);
  if (kind === 'users') return pageUsersList_(sess, b);
  return { ok: false, error: 'bad_kind' };
}

// Same normalization as the client's normQ: case, Arabic-Indic digits,
// tashkeel/tatweel, alef/ya/taa-marbuta variants.
function pageNormQ_(v) {
  return String(v == null ? '' : v).trim().toLowerCase()
    .replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[\u064B-\u0652\u0640]/g, '')
    .replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه');
}
function pageMatchQ_(q, fields) {
  const n = pageNormQ_(q);
  if (!n) return true;
  const nid = n.replace(/^#/, '');
  for (let i = 0; i < fields.length; i++) {
    const x = pageNormQ_(fields[i]);
    if (x.indexOf(n) !== -1 || (nid && x.indexOf(nid) !== -1)) return true;
  }
  return false;
}
function pageSlice_(rows, b) {
  const total = rows.length;
  const pages = Math.max(1, Math.ceil(total / PAGE_PER));
  const page = Math.min(Math.max(1, Math.floor(Number(b.page) || 1)), pages);
  return { total: total, page: page, pages: pages, rows: rows.slice((page - 1) * PAGE_PER, page * PAGE_PER) };
}

function pageKidsList_(sess, b) {
  if (sess.role === 'parent') return { ok: false, error: 'no_permission' };
  const filter = String(b.filter || 'all');
  const q = b.q;
  const sort = String(b.sort || 'name');
  const lang = b.lang === 'en' ? 'en' : 'ar';
  const clsMap = {};
  classesList().forEach(c => { clsMap[c.id] = c; });
  const all = kidsFor(sess);
  // Tree counts mirror the client: per-family over the visible set, ignoring q.
  const famCounts = {};
  let noneCount = 0;
  all.forEach(k => { if (k.cls) famCounts[k.cls] = (famCounts[k.cls] || 0) + 1; else noneCount++; });
  const inScope = k => {
    if (filter === 'all') return true;
    if (filter === 'none') return !k.cls;
    if (filter.indexOf('s:') === 0 || filter.indexOf('y:') === 0) {
      const c = clsMap[k.cls];
      if (!c) return false;
      if (filter.indexOf('s:') === 0) return String(c.stage || '') === filter.slice(2);
      const p = filter.split(':');
      return String(c.stage || '') === p[1] && (Number(c.year) || 0) === Number(p[2]);
    }
    return k.cls === filter;
  };
  const matched = all.filter(k => inScope(k) && pageMatchQ_(q, [lang === 'en' ? (k.nameEn || k.name) : k.name, k.code]));
  const nameOf = k => String(lang === 'en' ? (k.nameEn || k.name) : k.name);
  matched.sort((x, y) => sort === 'cls'
    ? (String(x.cls || '').localeCompare(String(y.cls || '')) || nameOf(x).localeCompare(nameOf(y), lang))
    : sort === 'age'
      ? String(y.birthday || '').localeCompare(String(x.birthday || ''))
      : nameOf(x).localeCompare(nameOf(y), lang));
  const out = pageSlice_(matched, b);
  return { ok: true, kind: 'kids', rows: out.rows, ids: matched.map(k => k.code), total: out.total, page: out.page, pages: out.pages, famCounts: famCounts, noneCount: noneCount, kidsTotal: all.length };
}

function pageUsersList_(sess, b) {
  // Same gate as the bootstrap users block.
  if (!(need(sess, 'users') || (sess.role === 'servant' && sess.leader))) return { ok: false, error: 'no_permission' };
  if (sess.role === 'admin') ensureStaffIds();
  const role = String(b.role || 'all');
  const q = b.q;
  const lang = b.lang === 'en' ? 'en' : 'ar';
  const all = usersListFor_(sess);
  const roleOk = (u, v) => v === 'all' ? true : v === 'blocked' ? !!u.blocked : v === 'admin' ? u.role === 'admin' : v === 'leader' ? !!u.leader : v === 'parent' ? u.role === 'parent' : (u.role === 'servant' && !u.leader);
  // Chip counts ignore the search text, same as the client chips.
  const counts = { all: 0, admin: 0, leader: 0, servant: 0, parent: 0, blocked: 0 };
  all.forEach(u => { counts.all++; ['admin', 'leader', 'servant', 'parent', 'blocked'].forEach(v => { if (roleOk(u, v)) counts[v]++; }); });
  const matched = all.filter(u => roleOk(u, role) && pageMatchQ_(q, [lang === 'en' ? (u.nameEn || u.name) : u.name, (u.staffId || '') + ' ' + u.username]));
  // No sort UI on this screen: keep the sheet order the client shows today.
  const out = pageSlice_(matched, b);
  return { ok: true, kind: 'users', rows: out.rows, ids: matched.map(u => u.username), total: out.total, page: out.page, pages: out.pages, counts: counts };
}

// Extracted verbatim from the bootstrap users block (file_2) so both paths
// build the exact same list: admin sees every account; others creator scope;
// أمين/أمينة the ordinary servants of his stage+branch.

// ===== Avatars (2026-12-06) =====
// One extra column on المستخدمين holding the chosen avatar index inside the person's
// role+gender pool. Additive: the column is created the first time somebody actually
// picks one, and every row without a value keeps the index the client derives from the
// account id, so nobody's avatar is stored twice and nothing is back-filled.
const AVATAR_HEAD = 'الأفاتار';
function avatarColIdx_(sh, create) {
  const head = sh.getRange(1, 1, 1, Math.max(1, sh.getLastColumn())).getValues()[0];
  for (let i = 0; i < head.length; i++) if (String(head[i]).trim() === AVATAR_HEAD) return i + 1;
  if (!create) return -1;
  let last = 0;
  for (let i = 0; i < head.length; i++) if (String(head[i]).trim() !== '') last = i + 1;
  const col = last + 1;
  sh.getRange(1, col).setValue(AVATAR_HEAD);
  return col;
}
function avatarOf_(username) {
  try {
    const sh = sheet(TAB.users);
    const col = avatarColIdx_(sh, false);
    if (col < 0) return null;
    const ut = table(TAB.users);
    for (let i = 0; i < ut.data.length; i++) {
      if (String(ut.data[i][0]) === String(username)) {
        const v = String(ut.data[i][col - 1] === undefined ? '' : ut.data[i][col - 1]).trim();
        const n = Number(v);
        return v !== '' && isFinite(n) && n >= 0 ? Math.floor(n) : null;
      }
    }
  } catch (e) {}
  return null;
}

// The same idea on the kids tab: one extra column, created the first time a kid's
// avatar is actually picked. Rows without a value keep the derived index.
const KID_AVATAR_HEAD = 'الأفاتار';
function kidAvatarColIdx_(sh, create) {
  const head = sh.getRange(1, 1, 1, Math.max(1, sh.getLastColumn())).getValues()[0];
  for (let i = 0; i < head.length; i++) if (String(head[i]).trim() === KID_AVATAR_HEAD) return i + 1;
  if (!create) return -1;
  let last = 0;
  for (let i = 0; i < head.length; i++) if (String(head[i]).trim() !== '') last = i + 1;
  const col = last + 1;
  sh.getRange(1, col).setValue(KID_AVATAR_HEAD);
  return col;
}
function avatarCell_(r, col) {
  if (!col || col < 1) return null;
  const v = String(r[col - 1] === undefined || r[col - 1] === null ? '' : r[col - 1]).trim();
  const n = Number(v);
  return v !== '' && isFinite(n) && n >= 0 ? Math.floor(n) : null;
}

function usersListFor_(sess) {
  const ut = table(TAB.users);
  const scopeCls = {};
  if (sess.leader && sess.leaderStage) classesList().forEach(c => { if (leaderCovers(sess, c.id)) scopeCls[c.id] = true; });
  const scopeTeachers = {};
  famTeachersList().forEach(x => { if (scopeCls[x.cls]) scopeTeachers[x.teacher] = true; });
  const avCol = (function () { try { return avatarColIdx_(sheet(TAB.users), false); } catch (e) { return -1; } })();
  const attT2 = table(TAB.att);
  const actBy = {};
  attT2.data.forEach(r => { if (!r[0]) return; const nm = String(r[5] || '').split(' · ')[0]; if (!nm) return; const a2 = actBy[nm] = actBy[nm] || { marks: 0, last: '' }; a2.marks++; const d2 = isoDate(r[0]); if (d2 > a2.last) a2.last = d2; });
  return ut.data.filter(r => {
    if (!r[0]) return false;
    if (sess.role === 'admin') return true;
    // 12 Dec: an أب كاهن granted «المستخدمين» sees every account in the app.
    if (sess.priest && need(sess, 'users')) return true;
    if (String(r[0]) === sess.username) return true;
    if (sess.role === 'servant' && leaderScoped(sess)) {
      if (String(r[2]).trim() !== 'خادم' || String(r[11] || '') === 'نعم') return false;
      const bc = clsIdFromName(r[3]);
      return (bc && scopeCls[bc]) || !!scopeTeachers[String(r[0])];
    }
    return String(r[9] || '') === sess.username || !!scopeTeachers[String(r[0])];
  }).map(r => ({
    act: actBy[String(r[1])] || { marks: 0, last: '' },
    username: String(r[0]), name: String(r[1]), nameEn: String(r[18] || ''), staffId: String(r[14] || ''), sex: String(r[15] || ''), dob: String(r[16] instanceof Date ? Utilities.formatDate(r[16], 'Africa/Cairo', 'yyyy-MM-dd') : (r[16] || '')),
    // Mobile (users column T): the list was built without it, so every account read as «بدون موبايل».
    phone: phoneCellText_(r[19]),
    role: String(r[2]).trim() === 'مسؤول' ? 'admin' : (String(r[2]).trim() === 'ولي أمر' ? 'parent' : 'servant'),
    cls: String(r[2]).trim() === 'ولي أمر' ? null : clsIdFromName(r[3]),
    kid: String(r[2]).trim() === 'ولي أمر' ? String(r[3]).trim() : undefined,
    blocked: String(r[5]) !== 'نشط',
    perms: String(r[8] || '').split(',').map(s => s.trim()).filter(Boolean),
    leader: String(r[11] || '') === 'نعم',
    leaderStage: String(r[12] || ''),
    leaderSex: String(r[13] || ''),
    avatar: avatarCell_(r, avCol),
  }));
}

// Ported from production Version 148 (2026-12-10 pull): reads the avatar pool
// name out of a cell written as «pool:rest». avatarOf_ stays the repo's own
// resolver; this one only extracts the pool key.
function avatarPoolCell_(r, col) {
  if (!col || col < 1) return null;
  const v = String(r[col - 1] === undefined || r[col - 1] === null ? '' : r[col - 1]).trim();
  const i = v.indexOf(':');
  if (i < 1) return null;
  const pool = v.slice(0, i);
  return /^[a-z][a-z-]{1,24}$/.test(pool) ? pool : null;
}
