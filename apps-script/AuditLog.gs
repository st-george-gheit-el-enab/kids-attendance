/**
 * سجل الحركة — activity log read action.
 *
 * Additive module: nothing here runs unless the client asks for `auditList`. Every mutation in the
 * app already writes a line to «سجل العمليات» (time, who, action, details) through auditLog(); this
 * only reads it back, newest or oldest first, filtered and paged. It never writes, never deletes,
 * and the log is kept forever by his 2026-12-07 rule.
 *
 * Registration: it rides the lessons hook that is already wired into the dispatcher, so no other
 * live file has to change. A null return means "not mine" and the dispatcher moves on.
 */
function auditCatOf_(action) {
    const a = String(action || '');
    if (/أسرة|أسر /.test(a)) return 'family';
    if (/طفل|أطفال/.test(a)) return 'kid';
    if (/مستخدم|حساب|صلاحيات|دور|كلمة سر|خروج|أفاتار/.test(a)) return 'user';
    if (/درس/.test(a)) return 'lesson';
    if (/حضور|غياب|افتقاد|تواصل|متابعة/.test(a)) return 'att';
    if (/مسابقة|نقاط|كوينز/.test(a)) return 'comp';
    if (/إعدادات|مواعيد|خدمة|اسم|نظام|تخزين|نسخة/.test(a)) return 'settings';
    return 'other';
}

function auditListHandle_(b) {
    if (!b || b.action !== 'auditList') return null;
    const sess = auth(b);
    if (!sess) return { ok: false, error: 'not_logged_in' };
    if (sess.role !== 'admin') return { ok: false, error: 'no_permission' };
    const sh = sheet(TAB.audit);
    const v = sh ? sh.getDataRange().getValues() : [];
    const all = [];
    for (let i = 1; i < v.length; i++) {
        const r = v[i];
        if (!r[0]) continue;
        all.push([String(r[0]), String(r[1] || ''), String(r[2] || ''), String(r[3] || '')]);
    }
    const from = String(b.from || ''), to = String(b.to || '');
    const who = String(b.who || '').trim();
    const cat = String(b.cat || '').trim();
    const q = String(b.q || '').trim().toLowerCase();
    const rows = all.filter(r => {
        const d = r[0].slice(0, 10);
        if (from && d < from) return false;
        if (to && d > to) return false;
        if (who && r[1] !== who) return false;
        if (cat && cat !== 'all' && auditCatOf_(r[2]) !== cat) return false;
        if (q && (r[2] + ' ' + r[3] + ' ' + r[1]).toLowerCase().indexOf(q) === -1) return false;
        return true;
    });
    rows.sort((x, y) => x[0] < y[0] ? 1 : (x[0] > y[0] ? -1 : 0));
    if (String(b.order || '') === 'old') rows.reverse();
    const off = Math.max(0, Number(b.offset || 0) || 0);
    const lim = Math.min(100, Math.max(1, Number(b.limit || 40) || 40));
    const page = rows.slice(off, off + lim);
    const counts = { all: rows.length };
    rows.forEach(r => { const c = auditCatOf_(r[2]); counts[c] = (counts[c] || 0) + 1; });
    const actorCount = {};
    rows.forEach(r => { if (r[1]) actorCount[r[1]] = (actorCount[r[1]] || 0) + 1; });
    const actors = Object.keys(actorCount).map(k => [k, actorCount[k]]).sort((x, y) => y[1] - x[1]).slice(0, 40);
    const today = Utilities.formatDate(new Date(), 'Africa/Cairo', 'yyyy-MM-dd');
    const last = rows.length ? rows[0][0] : '';
    return { ok: true, total: rows.length, offset: off, limit: lim, rows: page, counts: counts, actors: actors, today: today, todayCount: all.filter(r => r[0].slice(0, 10) === today).length, last: last };
}

// Ride the lessons hook (already wired in the dispatcher) so this file needs no other live edit.
(function () {
    if (typeof lessonsHandle !== 'function') return;
    if (lessonsHandle.__auditWrapped) return;
    const base = lessonsHandle;
    const wrapped = function (b) {
        const r = base(b);
        if (r) return r;
        return auditListHandle_(b);
    };
    wrapped.__auditWrapped = true;
    lessonsHandle = wrapped;
})();
