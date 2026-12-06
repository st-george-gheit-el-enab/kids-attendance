import React, { useState } from 'react';
import { askConfirm } from '../../../core/ui/ConfirmHost';
import { GROUPS as GROUPS_SRC } from '../domain/rolePerms';
import { StatusToast } from '../../../core/ui/StatusToast';

// Map of who can do what. Lines come from the rules he settled on 2026-12-04.
// y = fixed for the role (nobody can change it), g = optional (an admin decides; the pending
// selection is saved with one Save), x = never for this role.
type Lang = 'ar' | 'en';
type St = 'y' | 'g' | 'x';
type Role = 'admin' | 'leader' | 'teacher' | 'parent' | 'priest';
type Item = { k: string; ar: string; en: string; s: Record<Role, St> };
// The matrix itself lives in domain/rolePerms.ts, so this screen, the add-user form, the edit
// panel and the tile gates all read the same rules and cannot drift apart.
const L: Record<string, St> = { lock: 'y', opt: 'g', never: 'x' };
const GROUPS: { ar: string; en: string; items: Item[] }[] = GROUPS_SRC.map(g => ({
    ar: g.ar, en: g.en,
    items: g.rows.map(r => ({ k: r.key, ar: r.ar, en: r.en, s: { admin: L[r.s.admin], leader: L[r.s.leader], teacher: L[r.s.teacher], parent: L[r.s.parent], priest: L[r.s.priest] } as Record<Role, St> })),
}));
const ROLES: { k: Role; ar: string; en: string; c: string; c2: string; sar: string; sen: string; ic: string }[] = [
    { k: 'admin', ar: 'أدمن', en: 'Admin', c: '#1e3a5f', c2: '#2c5282', ic: 'shield', sar: 'كل الفصول وكل الإعدادات، وصلاحياته كلها ثابتة', sen: 'All classes and all settings; his permissions are all fixed' },
    { k: 'leader', ar: 'أمين خدمة', en: 'Service lead', c: '#F28C28', c2: '#f5a553', ic: '★', sar: 'مرحلته ونوعه (ولاد/بنات) فقط، وشوية حاجات بيقررها الأدمن', sen: 'Only his stage and branch (boys/girls), plus a few the admin decides' },
    { k: 'teacher', ar: 'أستاذ', en: 'Teacher', c: '#2E9E6B', c2: '#43b883', ic: 'book', sar: 'الحضور ثابت، والباقي بمنحة من الأدمن أو أمين الخدمة، جوّه أسرته', sen: 'Attendance is fixed; the rest is granted by the admin or his service lead, inside his family' },
    { k: 'parent', ar: 'ولي أمر', en: 'Parent', c: '#7B5EA7', c2: '#9478bd', ic: '♥', sar: 'ابنه فقط', sen: 'His own child only' },
    { k: 'priest', ar: 'أب كاهن', en: 'Priest', c: '#8A6D3B', c2: '#a98a56', ic: '†', sar: 'كل المراحل، بيقرا بس', sen: 'Every stage, read only' },
];
const nd = (n: number | string, lang: Lang) => String(n); // Latin digits everywhere (his call, 2026-12-05)
const blank = (): Record<string, boolean> => ({});

