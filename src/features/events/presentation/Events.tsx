import React, { useState, useEffect, useMemo } from 'react';
import { SItem, fmtT } from '../../schedule/presentation/Schedule';
import { confirm } from '../../../core/ui/Confirm';
import { PageBar, PAGE_SIZE } from '../../../core/ui/pager';


// Events: trips, contests, holidays. Families, their own times, price and who paid.
// An event may not overlap a family's regular service. Data lives on the server (svcEvents).
type Lang = 'ar' | 'en';
type Call = (action: string, payload?: Record<string, unknown>) => Promise<any>;
type Cls = { id: string; name: { ar: string; en: string }; color?: string; stage?: string; year?: number };
let EV_CACHE: { key: string; list: any[] } | null = null;
export type Ev = { id: string; name: string; desc: string; type: string; date: string; from: string; to: string; stages: string[]; cls: string[]; times: Record<string, { from: string; to: string }>; price: number; pay: Record<string, number>; off: Record<string, number>; cancelled?: boolean; reason?: string };
const L = (lang: Lang, a: string, e: string) => (lang === 'ar' ? a : e);
const nd = (n: number | string, lang: Lang) => String(n); // Latin digits everywhere (his call, 2026-12-05)
const hmN = (s: string) => { const m = /^(\d{1,2}):(\d{2})$/.exec(s || ''); return m ? +m[1] * 60 + +m[2] : -1; };
const dowOf = (iso: string) => new Date(iso + 'T12:00:00Z').getUTCDay();
const TYPES: [string, string, string][] = [['trip', 'رحلة', 'Trip'], ['contest', 'مسابقة', 'Contest'], ['holiday', 'إجازة', 'Holiday'], ['other', 'أخرى', 'Other']];
const tName = (t: string, lang: Lang) => { const x = TYPES.find(y => y[0] === t) || TYPES[3]; return lang === 'ar' ? x[1] : x[2]; };
const dTxt = (iso: string, lang: Lang) => new Date(iso + 'T12:00:00').toLocaleDateString(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
const money = (n: number, lang: Lang) => nd(n, lang) + ' ' + L(lang, 'جنيه', 'EGP');
const errTxt = (e: string, lang: Lang) => e === 'conflict' ? L(lang, 'الفعالية بتتعارض مع خدمة عادية لأسرة', 'The event overlaps a regular service of a family') : e === 'no_permission' ? L(lang, 'مفيش صلاحية', 'No permission') : e === 'bad_time' ? L(lang, 'وقت النهاية لازم يكون بعد البداية', 'End time must be after start time') : e === 'no_families' ? L(lang, 'اختار أسرة واحدة على الأقل', 'Choose at least one family') : e === 'bad_name' ? L(lang, 'اكتب اسم الفعالية', 'Enter the event name') : L(lang, 'مااتحفظش. جرّب تاني.', 'Not saved. Try again.');

const emptyForm = (today: string): Ev => ({ id: '', name: '', desc: '', type: 'trip', date: today, from: '08:00', to: '17:00', stages: [], cls: [], times: {}, price: 0, pay: {}, off: {}, });

export const EventsPage: React.FC<{ lang: Lang; call: Call; role: string; mine: string[]; classes: Cls[]; kids: any[]; fam: Record<string, SItem[]>; svcTypes: { id: string; name: string }[]; stages: { ar: string; en: string }[]; today: string; renderDate: (v: string, on: (x: string) => void) => React.ReactNode; exc?: { id: string; date: string; svc: string; all: boolean; cls: string[] }[] }> = ({ lang, call, role, mine, classes, kids, fam, svcTypes, stages, today, renderDate, exc }) => {
    const [cxl, setCxl] = useState<string[]>([]);
    // Speed: the events call takes ~5s on the server, so keep the last answer for this audience (role + classes) and show it instantly on reopen while a fresh copy loads.
    const evKey = role + '|' + (mine || []).join(',');
    const [evs, setEvs] = useState<Ev[] | null>(EV_CACHE && EV_CACHE.key === evKey ? EV_CACHE.list : null);
    useEffect(() => { if (evs) EV_CACHE = { key: evKey, list: evs }; }, [evs]);
    const [form, setForm] = useState<Ev | null>(null);
    const [open, setOpen] = useState<string | null>(null);
    const [evPg, setEvPg] = useState(1);
    const [busy, setBusy] = useState(false); const [msg, setMsg] = useState('');
    const [cancelId, setCancelId] = useState<string | null>(null); const [why, setWhy] = useState('');
    const allowed = classes.filter(c => role === 'admin' || mine.indexOf(c.id) !== -1);
    const clsName = (id: string) => (classes.find(c => c.id === id) || { name: { ar: id, en: id } }).name[lang];
    const load = (bg?: boolean) => call('evGet', bg ? { _bg: true } : {}).then(r => { if (r && r.ok) setEvs(r.events as Ev[]); else if (!bg) setEvs([]); }).catch(() => { if (!bg) setEvs([]); });
    useEffect(() => { load(!!(EV_CACHE && EV_CACHE.key === evKey)); }, []);
    const svcN = (id: string) => (svcTypes.find(s => s.id === id) || { name: id }).name;
    const effT = (e: Ev, c: string) => e.times[c] || { from: e.from, to: e.to };
    const realExc = (exc || []).filter(x => String(x.id).indexOf('ev:') !== 0);
    const dayCnt = (d: string) => { const p = d.split('-'); const mn = lang === 'ar' ? ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'] : ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']; return String(Number(p[2])) + ' ' + mn[Number(p[1]) - 1]; };
    const conflicts = (e: Ev) => {
        const out: { key: string; text: string }[] = []; const done: string[] = []; const dw = dowOf(e.date);
        e.cls.forEach(c => { const t = effT(e, c); (fam[c] || []).forEach(it => { if (it.day === dw && hmN(t.from) < hmN(it.to) && hmN(it.from) < hmN(t.to)) {
            const txt = clsName(c) + ': ' + svcN(it.svc);
            if (realExc.some(x => x.date === e.date && x.svc === it.svc && (x.all || x.cls.indexOf(c) !== -1))) done.push(txt); else out.push({ key: c + ':' + it.svc, text: txt + ' ' + fmtT(it.from, lang) + ' - ' + fmtT(it.to, lang) });
        } }); });
        return { out, done };
    };
    const setF = (p: Partial<Ev>) => setForm(f => (f ? { ...f, ...p } : f));
    const stageOf = (c: Cls) => c.stage || '';
    const toggleStage = (st: string) => setForm(f => {
        if (!f) return f; const on = f.stages.indexOf(st) !== -1;
        const ids = allowed.filter(c => stageOf(c) === st).map(c => c.id);
        if (on) setYOpen(y => y.filter(k => k.indexOf(st + '|') !== 0));
        const cls = on ? f.cls.filter(c => ids.indexOf(c) === -1) : Array.from(new Set([...f.cls, ...(st === 'حضانة' ? ids : [])]));
        return { ...f, stages: on ? f.stages.filter(x => x !== st) : [...f.stages, st], cls };
    });
    const [yOpen, setYOpen] = useState<string[]>([]);
    const YW = ['أولى', 'تانية', 'تالتة', 'رابعة', 'خامسة', 'سادسة'];
    const yName = (st: string, n: number) => st === 'شباب' ? (n ? L(lang, 'دفعة ' + n, 'Cohort ' + n) : L(lang, 'عام', 'General')) : (n ? (lang === 'ar' ? YW[n - 1] + ' ' + st : st + ' ' + n) : L(lang, 'عام', 'General'));
    const yearsOf = (st: string) => Array.from(new Set(allowed.filter(c => stageOf(c) === st).map(c => Number(c.year) || 0))).sort((a, b) => a - b);
    const toggleYear = (st: string, n: number) => setForm(f => {
        if (!f) return f; const key = st + '|' + n; const ids = allowed.filter(c => stageOf(c) === st && (Number(c.year) || 0) === n).map(c => c.id);
        const on = yOpen.indexOf(key) !== -1; setYOpen(on ? yOpen.filter(x => x !== key) : [...yOpen, key]);
        const cls = on ? f.cls.filter(c => ids.indexOf(c) === -1) : Array.from(new Set([...f.cls, ...ids]));
        const times = { ...f.times }; if (on) ids.forEach(i => { delete times[i]; });
        return { ...f, cls, times };
    });
    const toggleCls = (id: string) => setForm(f => { if (!f) return f; const on = f.cls.indexOf(id) !== -1; const times = { ...f.times }; if (on) delete times[id]; return { ...f, cls: on ? f.cls.filter(c => c !== id) : [...f.cls, id], times }; });
    const setCT = (id: string, p: Partial<{ from: string; to: string }>) => setForm(f => f ? { ...f, times: { ...f.times, [id]: { from: (f.times[id] || { from: f.from }).from, to: (f.times[id] || { to: f.to }).to, ...p } } } : f);
    const clearCT = (id: string) => setForm(f => { if (!f) return f; const t = { ...f.times }; delete t[id]; return { ...f, times: t }; });
    const bad = form ? (!form.name.trim() ? L(lang, 'اكتب اسم الفعالية', 'Enter the event name') : !form.cls.length ? L(lang, 'اختار أسرة واحدة على الأقل', 'Choose at least one family') : hmN(form.to) <= hmN(form.from) || form.cls.some(c => form.times[c] && hmN(form.times[c].to) <= hmN(form.times[c].from)) ? L(lang, 'وقت النهاية لازم يكون بعد البداية', 'End time must be after start time') : '') : '';
    const cf = form ? conflicts(form) : { out: [] as { key: string; text: string }[], done: [] as string[] };
    const confAll = cf.out; const conf = cf.out.filter(x => cxl.indexOf(x.key) === -1);
    const fkey = form ? form.date + '|' + form.from + '|' + form.to + '|' + JSON.stringify(form.times) + '|' + form.cls.join(',') : '';
    useEffect(() => { setCxl([]); }, [fkey]);
    const tgl = (k: string) => setCxl(l => l.indexOf(k) === -1 ? [...l, k] : l.filter(x => x !== k));
    const save = async () => {
        if (!form || bad || conf.length || busy) return; setBusy(true); setMsg('');
        try { const r = await call('evSave', { ev: { id: form.id, name: form.name, desc: form.desc, type: form.type, date: form.date, from: form.from, to: form.to, stages: form.stages, cls: form.cls, times: form.times, price: form.type === 'trip' ? form.price : 0 }, cancelSvc: confAll.filter(x => cxl.indexOf(x.key) !== -1).map(x => x.key) }); if (r && r.ok) { setForm(null); await load(); } else setMsg(errTxt(r && r.error, lang)); } catch { setMsg(L(lang, 'مفيش اتصال', 'No connection')); }
        setBusy(false);
    };
    const doCancel = async () => { if (!cancelId || busy) return; setBusy(true); try { const r = await call('evCancel', { id: cancelId, reason: why.trim().slice(0, 80) }); if (r && r.ok) { setCancelId(null); setWhy(''); await load(); } else setMsg(errTxt(r && r.error, lang)); } catch { setMsg(L(lang, 'مفيش اتصال', 'No connection')); } setBusy(false); };
    const remove = async (id: string) => { if (!(await confirm({ msg: L(lang, 'تحذف الفعالية نهائيًا؟ مفيش إشعار هيتبعت.', 'Delete this event for good? No notification is sent.'), danger: true, confirmLabel: L(lang, 'امسح', 'Delete') }))) return; const r = await call('evRemove', { id }); if (r && r.ok) await load(); };
    const pay = async (e: Ev, kid: string, p: { paid?: number; going?: boolean }) => { const r = await call('evPay', { id: e.id, kid, ...p }); if (r && r.ok) setEvs(list => (list || []).map(x => x.id !== e.id ? x : { ...x, pay: p.paid !== undefined ? (() => { const o = { ...x.pay }; if (r.pay) o[kid] = r.pay; else delete o[kid]; return o; })() : x.pay, off: p.going !== undefined ? (() => { const o = { ...x.off }; if (r.going) delete o[kid]; else o[kid] = 1; return o; })() : x.off })); else setMsg(errTxt(r && r.error, lang)); };

    const field = (lab: string, el: React.ReactNode) => <div><div className="k-lab">{lab}</div>{el}</div>;
    const inp = (v: string, on: (x: string) => void, ph?: string) => <input className="k-in" style={{ width: '100%', boxSizing: 'border-box' }} value={v} placeholder={ph} onChange={e => on(e.target.value)} />;
    const timeRow = (a: string, b: string, oa: (x: string) => void, ob: (x: string) => void) => <div style={{ display: 'flex', gap: 10 }}>
        <label style={{ flex: '1 1 0', minWidth: 0, fontSize: 12 }}>{L(lang, 'من', 'From')}<input className="sch-in" type="time" value={a} onChange={e => oa(e.target.value)} style={{ width: '100%' }} /></label>
        <label style={{ flex: '1 1 0', minWidth: 0, fontSize: 12 }}>{L(lang, 'إلى', 'To')}<input className="sch-in" type="time" value={b} onChange={e => ob(e.target.value)} style={{ width: '100%' }} /></label>
    </div>;

    const formEl = form && <div className="k-card" data-testid="ev-form">
        <div className="k-h"><div>{form.id ? L(lang, 'تعديل الفعالية', 'Edit event') : L(lang, 'فعالية جديدة', 'New event')}</div></div>
        {field(L(lang, 'الاسم', 'Name') + ' *', inp(form.name, v => setF({ name: v.slice(0, 60) }), L(lang, 'مثلًا: رحلة 3 أديرة', 'e.g. Three monasteries trip')))}
        {field(L(lang, 'الوصف', 'Description'), inp(form.desc, v => setF({ desc: v.slice(0, 120) }), L(lang, 'مثلًا: رحلة 3 أديرة بـ 250', 'e.g. 3 monasteries, 250 each')))}
        {field(L(lang, 'النوع', 'Type'), <div className="k-seg">{TYPES.map(([id, a, e2]) => <button type="button" key={id} className={form.type === id ? 'on' : ''} onClick={() => setF({ type: id })}>{L(lang, a, e2)}</button>)}</div>)}
        {field(L(lang, 'التاريخ', 'Date'), renderDate(form.date, v => setF({ date: v })))}
        {timeRow(form.from, form.to, v => setF({ from: v }), v => setF({ to: v }))}
        {field(L(lang, 'المراحل (واحدة أو أكتر)', 'Stages (one or more)'), <div className="att-chips">{stages.map(s => <button type="button" key={s.ar} className={form.stages.indexOf(s.ar) !== -1 ? 'att-chip on' : 'att-chip'} onClick={() => toggleStage(s.ar)}>{s[lang]}</button>)}</div>)}
        {form.stages.filter(st => st !== 'حضانة' && yearsOf(st).length > 0).map(st => <div key={'y' + st}>{field(L(lang, 'السنة: ' + st, 'Year: ' + st), <div className="att-chips">{yearsOf(st).map(n => <button type="button" key={n} className={yOpen.indexOf(st + '|' + n) !== -1 ? 'att-chip on' : 'att-chip'} onClick={() => toggleYear(st, n)}>{yName(st, n)}</button>)}</div>)}</div>)}
        {field(L(lang, 'الأسر المشاركة (المرحلة ← السنة ← الأسرة)', 'Families (stage > year > family)'), <div className="att-chips">{allowed.filter(c => form.stages.indexOf(stageOf(c)) !== -1 && (stageOf(c) === 'حضانة' || yOpen.indexOf(stageOf(c) + '|' + (Number(c.year) || 0)) !== -1 || form.cls.indexOf(c.id) !== -1)).map(c => <button type="button" key={c.id} className={form.cls.indexOf(c.id) !== -1 ? 'att-chip on' : 'att-chip'} onClick={() => toggleCls(c.id)}>{c.name[lang]}</button>)}{form.stages.length === 0 && <span className="att-sub">{L(lang, 'اختار المرحلة الأول', 'Pick a stage first')}</span>}</div>)}
        {form.cls.map(c => <div key={c} style={{ border: '1.5px solid var(--line)', borderRadius: 14, padding: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <b style={{ fontSize: 13.5 }}>{clsName(c)}</b>
            {(fam[c] || []).length > 0 && <div className="k-sub">{L(lang, 'الخدمة العادية: ', 'Regular service: ')}{(fam[c] || []).map(it => svcN(it.svc) + ' · ' + ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'][it.day] + ' ' + fmtT(it.from, lang) + ' - ' + fmtT(it.to, lang)).join(' | ')}</div>}
            {form.times[c] ? <>{timeRow(form.times[c].from, form.times[c].to, v => setCT(c, { from: v }), v => setCT(c, { to: v }))}<button type="button" className="att-mini" style={{ alignSelf: 'flex-start' }} onClick={() => clearCT(c)}>{L(lang, 'ارجع لوقت الفعالية', 'Use the event time')}</button></>
                : <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}><span className="k-sub" style={{ margin: 0 }}>{L(lang, 'نفس وقت الفعالية', 'Same as the event time')}</span><button type="button" className="att-mini" onClick={() => setCT(c, {})}>{L(lang, 'وقت مختلف', 'Different time')}</button></div>}
        </div>)}
        {confAll.length > 0 && <div style={{ background: conf.length ? 'var(--cf-bg, rgba(192,57,43,.12))' : 'rgba(46,158,107,.14)', border: '1.5px solid ' + (conf.length ? 'rgba(192,57,43,.5)' : 'rgba(46,158,107,.55)'), borderRadius: 14, padding: '10px 12px', fontSize: 12.5, lineHeight: 1.7, fontWeight: 700, color: 'var(--title)', display: 'flex', flexDirection: 'column', gap: 8 }} data-testid="ev-conflict">
            <div>{conf.length ? L(lang, 'فيه خدمة عادية في نفس الوقت. غيّر الوقت، أو شيل الأسرة، أو الغي الخدمة دي لليوم ده:', 'A regular service is at the same time. Change the time, remove the family, or cancel that service for this day:') : L(lang, 'تمام. الخدمات دي هتتلغي في اليوم ده لما تحفظ:', 'OK. These services will be cancelled for this day when you save:')}</div>
            {confAll.map(x => { const on = cxl.indexOf(x.key) !== -1; return <div key={x.key} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ fontWeight: 800 }}>{on ? '✓ ' : '• '}{x.text}</div>
                <button type="button" className="k-b" style={{ justifyContent: 'center', padding: 9, fontSize: 13, background: 'transparent', border: '1.5px solid currentColor', color: 'var(--title)', fontWeight: 800 }} onClick={() => tgl(x.key)}>{on ? L(lang, 'رجّع الخدمة دي', 'Keep this service') : L(lang, 'الغي الخدمة دي ليوم ', 'Cancel this service for ') + dayCnt(form.date) + L(lang, ' وكمّل', ' and continue')}</button></div>; })}
            <div className="k-sub" style={{ margin: 0 }}>{L(lang, 'هيتبعت إشعار إلغاء لأولياء الأمور والأساتذة وأمناء الخدمة، وسببه اسم الفعالية.', 'A cancel notice goes to parents, teachers and service leaders, with the event name as the reason.')}</div></div>}
        {cf.done.length > 0 && <div style={{ background: 'rgba(46,158,107,.14)', border: '1.5px solid rgba(46,158,107,.55)', borderRadius: 14, padding: '10px 12px', fontSize: 12.5, lineHeight: 1.7, fontWeight: 700, color: 'var(--title)' }}>{cf.done.map((x, i) => <div key={i}>✓ {x}{L(lang, ' ملغية اليوم ده من قبل، فمفيش تعارض والفعالية مكانها.', ' is already cancelled this day, so no conflict and the event takes its place.')}</div>)}</div>}
        {form.type === 'trip' && field(L(lang, 'السعر للفرد (جنيه)', 'Price per person (EGP)'), <input className="k-in" inputMode="numeric" style={{ width: '100%', boxSizing: 'border-box' }} value={form.price ? String(form.price) : ''} placeholder="0" onChange={e => setF({ price: Math.min(100000, Number(e.target.value.replace(/\D/g, '')) || 0) })} />)}
        <div className="k-sub">{L(lang, 'هيتبعت إشعار لأولياء الأمور والأساتذة وأمناء الخدمة للأسر المشاركة. من غير أسماء أطفال.', 'A notice goes to the parents, teachers and service leaders of the families taking part. No child names.')}</div>
        {(bad || msg) && <div className="nsv" style={{ color: '#C0392B', fontWeight: 700, fontSize: 12.5 }}>{bad || msg}</div>}
        <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="k-b o" style={{ justifyContent: 'center', padding: 12, flex: 2, opacity: bad || conf.length ? .5 : 1 }} disabled={!!bad || conf.length > 0 || busy} onClick={save}>{form.id ? L(lang, 'حفظ التعديلات', 'Save changes') : L(lang, 'حفظ وإرسال الإشعار', 'Save and notify')}</button>
            <button type="button" className="k-b" style={{ justifyContent: 'center', padding: 12, flex: 1 }} onClick={() => { setForm(null); setMsg(''); }}>{L(lang, 'إلغاء', 'Close')}</button>
        </div>
    </div>;

    const detail = (e: Ev) => {
        const fams = e.cls.filter(c => role === 'admin' || mine.indexOf(c) !== -1);
        let going = 0, got = 0, rest = 0;
        fams.forEach(c => kids.filter(k => k.cls === c).forEach(k => { if (e.off[k.id]) return; going++; got += Math.min(e.pay[k.id] || 0, e.price || 0); rest += Math.max(0, (e.price || 0) - (e.pay[k.id] || 0)); }));
        return <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {e.type === 'trip' && e.price > 0 && <div style={{ display: 'flex', gap: 8 }}>
                <div className="k-item" style={{ flex: 1, flexDirection: 'column', gap: 2 }}><span className="k-sub">{L(lang, 'اتحصّل', 'Collected')}</span><b style={{ fontSize: 18 }}>{money(got, lang)}</b></div>
                <div className="k-item" style={{ flex: 1, flexDirection: 'column', gap: 2 }}><span className="k-sub">{L(lang, 'الباقي', 'Remaining')}</span><b style={{ fontSize: 18 }}>{money(rest, lang)}</b></div>
            </div>}
            <div className="k-sub">{L(lang, 'رايحين: ', 'Going: ')}{nd(going, lang)}</div>
            {fams.map(c => <div key={c} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div className="k-sub" style={{ fontWeight: 800 }}>{clsName(c)}</div>
                {kids.filter(k => k.cls === c).map(k => <KidRow key={k.id} e={e} k={k} lang={lang} onPay={pay} />)}
                {!kids.some(k => k.cls === c) && <div className="k-sub">{L(lang, 'مفيش أطفال في الأسرة دي', 'No kids in this family')}</div>}
            </div>)}
        </div>;
    };

    const evSorted = (evs || []).slice().sort((a, b) => (a.date < b.date ? 1 : -1));
    const evPages = Math.max(1, Math.ceil(evSorted.length / PAGE_SIZE));
    const evPgC = Math.min(evPg, evPages);
    return <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {!form && allowed.length > 0 && <button type="button" className="att-btn att-btn-orange" style={{ padding: '11px 14px' }} data-testid="ev-new" onClick={() => { setForm(emptyForm(today)); setMsg(''); }}>+ {L(lang, 'فعالية جديدة', 'New event')}</button>}
        {formEl}
        {msg && !form && <div className="nsv" style={{ color: '#C0392B', fontWeight: 700, fontSize: 12.5 }}>{msg}</div>}
        {evs === null && <div className="k-sub">...</div>}
        {evs && !evs.length && <div className="k-sub" style={{ textAlign: 'center', padding: 10 }}>{L(lang, 'مفيش فعاليات لسه', 'No events yet')}</div>}
        {evSorted.slice((evPgC - 1) * PAGE_SIZE, evPgC * PAGE_SIZE).map(e => {
            const canEdit = role === 'admin' || e.cls.every(c => mine.indexOf(c) !== -1);
            return <div className="k-card" key={e.id} data-testid="ev-item" style={e.cancelled ? { opacity: .65 } : undefined}>
                <div className="k-h"><div style={{ flex: 1, minWidth: 0 }}><b style={{ fontSize: 15 }}>{e.name}</b>{e.desc ? <div className="k-sub">{e.desc}</div> : null}
                    <div className="k-sub">{tName(e.type, lang)} · {dTxt(e.date, lang)} · {fmtT(e.from, lang)} - {fmtT(e.to, lang)}{e.price ? ' · ' + money(e.price, lang) : ''}</div>
                    <div className="k-sub">{e.cls.map(clsName).join('، ')}</div>
                    {e.cancelled && <div className="k-sub" style={{ color: '#C0392B', fontWeight: 800 }}>{L(lang, 'اتلغت', 'Cancelled')}{e.reason ? ' · ' + e.reason : ''}</div>}</div></div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <button type="button" className="att-mini" onClick={() => setOpen(open === e.id ? null : e.id)}>{open === e.id ? L(lang, 'اقفل', 'Hide') : L(lang, 'الأطفال والدفع', 'Kids and payments')}</button>
                    {canEdit && !e.cancelled && <button type="button" className="att-mini" onClick={() => { setForm({ ...e, pay: {}, off: {} }); setMsg(''); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>{L(lang, 'تعديل', 'Edit')}</button>}
                    {canEdit && !e.cancelled && <button type="button" className="att-mini att-mini-red" onClick={() => { setCancelId(e.id); setWhy(''); }}>{L(lang, 'إلغاء الفعالية', 'Cancel event')}</button>}
                    {role === 'admin' && <button type="button" className="att-mini att-mini-red" onClick={() => remove(e.id)}>{L(lang, 'حذف نهائي', 'Delete')}</button>}
                </div>
                {cancelId === e.id && <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {inp(why, v => setWhy(v.slice(0, 80)), L(lang, 'السبب (اختياري)', 'Reason (optional)'))}
                    <div style={{ display: 'flex', gap: 8 }}><button type="button" className="att-mini att-mini-red" disabled={busy} onClick={doCancel}>{L(lang, 'أيوه، ألغي وابعت إشعار', 'Yes, cancel and notify')}</button><button type="button" className="att-mini" onClick={() => setCancelId(null)}>{L(lang, 'لأ', 'No')}</button></div>
                </div>}
                {open === e.id && detail(e)}
            </div>;
        })}
        <PageBar lang={lang} testid="ev-pager" page={evPgC} pages={evPages} total={evSorted.length} onPage={setEvPg} />
    </div>;
};

const KidRow: React.FC<{ e: Ev; k: any; lang: Lang; onPay: (e: Ev, kid: string, p: { paid?: number; going?: boolean }) => Promise<void> }> = ({ e, k, lang, onPay }) => {
    const [ed, setEd] = useState(false); const [v, setV] = useState('');
    const off = !!e.off[k.id]; const paid = e.pay[k.id] || 0; const price = e.price || 0; const trip = e.type === 'trip' && price > 0;
    const st = off ? 'off' : !trip ? '' : paid >= price ? 'full' : paid > 0 ? 'part' : 'none';
    const cs = st === 'full' ? { background: 'rgba(46,125,91,.16)', color: '#2E7D5B' } : st === 'part' ? { background: 'rgba(242,140,40,.2)', color: '#C4660B' } : st === 'none' ? { background: 'rgba(192,57,43,.14)', color: '#C0392B' } : { background: 'var(--chip)', color: 'var(--muted)' };
    const label = st === 'full' ? L(lang, 'مدفوع كامل', 'Paid in full') : st === 'part' ? L(lang, 'جزئي', 'Partial') : st === 'none' ? L(lang, 'لسه ما دفعش', 'Not paid') : st === 'off' ? L(lang, 'مش رايح', 'Not going') : '';
    return <div style={{ border: '1.5px solid var(--line)', borderRadius: 14, padding: '9px 12px', display: 'flex', flexDirection: 'column', gap: 8, opacity: off ? .7 : 1 }} data-testid="ev-kid">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <div style={{ minWidth: 0 }}><b style={{ fontSize: 13.5, color: 'var(--title)' }}>{k.name[lang]}</b>{trip && !off && <div className="k-sub" style={{ margin: 0 }}>{nd(paid, lang)} {L(lang, 'من', 'of')} {nd(price, lang)}{paid < price ? ' · ' + L(lang, 'باقي ', 'left ') + nd(price - paid, lang) : ''}</div>}</div>
            {label && <span style={{ ...cs, borderRadius: 999, padding: '3px 10px', fontSize: 12, fontWeight: 800, whiteSpace: 'nowrap' }}>{label}</span>}
        </div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <button type="button" className="att-mini" onClick={() => onPay(e, k.id, { going: off })}>{off ? L(lang, 'رايح', 'Mark going') : L(lang, 'مش رايح', 'Not going')}</button>
            {trip && !off && <button type="button" className="att-mini" onClick={() => { setEd(!ed); setV(''); }}>{L(lang, 'سجّل دفعة', 'Record payment')}</button>}
            {trip && !off && paid < price && <button type="button" className="att-mini" onClick={() => onPay(e, k.id, { paid: price })}>{L(lang, 'دفع كامل', 'Paid in full')}</button>}
        </div>
        {ed && <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <input className="k-in" inputMode="numeric" style={{ flex: 1, minWidth: 0, boxSizing: 'border-box' }} value={v} placeholder={L(lang, 'إجمالي المدفوع', 'Total paid so far')} onChange={x => setV(x.target.value.replace(/\D/g, ''))} />
            <button type="button" className="att-mini" disabled={v === ''} onClick={async () => { await onPay(e, k.id, { paid: Number(v) }); setEd(false); }}>{L(lang, 'حفظ', 'Save')}</button>
        </div>}
    </div>;
};

// Parent view: own child only. When, going or not, amounts.
export const ParentEvents: React.FC<{ lang: Lang; call: Call }> = ({ lang, call }) => {
    const [list, setList] = useState<any[]>([]);
    useEffect(() => { call('evMine', {}).then((r: any) => { if (r && r.ok) setList(r.events || []); }).catch(() => {}); }, []);
    const up = useMemo(() => list.slice().sort((a, b) => (a.date < b.date ? -1 : 1)), [list]);
    if (!up.length) return null;
    return <div className="att-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }} data-testid="par-events">
        <div style={{ fontWeight: 800 }}>{L(lang, 'الفعاليات والرحلات', 'Events and trips')}</div>
        {up.map(e => <div key={e.id} style={{ border: '1.5px solid var(--line)', borderRadius: 14, padding: '9px 12px', display: 'flex', flexDirection: 'column', gap: 3, opacity: e.cancelled ? .65 : 1 }}>
            <b style={{ fontSize: 14 }}>{e.name}</b>
            {e.desc ? <div className="att-sub" style={{ margin: 0 }}>{e.desc}</div> : null}
            <div className="att-sub" style={{ margin: 0 }}>{dTxt(e.date, lang)} · {fmtT(e.from, lang)} - {fmtT(e.to, lang)}</div>
            {e.cancelled ? <div style={{ color: '#C0392B', fontWeight: 800, fontSize: 13 }}>{L(lang, 'اتلغت', 'Cancelled')}{e.reason ? ' · ' + e.reason : ''}</div>
                : <div style={{ fontSize: 13, fontWeight: 700 }}>{e.going ? L(lang, 'رايح', 'Going') : L(lang, 'مش رايح', 'Not going')}{e.going && e.type === 'trip' && e.price > 0 ? ' · ' + (e.paid >= e.price ? L(lang, 'مدفوع كامل', 'Paid in full') + ' (' + money(e.paid, lang) + ')' : e.paid > 0 ? L(lang, 'مدفوع جزئي: ', 'Partly paid: ') + money(e.paid, lang) + L(lang, ' من ', ' of ') + money(e.price, lang) + L(lang, ' · باقي ', ' · left ') + money(e.price - e.paid, lang) : L(lang, 'لسه ما اتدفعش · المطلوب ', 'Not paid yet · due ') + money(e.price, lang)) : ''}</div>}
        </div>)}
    </div>;
};
