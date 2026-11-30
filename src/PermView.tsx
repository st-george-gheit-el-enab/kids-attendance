import React, { useState } from 'react';

// Read-only map of who can do what. Lines come from the real rules in the app and the server
// (Perms keys, LEADER_EFF, famAssignHas, leaderCovers). y = by rank/role, g = only if the admin grants it, x = never.
type Lang = 'ar' | 'en';
type St = 'y' | 'g' | 'x';
type Role = 'admin' | 'leader' | 'teacher' | 'parent';
type Item = { ar: string; en: string; s: Record<Role, St> };
const A = (a: St, l: St, t: St, p: St): Record<Role, St> => ({ admin: a, leader: l, teacher: t, parent: p });
const GROUPS: { ar: string; en: string; items: Item[] }[] = [
    { ar: 'الحضور', en: 'Attendance', items: [
        { ar: 'مشاهدة الحضور', en: 'View attendance', s: A('y', 'y', 'g', 'x') },
        { ar: 'تسجيل الحضور', en: 'Record attendance', s: A('y', 'y', 'g', 'x') },
    ] },
    { ar: 'بيانات الأطفال والأسر', en: 'Kids and families data', items: [
        { ar: 'بيانات الأهالي', en: 'Guardian contacts', s: A('y', 'y', 'g', 'x') },
        { ar: 'الملاحظات الخاصة', en: 'Private notes', s: A('y', 'y', 'g', 'x') },
        { ar: 'إضافة الكوينز', en: 'Give coins', s: A('y', 'y', 'g', 'x') },
        { ar: 'إضافة أسر في الحضانة', en: 'Add nursery families', s: A('y', 'g', 'g', 'x') },
        { ar: 'تكليف الأسر', en: 'Assign families', s: A('y', 'y', 'g', 'x') },
    ] },
    { ar: 'التقارير والرسائل', en: 'Reports and messages', items: [
        { ar: 'تصدير التقارير', en: 'Export reports', s: A('y', 'g', 'g', 'x') },
        { ar: 'إرسال رسائل', en: 'Send messages', s: A('y', 'g', 'g', 'x') },
    ] },
    { ar: 'الحسابات والصلاحيات', en: 'Accounts and permissions', items: [
        { ar: 'إدارة المستخدمين', en: 'Manage users', s: A('y', 'y', 'g', 'x') },
        { ar: 'صلاحيات المسابقة', en: 'Contest access', s: A('y', 'y', 'g', 'x') },
        { ar: 'منح الصلاحيات', en: 'Grant permissions', s: A('y', 'x', 'x', 'x') },
    ] },
    { ar: 'الخدمة', en: 'Service', items: [
        { ar: 'المسابقات', en: 'Contests', s: A('y', 'y', 'y', 'x') },
        { ar: 'تغيير مواعيد الأسر وإلغاء الخدمة', en: 'Change family times and cancel services', s: A('y', 'y', 'x', 'x') },
        { ar: 'إدارة الفعاليات', en: 'Manage events', s: A('y', 'y', 'x', 'x') },
        { ar: 'عرض فعاليات أسرته (قراءة فقط)', en: 'See his families\' events (read only)', s: A('y', 'y', 'y', 'x') },
        { ar: 'مشاهدة بيانات ابنه وملفاته', en: 'See own child and files', s: A('x', 'x', 'x', 'y') },
    ] },
    { ar: 'النظام (للأدمن فقط)', en: 'System (admin only)', items: [
        { ar: 'الأطفال والفصول', en: 'Kids and classes', s: A('y', 'x', 'x', 'x') },
        { ar: 'أنواع الخدمات والإعدادات', en: 'Service types and settings', s: A('y', 'x', 'x', 'x') },
        { ar: 'الرسائل الجماعية والنقاط', en: 'Broadcast and points', s: A('y', 'x', 'x', 'x') },
        { ar: 'الأسماء والتقارير العامة', en: 'Names and overall reports', s: A('y', 'x', 'x', 'x') },
    ] },
];
const ROLES: { k: Role; ar: string; en: string; c: string; c2: string; sar: string; sen: string; ic: string }[] = [
    { k: 'admin', ar: 'أدمن', en: 'Admin', c: '#1e3a5f', c2: '#2c5282', ic: 'shield', sar: 'كل الفصول وكل الإعدادات', sen: 'All classes and all settings' },
    { k: 'leader', ar: 'أمين خدمة', en: 'Service lead', c: '#F28C28', c2: '#f5a553', ic: '★', sar: 'فصول مرحلته ونوعه (ولاد/بنات) فقط', sen: 'Only his stage and branch (boys/girls)' },
    { k: 'teacher', ar: 'أستاذ', en: 'Teacher', c: '#2E9E6B', c2: '#43b883', ic: 'book', sar: 'أسره المكلّف بها، والباقي بمنحة من الأدمن', sen: 'His assigned families; the rest only if the admin grants it' },
    { k: 'parent', ar: 'ولي أمر', en: 'Parent', c: '#7B5EA7', c2: '#9478bd', ic: '♥', sar: 'ابنه فقط', sen: 'His own child only' },
];
const nd = (n: number, lang: Lang) => (lang === 'ar' ? String(n).replace(/\d/g, x => '٠١٢٣٤٥٦٧٨٩'[+x]) : String(n));

