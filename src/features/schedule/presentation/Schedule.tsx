import React, { useState, useEffect, useMemo } from 'react';
import { Txt } from '../../../core/ui/Txt';
import { I } from '../../../core/i18n/icons';
import { Empty } from '../../../core/ui/Empty';
import { ConfirmCenter } from '../../../core/ui/ConfirmCenter';
import { Snack } from '../../../core/ui/Snack';
import { TI } from '../../../core/i18n/icons';

// Family service times, today's service (view only), cancelled days, not-recorded report.
// Optional: with no schedule saved, attendance works exactly as before and every piece here stays quiet.
export type SItem = { svc: string; day: number; from: string; to: string; since?: string };
export type Exc = { id: string; date: string; svc: string; all?: boolean; cls: string[]; reason: string; by?: string; byName?: string };
export type SD = { fam: Record<string, SItem[]>; exc: Exc[]; mine: string[]; today: string; now: string; dow: number };
type Lang = 'ar' | 'en';
type Call = (action: string, payload?: Record<string, unknown>) => Promise<any>;
type Cls = { id: string; name: { ar: string; en: string }; color?: string; stage?: string; sex?: string; year?: number };
type SvcT = { id: string; name: string; archived?: boolean };

const AD = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const ED = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const L = (lang: Lang, a: string, e: string) => (lang === 'ar' ? a : e);
const nd = (n: number | string, lang: Lang) => String(n); // Latin digits everywhere (his call, 2026-12-05)
const hmN = (s: string) => { const m = /^(\d{1,2}):(\d{2})$/.exec(s || ''); return m ? +m[1] * 60 + +m[2] : -1; };
export function fmtT(hm: string, lang: Lang) {
    const n = hmN(hm); if (n < 0) return hm;
    const h = Math.floor(n / 60), m = n % 60, h12 = h % 12 === 0 ? 12 : h % 12;
    return nd(h12 + ':' + String(m).padStart(2, '0'), lang) + ' ' + (h >= 12 ? L(lang, 'م', 'pm') : L(lang, 'ص', 'am'));
}
const rng = (it: SItem, lang: Lang) => fmtT(it.from, lang) + ' - ' + fmtT(it.to, lang);
const dayN = (d: number, lang: Lang) => (lang === 'ar' ? AD : ED)[d];
export const excHas = (exc: Exc[], date: string, svc: string, cls: string) => exc.find(x => x.date === date && x.svc === svc && (x.all || x.cls.indexOf(cls) !== -1));
const dowOf = (iso: string) => new Date(iso + 'T12:00:00Z').getUTCDay();
const addDays = (iso: string, n: number) => { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

export function useSched(call: Call, enabled: boolean, dep: string = '') {
    const [d, setD] = useState<SD | null>(null);
    // A failed schedule call used to be swallowed, which made the service tile and
    // the events screen vanish with no explanation. Keep the failure and say so.
    const [err, setErr] = useState(false);
    const [done, setDone] = useState(false);
    const load = React.useCallback(() => {
        if (!enabled) return Promise.resolve();
        // If the call neither answers nor fails, stop waiting after twenty seconds (Apps Script often needs 4-8s when cold) and
        // say so, so the hub is never stuck without counts or an explanation.
        let settled = false;
        const cap = window.setTimeout(() => { if (!settled) { setDone(true); } }, 8000);
        // One quiet retry: the first call right after sign-in can fail once and work a moment later.
        const once = () => call('schedGet', { _bg: true }).then((r: any) => { if (r && r.ok && r.fam) return r; throw new Error('sched'); });
        return once().catch(() => new Promise<any>(res => window.setTimeout(res, 1500)).then(once))
            .then((r: any) => { setD(r as SD); setErr(false); })
            .catch(() => { setErr(true); })
            .then(() => { window.clearTimeout(cap); settled = true; setDone(true); }, () => { window.clearTimeout(cap); settled = true; setDone(true); });
    }, [enabled, dep]);
    useEffect(() => { if (!enabled) { setD(null); setDone(false); return; } load(); const vis = () => { if (document.visibilityState === 'visible') load(); }; document.addEventListener('visibilitychange', vis); const iv = window.setInterval(vis, 300000); return () => { document.removeEventListener('visibilitychange', vis); window.clearInterval(iv); }; }, [enabled, dep]);
    return { d, setD, load, err, done };
}

const card: React.CSSProperties = { display: 'flex', flexDirection: 'column', gap: 12 };
const chipS = (c: string, on = true): React.CSSProperties => ({ fontSize: 12, fontWeight: 800, padding: '4px 10px', borderRadius: 999, whiteSpace: 'nowrap', color: c, border: '1px solid ' + c, background: on ? 'rgba(128,128,128,.12)' : 'transparent' });
const Seg: React.FC<{ items: string[]; on: number; set: (i: number) => void }> = ({ items, on, set }) => <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>{items.map((x, i) => <button key={i} type="button" className={i === on ? 'att-chip on' : 'att-chip'} style={{ flex: '1 1 0', justifyContent: 'center' }} onClick={() => set(i)}>{x}</button>)}</div>;
const Row: React.FC<{ name: string; sub: string; chip: React.ReactNode; dim?: boolean; dot?: string }> = ({ name, sub, chip, dim, dot }) => <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 0', borderTop: '1px solid var(--line)', opacity: dim ? 0.6 : 1 }}>
    {dot && <span style={{ flex: 'none', width: 12, height: 12, borderRadius: '50%', background: dot }} />}
    <div style={{ flex: 1, minWidth: 0 }}><Txt s={14} w={800} style={{ color: 'var(--title)' }}>{name}</Txt><Txt s={12} style={{ color: 'var(--muted)', marginTop: 3 }}>{sub}</Txt></div>{chip}</div>;

const sexTxt = (s: string | undefined, lang: Lang) => s === 'ولاد' ? L(lang, 'ولاد بس', 'Boys only') : s === 'بنات' ? L(lang, 'بنات بس', 'Girls only') : L(lang, 'ولاد وبنات', 'Boys and girls');

// ---------- Today's service (view only) ----------
const TodayTab: React.FC<{ lang: Lang; d: SD; classes: Cls[]; svcTypes: SvcT[]; scope: string[] | null }> = ({ lang, d, classes, svcTypes, scope }) => {
    const svcs = svcTypes.filter(s => !s.archived);
    const [si, setSi] = useState(0); const [mode, setMode] = useState(0);
    const svc = (svcs[si] || svcs[0] || { id: 'school', name: '' }).id;
    const cl = classes.filter(c => !scope || scope.indexOf(c.id) !== -1);
    const info = cl.map(c => { const it = (d.fam[c.id] || []).find(x => x.svc === svc); const todayIt = it && it.day === d.dow ? it : null; const ex = todayIt ? excHas(d.exc, d.today, svc, c.id) : null; return { c, it, on: !!todayIt && !ex, ex }; });
    const days = (i: SItem | undefined) => i ? dayN(i.day, lang) + ' ' + rng(i, lang) : L(lang, 'مفيش ميعاد محفوظ', 'No saved time');
    const stageRows = (() => {
        const m: Record<string, typeof info> = {}; info.forEach(x => { const k = x.c.stage || '-'; (m[k] = m[k] || []).push(x); });
        return Object.keys(m).map(k => { const g = m[k]; const on = g.filter(x => x.on); const first = on[0]; const sexes = Array.from(new Set(on.map(x => x.c.sex || '')));
            const stageAr = k === '-' ? '' : k; const nm = stageAr ? (lang === 'ar' ? stageAr : ({ 'حضانة': 'Nursery', 'ابتدائي': 'Primary', 'إعدادي': 'Prep', 'ثانوي': 'Secondary', 'كلية': 'College', 'شباب': 'Youth' } as any)[stageAr] || stageAr) : L(lang, 'بدون مرحلة', 'No stage');
            return { nm, on: on.length > 0, sub: on.length ? rng(first.it as SItem, lang) + ' · ' + (sexes.length === 1 ? sexTxt(sexes[0], lang) : sexTxt('', lang)) + ' · ' + L(lang, `${nd(on.length, lang)} من ${nd(g.length, lang)} أسر`, `${on.length} of ${g.length} families`) : (g.some(x => x.it) ? days(g.find(x => x.it)?.it) : L(lang, 'مفيش ميعاد محفوظ', 'No saved time')), canc: !on.length && g.some(x => x.ex) };
        });
    })();
    const nOn = info.filter(x => x.on).length; const nStageOn = stageRows.filter(r => r.on).length;
    const chipOn = <span style={chipS('#16a34a')}>✓ {L(lang, 'النهاردة', 'Today')}</span>;
    const chipOff = (canc: boolean) => <span style={chipS(canc ? '#dc2626' : '#9aa3b2', false)} className={canc ? 'nsv' : ''}>{canc ? L(lang, 'اتلغت', 'Cancelled') : L(lang, 'مفيش خدمة', 'No service')}</span>;
    return <div className="att-card" style={card}>
        <Txt s={12.5} w={700} style={{ color: 'var(--muted)' }}>{L(lang, 'النهاردة · ', 'Today · ')}{dayN(d.dow, lang)} {nd(d.today.slice(8), lang).replace(/^[00]/, '')}/{nd(d.today.slice(5, 7), lang)}</Txt>
        {svcs.length > 1 && <Seg items={svcs.map(s => s.name)} on={si} set={setSi} />}
        <Seg items={[L(lang, 'حسب المراحل', 'By stage'), L(lang, 'حسب الأسر', 'By family')]} on={mode} set={setMode} />
        <div style={{ padding: 12, borderRadius: 14, background: 'rgba(242,140,40,.12)', border: '1px solid var(--orange)', display: 'flex', gap: 10, alignItems: 'center' }}><Txt as="span" s={20} w={800} style={{ color: 'var(--title)' }}>{nd(mode === 0 ? nStageOn : nOn, lang)}</Txt><Txt as="span" s={13} w={800} style={{ color: 'var(--title)' }}>{mode === 0 ? L(lang, 'مراحل عندها خدمة النهاردة', 'stages have service today') : L(lang, 'أسرة عندها خدمة النهاردة', 'families have service today')}</Txt></div>
        <div>
            {mode === 0 ? stageRows.map((r, i) => <Row key={i} name={r.nm} sub={r.sub} dim={!r.on} chip={r.on ? chipOn : chipOff(r.canc)} />)
                : info.map(x => <Row key={x.c.id} dot={x.c.color} name={x.c.name[lang]} dim={!x.on} sub={x.on ? rng(x.it as SItem, lang) + ' · ' + sexTxt(x.c.sex, lang) : x.ex ? L(lang, 'اتلغت', 'Cancelled') + (x.ex.reason ? ' · ' + x.ex.reason : '') : days(x.it)} chip={x.on ? chipOn : chipOff(!!x.ex)} />)}
            {!info.length && <Empty compact ic={TI.families} text={L(lang, 'مفيش أسر', 'No families')} />}
        </div>
        <Txt s={11.5} style={{ color: 'var(--muted)', lineHeight: 1.7 }}>{L(lang, 'بتتحسب لوحدها من مواعيد كل أسرة. للتعديل، عدّل ميعاد الأسرة من تبويب «مواعيد الأسر».', 'Worked out from each family\'s saved times. To change it, edit the family times tab.')}</Txt>
    </div>;
};

// ---------- Family times editor ----------
export function validateItems(items: SItem[], lang: Lang): string | null {
    const seen: Record<string, number> = {};
    for (const it of items) { if (hmN(it.from) < 0 || hmN(it.to) < 0 || hmN(it.to) <= hmN(it.from)) return L(lang, 'وقت النهاية لازم يكون بعد البداية', 'End time must be after start time'); if (seen[it.svc]) return L(lang, 'الخدمة دي ليها يوم واحد بس', 'Each service has one day only'); seen[it.svc] = 1; }
    for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) if (items[i].day === items[j].day && hmN(items[i].from) < hmN(items[j].to) && hmN(items[j].from) < hmN(items[i].to)) return L(lang, 'خدمتين في نفس الوقت لنفس الأسرة. غيّر الوقت أو اليوم.', 'Two services overlap for this family. Change the time or day.');
    return null;
}
export const FamTimes: React.FC<{ lang: Lang; cls: Cls; items: SItem[]; svcTypes: SvcT[]; call: Call; onSaved: (fam: Record<string, SItem[]>) => void; canEdit: boolean; onChange?: (l: SItem[], err: string | null) => void }> = ({ lang, cls, items, svcTypes, call, onSaved, canEdit, onChange }) => {
    const svcs = svcTypes.filter(s => !s.archived);
    const [list, setList] = useState<SItem[]>(items.map(x => ({ ...x })));
    const [busy, setBusy] = useState(false); const [msg, setMsg] = useState('');
    const err = validateItems(list, lang);
    React.useEffect(() => { if (onChange) onChange(list, err); }, [list]);
    const upd = (i: number, p: Partial<SItem>) => setList(list.map((x, k) => k === i ? { ...x, ...p } : x));
    const free = svcs.filter(s => !list.some(x => x.svc === s.id));
    const save = async () => { if (err || busy) return; setBusy(true); setMsg(''); try { const r = await call('schedSet', { cls: cls.id, items: list.map(({ svc, day, from, to }) => ({ svc, day, from, to })) }); if (r && r.ok) { onSaved(r.fam); setMsg(L(lang, 'اتحفظ', 'Saved')); } else setMsg(r && r.error === 'no_permission' ? L(lang, 'مفيش صلاحية', 'No permission') : L(lang, 'مااتحفظش. جرّب تاني.', 'Not saved. Try again.')); } catch { setMsg(L(lang, 'مفيش اتصال', 'No connection')); } setBusy(false); };
    return <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {list.map((it, i) => <div key={i} style={{ border: '1px solid var(--line)', borderRadius: 14, padding: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><Txt as="b" s={13.5}>{L(lang, 'الخدمة', 'Service')}</Txt>{canEdit && <button type="button" className="att-mini att-mini-red" onClick={() => setList(list.filter((_, k) => k !== i))}>{L(lang, 'شيل', 'Remove')}</button>}</div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>{svcs.map(sv => { const used = list.some((x, k) => k !== i && x.svc === sv.id); return <button key={sv.id} type="button" disabled={!canEdit || used} className={it.svc === sv.id ? 'att-chip on' : 'att-chip'} style={{ padding: '7px 12px', fontSize: 12.5, opacity: used ? 0.4 : 1 }} onClick={() => upd(i, { svc: sv.id })}>{sv.name}</button>; })}</div>
            <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>{[0, 1, 2, 3, 4, 5, 6].map(dd => <button key={dd} type="button" disabled={!canEdit} className={it.day === dd ? 'att-chip on' : 'att-chip'} style={{ padding: '6px 9px', fontSize: 12 }} onClick={() => upd(i, { day: dd })}>{dayN(dd, lang)}</button>)}</div>
            <div style={{ display: 'flex', gap: 10 }}>
                <Txt as="label" s={12} style={{ flex: '1 1 0', minWidth: 0 }}>{L(lang, 'من', 'From')}<input className="sch-in" type="time" disabled={!canEdit} value={it.from} onChange={e => upd(i, { from: e.target.value })} style={{ width: '100%' }} /></Txt>
                <Txt as="label" s={12} style={{ flex: '1 1 0', minWidth: 0 }}>{L(lang, 'إلى', 'To')}<input className="sch-in" type="time" disabled={!canEdit} value={it.to} onChange={e => upd(i, { to: e.target.value })} style={{ width: '100%' }} /></Txt>
            </div>
        </div>)}
        {!list.length && <Empty compact ic={TI.sched} text={L(lang, 'مفيش ميعاد. الأسرة بتاخد حضور في أي وقت زي الأول.', 'No time set. This family takes attendance any time, as before.')} />}
        {err && <div style={{ ...chipS('#dc2626', false), whiteSpace: 'normal', borderRadius: 12, padding: '8px 10px', lineHeight: 1.6 }} className="nsv">{err}</div>}
        {canEdit && <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {free.length > 0 && <button type="button" className="att-mini" onClick={() => setList([...list, { svc: free[0].id, day: 5, from: '17:00', to: '19:00' }])}>+ {L(lang, 'أضف خدمة', 'Add a service')}</button>}
            {!onChange && <button type="button" className="att-btn att-btn-orange" style={{ padding: '9px 14px', fontSize: 13.5, opacity: err ? 0.5 : 1 }} disabled={!!err || busy} onClick={save}>{L(lang, 'احفظ مواعيد الأسرة', 'Save family times')}</button>}
        </div>}
        {msg && <Txt s={12.5} style={{ color: 'var(--muted)' }}>{msg}</Txt>}
    </div>;
};
const TimesTab: React.FC<{ lang: Lang; d: SD; setD: (d: SD) => void; classes: Cls[]; svcTypes: SvcT[]; call: Call; role: string }> = ({ lang, d, setD, classes, svcTypes, call, role }) => {
    const [open, setOpen] = useState('');
    const cl = classes.filter(c => d.mine.indexOf(c.id) !== -1);
    const tag = role === 'admin' ? L(lang, 'أنت أدمن: تعدّل لكل الأسر', 'You are admin: you can edit every family') : d.mine.length > 1 ? L(lang, 'تعدّل مواعيد مراحلك بس', 'You can edit your stages only') : L(lang, 'تعدّل مواعيد أسرتك بس', 'You can edit your own family only');
    return <div className="att-card" style={card}>
        <span style={{ ...chipS('var(--orange)', false), alignSelf: 'flex-start', whiteSpace: 'normal' }}>{tag}</span>
        {cl.map(c => { const its = d.fam[c.id] || []; return <div key={c.id} style={{ borderTop: '1px solid var(--line)', paddingTop: 10 }}>
            <button type="button" onClick={() => setOpen(open === c.id ? '' : c.id)} style={{ all: 'unset', cursor: 'pointer', display: 'flex', gap: 12, alignItems: 'center', width: '100%' }}>
                <span style={{ width: 12, height: 12, borderRadius: '50%', background: c.color }} />
                <span style={{ flex: 1, minWidth: 0 }}><Txt s={14} w={800} style={{ color: 'var(--title)' }}>{c.name[lang]}</Txt><Txt s={12} style={{ color: 'var(--muted)', marginTop: 3 }}>{its.length ? its.map(x => ((svcTypes.find(s => s.id === x.svc) || { name: x.svc }).name) + ': ' + dayN(x.day, lang) + ' ' + rng(x, lang)).join(' · ') : L(lang, 'مفيش ميعاد', 'No time set')}</Txt></span>
                <span className="att-mini att-mini-ghost">{open === c.id ? '▲' : '✎'}</span></button>
            {open === c.id && <div style={{ marginTop: 10 }}><FamTimes key={c.id + JSON.stringify(its)} lang={lang} cls={c} items={its} svcTypes={svcTypes} call={call} canEdit onSaved={fam => setD({ ...d, fam })} /></div>}
        </div>; })}
        {!cl.length && <Empty ic={TI.families} text={L(lang, 'مفيش أسر ليك.', 'No families for you.')} />}
    </div>;
};

// ---------- Cancel a service ----------
const CancelTab: React.FC<{ lang: Lang; d: SD; setD: (d: SD) => void; classes: Cls[]; svcTypes: SvcT[]; call: Call; role: string; renderDate?: (v: string, on: (x: string) => void, min?: string) => React.ReactNode }> = ({ lang, d, setD, classes, svcTypes, call, role, renderDate }) => {
    const svcs = svcTypes.filter(s => !s.archived);
    const mineCl = classes.filter(c => d.mine.indexOf(c.id) !== -1);
    const [si, setSi] = useState(0); const [date, setDate] = useState(d.today); const [all, setAll] = useState(role === 'admin');
    const [pick, setPick] = useState<string[]>([]); const [reason, setReason] = useState(''); const [busy, setBusy] = useState(false); const [msg, setMsg] = useState('');
    const [cStage, setCStage] = useState(''); const [cYear, setCYear] = useState<number | null>(null);
    const [tab, setTab] = useState(0);
    const svc = (svcs[si] || svcs[0] || { id: 'school' }).id;
    const canSave = date >= d.today && (all ? role === 'admin' : pick.length > 0) && !busy;
    const save = async () => { if (!canSave) return; setBusy(true); setMsg(''); try { const r = await call('excAdd', { date, svc, all, cls: all ? [] : pick, reason }); if (r && r.ok) { setD({ ...d, exc: r.exc }); setReason(''); setMsg(L(lang, 'اتسجل: مفيش خدمة اليوم ده', 'Saved: no service that day')); setTab(1); } else setMsg(r && r.error === 'no_permission' ? L(lang, 'مفيش صلاحية', 'No permission') : L(lang, 'مااتحفظش', 'Not saved')); } catch { setMsg(L(lang, 'مفيش اتصال', 'No connection')); } setBusy(false); };
    const [delId, setDelId] = useState(''); const [delBusy, setDelBusy] = useState(false);
    const excDay = (iso: string) => dayN(dowOf(iso), lang) + ' ' + nd(iso.slice(8), lang) + '/' + nd(iso.slice(5, 7), lang);
    const delMsg = (id: string) => { const x = d.exc.filter(e => e.id === id)[0]; if (!x) return ''; const sv = (svcs.find(s2 => s2.id === x.svc) || { name: x.svc }).name; return L(lang, 'هتحذف إلغاء خدمة ' + excDay(x.date) + ' (' + sv + ')؟ الخدمة هترجع عادية واليوم ده هيرجع يتحسب عليه الحضور.', 'Remove the cancellation for ' + excDay(x.date) + ' (' + sv + ')? The service comes back and that day counts for attendance again.'); };
    const del = async (id: string) => { setDelBusy(true); try { const r = await call('excDel', { id }); if (r && r.ok) { setD({ ...d, exc: r.exc }); Snack.showSuccess(L(lang, 'اتمسح الإلغاء', 'Cancellation removed'), { noIcon: true }); } else Snack.showError(L(lang, 'ماحصلش، حاول تاني', 'That did not work, try again'), { onRetry: () => del(id) }); } catch { Snack.showError(L(lang, 'مفيش اتصال، حاول تاني', 'No connection, try again'), { onRetry: () => del(id) }); } setDelBusy(false); setDelId(''); };
    const nameOf = (x: Exc) => x.all ? L(lang, 'كل الأسر', 'All families') : x.cls.map(id => (classes.find(c => c.id === id) || { name: { ar: id, en: id } }).name[lang]).join('، ');
    const allExc = d.exc.slice().sort((a, b) => { const ap = a.date < d.today, bp = b.date < d.today; if (ap !== bp) return ap ? 1 : -1; return ap ? (a.date < b.date ? 1 : -1) : (a.date < b.date ? -1 : 1); });
    const canDel = (x: Exc) => role === 'admin' || (!x.all && x.cls.every(c => d.mine.indexOf(c) !== -1));
    return <div className="att-card" style={card}>
        <Seg items={[L(lang, 'إلغاء خدمة', 'Cancel a service'), L(lang, 'خدمات ملغية', 'Cancelled services') + ' (' + nd(String(allExc.length), lang) + ')']} on={tab} set={setTab} />
        {tab === 0 && <>
        <span style={{ ...chipS('var(--orange)', false), alignSelf: 'flex-start', whiteSpace: 'normal' }}>{role === 'admin' ? L(lang, 'أنت أدمن: تلغي لأي مرحلة أو أسرة', 'You are admin: you can cancel any stage or family') : L(lang, 'تلغي لأسرتك أو مراحلك بس', 'You can cancel for your own families only')}</span>
        {svcs.length > 1 && <div><Txt s={12} w={800} style={{ marginBottom: 6 }}>{L(lang, 'الخدمة', 'Service')}</Txt><Seg items={svcs.map(s => s.name)} on={si} set={setSi} /></div>}
        <div><Txt s={12} w={800} style={{ marginBottom: 6 }}>{L(lang, 'اليوم', 'Day')}</Txt>{renderDate ? renderDate(date, setDate, d.today) : <input className="sch-in" type="date" min={d.today} value={date} onChange={e => setDate(e.target.value)} style={{ width: '100%' }} />}</div>
        <div><Txt s={12} w={800} style={{ marginBottom: 6 }}>{L(lang, 'مين', 'Who')}</Txt>
            {role === 'admin' && <Seg items={[L(lang, 'كل الأسر', 'All families'), L(lang, 'أسر بعينها', 'Chosen families')]} on={all ? 0 : 1} set={i => setAll(i === 0)} />}
            {!all && <div style={{ marginTop: role === 'admin' ? 8 : 0 }}>
                <Txt s={11.5} w={800} style={{ margin: '0 0 4px' }}>{L(lang, 'المرحلة', 'Stage')}</Txt>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>{Array.from(new Set(mineCl.map(c => c.stage || ''))).filter(Boolean).map(st => <button key={st} type="button" className={cStage === st ? 'att-chip on' : 'att-chip'} onClick={() => { setCStage(cStage === st ? '' : st); setCYear(null); }}>{st}</button>)}</div>
                {cStage && cStage !== 'حضانة' && <><Txt s={11.5} w={800} style={{ margin: '8px 0 4px' }}>{cStage === 'شباب' ? L(lang, 'الدفعة', 'Cohort') : L(lang, 'السنة', 'Year')}</Txt>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>{Array.from(new Set(mineCl.filter(c => c.stage === cStage).map(c => Number(c.year) || 0))).sort((a, b) => a - b).map(n => <button key={n} type="button" className={cYear === n ? 'att-chip on' : 'att-chip'} onClick={() => setCYear(cYear === n ? null : n)}>{n ? nd(n, lang) : L(lang, 'عام', 'General')}</button>)}</div></>}
                {cStage && (cStage === 'حضانة' || cYear !== null) && <><Txt s={11.5} w={800} style={{ margin: '8px 0 4px' }}>{L(lang, 'الأسرة', 'Family')}</Txt>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>{mineCl.filter(c => c.stage === cStage && (cStage === 'حضانة' || (Number(c.year) || 0) === cYear) || pick.indexOf(c.id) !== -1 && false).map(c => <button key={c.id} type="button" className={pick.indexOf(c.id) !== -1 ? 'att-chip on' : 'att-chip'} onClick={() => setPick(pick.indexOf(c.id) !== -1 ? pick.filter(x => x !== c.id) : [...pick, c.id])}>{c.name[lang]}</button>)}</div></>}
                {pick.length > 0 && <div className="att-sub" style={{ marginTop: 6 }}>{L(lang, 'اتختار: ', 'Selected: ')}{pick.map(id => (mineCl.find(c => c.id === id) || { name: { ar: id, en: id } } as any).name[lang]).join('، ')}</div>}</div>}
        </div>
        <div><Txt s={12} w={800} style={{ marginBottom: 6 }}>{L(lang, 'السبب (اختياري)', 'Reason (optional)')}</Txt><input className="sch-in" value={reason} maxLength={80} onChange={e => setReason(e.target.value)} style={{ width: '100%' }} />
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 8 }}>{[L(lang, 'عشية', 'Vespers'), L(lang, 'نهضة', 'Revival'), L(lang, 'عيد', 'Feast')].map(x => <button key={x} type="button" className="att-chip" style={{ fontSize: 12 }} onClick={() => setReason(x)}>{x}</button>)}</div></div>
        <Txt s={12.5} style={{ lineHeight: 1.8, padding: 12, borderRadius: 12, background: 'rgba(22,163,74,.12)' }}><b>{L(lang, 'اللي هيحصل:', 'What happens:')}</b><br />{L(lang, '· مفيش تذكيرات اليوم ده', '· No reminders that day')}<br />{L(lang, '· الأسر مش بتتحسب «لسه متسجلتش»', '· Families are not counted as "Not recorded"')}<br />{L(lang, '· الحضور لسه ينفع يتسجل لو حد عايز', '· Attendance can still be taken if someone wants')}</Txt>
        <button type="button" className="att-btn att-btn-orange" disabled={!canSave} style={{ opacity: canSave ? 1 : 0.5 }} onClick={save}>{L(lang, 'احفظ: مفيش خدمة', 'Save: no service')}</button>
        {msg && <Txt s={12.5} style={{ color: 'var(--muted)' }}>{msg}</Txt>}
        </>}
        {tab === 1 && <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }} data-testid="exc-list">
            {allExc.length > 0 && <Txt s={15} w={800} style={{ color: 'var(--title)' }}>{L(lang, 'خدمات ملغية', 'Cancelled services')} <Txt as="span" s={12.5} w={700} style={{ color: 'var(--muted)' }}>({nd(String(allExc.length), lang)})</Txt></Txt>}
            {!allExc.length && <div data-testid="exc-empty" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '46vh' }}><Empty ic={TI.svcs} text={<>{L(lang, 'مفيش خدمات ملغية', 'No cancelled services')}<br /><span style={{ fontSize: 12.5, fontWeight: 600, lineHeight: 1.7 }}>{L(lang, 'أي خدمة تلغيها هتظهر هنا، وتقدر تحذفها من هنا.', 'Any service you cancel shows here, and you can delete it from here.')}</span></>} /></div>}
            {allExc.map(x => { const byEv = String(x.id).indexOf('ev:') === 0 || (x as any).by === 'event' || !!(x as any).evId; return <div key={x.id} className="att-card" style={{ display: 'flex', flexDirection: 'column', gap: 6, border: '1.5px solid var(--line)', boxShadow: 'none' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', minWidth: 0 }}><Txt as="b" s={15} style={{ color: 'var(--title)' }}>{dayN(dowOf(x.date), lang) + ' ' + nd(x.date.slice(8), lang) + '/' + nd(x.date.slice(5, 7), lang)}</Txt><Txt as="span" s={12} style={{ ...chipS('var(--orange)', true), padding: '3px 10px' }}>{(svcs.find(s => s.id === x.svc) || { name: x.svc }).name}</Txt></div>
                    {canDel(x) && !byEv && <button type="button" className="att-mini att-mini-red" onClick={() => setDelId(x.id)}>{L(lang, 'حذف', 'Delete')}</button>}
                </div>
                <Txt s={12.5} style={{ color: 'var(--muted)', lineHeight: 1.6 }}>{nameOf(x)}</Txt>
                {x.reason ? <Txt s={12.5} style={{ color: 'var(--muted)' }}>{L(lang, 'السبب: ', 'Reason: ')}<b style={{ color: 'var(--ink)' }}>{x.reason}</b></Txt> : null}
                <Txt s={12.5} style={{ color: 'var(--muted)' }}>{byEv ? L(lang, 'فعالية: ', 'Event: ') + (x.reason || '') : L(lang, 'اتلغت بواسطة: ', 'Cancelled by: ') + String((x as any).byName || (x as any).by || '')}</Txt>
            </div>; })}
        </div>}
        {delId && <ConfirmCenter lang={lang} msg={delMsg(delId)} confirmLabel={L(lang, 'احذف الإلغاء', 'Remove cancellation')} cancelLabel={L(lang, 'رجوع', 'Back')} busy={delBusy} onConfirm={() => del(delId)} onCancel={() => { if (!delBusy) setDelId(''); }} />}
    </div>;
};

