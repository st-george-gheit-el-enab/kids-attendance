import * as React from 'react';
import { Sheet } from '../../../core/ui/Sheet';
import { Empty } from '../../../core/ui/Empty';
import { LoadingState } from '../../../core/ui/LoadingState';
import { Txt } from '../../../core/ui/Txt';

/**
 * سجل الحركة — the admin's activity log.
 *
 * Reads «سجل العمليات» through the auditList action: everything that happened in the app, who did
 * it and when, newest or oldest first, with a date range, a person, a category and a search.
 * The log is never trimmed (his rule 2026-12-07), so this pages instead.
 */

type Lang = 'ar' | 'en';
interface Row { t: string; who: string; act: string; det: string }

/** Action kind, read from the action wording the log already stores. */
function kindOf(act: string): 'add' | 'edit' | 'del' | 'other' {
    const a = String(act || '');
    if (/حذف|مسح|إلغاء|شطب|أزال/.test(a)) return 'del';
    if (/أضاف|اضاف|إضافة|جديد|سجّل|تسجيل جديد/.test(a)) return 'add';
    if (/عدّل|تعديل|غيّر|تغيير|حفظ|تحديث|تعيين|تحضير|بلّغ/.test(a)) return 'edit';
    return 'other';
}
const KIND_ICON: Record<string, string> = { add: '+', edit: '✎', del: '−', other: '•' };
const KIND_COLOR: Record<string, string> = { add: 'var(--green)', edit: 'var(--navy)', del: 'var(--red)', other: 'var(--muted)' };
const KIND_BG: Record<string, string> = { add: 'var(--green-bg)', edit: 'var(--chip)', del: 'var(--red-bg)', other: 'var(--chip)' };

const CATS: { id: string; ar: string; en: string; color: string }[] = [
    { id: 'all', ar: 'الكل', en: 'All', color: 'var(--navy)' },
    { id: 'family', ar: 'الأسر', en: 'Families', color: '#E8735A' },
    { id: 'kid', ar: 'الأطفال', en: 'Kids', color: '#4FB3BF' },
    { id: 'user', ar: 'الحسابات', en: 'Accounts', color: '#9B7EDE' },
    { id: 'lesson', ar: 'الدروس', en: 'Lessons', color: '#F2B544' },
    { id: 'att', ar: 'الحضور', en: 'Attendance', color: '#3DBE8B' },
    { id: 'comp', ar: 'المسابقات', en: 'Contests', color: '#C98BA5' },
    { id: 'settings', ar: 'الإعدادات', en: 'Settings', color: '#7C9CBF' },
    { id: 'other', ar: 'أخرى', en: 'Other', color: '#8FA9C9' },
];

function iso(d: Date) {
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return d.getFullYear() + '-' + m + '-' + day;
}
function daysAgo(n: number) {
    const d = new Date();
    return iso(new Date(d.getFullYear(), d.getMonth(), d.getDate() - n));
}
function dayLabel(d: string, lang: Lang) {
    if (!d) return '';
    const today = iso(new Date());
    if (d === today) return lang === 'ar' ? 'النهارده' : 'Today';
    if (d === daysAgo(1)) return lang === 'ar' ? 'أمس' : 'Yesterday';
    const [y, m, dd] = d.split('-').map(Number);
    const dt = new Date(y, (m || 1) - 1, dd || 1);
    const days = ['الأحد', 'الاتنين', 'التلات', 'الأربع', 'الخميس', 'الجمعة', 'السبت'];
    const en = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    return (lang === 'ar' ? days[dt.getDay()] : en[dt.getDay()]) + ' ' + (dd || '') + '/' + (m || '');
}
function timeOf(t: string) {
    const s = String(t || '');
    return s.length >= 16 ? s.slice(11, 16) : '';
}
function catOf(act: string) {
    const a = String(act || '');
    if (/أسرة|أسر /.test(a)) return 'family';
    if (/طفل|أطفال/.test(a)) return 'kid';
    if (/مستخدم|حساب|صلاحيات|دور|كلمة سر|خروج|أفاتار/.test(a)) return 'user';
    if (/درس/.test(a)) return 'lesson';
    if (/حضور|غياب|افتقاد|تواصل|متابعة/.test(a)) return 'att';
    if (/مسابقة|نقاط|كوينز/.test(a)) return 'comp';
    if (/إعدادات|مواعيد|خدمة|اسم|نظام|تخزين|نسخة/.test(a)) return 'settings';
    return 'other';
}