export const PermView: React.FC<{ lang: Lang; policy?: Record<string, string[]>; onSave?: (role: Role, on: string[]) => Promise<boolean> }> = ({ lang, policy, onSave }) => {
    const [role, setRole] = useState<Role>('leader');
    const [q, setQ] = useState('');
    const [draft, setDraft] = useState<Record<Role, Record<string, boolean>>>({ admin: blank(), leader: blank(), teacher: blank(), parent: blank(), priest: blank() });
    const [saved, setSaved] = useState<Record<Role, Record<string, boolean>>>({ admin: blank(), leader: blank(), teacher: blank(), parent: blank(), priest: blank() });
    const [savedMsg, setSavedMsg] = useState('');
    React.useEffect(() => {
        if (!policy) return;
        const seed: Record<Role, Record<string, boolean>> = { admin: {}, leader: {}, teacher: {}, parent: {}, priest: {} };
        (Object.keys(policy) as Role[]).forEach(rr => { (policy[rr] || []).forEach(k => { seed[rr][k] = true; }); });
        setSaved(seed);
        setDraft({ admin: { ...seed.admin }, leader: { ...seed.leader }, teacher: { ...seed.teacher }, parent: { ...seed.parent }, priest: { ...seed.priest } });
    }, [policy]);
    const ar = lang === 'ar';
    const r = ROLES.find(x => x.k === role)!;
    const ql = q.trim().toLowerCase();
    const all = GROUPS.flatMap(g => g.items);
    const nY = all.filter(i => i.s[role] === 'y').length;
    const nG = all.filter(i => i.s[role] === 'g').length;
    const nX = all.filter(i => i.s[role] === 'x').length;
    const opts = all.filter(i => i.s[role] === 'g');
    const cur = draft[role];
    const base = saved[role];
    const on = (k: string) => !!cur[k];
    const nOn = opts.filter(i => on(i.k)).length;
    const dirty = opts.some(i => on(i.k) !== !!base[i.k]);
    const toggle = (k: string) => { setSavedMsg(''); setDraft(d => ({ ...d, [role]: { ...d[role], [k]: !d[role][k] } })); };
    const setAll = (v: boolean) => { setSavedMsg(''); setDraft(d => { const n = { ...d[role] }; opts.forEach(i => { n[i.k] = v; }); return { ...d, [role]: n }; }); };
    const changed = opts.filter(i => on(i.k) !== !!base[i.k]);
    const summary = changed.map(i => (on(i.k) ? (ar ? 'تفعيل ' : 'on ') : (ar ? 'إلغاء ' : 'off ')) + (ar ? i.ar : i.en)).join(' · ');
    const save = () => {
        if (!dirty) return;
        askConfirm('save', async () => {
            const onList = opts.filter(i => on(i.k)).map(i => i.k);
            if (onSave) {
                const ok = await onSave(role, onList);
                if (!ok) { setSavedMsg(ar ? 'ما اتحفظتش. جرّب تاني.' : 'Not saved. Try again.'); return; }
            }
            setSaved(s => ({ ...s, [role]: { ...draft[role] } }));
            setSavedMsg(ar ? 'اتحفظت صلاحيات ' + r.ar : 'Saved for ' + r.en);
        }, (ar ? 'هتحفظ صلاحيات «' + r.ar + '» الاختيارية: ' : 'Save the optional permissions of "' + r.en + '": ') + (summary || (ar ? 'مفيش تغيير' : 'no change')) + (ar ? '. متأكد؟' : '. Sure?'));
    };
    const pill = (i: Item) => {
        const s = i.s[role];
        const sel = s === 'g' && on(i.k);
        const st: React.CSSProperties = s === 'y' ? { background: 'var(--p-off-bg, #E8F5EE)', border: '1.5px solid var(--green, #2E7D5B)', color: 'var(--green, #2E7D5B)' }
            : s === 'g' ? { background: sel ? 'rgba(242,140,40,.30)' : 'rgba(242,140,40,.14)', border: '1.5px solid var(--orange, #F28C28)', color: 'var(--orange, #F28C28)' }
                : { background: 'transparent', border: '1.5px dashed var(--line, #ccc)', color: 'var(--muted, #6B7280)', textDecoration: 'line-through', opacity: .8 };
        const body = (s === 'y' ? '✓ ' : s === 'g' ? (sel ? '✓ ' : '+ ') : '') + (ar ? i.ar : i.en);
        const box: React.CSSProperties = { ...st, borderRadius: 999, padding: '7px 12px', fontSize: 12.5, fontWeight: 800, fontFamily: 'inherit', maxWidth: '100%', textAlign: 'start', flexShrink: 0 };
        if (s !== 'g') return <span key={i.k} data-state={s} style={box}>{body}</span>;
        return <button key={i.k} type="button" data-testid={'perm-chip-' + role + '-' + i.k} data-state={sel ? 'on' : 'off'} aria-pressed={sel} onClick={() => toggle(i.k)} style={{ ...box, cursor: 'pointer' }}>{body}</button>;
    };
    const legend = (bg: string, bd: string, tx: string, extra?: React.CSSProperties) => <span style={{ display: 'inline-block', width: 14, height: 14, borderRadius: 7, background: bg, border: '1.5px ' + bd, verticalAlign: 'middle', marginInlineEnd: 6, ...extra }} aria-label={tx} />;
    return <div data-testid="perm-view" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div className="adm-search"><input data-testid="perm-search" value={q} onChange={e => setQ(e.target.value)} placeholder={ar ? 'دوّر في الصلاحيات...' : 'Search permissions...'} /></div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
            {ROLES.map(x => <button key={x.k} type="button" data-testid={'perm-role-' + x.k} onClick={() => { setRole(x.k); setSavedMsg(''); }} style={{ background: 'var(--card, var(--surface, #fff))', color: 'var(--ink)', border: '1px solid var(--line)', borderRadius: 16, padding: '10px 4px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, fontFamily: 'inherit', fontWeight: 800, fontSize: 12.5, cursor: 'pointer', boxShadow: role === x.k ? '0 0 0 3px var(--orange, #F28C28)' : 'none', minWidth: 0 }}>
                <span style={{ width: 38, height: 38, borderRadius: 12, background: x.c, color: '#fff', display: 'grid', placeItems: 'center', fontSize: 18 }}>{x.ic === 'book' ? <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5"/></svg> : x.ic === 'shield' ? <svg width="20" height="20" viewBox="0 0 24 24" fill="#fff"><path d="M12 2l8 3v6c0 5-3.5 9-8 11-4.5-2-8-6-8-11V5z"/></svg> : x.ic}</span>
                <span>{ar ? x.ar : x.en}</span>
            </button>)}
        </div>
        <div className="att-card" style={{ padding: 0, overflow: 'hidden' }}>
            <div style={{ background: `linear-gradient(135deg, ${r.c}, ${r.c2})`, color: '#fff', padding: '16px 16px 14px' }}>
                <div style={{ fontSize: 20, fontWeight: 900 }}>{ar ? r.ar : r.en}</div>
                <div style={{ fontSize: 12.5, opacity: .95, marginTop: 4 }}>{ar ? r.sar : r.sen}</div>
                <div style={{ marginTop: 10, display: 'inline-block', background: 'rgba(255,255,255,.22)', borderRadius: 999, padding: '4px 12px', fontSize: 12.5, fontWeight: 800 }}>
                    {ar ? `${nd(nY, lang)} ثابت` + (nG ? ` · ${nd(nG, lang)} اختياري` : '') : `${nY} fixed` + (nG ? ` · ${nG} optional` : '')}
                </div>
            </div>
            <div style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 14 }}>
                {opts.length > 0 && <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }} data-testid={'perm-bulk-' + role}>
                    <button type="button" data-testid="perm-select-all" className="att-chip" onClick={() => setAll(true)}>{ar ? 'تحديد الكل' : 'Select all'}</button>
                    <button type="button" data-testid="perm-clear-all" className="att-chip" onClick={() => setAll(false)}>{ar ? 'إلغاء الكل' : 'Clear all'}</button>
                    <span className="att-sub" style={{ margin: 0 }}>{ar ? `مفعّل ${nd(nOn, lang)} من ${nd(opts.length, lang)}` : `${nOn} of ${opts.length} on`}</span>
                </div>}
                {GROUPS.map(g => {
                    const its = g.items.filter(i => !ql || i.ar.toLowerCase().includes(ql) || i.en.toLowerCase().includes(ql));
                    if (!its.length) return null;
                    return <div key={g.ar}>
                        <div style={{ fontSize: 12, fontWeight: 900, color: 'var(--muted)', marginBottom: 8 }}>{ar ? g.ar : g.en}</div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>{its.map(pill)}</div>
                    </div>;
                })}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, fontSize: 12, color: 'var(--muted)', fontWeight: 700, borderTop: '1px solid var(--line)', paddingTop: 10 }}>
                    <span>{legend('var(--p-off-bg, #E8F5EE)', 'solid var(--green, #2E7D5B)', 'y')}{ar ? '✓ ثابت' : '✓ Fixed'}</span>
                    <span>{legend('rgba(242,140,40,.25)', 'solid var(--orange, #F28C28)', 'g')}{ar ? '+ اختياري (الأدمن يفعّله)' : '+ Optional (admin grants)'}</span>
                    <span>{legend('transparent', 'dashed var(--muted, #888)', 'x')}{ar ? '✕ ممنوع' : '✕ Never'}</span>
                </div>
                {role === 'admin' && <div className="att-sub" data-testid="perm-owner-note" style={{ margin: 0 }}>{ar ? 'إدارة المسؤولين للمالك بس: هو الوحيد اللي يضيف أو يشيل أو يوقف أو يحذف مسؤول، أو يغيّر كلمة سر مسؤول.' : 'Managing admins belongs to the owner alone: only he adds, removes, blocks or deletes an admin, or resets an admin password.'}</div>}
                {role === 'leader' && <div className="att-sub" data-testid="perm-leader-note" style={{ margin: 0 }}>{ar ? 'أمين الخدمة بيدخل من «أمين الخدمة (أساتذة مرحلتي)» ويضيف أستاذ ويحدد صلاحياته، جوّه مرحلته بس. والباقي (تصدير/تقارير/افتقاد/مراجعة بيانات/رسائل) بمنحة من الأدمن.' : 'The service lead opens "Service lead (my stage teachers)" to add a teacher and set his powers, inside his stage only. The rest (export / reports / follow-up / data review / messages) is granted by the admin.'}</div>}
                {role === 'teacher' && <div className="att-sub" data-testid="perm-teacher-note" style={{ margin: 0 }}>{ar ? 'الحضور ثابت للأستاذ. الباقي بمنحة من الأدمن أو أمين خدمته، وجوّه أسرته بس.' : 'Attendance is fixed for a teacher. The rest is granted by the admin or his service lead, inside his family only.'}</div>}
                {role === 'parent' && <div className="att-sub" data-testid="perm-parent-note" style={{ margin: 0 }}>{ar ? 'ولي الأمر مالوش أي صلاحية: بيشوف أولاده المربوطين بحسابه بس.' : 'A parent has no permissions: he sees only the children linked to his account.'}</div>}
            </div>
        </div>
        {opts.length > 0 && <div className="att-card" data-testid="perm-save-bar" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div className="att-sub" style={{ margin: 0, fontWeight: 700 }}>{dirty ? (ar ? 'هيتغيّر: ' + summary : 'Will change: ' + summary) : (ar ? 'مفيش تغيير لسه' : 'No change yet')}</div>
            <button type="button" data-testid="perm-save" className="att-btn att-btn-orange" disabled={!dirty} style={!dirty ? { opacity: .5 } : {}} onClick={save}>{ar ? 'حفظ الصلاحيات' : 'Save permissions'}</button>
            <StatusToast msg={savedMsg} kind={/ما اتحفظتش|Not saved/.test(savedMsg) ? 'err' : 'ok'} testid="perm-saved" />
        </div>}
    </div>;
};