// ---------- Not recorded (computed from the schedule and the attendance rows) ----------
export type NR = { date: string; cls: string; svc: string };
export function notRecorded(d: SD, kids: { id: string; cls: string }[], attRows: [string, string, string, string?][], fromIso: string, nowMin: number, only?: string[]): NR[] {
    const kidCls: Record<string, string> = {}; kids.forEach(k => { kidCls[k.id] = k.cls; });
    const rec: Record<string, true> = {}; attRows.forEach(r => { const c = kidCls[r[1]]; if (c) rec[r[0] + '|' + c + '|' + (r[3] || 'school')] = true; });
    const out: NR[] = [];
    Object.keys(d.fam).forEach(cid => {
        if (only && only.indexOf(cid) === -1) return;
        d.fam[cid].forEach(it => {
            if (it.svc === 'hymn') return;
            let day = it.since && it.since > fromIso ? it.since : fromIso;
            while (day <= d.today && out.length < 4000) {
                if (dowOf(day) === it.day && !excHas(d.exc, day, it.svc, cid) && !rec[day + '|' + cid + '|' + it.svc] && !(day === d.today && nowMin < hmN(it.to))) out.push({ date: day, cls: cid, svc: it.svc });
                day = addDays(day, 1);
            }
        });
    });
    return out.sort((a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : 0);
}
const monthsAgo = (iso: string, n: number) => { const d = new Date(iso + 'T12:00:00Z'); d.setUTCMonth(d.getUTCMonth() - n); return d.toISOString().slice(0, 10); };
const fmtD = (iso: string, lang: Lang) => nd(iso.slice(8), lang) + '/' + nd(iso.slice(5, 7), lang) + '/' + nd(iso.slice(0, 4), lang);
const ReportTab: React.FC<{ lang: Lang; d: SD; classes: Cls[]; kids: any[]; attRows: any[]; scope: string[] | null; renderDate?: (v: string, on: (x: string) => void, min?: string) => React.ReactNode }> = ({ lang, d, classes, kids, attRows, scope, renderDate }) => {
    const nowMin = hmN(d.now);
    const def = monthsAgo(d.today, 3);
    const [from, setFrom] = useState(def); const [to, setTo] = useState(d.today);
    const okR = /^\d{4}-\d{2}-\d{2}$/.test(from) && /^\d{4}-\d{2}-\d{2}$/.test(to) && from <= to;
    const isDef = from === def && to === d.today;
    const list = useMemo(() => okR ? notRecorded(d, kids, attRows, from, nowMin, scope || undefined).filter(x => x.date <= to && classes.some(c => c.id === x.cls)) : [], [d, kids, attRows, from, to]);
    const dates = Array.from(new Set(list.map(x => x.date)));
    const [sel, setSel] = useState('');
    const cur = dates.indexOf(sel) !== -1 ? sel : dates[0] || '';
    const dIn = (v: string, on: (x: string) => void) => renderDate ? renderDate(v, on) : <input type="date" className="sch-in" value={v} onChange={e => on(e.target.value)} />;
    const label = isDef ? L(lang, 'أسر ماتسجلتش (آخر 3 شهور)', 'Families not recorded (last 3 months)') : okR ? L(lang, `أسر ماتسجلتش (من ${fmtD(from, lang)} إلى ${fmtD(to, lang)})`, `Families not recorded (${fmtD(from, lang)} to ${fmtD(to, lang)})`) : L(lang, 'أسر ماتسجلتش', 'Families not recorded');
    return <div className="att-card" style={card}>
        <Txt s={12.5} w={700} color="var(--muted)" data-testid="nr-label">{label}</Txt>
        <div data-testid="nr-range" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <Txt as="label" s={11.5} w={700} style={{ display: 'flex', flexDirection: 'column', gap: 4, color: 'var(--muted)', minWidth: 0 }}>{L(lang, 'من', 'From')}{dIn(from, setFrom)}</Txt>
            <Txt as="label" s={11.5} w={700} style={{ display: 'flex', flexDirection: 'column', gap: 4, color: 'var(--muted)', minWidth: 0 }}>{L(lang, 'إلى', 'To')}{dIn(to, setTo)}</Txt>
        </div>
        {!isDef && <button type="button" className="att-chip" style={{ alignSelf: 'flex-start', fontSize: 12 }} onClick={() => { setFrom(def); setTo(d.today); }}>{L(lang, 'رجّع آخر 3 شهور', 'Back to last 3 months')}</button>}
        {!okR && <Txt s={12.5} w={700} style={{ color: '#dc2626' }}>{L(lang, 'اختار تاريخ "من" قبل تاريخ "إلى"', 'Pick a "From" date before the "To" date')}</Txt>}
        {okR && !dates.length && <Empty compact ic={I.search} text={L(lang, 'مفيش أيام فيها أسرة ماتسجلتش.', 'No day with a family not recorded.')} />}
        {dates.length > 0 && <>
            <Txt s={11.5} style={{ color: 'var(--muted)' }}>{L(lang, 'الأيام اللي فيها أسر ماتسجلتش بس:', 'Only days with families not recorded:')}</Txt>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>{dates.slice(0, 24).map(x => <button key={x} type="button" className={cur === x ? 'att-chip on' : 'att-chip'} style={{ fontSize: 12 }} onClick={() => setSel(x)}>{dayN(dowOf(x), lang)} {nd(x.slice(8), lang)}/{nd(x.slice(5, 7), lang)}</button>)}</div>
            <div>{list.filter(x => x.date === cur).map(x => { const c = classes.find(k => k.id === x.cls); const it = (d.fam[x.cls] || []).find(i => i.svc === x.svc); return <Row key={x.cls + x.svc} dot={c?.color} name={c ? c.name[lang] : x.cls} sub={it ? rng(it, lang) : ''} chip={<span style={chipS('#9aa3b2', false)}>{L(lang, 'لسه متسجلتش', 'Not recorded')}</span>} />; })}</div>
            <Txt s={11.5} style={{ color: 'var(--muted)' }}>{L(lang, 'مش بتتحسب غياب ومابتأثرش على النسب.', 'Not counted as absent and does not change percentages.')}</Txt></>}
    </div>;
};


const TeacherEvents: React.FC<{ lang: Lang; call: Call; classes: Cls[] }> = ({ lang, call, classes }) => {
    const [evs, setEvs] = useState<any[] | null>(null);
    useEffect(() => { call('evGet', {}).then((r: any) => setEvs(r && r.ok ? r.events : [])).catch(() => setEvs([])); }, []);
    const cn = (id: string) => { const c = classes.find(k => k.id === id); return c ? c.name[lang] : id; };
    const list = (evs || []).slice().sort((a, b) => (a.date < b.date ? 1 : -1));
    return <div className="att-card" style={card} data-testid="teacher-events">
        <Txt s={12.5} w={700} style={{ color: 'var(--muted)' }}>{L(lang, 'فعاليات أسرتك (للقراءة بس)', 'Your families\' events (read only)')}</Txt>
        {evs === null && <Txt s={13} style={{ color: 'var(--muted)' }}>{L(lang, 'بنحمّل...', 'Loading...')}</Txt>}
        {evs !== null && !list.length && <Empty compact ic={TI.sched} text={L(lang, 'مفيش فعاليات لأسرتك.', 'No events for your families.')} />}
        {list.map(e => <div key={e.id} style={{ border: '1px solid var(--line)', borderRadius: 14, padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: 4, opacity: e.cancelled ? 0.6 : 1 }}>
            <Txt s={14} w={800}>{e.name}{e.cancelled ? L(lang, ' (ملغية)', ' (cancelled)') : ''}</Txt>
            <Txt s={12.5} style={{ color: 'var(--muted)' }}>{fmtD(e.date, lang)} · {fmtT(e.from, lang)} - {fmtT(e.to, lang)}</Txt>
            <Txt s={12.5} style={{ color: 'var(--muted)' }}>{(e.cls || []).map(cn).join('، ')}</Txt>
            {e.desc ? <Txt s={12.5}>{e.desc}</Txt> : null}
        </div>)}
    </div>;
};

// ---------- Panel ----------
export const SchedPanel: React.FC<{ lang: Lang; d: SD; setD: (d: SD) => void; classes: Cls[]; svcTypes: SvcT[]; call: Call; role: string; leader: boolean; kids: any[]; attRows: any[]; initTab?: number; renderDate?: (v: string, on: (x: string) => void, min?: string) => React.ReactNode }> = ({ lang, d, setD, classes, svcTypes, call, role, leader, kids, attRows, initTab, renderDate }) => {
    const [tab, setTab] = useState(initTab || 0);
    const scope = role === 'admin' ? null : d.mine;
    const isT = role !== 'admin' && !leader; // an ostaz: read-only on times, cancelling and events (his 2026-11-30 answer)
    const noFam = role !== 'admin' && (!d.mine.length || isT);
    const tabs = [L(lang, 'النهاردة', 'Today'), L(lang, 'مواعيد الأسر', 'Family times'), L(lang, 'إلغاء خدمة', 'Cancel'), L(lang, 'ماتسجلتش', 'Not recorded'), L(lang, 'الفعاليات', 'Events')];
    return <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>{tabs.map((x, i) => ((noFam && (i === 1 || i === 2)) || (i === 4 && !isT)) ? null : <button key={i} type="button" className={tab === i ? 'att-chip on' : 'att-chip'} onClick={() => setTab(i)}>{x}</button>)}</div>
        {noFam && !isT && <Txt s={12} style={{ color: 'var(--muted)' }}>{L(lang, 'مفيش أسر ليك، فمواعيد الأسر وإلغاء الخدمة مش ظاهرين.', 'You have no families, so family times and cancelling are hidden.')}</Txt>}
        {tab === 0 && <TodayTab lang={lang} d={d} classes={classes} svcTypes={svcTypes} scope={scope} />}
        {tab === 1 && !noFam && <TimesTab lang={lang} d={d} setD={setD} classes={classes} svcTypes={svcTypes} call={call} role={role} />}
        {tab === 2 && !noFam && <CancelTab lang={lang} d={d} setD={setD} classes={classes} svcTypes={svcTypes} call={call} role={role} renderDate={renderDate} />}
        {tab === 3 && <ReportTab lang={lang} d={d} classes={classes} kids={kids} attRows={attRows} scope={scope} renderDate={renderDate} />}
        {tab === 4 && isT && <TeacherEvents lang={lang} call={call} classes={classes} />}
    </div>;
};

// ---------- Banner on the attendance screen ----------
export const TodayBanner: React.FC<{ lang: Lang; d: SD; classes: Cls[]; role: string; kind: string; svcName?: string; kids: any[]; attRows: any[]; onOpen: () => void }> = ({ lang, d, classes, role, kind, svcName, kids, attRows, onOpen }) => {
    const ids = (role === 'admin' ? Object.keys(d.fam) : d.mine).filter(id => classes.some(c => c.id === id)); // never list a schedule entry whose family no longer exists
    const rows = ids.map(id => { const it = (d.fam[id] || []).find(x => x.svc === kind && x.day === d.dow); return it ? { id, it, ex: excHas(d.exc, d.today, kind, id) } : null; }).filter(Boolean) as { id: string; it: SItem; ex?: Exc }[];
    const active = rows.filter(r => !r.ex); const canc = rows.filter(r => r.ex);
    if (!Object.keys(d.fam).length && !d.mine.length) return null;
    const recSet = new Set<string>(); const kc: Record<string, string> = {}; kids.forEach(k => { kc[k.id] = k.cls; });
    attRows.forEach(r => { if (r[0] === d.today && (r[3] || 'school') === kind && kc[r[1]]) recSet.add(kc[r[1]]); });
    const nm = (id: string) => (classes.find(c => c.id === id) || { name: { ar: id, en: id } }).name[lang];
    const svcLabel = kind === 'hymn' ? L(lang, 'الألحان', 'Hymns') : kind === 'school' ? L(lang, 'مدارس أحد', 'Sunday school') : (svcName || kind);
    return <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {active.length > 0 && <div className="att-card att-today-card" style={{ borderColor: 'var(--orange)', background: 'rgba(242,140,40,.10)', display: 'flex', flexDirection: 'column', gap: 6 }}>
            <Txt s={12.5} w={700} style={{ color: 'var(--muted)' }}>{role === 'admin' ? L(lang, 'النهاردة فيه خدمة', 'Service today') : L(lang, 'النهاردة بتاخد حضور', 'Today you take attendance')}</Txt>
            {active.slice(0, role === 'admin' ? 3 : 6).map((r, ix) => <div key={r.id} style={{ display: 'flex', flexDirection: 'column', gap: 6, paddingTop: ix ? 10 : 0, borderTop: ix ? '1px solid var(--line)' : 'none' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'center' }}>
                    <Txt as="span" s={15.5} w={800} style={{ color: 'var(--title)', minWidth: 0 }}>{nm(r.id)}</Txt>
                    <span style={chipS(recSet.has(r.id) ? '#16a34a' : '#9aa3b2', false)}>{recSet.has(r.id) ? L(lang, 'اتسجل الحضور', 'Recorded') : L(lang, 'لسه مسجلش حضور', 'Not recorded yet')}</span>
                </div>
                <Txt s={12.5} w={700} style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--muted)' }}><Txt as="span" s={11.5} w={800} style={{ padding: '2px 8px', borderRadius: 999, background: 'rgba(242,140,40,.18)', color: 'var(--orange)', whiteSpace: 'nowrap' }}>{svcLabel}</Txt><span style={{ whiteSpace: 'nowrap' }}>{L(lang, 'الساعة ', 'at ')}{rng(r.it, lang)}</span></Txt>
            </div>)}
            {role === 'admin' && active.length > 3 && <Txt s={12} style={{ color: 'var(--muted)' }}>+{nd(active.length - 3, lang)}</Txt>}
        </div>}
        {active.length === 0 && canc.length > 0 && <div className="att-card" style={{ display: 'flex', flexDirection: 'column', gap: 4 }}><Txt as="b" s={13.5}>{L(lang, 'النهاردة مفيش خدمة', 'No service today')}{canc[0].ex?.reason ? ' · ' + canc[0].ex.reason : ''}</Txt><Txt as="span" s={12} style={{ color: 'var(--muted)' }}>{L(lang, 'لسه تقدر تسجل حضور لو عايز.', 'You can still take attendance if you want.')}</Txt></div>}
        <button type="button" className="att-mini att-mini-ghost" style={{ alignSelf: 'flex-start' }} onClick={onOpen}>{L(lang, 'خدمة النهاردة ومواعيد الأسر', 'Today\'s service and family times')}</button>
    </div>;
};