export interface ActivityLogProps {
    lang: Lang;
    session: any;
    call: (a: string, p?: any) => Promise<any>;
    onBack: () => void;
    /** Staff list, only to print a person's name instead of the email prefix. */
    users?: any[];
}

export function ActivityLogScreen({ lang, session, call, onBack, users }: ActivityLogProps) {
    const ar = lang === 'ar';
    const [rows, setRows] = React.useState<Row[]>([]);
    const [busy, setBusy] = React.useState(true);
    const [more, setMore] = React.useState(false);
    const [err, setErr] = React.useState('');
    const [total, setTotal] = React.useState(0);
    const [counts, setCounts] = React.useState<any>({});
    const [actors, setActors] = React.useState<[string, number][]>([]);
    const [todayCount, setTodayCount] = React.useState(0);
    const [cat, setCat] = React.useState('all');
    const [kind, setKind] = React.useState('all');
    const [who, setWho] = React.useState('');
    const [q, setQ] = React.useState('');
    const [from, setFrom] = React.useState('');
    const [to, setTo] = React.useState('');
    const [order, setOrder] = React.useState<'new' | 'old'>('new');
    const [quick, setQuick] = React.useState('7');
    const [open, setOpen] = React.useState<Row | null>(null);
    const reqRef = React.useRef(0);
    const PAGE = 20;

    const load = React.useCallback(async (offset: number, append: boolean) => {
        const my = ++reqRef.current;
        if (append) setMore(true); else setBusy(true);
        setErr('');
        try {
            const r = await call('auditList', { from, to, who, cat, q, order, offset, limit: PAGE });
            if (my !== reqRef.current) return;
            if (!r || !r.ok) { setErr(ar ? 'مش عارفين نجيب السجل دلوقتي.' : 'Could not load the log.'); return; }
            const got: Row[] = (r.rows || []).map((x: string[]) => ({ t: x[0], who: x[1], act: x[2], det: x[3] }));
            setRows(append ? prev => prev.concat(got) : got);
            setTotal(Number(r.total || 0));
            setCounts(r.counts || {});
            setActors((r.actors || []) as [string, number][]);
            setTodayCount(Number(r.todayCount || 0));
        } catch (e) {
            if (my === reqRef.current) setErr(ar ? 'مش عارفين نجيب السجل دلوقتي.' : 'Could not load the log.');
        } finally {
            if (my === reqRef.current) { setBusy(false); setMore(false); }
        }
    }, [from, to, who, cat, q, order, ar, call]);

    React.useEffect(() => { void load(0, false); }, [load]);

    const setRange = (id: string) => {
        setQuick(id);
        if (id === 'all') { setFrom(''); setTo(''); }
        else if (id === 'today') { setFrom(iso(new Date())); setTo(iso(new Date())); }
        else if (id === 'yest') { setFrom(daysAgo(1)); setTo(daysAgo(1)); }
        else if (id === '7') { setFrom(daysAgo(6)); setTo(iso(new Date())); }
        else if (id === '30') { setFrom(daysAgo(29)); setTo(iso(new Date())); }
    };

    // Name per account: the log stores the username (an email); the screen shows the person.
    const nameOf = (who: string) => {
        const w = String(who || '').toLowerCase();
        if (!w) return '—';
        const u = (users || []).find((x: any) => [x.username, x.email, x.staffId, x.id].some(v => String(v || '').toLowerCase() === w));
        return u ? String((u.name && (u.name[lang] || u.name.ar)) || u.name || w) : w.split('@')[0];
    };
    const shownRows = kind === 'all' ? rows : rows.filter(r => kindOf(r.act) === kind);
    const kindCounts: Record<string, number> = { all: rows.length };
    rows.forEach(r => { const k = kindOf(r.act); kindCounts[k] = (kindCounts[k] || 0) + 1; });

    const groups: { day: string; items: Row[] }[] = [];
    shownRows.forEach(r => {
        const d = r.t.slice(0, 10);
        const last = groups[groups.length - 1];
        if (last && last.day === d) last.items.push(r);
        else groups.push({ day: d, items: [r] });
    });

    const chip = (on: boolean): React.CSSProperties => ({
        padding: '7px 12px', borderRadius: 999, fontSize: 13, fontWeight: 700, cursor: 'pointer',
        border: '1px solid ' + (on ? 'var(--navy)' : 'var(--line)'),
        background: on ? 'var(--navy)' : 'var(--surface)',
        color: on ? '#fff' : 'var(--ink)', whiteSpace: 'nowrap',
    });

    const head = <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
        <button type="button" className="att-mini" onClick={onBack} aria-label={ar ? 'رجوع' : 'Back'}>‹</button>
        <div style={{ flex: 1, minWidth: 0 }}>
            <div className="att-section-t" style={{ margin: 0 }}>{ar ? 'سجل الحركة' : 'Activity log'}</div>
            <div className="att-sub" style={{ margin: 0 }}>{ar ? 'كل اللي حصل في التطبيق، مين عمله وامتى' : 'Everything that happened, who did it and when'}</div>
        </div>
    </div>;

    const tiles = <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0,1fr))', gap: 8, marginBottom: 10 }}>
        {[
            { l: ar ? 'عمليات النهارده' : 'Today', v: todayCount },
            { l: ar ? 'في الفترة دي' : 'In this range', v: total },
            { l: ar ? 'أكتر واحد اتحرك' : 'Most active', v: actors[0] ? String(actors[0][0]).split('@')[0] : '—', small: true },
            { l: ar ? 'آخر عملية' : 'Last action', v: rows[0] ? timeOf(rows[0].t) : '—' },
        ].map((x, i) => <div className="att-card" key={i} style={{ padding: 12 }}>
            <div className="att-stat-l">{x.l}</div>
            <div className="att-stat-v" style={{ fontSize: (x as any).small ? 14 : 20, wordBreak: 'break-word' }}>{x.v}</div>
        </div>)}
    </div>;

    const filters = <div className="att-card" style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 10 }}>
        <div className="att-chips" style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {[['today', ar ? 'النهارده' : 'Today'], ['yest', ar ? 'أمس' : 'Yesterday'], ['7', ar ? '٧ أيام' : '7 days'], ['30', ar ? '٣٠ يوم' : '30 days'], ['all', ar ? 'الكل' : 'All']].map(([id, label]) =>
                <button type="button" key={id} style={chip(quick === id)} onClick={() => setRange(id)}>{label}</button>)}
        </div>
        <div className="att-daterow" style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <label className="att-sub" style={{ margin: 0 }}>{ar ? 'من' : 'From'}</label>
            <input className="att-dateinp" type="date" value={from} onChange={e => { setFrom(e.target.value); setQuick(''); }} />
            <label className="att-sub" style={{ margin: 0 }}>{ar ? 'لـ' : 'To'}</label>
            <input className="att-dateinp" type="date" value={to} onChange={e => { setTo(e.target.value); setQuick(''); }} />
        </div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <button type="button" style={chip(order === 'new')} onClick={() => setOrder('new')}>{ar ? 'الأحدث الأول' : 'Newest first'}</button>
            <button type="button" style={chip(order === 'old')} onClick={() => setOrder('old')}>{ar ? 'الأقدم الأول' : 'Oldest first'}</button>
        </div>
        <div className="att-chips" style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {CATS.map(c => <button type="button" key={c.id} style={chip(cat === c.id)} onClick={() => setCat(c.id)}>
                {lang === 'ar' ? c.ar : c.en}{(counts[c.id] ? ' (' + counts[c.id] + ')' : '')}
            </button>)}
        </div>
        <div className="att-chips" style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }} data-testid="audit-kind">
            {([['all', ar ? 'كل الأنواع' : 'All types'], ['add', ar ? 'إضافة' : 'Add'], ['edit', ar ? 'تعديل' : 'Edit'], ['del', ar ? 'حذف' : 'Delete'], ['other', ar ? 'غير كده' : 'Other']] as [string, string][]).map(([id, label]) =>
                <button type="button" key={id} style={chip(kind === id)} onClick={() => setKind(id)}>{label}{(kindCounts[id] ? ' (' + kindCounts[id] + ')' : '')}</button>)}
        </div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <select className="att-input" value={who} onChange={e => setWho(e.target.value)} style={{ flex: 1, minWidth: 160 }}>
                <option value="">{ar ? 'كل الناس' : 'Everyone'}</option>
                {actors.map(a => <option key={a[0]} value={a[0]}>{a[0] + ' (' + a[1] + ')'}</option>)}
            </select>
            <input className="att-input" value={q} onChange={e => setQ(e.target.value)} placeholder={ar ? 'دوّر بالاسم أو العملية...' : 'Search name or action...'} style={{ flex: 1, minWidth: 160 }} />
        </div>
    </div>;

    return <div>
        {head}
        {tiles}
        {filters}
        {busy ? <LoadingState lang={lang} testid="audit-loading" /> : err ? <div className="att-card att-empty">
            <div className="att-sub" style={{ margin: 0 }}>{err}</div>
            <button type="button" className="att-btn att-btn-navy" style={{ width: 'auto', padding: '8px 16px', marginTop: 8 }} onClick={() => void load(0, false)}>{ar ? 'جرّب تاني' : 'Retry'}</button>
        </div> : shownRows.length === 0 ? <Empty ic={<span aria-hidden="true">📋</span>} text={ar ? (rows.length ? 'مفيش حركة من النوع ده في الفترة دي.' : 'مفيش حركة في الفترة دي.') : 'No activity in this range.'} /> : <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {groups.map(g => <div key={g.day}>
                <Txt className="att-section-t"  s={13} style={{ margin: '4px 0 6px' }}>{dayLabel(g.day, lang)} · {g.items.length}</Txt>
                <div className="att-card" style={{ display: 'flex', flexDirection: 'column', gap: 0, padding: 0 }}>
                    {g.items.map((r, i) => {
                        const k = kindOf(r.act);
                        return <button type="button" key={i} onClick={() => setOpen(r)} className="act-row"
                            style={{ borderTop: i ? '1px solid var(--line)' : 0 }}>
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, flex: '0 0 auto' }}>
                                <span aria-hidden="true" style={{ width: 20, height: 20, borderRadius: 6, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: KIND_BG[k], color: KIND_COLOR[k], fontWeight: 900, fontSize: 13, flex: '0 0 auto' }}>{KIND_ICON[k]}</span>
                                <Txt as="span" s={12} style={{ margin: 0, flex: '0 0 auto', color: 'var(--muted)', fontVariantNumeric: 'tabular-nums' }}>{timeOf(r.t)}</Txt>
                            </span>
                            <Txt as="span" s={13} w={800} style={{ margin: 0, flex: '0 0 auto', maxWidth: '34%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{nameOf(r.who)}</Txt>
                            <Txt as="span" s={14} w={700} style={{ margin: 0, flex: '0 0 auto' }}>{r.act}</Txt>
                            <span className="att-sub act-det" style={{ margin: 0 }}>{r.det || '—'}</span>
                        </button>;
                    })}
                </div>
            </div>)}
            {rows.length < total && <button type="button" className="att-btn att-btn-ghost" disabled={more} onClick={() => void load(rows.length, true)}>
                {more ? (ar ? 'بيحمّل...' : 'Loading...') : (ar ? 'شوف أقدم (' + (total - rows.length) + ')' : 'Load older (' + (total - rows.length) + ')')}
            </button>}
        </div>}
        {open && <Sheet onClose={() => setOpen(null)}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div className="att-section-t" style={{ margin: 0 }}>{open.act}</div>
                <div className="att-sub" style={{ margin: 0, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{open.det || '—'}</div>
                <div className="att-sub" style={{ margin: 0 }}>{ar ? 'اللي عملها: ' : 'By: '}{nameOf(open.who)}</div>
                <div className="att-sub" style={{ margin: 0 }}>{ar ? 'الوقت: ' : 'Time: '}{open.t.replace('T', ' ')}</div>
                <button type="button" className="att-btn att-btn-navy" onClick={() => setOpen(null)}>{ar ? 'تمام' : 'Close'}</button>
            </div>
        </Sheet>}
    </div>;
}