export const PermView: React.FC<{ lang: Lang }> = ({ lang }) => {
    const [role, setRole] = useState<Role>('leader');
    const [q, setQ] = useState('');
    const ar = lang === 'ar';
    const r = ROLES.find(x => x.k === role)!;
    const ql = q.trim().toLowerCase();
    const all = GROUPS.flatMap(g => g.items);
    const nY = all.filter(i => i.s[role] === 'y').length;
    const nG = all.filter(i => i.s[role] === 'g').length;
    const pill = (i: Item) => {
        const s = i.s[role];
        const st: React.CSSProperties = s === 'y' ? { background: 'var(--p-off-bg, #E8F5EE)', border: '1.5px solid var(--green, #2E7D5B)', color: 'var(--green, #2E7D5B)' }
            : s === 'g' ? { background: 'rgba(242,140,40,.14)', border: '1.5px solid var(--orange, #F28C28)', color: 'var(--orange, #F28C28)' }
            : { background: 'transparent', border: '1.5px dashed var(--line, #ccc)', color: 'var(--muted, #6B7280)', textDecoration: 'line-through', opacity: .8 };
        return <span key={i.ar} data-state={s} style={{ ...st, borderRadius: 999, padding: '7px 12px', fontSize: 12.5, fontWeight: 800 }}>{s === 'y' ? '✓ ' : s === 'g' ? '+ ' : ''}{ar ? i.ar : i.en}</span>;
    };
    const legend = (bg: string, bd: string, tx: string, extra?: React.CSSProperties) => <span style={{ display: 'inline-block', width: 14, height: 14, borderRadius: 7, background: bg, border: '1.5px ' + bd, verticalAlign: 'middle', marginInlineEnd: 6, ...extra }} aria-label={tx} />;
    return <div data-testid="perm-view" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div className="adm-search"><input data-testid="perm-search" value={q} onChange={e => setQ(e.target.value)} placeholder={ar ? 'دوّر في الصلاحيات...' : 'Search permissions...'} /></div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
            {ROLES.map(x => <button key={x.k} type="button" data-testid={'perm-role-' + x.k} onClick={() => setRole(x.k)} style={{ background: 'var(--card, var(--surface, #fff))', color: 'var(--ink)', border: '1px solid var(--line)', borderRadius: 16, padding: '10px 4px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, fontFamily: 'inherit', fontWeight: 800, fontSize: 12.5, cursor: 'pointer', boxShadow: role === x.k ? '0 0 0 3px var(--orange, #F28C28)' : 'none', minWidth: 0 }}>
                <span style={{ width: 38, height: 38, borderRadius: 12, background: x.c, color: '#fff', display: 'grid', placeItems: 'center', fontSize: 18 }}>{x.ic === 'book' ? <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5"/></svg> : x.ic === 'shield' ? <svg width="20" height="20" viewBox="0 0 24 24" fill="#fff"><path d="M12 2l8 3v6c0 5-3.5 9-8 11-4.5-2-8-6-8-11V5z"/></svg> : x.ic}</span>
                <span>{ar ? x.ar : x.en}</span>
            </button>)}
        </div>
        <div className="att-card" style={{ padding: 0, overflow: 'hidden' }}>
            <div style={{ background: `linear-gradient(135deg, ${r.c}, ${r.c2})`, color: '#fff', padding: '16px 16px 14px' }}>
                <div style={{ fontSize: 20, fontWeight: 900 }}>{ar ? r.ar : r.en}</div>
                <div style={{ fontSize: 12.5, opacity: .95, marginTop: 4 }}>{ar ? r.sar : r.sen}</div>
                <div style={{ marginTop: 10, display: 'inline-block', background: 'rgba(255,255,255,.22)', borderRadius: 999, padding: '4px 12px', fontSize: 12.5, fontWeight: 800 }}>
                    {ar ? `${nd(nY, lang)} مسموح` + (nG ? ` · ${nd(nG, lang)} بمنحة` : '') : `${nY} allowed` + (nG ? ` · ${nG} by grant` : '')}
                </div>
            </div>
            <div style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 14 }}>
                {GROUPS.map(g => {
                    const its = g.items.filter(i => !ql || i.ar.toLowerCase().includes(ql) || i.en.toLowerCase().includes(ql));
                    if (!its.length) return null;
                    return <div key={g.ar}>
                        <div style={{ fontSize: 12, fontWeight: 900, color: 'var(--muted)', marginBottom: 8 }}>{ar ? g.ar : g.en}</div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>{its.map(pill)}</div>
                    </div>;
                })}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, fontSize: 12, color: 'var(--muted)', fontWeight: 700, borderTop: '1px solid var(--line)', paddingTop: 10 }}>
                    <span>{legend('var(--p-off-bg, #E8F5EE)', 'solid var(--green, #2E7D5B)', 'y')}{ar ? '✓ مسموح' : '✓ Allowed'}</span>
                    <span>{legend('rgba(242,140,40,.25)', 'solid var(--orange, #F28C28)', 'g')}{ar ? '+ بمنحة من الأدمن' : '+ Admin grant'}</span>
                    <span>{legend('transparent', 'dashed var(--muted, #888)', 'x')}{ar ? 'غير مسموح' : 'Not allowed'}</span>
                </div>
            </div>
        </div>
    </div>;
};