// ---------- Stats card: Present / Absent / Not recorded ----------
export const NotRecStats: React.FC<{ lang: Lang; d: SD; classes: Cls[]; kids: any[]; attRows: any[]; periodCut: string; periodEnd?: string; scope: string[] | null }> = ({ lang, d, classes, kids, attRows, periodCut, periodEnd, scope }) => {
    const kc: Record<string, string> = {}; kids.forEach(k => { kc[k.id] = k.cls; });
    const inScope = (cid: string) => !scope || scope.indexOf(cid) !== -1;
    let p = 0, a = 0;
    const perDay: Record<string, { p: number; a: number }> = {};
    attRows.forEach(r => { if ((r[3] || 'school') !== 'school' || (periodCut && r[0] < periodCut) || (periodEnd && r[0] > periodEnd)) return; const c = kc[r[1]]; if (!c || !inScope(c)) return; if (r[2] === 'p') p++; else if (r[2] === 'a') a++; const k = r[0] + '|' + c; perDay[k] = perDay[k] || { p: 0, a: 0 }; if (r[2] === 'p') perDay[k].p++; else if (r[2] === 'a') perDay[k].a++; });
    const nr = useMemo(() => notRecorded(d, kids, attRows, periodCut || addDays(d.today, -180), hmN(d.now), scope || undefined).filter(x => x.svc === 'school' && classes.some(c => c.id === x.cls) && (!periodEnd || x.date <= periodEnd)), [d, kids, attRows, periodCut, periodEnd]);
    const hasSched = Object.keys(d.fam).length > 0;
    if (!hasSched) return null;
    const rows: { date: string; cls: string; st: 'a' | 'nr' | 'p' }[] = [];
    nr.forEach(x => rows.push({ date: x.date, cls: x.cls, st: 'nr' }));
    Object.keys(perDay).forEach(k => { const [dt, c] = k.split('|'); if (!d.fam[c]) return; rows.push({ date: dt, cls: c, st: perDay[k].a > 0 ? 'a' : 'p' }); });
    rows.sort((x, y) => x.date < y.date ? 1 : x.date > y.date ? -1 : 0);
    const tile = (n: number, lab: string, unit: string, c: string) => <div style={{ flex: 1, minWidth: 0, borderRadius: 14, padding: '10px 8px', textAlign: 'center', background: 'var(--surface)', border: '1px solid var(--line)', borderTop: '4px solid ' + c }}><Txt s={22} w={800} style={{ color: 'var(--title)', lineHeight: 1.1 }}>{nd(n, lang)}</Txt><Txt s={12.5} w={800} style={{ color: 'var(--title)', marginTop: 5 }}>{lab}</Txt><Txt s={11} style={{ color: 'var(--muted)', marginTop: 2 }}>{unit}</Txt></div>;
    const dot = (c: string, t1: string, t2: string) => <Txt s={12.5} style={{ display: 'flex', gap: 8, alignItems: 'flex-start', lineHeight: 1.6 }}><span style={{ flex: 'none', width: 10, height: 10, borderRadius: '50%', background: c, marginTop: 6 }} /><span><b>{t1}</b> {t2}</span></Txt>;
    const cn = (id: string) => (classes.find(c => c.id === id) || { name: { ar: id, en: id } }).name[lang];
    const chip = (st: string) => st === 'a' ? <span className="nsv abs" style={chipS('#dc2626', false)}>{L(lang, 'غايب', 'Absent')}</span> : st === 'nr' ? <span style={chipS('#9aa3b2', false)}>{L(lang, 'لسه متسجلتش', 'Not recorded')}</span> : <span style={chipS('#16a34a', false)}>{L(lang, 'حاضر', 'Present')}</span>;
    return <div className="att-card" style={card} data-testid="stats-notrec">
        <div style={{ display: 'flex', gap: 8 }}>{tile(p, L(lang, 'حاضر', 'Present'), L(lang, 'مرة', 'records'), '#16a34a')}{tile(a, L(lang, 'غايب', 'Absent'), L(lang, 'مرة', 'records'), '#dc2626')}{tile(nr.length, L(lang, 'لسه متسجلتش', 'Not recorded'), L(lang, 'أسرة/يوم', 'family-days'), '#9aa3b2')}</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>{dot('#dc2626', L(lang, 'غايب:', 'Absent:'), L(lang, 'حد سجّل الحضور والطفل مكانش موجود.', 'someone took attendance and the child was not there.'))}{dot('#9aa3b2', L(lang, 'لسه متسجلتش:', 'Not recorded:'), L(lang, 'محدش سجّل حضور الأسرة دي في يوم خدمتها. مش بيتحسب غياب.', 'nobody took attendance for this family on its service day. It is not counted as absent.'))}</div>
        {rows.length > 0 && <div><Txt s={13} w={800} style={{ color: 'var(--title)' }}>{L(lang, 'كل يوم', 'Each day')}</Txt>
            {rows.slice(0, 8).map((r, i) => <Row key={i} dot={(classes.find(c => c.id === r.cls) || {} as any).color} name={dayN(dowOf(r.date), lang) + ' ' + nd(r.date.slice(8), lang) + '/' + nd(r.date.slice(5, 7), lang)} sub={cn(r.cls)} chip={chip(r.st)} />)}</div>}
    </div>;
};
