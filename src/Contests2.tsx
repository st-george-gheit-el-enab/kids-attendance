import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';

type Lang = 'ar' | 'en';
export const CT2_CATS: { ar: string; en: string }[] = [
    { ar: 'معلومات عامة', en: 'General knowledge' }, { ar: 'تاريخ', en: 'History' }, { ar: 'جغرافيا', en: 'Geography' }, { ar: 'علوم', en: 'Science' }, { ar: 'رياضة', en: 'Sports' },
    { ar: 'دين مسيحي', en: 'Christian faith' }, { ar: 'الكتاب المقدس', en: 'The Bible' }, { ar: 'شخصيات تاريخية', en: 'Historical figures' },
    { ar: 'أدب ولغة', en: 'Literature & language' }, { ar: 'فن وترفيه', en: 'Art & entertainment' }, { ar: 'تكنولوجيا', en: 'Technology' }, { ar: 'اقتصاد وأعمال', en: 'Economy & business' },
    { ar: 'ثقافة عامة', en: 'General culture' }, { ar: 'رياضيات ومنطق', en: 'Math & logic' }, { ar: 'طبيعة وحياة', en: 'Nature & life' },
    { ar: 'سيارات ومواصلات', en: 'Cars & transport' }, { ar: 'اختراعات واكتشافات', en: 'Inventions & discoveries' },
    { ar: 'أفلام ومسلسلات', en: 'Movies & series' }, { ar: 'موسيقى وأغاني', en: 'Music & songs' }, { ar: 'ألغاز وذكاء', en: 'Riddles & IQ' },
    { ar: 'ثقافة مصرية', en: 'Egyptian culture' }, { ar: 'ثقافة عربية', en: 'Arab culture' }, { ar: 'حضارات قديمة', en: 'Ancient civilizations' },
    { ar: 'شخصيات مشهورة', en: 'Famous people' }, { ar: 'معالم سياحية', en: 'Landmarks' }, { ar: 'فضاء وفلك', en: 'Space & astronomy' },
    { ar: 'حيوانات ونباتات', en: 'Animals & plants' }, { ar: 'ألعاب إلكترونية', en: 'Video games' }, { ar: 'أمثال وحكم', en: 'Proverbs & wisdom' },
    { ar: 'لغة إنجليزية', en: 'English language' }, { ar: 'أحداث', en: 'Events' },
];
const SECS = 20;
interface P { ref: string; name: string; pts: number; kids?: number }
interface CatInfo { cat: string; tot: number[]; left: number[] }
interface Q { id: string; cat: string; level: number; pts: number; q: string; choices: string[]; correct: number }
export interface Ct2Props {
    lang: Lang; session: { token: string; role: string } | null; canManage: boolean;
    kids: { id: string; cls: string; name: { ar: string; en: string }; sex?: string }[];
    classes: { id: string; name: { ar: string; en: string }; color: string; stage?: string; sex?: string }[];
    api: (action: string, payload?: Record<string, unknown>) => Promise<any>;
    num: (n: number | string, lang: Lang) => string;
    ask: (fn: () => unknown, msg: string) => void;
    askDel?: (fn: () => unknown, msg: string) => void;
    icons: { trophy: React.ReactNode; warn: React.ReactNode; trash: React.ReactNode; pencil: React.ReactNode };
    questions?: BankQ[]; qcats?: string[]; setQuestions?: (f: (x: BankQ[]) => BankQ[]) => void; setQcats?: (f: (x: string[]) => string[]) => void;
}
const T = (lang: Lang, ar: string, en: string) => (lang === 'ar' ? ar : en);
const ERR: Record<string, [string, string]> = {
    forbidden: ['مش مسموحلك بالعملية دي', 'You are not allowed to do this'], no_name: ['اكتب اسم المسابقة', 'Enter a contest name'],
    few_families: ['اختار أسرتين على الأقل', 'Pick at least two families'], few_players: ['اختار لاعب واحد على الأقل', 'Pick at least one player'],
    mode_locked: ['مينفعش تغيّر النوع بعد ما فيه نقاط. اعمل «بدء من جديد» الأول', 'Cannot change the type once there are points. Start over first'],
    finished: ['المسابقة خلصت', 'The contest is finished'], already_used: ['السؤال ده اتسجل قبل كده', 'This question was already recorded'],
    out_of_scope: ['فيه اختيار برّه الأسر اللي تقدر تشوفها', 'A choice is outside the families you can see'], no_contest: ['المسابقة مش موجودة أو مش من أسرك', 'Contest not found or not in your families'], bad_ref: ['اختيار مش صحيح', 'Invalid choice'],
    not_logged_in: ['سجّل دخول تاني', 'Please sign in again'],
};
const errMsg = (r: any, lang: Lang) => { const e = r && r.error ? ERR[r.error] : null; return e ? e[lang === 'ar' ? 0 : 1] : T(lang, 'مش قادر يتصل بالشيت. جرّب تاني.', 'Could not reach the sheet. Try again.'); };
const MEDALS = [
    { medal: '#F5B921', deep: '#B8860B', av: 76, ped: 62, crown: true, ar: 'ذهبي', en: 'Gold' },
    { medal: '#C9D3E0', deep: '#8E99A8', av: 58, ped: 42, crown: false, ar: 'فضي', en: 'Silver' },
    { medal: '#E0965A', deep: '#B06A3B', av: 58, ped: 32, crown: false, ar: 'برونزي', en: 'Bronze' },
];
const LVL_COL = ['var(--green)', 'var(--orange)', 'var(--red)'];

function C2Skel(p: { lang: Lang; n: number; ic: React.ReactNode; txt?: [string, string] }) {
    return <div className="c2-skel" role="status" aria-live="polite" data-testid="ct2-loading">
        <div className="c2-skel-top"><span className="c2-skel-ic">{p.ic}</span><span className="c2-skel-txt">{p.txt ? T(p.lang, p.txt[0], p.txt[1]) : T(p.lang, 'بنجهز المسابقات', 'Getting the contests ready')}</span><span className="att-dots" aria-hidden="true"><i /><i /><i /></span></div>
        {Array.from({ length: p.n }).map((_, i) => <div key={i} className="c2-skel-card" style={{ animationDelay: (i * 0.12) + 's' }}>
            <div className="c2-skel-av sh" /><div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}><div className="c2-skel-l sh" style={{ width: (70 - i * 8) + '%' }} /><div className="c2-skel-l sh" style={{ width: '40%', height: 9 }} /></div><div className="c2-skel-pill sh" />
        </div>)}
    </div>;
}

function Podium({ rows, lang, num, color, title }: { rows: P[]; lang: Lang; num: Ct2Props['num']; color: (p: P) => string; title?: React.ReactNode }) {
    const ranked = rows.map(p => ({ p, rk: 1 + rows.filter(o => o.pts > p.pts).length })).filter(x => x.rk <= 3 && x.p.pts > 0).slice(0, 3);
    if (!ranked.length) return null;
    const seq = [1, 0, 2].filter(i => ranked[i]);
    return <div className="att-card" style={{ padding: 12 }} data-testid="ct2-podium">
        {title}
        <div style={{ background: 'linear-gradient(180deg,#24385A 0%,#15263F 70%,#101E33 100%)', borderRadius: 20, padding: '18px 8px 0', display: 'flex', alignItems: 'flex-end', gap: 4, position: 'relative', overflow: 'hidden', boxShadow: '0 6px 18px rgba(16,30,51,.35)', direction: 'ltr' }}>
            <span style={{ position: 'absolute', top: 8, left: 14, color: 'rgba(255,255,255,.35)', fontSize: 13 }}>✦</span>
            <span style={{ position: 'absolute', top: 26, right: 18, color: 'rgba(255,255,255,.25)', fontSize: 10 }}>✦</span>
            {seq.map(idx => { const { p, rk } = ranked[idx]; const m = MEDALS[Math.min(rk, 3) - 1]; return <div key={p.ref} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end', minWidth: 0 }}>
                {m.crown && <svg width="40" height="26" viewBox="0 0 40 26" style={{ marginBottom: -2, filter: 'drop-shadow(0 2px 6px rgba(245,185,33,.8))' }}><path d="M3 22 L7 7 L14 14 L20 3 L26 14 L33 7 L37 22 Z" fill="#F5B921" stroke="#B8860B" strokeWidth="1.5" strokeLinejoin="round" /><rect x="3" y="22" width="34" height="3.5" rx="1.7" fill="#F5B921" stroke="#B8860B" /></svg>}
                <div className="att-avatar" style={{ width: m.av, height: m.av, fontSize: Math.round(m.av * 0.4), margin: 0, background: color(p), border: '3px solid ' + m.medal, boxShadow: '0 0 0 2px rgba(255,255,255,.18), 0 0 16px 2px ' + m.medal + '99' }}>{(p.name || '?')[0]}</div>
                <div style={{ width: 26, height: 26, borderRadius: '50%', background: 'linear-gradient(180deg,' + m.medal + ',' + m.deep + ')', color: '#fff', fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, marginTop: -13, border: '2px solid #fff', position: 'relative', zIndex: 1 }}>{num(rk, lang)}</div>
                <div style={{ fontWeight: 800, fontSize: 12.5, color: '#fff', marginTop: 4, maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', direction: lang === 'ar' ? 'rtl' : 'ltr' }}>{p.name}</div>
                <div style={{ fontWeight: 800, fontSize: 13.5, color: m.medal }}>{num(p.pts, lang)} <span style={{ fontSize: 10, fontWeight: 600 }}>{T(lang, 'نقطة', 'pts')}</span></div>
                <div style={{ fontSize: 10.5, fontWeight: 700, color: m.medal, opacity: .85 }}>{lang === 'ar' ? m.ar : m.en}</div>
                <div style={{ width: '86%', height: m.ped, marginTop: 6, borderRadius: '10px 10px 0 0', background: 'linear-gradient(180deg,' + m.medal + '59,' + m.medal + '1A)', border: '1px solid ' + m.medal + '66', borderBottom: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <span style={{ fontSize: m.crown ? 26 : 20, fontWeight: 800, color: 'rgba(255,255,255,.9)' }}>{num(rk, lang)}</span>
                </div>
            </div>; })}
        </div>
    </div>;
}

const AV_PAL = ['#C8553D', '#2E8B6A', '#8A63D2', '#B7791F', '#C2527F', '#7A5C3E'];
const avCol = (n: string) => { let h = 0; for (let i = 0; i < n.length; i++) h = (h * 31 + n.charCodeAt(i)) >>> 0; return AV_PAL[h % AV_PAL.length]; };
const CT_CACHE: Record<string, any> = {};
export function Contests2(props: Ct2Props) {
    const { lang, session, canManage, kids, api, num, ask, icons } = props;
    const classes = (session && (session as any).role === 'admin') ? props.classes : props.classes.filter(c => kids.some(k => k.cls === c.id));
    const tok = session ? session.token : '';
    const [list, setList] = useState<any[] | null>(() => (CT_CACHE['list|' + (props.session ? props.session.token : '')] || {}).contests || null);
    const [can, setCan] = useState<any>(() => (CT_CACHE['list|' + (props.session ? props.session.token : '')] || {}).can || {});
    const [err, setErr] = useState('');
    const [open, setOpen] = useState<string | null>(null);
    const [edit, setEdit] = useState<{ id: string; name: string; mode: 'individual' | 'family'; refs: string[] } | null>(null);
    const loadList = useCallback(async () => {
        const r = await api('ct2List', { token: tok, _bg: true }).catch(() => null);
        if (r && r.ok) { CT_CACHE['list|' + tok] = r; setList(r.contests); setCan(r.can || {}); setErr(''); } else setErr(errMsg(r, lang));
    }, [api, tok, lang]);
    useEffect(() => { if (!open && !edit) loadList(); }, [open, edit, loadList]);
    const clsName = (id: string, fb: string) => { const c = classes.find(x => x.id === id); return c ? c.name[lang] : fb; };
    const kidName = (id: string, fb: string) => { const k = kids.find(x => x.id === id); return k ? k.name[lang] : fb; };
    const label = (mode: string, p: P): P => ({ ...p, name: mode === 'family' ? clsName(p.ref, p.name) : kidName(p.ref, p.name) });
    const colorOf = (mode: string) => (p: P) => mode === 'family' ? ((classes.find(c => c.id === p.ref) || { color: '#E8735A' }).color) : ((classes.find(c => c.id === (kids.find(k => k.id === p.ref) || { cls: '' }).cls) || { color: '#E8735A' }).color);
    const modeLbl = (m: string) => m === 'family' ? T(lang, 'أسر ضد بعض', 'Families against each other') : T(lang, 'أفراد ضد بعض', 'Individuals against each other');

    if (edit) return <Editor {...props} edit={edit} onCancel={() => setEdit(null)} onSaved={id => { setEdit(null); if (id) setOpen(id); }} />;
    if (open) return <Contest {...props} id={open} label={label} colorOf={colorOf} modeLbl={modeLbl} onBack={() => setOpen(null)} onEdit={(c, refs) => setEdit({ id: c.id, name: c.name, mode: c.mode, refs })} />;
    return <div className="att-shell c2" data-testid="ct2-list">
        <div className="c2-hero">
            <div className="c2-hero-row"><span className="c2-hero-ic">{icons.trophy}</span><div style={{ flex: 1, minWidth: 0 }}><div className="c2-hero-t">{T(lang, 'المسابقات', 'Contests')}</div><div className="c2-hero-s">{T(lang, 'اختار مسابقة تلعبها أو شوف النتيجة', 'Pick a contest to play or see the results')}</div></div></div>
            {can.create && <button type="button" className="c2-hero-btn" data-testid="ct2-new" onClick={() => setEdit({ id: '', name: '', mode: classes.length >= 2 ? 'family' : 'individual', refs: [] })}>＋ {T(lang, 'مسابقة جديدة', 'New contest')}</button>}
        </div>
        {err && <div className="att-banner">{icons.warn}<div style={{ flex: 1 }}>{err}</div></div>}
        {list === null && !err && <C2Skel lang={lang} n={3} ic={icons.trophy} />}
        {list && list.length === 0 && <div className="att-sub">{T(lang, 'مفيش مسابقات لسه.', 'No contests yet.')}</div>}
        {(list || []).map(c => <div className="c2-card" key={c.id} data-testid="ct2-card" onClick={() => setOpen(c.id)}>
            <span className="c2-card-ic">{icons.trophy}</span>
            <div style={{ flex: 1, minWidth: 0 }}>
                <div className="c2-card-t">{c.name}</div>
                <div className="c2-pills"><span className="c2-pill">{modeLbl(c.mode)}</span><span className="c2-pill" style={c.n ? undefined : { opacity: .7 }}>{c.n ? `${num(c.n, lang)} ${c.mode === 'family' ? T(lang, 'أسرة', 'families') : T(lang, 'لاعب', 'players')}` : (c.mode === 'family' ? T(lang, 'لا توجد أسر بعد', 'No families yet') : T(lang, 'لا يوجد لاعبين بعد', 'No players yet'))}</span>{c.finished ? <span className="c2-pill c2-pill-ok">{T(lang, 'خلصت', 'Finished')}</span> : <span className="c2-pill c2-pill-ok">{T(lang, 'جارية', 'Ongoing')}</span>}</div>
            </div>
            <span className="c2-chev">{lang === 'ar' ? '‹' : '›'}</span>
        </div>)}
    </div>;
}

function Contest(p: Ct2Props & { id: string; label: (mode: string, p: P) => P; colorOf: (mode: string) => (p: P) => string; modeLbl: (m: string) => string; onBack: () => void; onEdit: (c: any, refs: string[]) => void }) {
    const { lang, session, canManage, api, num, ask, icons, id, label, colorOf, modeLbl } = p;
    const tok = session ? session.token : '';
    const [d, setD] = useState<any>(() => CT_CACHE['board|' + id + '|' + (session ? session.token : '')] || null);
    const [err, setErr] = useState('');
    const [cat, setCat] = useState('');
    const [lvl, setLvl] = useState(0);
    const [q, setQ] = useState<Q | null>(null);
    const [exhausted, setExhausted] = useState(false);
    const [revealed, setRevealed] = useState(false);
    const [failed, setFailed] = useState(false);
    const [who, setWho] = useState<string[] | null>(null);
    const [busy, setBusy] = useState(false);
    const [left, setLeft] = useState(SECS);
    const load = useCallback(async () => {
        const r = await api('ct2Board', { token: tok, id, _bg: true }).catch(() => null);
        if (r && r.ok) { CT_CACHE['board|' + id + '|' + tok] = r; setD(r); setErr(''); return r; }
        setErr(errMsg(r, lang)); return null;
    }, [api, tok, id, lang]);
    useEffect(() => { load(); }, [load]);
    // Real countdown: when it hits 0 nobody scores and the screen goes to the reveal.
    const endAt = useRef(0);
    useEffect(() => {
        if (!q || revealed) return;
        endAt.current = Date.now() + SECS * 1000; setLeft(SECS);
        const iv = setInterval(() => {
            const l = Math.max(0, Math.ceil((endAt.current - Date.now()) / 1000));
            setLeft(l);
            if (l <= 0) { clearInterval(iv); setRevealed(true); setFailed(true); setWho([]); }
        }, 250);
        return () => clearInterval(iv);
    }, [q, revealed]);
    const reset = () => { setQ(null); setRevealed(false); setFailed(false); setWho(null); setExhausted(false); };
    const draw = async (c: string, l: number) => {
        setBusy(true); reset();
        const r = await api('ct2Draw', { token: tok, id, cat: c, level: l }).catch(() => null);
        setBusy(false);
        if (r && r.ok && r.q) setQ(r.q);
        else if (r && r.ok && r.empty) setExhausted(true);
        else setErr(errMsg(r, lang));
    };
    if (!d) return <div className="att-shell c2"><button type="button" className="att-mini att-mini-ghost" onClick={p.onBack}>‹ {T(lang, 'المسابقات', 'Contests')}</button>{err ? <div className="att-banner">{icons.warn}<div style={{ flex: 1 }}>{err}</div></div> : <C2Skel lang={lang} n={4} ic={p.icons.trophy} />}</div>;
    const c = d.contest; const finished = !!c.finished;
    const rows: P[] = d.board.map((x: P) => label(c.mode, x));
    const can = d.can || {};
    const mgr = !!d.mgr;
    const catInfo = (name: string): CatInfo | undefined => (d.cats as CatInfo[]).find(x => x.cat === name);
    const playCats = (d.cats as CatInfo[]).filter(ci => ci.tot.some(n => n > 0)).map(ci => CT2_CATS.find(x => x.ar === ci.cat) || { ar: ci.cat, en: ci.cat });
    playCats.sort((a, b) => { const ia = CT2_CATS.findIndex(x => x.ar === a.ar), ib = CT2_CATS.findIndex(x => x.ar === b.ar); return (ia < 0 ? 999 : ia) - (ib < 0 ? 999 : ib); });
    const stepNo = !cat ? 1 : (!lvl ? 2 : (!q ? 2 : (!revealed ? 3 : 4)));
    const lvlNames = [T(lang, 'سهل', 'Easy'), T(lang, 'متوسط', 'Medium'), T(lang, 'صعب', 'Hard')];
    const guide = stepNo === 1 ? T(lang, 'اختار الفئة اللي عايز تسأل منها', 'Pick a category to ask from')
        : stepNo === 2 ? (cat && lvl && !q ? T(lang, 'الأسئلة دي خلصت، اختار مستوى تاني', 'These questions are finished, pick another level') : T(lang, 'اختار المستوى: سهل أو متوسط أو صعب', 'Pick a level: easy, medium or hard'))
            : stepNo === 3 ? T(lang, 'اقرا السؤال بصوت عالي، وفيه ٢٠ ثانية. بعدها دوس «أظهر الإجابة»', 'Read the question aloud, you have 20 seconds. Then tap Reveal the answer')
                : (failed ? T(lang, 'الوقت خلص. دوس «السؤال اللي بعده»', 'Time is up. Tap Next question') : T(lang, 'اختار مين جاوب صح (ممكن أكتر من واحد)، وبعدين «السؤال اللي بعده»', 'Pick who answered right (more than one is fine), then Next question'));
    const togglePick = (ref: string) => setWho(w => { const cur = w || []; const nx = cur.includes(ref) ? cur.filter(x => x !== ref) : [...cur, ref]; return nx.length ? nx : null; });
    const next = () => {
        if (!q || who === null || busy) return;
        const refs = who;
        const names = refs.map(r => (rows.find(x => x.ref === r) || { name: '' }).name).join(T(lang, ' و ', ' & '));
        const msg = refs.length === 0 ? T(lang, 'محدش جاوب السؤال ده؟ هيتقفل ومش هيرجع تاني. متأكد؟', 'Nobody answered? This question will be closed and will not come back. Sure?')
            : T(lang, `هتتسجل الإجابة الصح لـ ${names} (+${num(q.pts, lang)} نقطة ${refs.length > 1 ? 'لكل واحد' : ''}) وتروح للسؤال اللي بعده. متأكد؟`, `Save the right answer for ${names} (+${q.pts} pts${refs.length > 1 ? ' each' : ''}) and go to the next question. Sure?`);
        const doIt = async () => {
            setBusy(true);
            const r = await api('ct2Award', { token: tok, id, qid: q.id, refs, next: { cat, level: lvl } }).catch(() => null);
            if (!r || !r.ok) { setBusy(false); setErr(errMsg(r, lang)); load(); return; }
            if (r.board && r.board.ok && r.draw) {
                CT_CACHE['board|' + id + '|' + tok] = r.board; setD(r.board); reset(); setBusy(false);
                if (r.draw.ok && r.draw.q) setQ(r.draw.q); else if (r.draw.ok && r.draw.empty) setExhausted(true); else setErr(errMsg(r.draw, lang));
                return;
            }
            setBusy(false);
            await load();
            await draw(cat, lvl);
        };
        if (failed) doIt(); else ask(doIt, msg);
    };
    const doFinish = (fin: boolean) => ask(async () => { const r = await api('ct2Finish', { token: tok, id, finished: fin }).catch(() => null); if (!r || !r.ok) setErr(errMsg(r, lang)); else { reset(); setCat(''); setLvl(0); load(); } },
        fin ? T(lang, 'هتنهي المسابقة «' + c.name + '» وتظهر النتيجة والفائزين. تقدر ترجّعها بعدين. متأكد؟', 'Finish the contest “' + c.name + '” and show the winners. You can reopen it later. Sure?')
            : T(lang, 'هترجّع المسابقة مفتوحة تاني. متأكد؟', 'Reopen the contest. Sure?'));
    const doReset = () => ask(async () => { const r = await api('ct2Reset', { token: tok, id }).catch(() => null); if (!r || !r.ok) setErr(errMsg(r, lang)); else { reset(); setCat(''); setLvl(0); load(); } },
        T(lang, 'هتمسح كل النقاط والإجابات الخاصة بمسابقة «' + c.name + '» بس، والأسئلة هترجع تتسأل من الأول. المسابقات التانية مش هتتأثر. مش هترجع تاني. متأكد؟', 'This deletes all points and answers of the contest “' + c.name + '” only, and its questions can be asked again. Other contests are not affected. It cannot be undone. Sure?'));
    const doDelete = () => ask(async () => { const r = await api('ct2Delete', { token: tok, id }).catch(() => null); if (!r || !r.ok) setErr(errMsg(r, lang)); else p.onBack(); },
        T(lang, 'هتمسح مسابقة «' + c.name + '» بالكامل بنقاطها ومشتركينها. مش هترجع تاني. متأكد؟', 'This deletes the contest “' + c.name + '” completely with its points and players. It cannot be undone. Sure?'));
    const R = 26, CIRC = 2 * Math.PI * R;
    const col = left <= 5 ? 'var(--red)' : left <= 10 ? 'var(--orange)' : 'var(--navy)';
    const winners = rows.filter(x => x.pts > 0 && !rows.some(o => o.pts > x.pts));
    return <div className="att-shell c2" data-testid="ct2-contest">
        <div>
            <button type="button" className="att-mini att-mini-ghost" onClick={p.onBack}>‹ {T(lang, 'المسابقات', 'Contests')}</button>
            <div className="c2-hero" style={{ marginTop: 8 }}><div className="c2-hero-row"><span className="c2-hero-ic">{icons.trophy}</span><div className="c2-hero-t" style={{ flex: 1, minWidth: 0 }}>{c.name}</div></div></div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 4 }}>
                <span className="c2-pill" data-testid="ct2-type">{T(lang, 'نوع المسابقة: ', 'Contest type: ')}{modeLbl(c.mode)}</span>
                {c.mode === 'individual' && <span className="att-sub" style={{ fontSize: 12 }}>{T(lang, 'اللاعبين ممكن يكونوا من نفس الأسرة أو من أسر مختلفة', 'Players can be from the same family or different families')}</span>}
                {finished && <span className="att-perm" style={{ background: 'var(--p-off-bg)', color: 'var(--green)', fontWeight: 800 }}>{T(lang, 'المسابقة خلصت', 'Finished')}</span>}
            </div>
        </div>
        {err && <div className="att-banner">{icons.warn}<div style={{ flex: 1 }}>{err}</div></div>}
        {finished && <div className="att-card" style={{ borderColor: 'var(--orange)' }} data-testid="ct2-winners">
            <div className="att-section-t" style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--orange)' }}>{icons.trophy}{T(lang, 'الفائزين', 'The winners')}</div>
            {winners.length ? <div style={{ fontWeight: 800, fontSize: 15, lineHeight: 1.8 }}>{winners.map(w => w.name).join(T(lang, ' و ', ' & '))} · {num(winners[0].pts, lang)} {T(lang, 'نقطة', 'pts')}</div> : <div className="att-sub">{T(lang, 'مفيش نقاط اتسجلت.', 'No points were recorded.')}</div>}
        </div>}
        <Podium rows={rows} lang={lang} num={num} color={colorOf(c.mode)} title={<div className="att-section-t" style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--orange)' }}>{icons.trophy}{T(lang, 'المنصة', 'The podium')}</div>} />
        <div className="att-card">
            <div className="att-section-t">{T(lang, 'الترتيب', 'Standings')} · {num(d.asked, lang)} {T(lang, 'سؤال اتسأل', 'questions asked')}</div>
            {rows.length === 0 && <div className="att-sub">{T(lang, 'لسه مفيش مشتركين. دوس تعديل وضيفهم.', 'No participants yet. Tap Edit and add them.')}</div>}
            {rows.map((x, i) => { const rk = 1 + rows.filter(o => o.pts > x.pts).length; return <div key={x.ref} data-testid="ct2-row" style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 0', borderTop: i ? '1px solid var(--line)' : 'none' }}>
                <div style={{ width: 26, textAlign: 'center', fontWeight: 800, color: rk <= 3 && x.pts > 0 ? 'var(--orange)' : 'var(--muted)' }}>{num(rk, lang)}</div>
                <div className="att-avatar" style={{ width: 34, height: 34, fontSize: 14, background: colorOf(c.mode)(x) }}>{(x.name || '?')[0]}</div>
                <div style={{ flex: 1, minWidth: 0, fontWeight: 700, fontSize: 13.5 }}>{x.name}{x.kids != null && <span className="att-sub" style={{ fontSize: 11 }}> · {num(x.kids, lang)} {T(lang, 'طفل', 'kids')}</span>}</div>
                <strong style={{ color: 'var(--title)', fontSize: 14 }}>{num(x.pts, lang)} {T(lang, 'نقطة', 'pts')}</strong>
            </div>; })}
        </div>
        {mgr && <div className="c2-actions">
            {!finished && can.create && <button type="button" className="att-mini att-mini-ghost" data-testid="ct2-edit" onClick={() => p.onEdit(c, d.board.map((x: P) => x.ref))}>{icons.pencil} {T(lang, 'تعديل', 'Edit')}</button>}
            {!finished && can.finish && <button type="button" className="att-mini" data-testid="ct2-finish" onClick={() => doFinish(true)}>{T(lang, 'إنهاء المسابقة وإظهار الفائزين', 'Finish and show the winners')}</button>}
            {finished && can.finish && <button type="button" className="att-mini att-mini-ghost" onClick={() => doFinish(false)}>{T(lang, 'إعادة فتح المسابقة', 'Reopen the contest')}</button>}
            {can.reset && <button type="button" className="att-mini att-mini-ghost" data-testid="ct2-reset" onClick={doReset}>{T(lang, 'بدء من جديد', 'Start over')}</button>}
            {can.create && <button type="button" className="att-mini att-mini-red" onClick={doDelete}>{icons.trash}</button>}
        </div>}
        {mgr && !finished && p.setQcats && <QBank lang={lang} token={tok} api={api} num={num} ask={p.askDel || ask} icons={icons} qcats={p.qcats || []} setQcats={p.setQcats} onPool={() => { load(); }} />}
        {can.play && !finished && <>
            <div className="att-card" style={{ display: 'flex', flexDirection: 'column', gap: 8, borderColor: 'var(--orange)' }}>
                <div style={{ display: 'flex', gap: 6, alignItems: 'flex-start' }}>{(lang === 'ar' ? ['الفئة', 'المستوى', 'السؤال', 'مين جاوب'] : ['Category', 'Level', 'Question', 'Who answered']).map((lb, n0) => <div key={n0} style={{ flex: 1, textAlign: 'center' }}><div style={{ height: 6, borderRadius: 4, background: n0 + 1 <= stepNo ? 'var(--orange)' : 'var(--line)' }} /><div style={{ fontSize: 11, fontWeight: n0 + 1 === stepNo ? 800 : 600, color: n0 + 1 === stepNo ? 'var(--title)' : 'var(--muted)', marginTop: 4 }}>{num(n0 + 1, lang)} {lb}</div></div>)}</div>
                {playCats.length === 0 ? <div style={{ fontWeight: 800, fontSize: 14.5, lineHeight: 1.7 }}>{T(lang, 'لسه مفيش أسئلة.', 'No questions yet.')}</div>
                    : rows.length === 0 ? <div style={{ fontWeight: 800, fontSize: 14.5, lineHeight: 1.7 }}>{T(lang, 'ضيف المشتركين الأول (تعديل).', 'Add the participants first (Edit).')}</div>
                        : <><div style={{ fontSize: 12, fontWeight: 700, color: 'var(--muted)' }}>{T(lang, `الخطوة ${num(stepNo, lang)} من ٤`, `Step ${stepNo} of 4`)}</div><div style={{ fontWeight: 800, fontSize: 15, lineHeight: 1.7 }}>{guide}</div></>}
            </div>
            {playCats.length > 0 && rows.length > 0 && <>
                <div><div className="att-mini" style={{ marginBottom: 4 }}>{T(lang, 'اختار الفئة', 'Pick a category')}</div>
                    <div className="att-chips" style={{ flexWrap: 'wrap' }}>{playCats.map(x => <button key={x.ar} type="button" className={cat === x.ar ? 'att-chip on' : 'att-chip'} onClick={() => { setCat(x.ar); setLvl(0); reset(); }}>{x[lang]}</button>)}</div></div>
                {cat && !lvl && <div><div className="att-mini" style={{ marginBottom: 4 }}>{T(lang, 'اختار المستوى', 'Pick a level')}</div>
                    <div className="att-chips" style={{ flexWrap: 'wrap' }}>{[1, 2, 3].map(l => { const ci = catInfo(cat); const lf = ci ? ci.left[l - 1] : 0; return <button key={l} type="button" disabled={lf === 0 || busy} data-testid={'ct2-lvl' + l} className="att-chip" style={{ borderColor: LVL_COL[l - 1], color: LVL_COL[l - 1], fontWeight: 800, opacity: lf === 0 ? 0.4 : 1 }} onClick={() => { setLvl(l); draw(cat, l); }}>{lvlNames[l - 1]}</button>; })}</div>
                    {busy && <div className="att-sub" style={{ fontWeight: 700, marginTop: 6 }}>{T(lang, 'جاري تحميل السؤال…', 'Loading the question…')}</div>}</div>}
                {cat && lvl > 0 && exhausted && <div className="att-card"><div className="att-sub">{T(lang, 'الأسئلة دي خلصت في المسابقة دي.', 'These questions are finished in this contest.')}</div>
                    <button type="button" className="att-mini" style={{ marginTop: 8 }} onClick={() => { setLvl(0); reset(); load(); }}>{T(lang, 'اختار مستوى تاني', 'Pick another level')}</button></div>}
                {q && <div className="att-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }} data-testid="ct2-q">
                    {!revealed && <div style={{ display: 'flex', justifyContent: 'center', margin: '2px 0 4px' }}>
                        <div style={{ position: 'relative', width: 68, height: 68, animation: left <= 5 ? 'attPulse 1s ease-in-out infinite' : 'none' }}>
                            <svg width="68" height="68" viewBox="0 0 64 64" style={{ transform: 'rotate(-90deg)', display: 'block' }}><circle cx="32" cy="32" r={R} fill="none" stroke="var(--line)" strokeWidth="6" /><circle cx="32" cy="32" r={R} fill="none" stroke={col} strokeWidth="6" strokeLinecap="round" strokeDasharray={CIRC} strokeDashoffset={CIRC * (1 - left / SECS)} style={{ transition: 'stroke-dashoffset 0.25s linear, stroke 0.3s' }} /></svg>
                            <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: col, lineHeight: 1 }}><div data-testid="ct2-left" style={{ fontSize: 24, fontWeight: 900, fontVariantNumeric: 'tabular-nums' }}>{num(left, lang)}</div><div style={{ fontSize: 10, fontWeight: 800, opacity: .75, marginTop: 2 }}>{T(lang, 'ثانية', 'sec')}</div></div>
                        </div></div>}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        <span className="att-perm">{(CT2_CATS.find(x => x.ar === q.cat) || { ar: q.cat, en: q.cat })[lang]}</span>
                        <span className="att-perm" style={{ background: 'var(--cream)' }}>{num(q.pts, lang)} {T(lang, 'نقطة', 'pts')}</span>
                        <span className="att-perm" style={{ background: 'var(--cream)', color: LVL_COL[q.level - 1], fontWeight: 800 }}>{lvlNames[q.level - 1]}</span>
                    </div>
                    <div style={{ fontWeight: 800, fontSize: 17, lineHeight: 1.7, direction: 'rtl', textAlign: lang === 'ar' ? 'right' : 'left' }}>{q.q}</div>
                    {q.choices.map((ch, ci) => <div key={ci} style={{ padding: '10px 12px', borderRadius: 12, fontSize: 14, fontWeight: revealed && ci === q.correct ? 800 : 600, background: revealed ? (ci === q.correct ? 'var(--p-off-bg)' : 'var(--cream)') : 'var(--surface)', border: '1.5px solid ' + (revealed && ci === q.correct ? 'var(--green)' : 'var(--line)'), color: revealed && ci === q.correct ? 'var(--green)' : 'var(--title)', display: 'flex', alignItems: 'center', gap: 8, direction: 'rtl' }}>
                        <span className={revealed && ci === q.correct ? 'att-perm c2-num ok' : 'att-perm c2-num'}>{num(ci + 1, lang)}</span>{ch}</div>)}
                    {!revealed && <button type="button" className="att-btn att-btn-orange" data-testid="ct2-reveal" onClick={() => { setRevealed(true); }}>{T(lang, 'أظهر الإجابة', 'Reveal the answer')}</button>}
                    {failed && <div className="att-banner" style={{ background: 'var(--a-off-bg)', borderColor: 'var(--red)' }}>{icons.warn}<div style={{ flex: 1, fontWeight: 700 }}>{T(lang, 'انتهى الوقت: السؤال اتفشل ومحدش خد نقاط', 'Time is up: the question failed and nobody scores')}</div></div>}
                    {revealed && !failed && <>
                        <div className="att-banner" style={{ background: 'var(--p-off-bg)', borderColor: 'var(--green)', color: 'var(--green)' }}><div style={{ flex: 1, fontWeight: 800 }}>{T(lang, 'الإجابة الصح: ', 'Correct answer: ')}{q.choices[q.correct]}</div></div>
                        <div className="att-sub" style={{ fontWeight: 700 }}>{T(lang, 'مين جاوب صح؟', 'Who answered right?')}</div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                            {rows.map(x => <button key={x.ref} type="button" data-testid="ct2-who" className={who && who.includes(x.ref) ? 'c2-pick on' : 'c2-pick'} onClick={() => togglePick(x.ref)}>
                                <span className="c2-av" style={{ background: who && who.includes(x.ref) ? undefined : avCol(x.name || '?'), ['--c' as any]: avCol(x.name || '?') }}>{(x.name || '?').trim().charAt(0)}</span><div style={{ flex: 1, minWidth: 0, fontWeight: 800, fontSize: 14 }}>{x.name}</div>
                                <span style={{ width: 22, height: 22, borderRadius: 6, border: '2px solid ' + (who && who.includes(x.ref) ? 'var(--orange)' : 'var(--line)'), background: who && who.includes(x.ref) ? 'var(--orange)' : 'transparent', color: '#fff', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 14 }}>{who && who.includes(x.ref) ? '✓' : ''}</span></button>)}
                            <button type="button" data-testid="ct2-nobody" className={who && who.length === 0 ? 'c2-pick on' : 'c2-pick'} onClick={() => setWho([])}><span className="c2-av">–</span><div style={{ flex: 1, minWidth: 0, fontWeight: 800, fontSize: 14 }}>{T(lang, 'محدش جاوب', 'Nobody answered')}</div>
                                <span style={{ width: 22, height: 22, borderRadius: '50%', border: '2px solid ' + (who && who.length === 0 ? 'var(--orange)' : 'var(--line)'), background: who && who.length === 0 ? 'var(--orange)' : 'transparent', display: 'inline-block' }} /></button>
                        </div></>}
                    {revealed && <button type="button" className="att-btn att-btn-orange" data-testid="ct2-next" disabled={busy || who === null} style={busy || who === null ? { opacity: 0.5 } : {}} onClick={next}>{T(lang, 'السؤال اللي بعده', 'Next question')}</button>}
                </div>}
            </>}
        </>}
    </div>;
}

// ---- Questions bank manager: add / edit / delete category, question and answers (each delete asks first) ----
export interface BankQ { id: string; cat: string; q: string; choices: string[]; answer: number; round?: number; pts?: number; diff?: number }
const LV_RANGE: [number, number][] = [[1, 5], [6, 10], [11, 15]];
interface PoolQ { id: string; cat: string; lvl: number; pts: number; q: string; ok: string; w: string[] }
function QBank(p: { lang: Lang; token: string; api: Ct2Props['api']; num: Ct2Props['num']; ask: Ct2Props['ask']; icons: Ct2Props['icons']; qcats: string[]; setQcats: (f: (x: string[]) => string[]) => void; onPool?: () => void }) {
    const { lang, token, api, num, ask, icons } = p;
    const [open, setOpen] = useState(false);
    const [pool, setPool] = useState<PoolQ[] | null>(null);
    const [loadErr, setLoadErr] = useState(false);
    const [cat, setCat] = useState('');
    const [catForm, setCatForm] = useState<{ old: string; name: string } | null>(null);
    const [qf, setQf] = useState<{ id: string | null; q: string; choices: string[]; answer: number; lvl: number; pts: number } | null>(null);
    const [msg, setMsg] = useState('');
    const [busy, setBusy] = useState(false);
    const [gone, setGone] = useState<string[]>([]);
    const loadPool = useCallback(async () => {
        setLoadErr(false);
        const r = await api('ct2QList', { token, _bg: true }).catch(() => null);
        if (r && r.ok && Array.isArray(r.qs)) { setPool(r.qs as PoolQ[]); return true; }
        setLoadErr(true); return false;
    }, [api, token]);
    useEffect(() => { if (open && pool === null) loadPool(); }, [open, pool, loadPool]);
    const cats = useMemo(() => { const s = [...p.qcats]; (pool || []).forEach(x => { if (!s.includes(x.cat)) s.push(x.cat); }); return s; }, [p.qcats, pool]);
    const cur = cat && cats.includes(cat) ? cat : (cats[0] || '');
    const list = (pool || []).filter(x => x.cat === cur);
    const cnt = (c: string) => (pool || []).filter(x => x.cat === c).length;
    const fail = (r: any) => setMsg(r && r.error === 'dup_cat' ? T(lang, 'الفئة دي موجودة', 'That category already exists') : r && r.error === 'cat_has_questions' ? T(lang, 'الفئة دي فيها أسئلة في البنك القديم. انقلها أو امسحها الأول', 'This category has questions in the old bank. Move or delete them first') : r && r.error === 'dup_q' ? T(lang, 'السؤال ده موجود في الفئة دي', 'This question already exists in the category') : T(lang, 'مقدرناش نحفظ. جرب تاني', 'Could not save. Try again'));
    const saveCat = async () => {
        if (!catForm) return; const name = catForm.name.trim(); if (!name || busy) return;
        if (cats.includes(name) && name !== catForm.old) { setMsg(T(lang, 'الفئة دي موجودة', 'That category already exists')); return; }
        setBusy(true);
        let ok = true, r: any = null;
        if (catForm.old) {
            if (cnt(catForm.old)) { r = await api('ct2QCatRename', { token, old: catForm.old, name }).catch(() => null); ok = !!(r && r.ok); }
            if (ok && p.qcats.includes(catForm.old)) { r = await api('qcatEdit', { token, old: catForm.old, name }).catch(() => null); ok = !!(r && r.ok); }
            else if (ok && !p.qcats.includes(name)) { r = await api('qcatAdd', { token, name }).catch(() => null); ok = !!(r && r.ok); }
        } else { r = await api('qcatAdd', { token, name }).catch(() => null); ok = !!(r && r.ok); }
        setBusy(false);
        if (!ok) { fail(r); return; }
        if (catForm.old) p.setQcats(l => l.includes(catForm.old) ? l.map(x => x === catForm.old ? name : x) : [...l, name]); else p.setQcats(l => [...l, name]);
        if (catForm.old) { setPool(l => l && l.map(x => x.cat === catForm.old ? { ...x, cat: name } : x)); p.onPool && p.onPool(); }
        setCat(name); setCatForm(null); setMsg('');
    };
    const delCat = (name: string) => ask(async () => {
        if (p.qcats.includes(name)) { const r0 = await api('qcatDelete', { token, name, mode: '' }).catch(() => null); if (!(r0 && r0.ok)) { fail(r0); return; } }
        if (cnt(name)) { const r = await api('ct2QCatDel', { token, name }).catch(() => null); if (!(r && r.ok)) { fail(r); await loadPool(); return; } }
        p.setQcats(l => l.filter(x => x !== name)); setPool(l => l && l.filter(x => x.cat !== name)); setCat(''); p.onPool && p.onPool();
    }, T(lang, `هتمسح فئة «${name}» وكل أسئلتها. مش هترجع تاني. متأكد؟`, `This deletes the category “${name}” and all its questions. It cannot be undone. Sure?`));
    const delQ = (q: PoolQ) => ask(async () => {
        setGone(g => [...g, q.id]);
        const r = await api('ct2QDel', { token, id: q.id }).catch(() => null);
        setTimeout(() => { if (r && r.ok) { setPool(l => l && l.filter(x => x.id !== q.id)); p.onPool && p.onPool(); } else fail(r); setGone(g => g.filter(x => x !== q.id)); }, 260);
    }, T(lang, 'هتمسح السؤال ده بإجاباته. متأكد؟', 'This deletes the question and its answers. Sure?'));
    const saveQ = async () => {
        if (!qf || busy) return;
        const ch = qf.choices.map(x => x.trim());
        if (!qf.q.trim() || ch.some(x => !x)) { setMsg(T(lang, 'اكتب السؤال والأربع إجابات، وعلّم الإجابة الصح', 'Write the question and all four answers, and mark the right one')); return; }
        if (new Set(ch).size < 4) { setMsg(T(lang, 'الإجابات لازم تكون مختلفة', 'The four answers must be different')); return; }
        const [lo, hi] = LV_RANGE[qf.lvl - 1]; const pts = Math.max(lo, Math.min(hi, qf.pts));
        const wrong = ch.filter((_, i) => i !== qf.answer);
        setBusy(true);
        const body = { token, cat: cur, lvl: qf.lvl, pts, q: qf.q.trim(), ok: ch[qf.answer], w: wrong };
        const r = qf.id ? await api('ct2QEdit', { ...body, id: qf.id }).catch(() => null) : await api('ct2QAdd', body).catch(() => null);
        if (!(r && r.ok)) { setBusy(false); fail(r); return; }
        await loadPool();
        setBusy(false); p.onPool && p.onPool();
        setQf(null); setMsg('');
    };
    const newQ = () => { setMsg(''); setQf({ id: null, q: '', choices: ['', '', '', ''], answer: 0, lvl: 1, pts: 1 }); };
    const editQ = (q: PoolQ) => { setMsg(''); setQf({ id: q.id, q: q.q, choices: [q.ok, ...q.w], answer: 0, lvl: q.lvl, pts: q.pts }); };
    if (!open) return <button type="button" className="att-mini att-mini-ghost" data-testid="qb-open" onClick={() => setOpen(true)}>{icons.pencil} {T(lang, 'إدارة الفئات والأسئلة', 'Manage categories and questions')}</button>;
    const lvName = (n: number) => T(lang, ['سهل', 'متوسط', 'صعب'][n - 1], ['Easy', 'Medium', 'Hard'][n - 1]);
    const formEl = qf ? (
        <div className="qb-form" data-testid="qb-form">
            <textarea className="att-field" rows={2} value={qf.q} maxLength={300} placeholder={T(lang, 'اكتب السؤال', 'Write the question')} onChange={e => setQf({ ...qf, q: e.target.value })} />
            {qf.choices.map((c, i) => <div key={i} style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                <button type="button" aria-label="correct" className={qf.answer === i ? 'qb-ok on' : 'qb-ok'} onClick={() => setQf({ ...qf, answer: i })}>{qf.answer === i ? '✓' : ''}</button>
                <input className="att-field" style={{ flex: 1 }} value={c} maxLength={120} placeholder={T(lang, `إجابة ${num(i + 1, lang)}`, `Answer ${i + 1}`)} onChange={e => setQf({ ...qf, choices: qf.choices.map((x, k) => k === i ? e.target.value : x) })} /></div>)}
            <div className="att-sub" style={{ fontSize: 12 }}>{T(lang, 'علّم الإجابة الصح بالدايرة', 'Tap the circle to mark the right answer')}</div>
            <div className="att-chips">{[1, 2, 3].map(n => <button key={n} type="button" className={qf.lvl === n ? 'att-chip on' : 'att-chip'} onClick={() => setQf({ ...qf, lvl: n, pts: Math.max(LV_RANGE[n - 1][0], Math.min(LV_RANGE[n - 1][1], qf.pts)) })}>{lvName(n)}</button>)}</div>
            <div className="att-chips" style={{ flexWrap: 'wrap' }}>{Array.from({ length: LV_RANGE[qf.lvl - 1][1] - LV_RANGE[qf.lvl - 1][0] + 1 }, (_, i) => LV_RANGE[qf.lvl - 1][0] + i).map(n => <button key={n} type="button" className={qf.pts === n ? 'att-chip on' : 'att-chip'} onClick={() => setQf({ ...qf, pts: n })}>{num(n, lang)}</button>)}</div>
            <div className="qb-actions"><button type="button" className="att-btn att-btn-orange" style={{ flex: 1 }} data-testid="qb-saveq" disabled={busy} onClick={saveQ}>{T(lang, 'حفظ السؤال', 'Save question')}</button><button type="button" className="att-mini att-mini-ghost" onClick={() => setQf(null)}>{T(lang, 'إلغاء', 'Cancel')}</button></div>
        </div>
    ) : null;
    return <div className="att-card qb" data-testid="qb">
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}><div className="att-section-t" style={{ flex: 1, margin: 0 }}>{T(lang, 'الفئات والأسئلة', 'Categories and questions')}</div><button type="button" className="att-mini att-mini-ghost" onClick={() => { setOpen(false); setQf(null); setCatForm(null); }}>{T(lang, 'إغلاق', 'Close')}</button></div>
        {pool === null && !loadErr && <C2Skel lang={lang} n={3} ic={icons.trophy} txt={['بنجيب الأسئلة', 'Getting the questions ready']} />}
        {loadErr && <div className="att-banner">{icons.warn}<div style={{ flex: 1 }}>{T(lang, 'مقدرناش نجيب الأسئلة', 'Could not load the questions')}</div><button type="button" className="att-mini att-mini-ghost" onClick={() => loadPool()}>{T(lang, 'جرب تاني', 'Retry')}</button></div>}
        {pool !== null && <>
        <div className="att-chips" style={{ flexWrap: 'wrap' }}>
            {cats.map(c => <button key={c} type="button" className={c === cur ? 'att-chip on' : 'att-chip'} onClick={() => { setCat(c); setQf(null); }}>{c} ({num(cnt(c), lang)})</button>)}
            <button type="button" className="att-chip qb-add" data-testid="qb-addcat" onClick={() => { setMsg(''); setCatForm({ old: '', name: '' }); }}>+ {T(lang, 'فئة', 'Category')}</button>
        </div>
        {catForm && <div className="qb-form"><input className="att-field" autoFocus value={catForm.name} maxLength={40} placeholder={T(lang, 'اسم الفئة', 'Category name')} onChange={e => setCatForm({ ...catForm, name: e.target.value })} />
            <div style={{ display: 'flex', gap: 6 }}><button type="button" className="att-btn att-btn-orange" style={{ flex: 1 }} disabled={busy} onClick={saveCat}>{T(lang, 'حفظ', 'Save')}</button><button type="button" className="att-mini att-mini-ghost" onClick={() => setCatForm(null)}>{T(lang, 'إلغاء', 'Cancel')}</button></div></div>}
        {cur && !catForm && <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <button type="button" className="att-mini att-mini-ghost" onClick={() => { setMsg(''); setCatForm({ old: cur, name: cur }); }}>{icons.pencil} {T(lang, 'تعديل اسم الفئة', 'Rename category')}</button>
            <button type="button" className="att-mini att-mini-red" data-testid="qb-delcat" onClick={() => delCat(cur)}>{icons.trash} {T(lang, 'حذف الفئة', 'Delete category')}</button>
            <button type="button" className="att-mini" data-testid="qb-addq" style={{ background: "var(--orange)", color: "#fff", borderColor: "var(--orange)" }} onClick={newQ}>+ {T(lang, 'سؤال', 'Question')}</button></div>}
        {msg && <div className="att-banner">{icons.warn}<div style={{ flex: 1 }}>{msg}</div></div>}
        {qf && !qf.id && formEl}
        {cur && list.length === 0 && !qf && <div className="att-empty" data-testid="att-empty"><span className="att-empty-ic">{icons.pencil}</span><div>{T(lang, 'مفيش أسئلة في الفئة دي لسه.', 'No questions in this category yet.')}</div></div>}
        {list.map(q => <div key={q.id} className={gone.includes(q.id) ? 'qb-q gone' : 'qb-q'} data-testid="qb-q">
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span className="att-perm" style={{ background: 'var(--cream)', color: LVC[q.lvl - 1], fontWeight: 800 }}>{lvName(q.lvl)}</span>
                <span className="att-perm" style={{ background: 'var(--cream)' }}>{num(q.pts, lang)} {T(lang, 'نقطة', 'pts')}</span><span style={{ flex: 1 }} />
                <button type="button" className="att-mini att-mini-ghost" data-testid="qb-editq" onClick={() => editQ(q)}>{icons.pencil}</button>
                <button type="button" className="att-mini att-mini-red" data-testid="qb-delq" onClick={() => delQ(q)}>{icons.trash}</button></div>
            <div style={{ fontWeight: 700, fontSize: 13.5, lineHeight: 1.7, marginTop: 4 }}>{q.q}</div>
            <div className="att-sub" style={{ fontSize: 12.5 }}><span style={{ color: 'var(--green)', fontWeight: 800 }}>✓ {q.ok}</span>{q.w.map((c, i) => <span key={i}> · {c}</span>)}</div>
            {qf && qf.id === q.id && <div style={{ marginTop: 8 }}>{formEl}</div>}
        </div>)}
        </>}
    </div>;
}
const LVC = ['var(--green)', 'var(--orange)', 'var(--red)'];

function Editor(p: Ct2Props & { edit: { id: string; name: string; mode: 'individual' | 'family'; refs: string[] }; onCancel: () => void; onSaved: (id: string) => void }) {
    const { lang, session, kids, api, num, icons } = p;
    const classes = (session && (session as any).role === 'admin') ? p.classes : p.classes.filter(c => kids.some(k => k.cls === c.id));
    const [name, setName] = useState(p.edit.name);
    const [mode, setMode] = useState<'individual' | 'family'>(p.edit.mode);
    const [sel, setSel] = useState<string[]>(p.edit.refs);
    const [qs, setQs] = useState('');
    const [fcs, setFcs] = useState<string[]>([]);
    const [stages, setStages] = useState<string[]>([]);
    const [gnd, setGnd] = useState<'all' | 'boys' | 'girls'>('all');
    const [err, setErr] = useState('');
    const [busy, setBusy] = useState(false);
    const norm = (s: string) => s.toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').trim();
    const clsAll = (id: string) => p.classes.find(c => c.id === id);
    const kidSex = (k: any) => { const sx = String(k.sex || ''); if (sx === 'ولد') return 'boys'; if (sx === 'بنت') return 'girls'; const c = clsAll(k.cls); return c && c.sex === 'ولاد' ? 'boys' : c && c.sex === 'بنات' ? 'girls' : ''; };
    const stageOk = (c: any) => stages.length === 0 || (!!c && stages.includes(c.stage));
    const gndOkCls = (c: any) => gnd === 'all' || (!!c && ((gnd === 'boys' && c.sex === 'ولاد') || (gnd === 'girls' && c.sex === 'بنات')));
    const stageList = useMemo(() => Array.from(new Set(p.classes.map(c => c.stage).filter(Boolean))) as string[], [p.classes]);
    const shownClasses = useMemo(() => classes.filter(c => { const full = clsAll(c.id) || c; return stageOk(full) && gndOkCls(full) && (!qs.trim() || norm(c.name.ar + ' ' + c.name.en).includes(norm(qs))); }), [classes, stages, gnd, qs]);
    const shownKids = useMemo(() => kids.filter(k => { const c = clsAll(k.cls); return stageOk(c) && (gnd === 'all' || kidSex(k) === gnd) && (fcs.length === 0 || fcs.includes(k.cls)) && (!qs.trim() || norm(k.name.ar + ' ' + k.name.en).includes(norm(qs))); }), [kids, stages, gnd, fcs, qs]);
    const famName = (id: string) => { const c = p.classes.find(x => x.id === id); return c ? c.name[lang] : ''; };
    const toggle = (r: string) => setSel(s => s.includes(r) ? s.filter(x => x !== r) : [...s, r]);
    const items = mode === 'family' ? shownClasses.map(c => ({ ref: c.id, name: c.name[lang], cls: c.id })) : shownKids.map(k => ({ ref: k.id, name: k.name[lang], cls: k.cls }));
    const allOn = items.length > 0 && items.every(i => sel.includes(i.ref));
    const save = async () => {
        setBusy(true);
        const r = await api('ct2Save', { token: session ? session.token : '', id: p.edit.id, name, mode, refs: sel }).catch(() => null);
        setBusy(false);
        if (r && r.ok) p.onSaved(r.id); else setErr(errMsg(r, lang));
    };
    return <div className="att-shell c2" data-testid="ct2-editor">
        <button type="button" className="att-mini att-mini-ghost" onClick={p.onCancel}>‹ {T(lang, 'رجوع', 'Back')}</button>
        <div className="att-title" style={{ fontSize: 20 }}>{p.edit.id ? T(lang, 'تعديل المسابقة', 'Edit contest') : T(lang, 'مسابقة جديدة', 'New contest')}</div>
        <input className="att-field" data-testid="ct2-name" value={name} maxLength={60} placeholder={T(lang, 'اسم المسابقة', 'Contest name')} onChange={e => setName(e.target.value)} />
        <div><div className="att-mini" style={{ marginBottom: 4 }}>{T(lang, 'نوع المسابقة', 'Contest type')}</div>
            <div className="att-chips">
                <button type="button" className={mode === 'individual' ? 'att-chip on' : 'att-chip'} onClick={() => { setMode('individual'); setSel([]); }}>{T(lang, 'أفراد ضد بعض', 'Individuals')}</button>
                {classes.length >= 2 && <button type="button" data-testid="ct2-mode-family" className={mode === 'family' ? 'att-chip on' : 'att-chip'} onClick={() => { setMode('family'); setSel([]); }}>{T(lang, 'أسر ضد بعض', 'Families against each other')}</button>}
            </div>
            <div className="att-sub" style={{ fontSize: 12, marginTop: 4 }}>{mode === 'family' ? T(lang, 'كل أطفال الأسر المختارة بيتحسبوا تلقائي.', 'All kids of the chosen families count automatically.') : T(lang, 'اللاعبين ممكن يكونوا من نفس الأسرة أو من أسر مختلفة.', 'Players can be from the same family or different families.')}</div>
        </div>
        <div className="att-mini">{mode === 'family' ? T(lang, 'اختار الأسر المشتركة', 'Pick the families') : T(lang, 'اختار اللاعبين', 'Pick the players')} ({num(sel.length, lang)})</div>
        <div className="att-card" data-testid="ct2-filter" style={{ display: 'flex', flexDirection: 'column', gap: 9, padding: 10 }}>
            {stageList.length > 0 && <div>
                <div className="att-mini" style={{ marginBottom: 4 }}>{T(lang, 'المرحلة', 'Stage')}</div>
                <div className="att-chips" style={{ flexWrap: 'wrap' }}>
                    <button type="button" data-testid="ct2-stage-all" className={stages.length === 0 ? 'att-chip on' : 'att-chip'} onClick={() => setStages([])}>{T(lang, 'كل المراحل', 'All stages')}</button>
                    {stageList.map(st => <button key={st} type="button" data-testid={'ct2-stage-' + st} className={stages.includes(st) ? 'att-chip on' : 'att-chip'} onClick={() => setStages(v => v.includes(st) ? v.filter(x => x !== st) : [...v, st])}>{st}</button>)}
                </div>
            </div>}
            <div>
                <div className="att-mini" style={{ marginBottom: 4 }}>{T(lang, 'النوع', 'Gender')}</div>
                <div className="att-chips">
                    <button type="button" data-testid="ct2-gnd-all" className={gnd === 'all' ? 'att-chip on' : 'att-chip'} onClick={() => setGnd('all')}>{T(lang, 'الكل', 'All')}</button>
                    <button type="button" data-testid="ct2-gnd-boys" className={gnd === 'boys' ? 'att-chip on' : 'att-chip'} onClick={() => setGnd('boys')}>{T(lang, 'ولاد', 'Boys')}</button>
                    <button type="button" data-testid="ct2-gnd-girls" className={gnd === 'girls' ? 'att-chip on' : 'att-chip'} onClick={() => setGnd('girls')}>{T(lang, 'بنات', 'Girls')}</button>
                </div>
            </div>
            {mode === 'individual' && <div>
                <div className="att-mini" style={{ marginBottom: 4 }}>{T(lang, 'الأسرة', 'Family')}{fcs.length ? ' (' + num(fcs.length, lang) + ')' : ''}</div>
                <div className="att-chips" data-testid="ct2-famwrap" style={{ flexWrap: 'wrap', maxHeight: 104, overflowY: 'auto' }}>
                    <button type="button" data-testid="ct2-fam-all" className={fcs.length === 0 ? 'att-chip on' : 'att-chip'} onClick={() => setFcs([])}>{T(lang, 'كل الأسر', 'All families')}</button>
                    {[...classes].sort((a, b) => (fcs.includes(b.id) ? 1 : 0) - (fcs.includes(a.id) ? 1 : 0)).map(c => <button key={c.id} type="button" data-testid={'ct2-fam-' + c.id} className={fcs.includes(c.id) ? 'att-chip on' : 'att-chip'} onClick={() => setFcs(f => f.includes(c.id) ? f.filter(x => x !== c.id) : [...f, c.id])}><span className="att-dot" style={{ background: c.color }} />{c.name[lang]}</button>)}
                </div>
            </div>}
        </div>
        <button type="button" data-testid="ct2-selectall" className="att-mini att-mini-ghost" onClick={() => setSel(s => allOn ? s.filter(x => !items.some(i => i.ref === x)) : Array.from(new Set([...s, ...items.map(i => i.ref)])))}>{allOn ? T(lang, 'إلغاء تحديد الكل', 'Clear all') : T(lang, 'تحديد الكل', 'Select all')}</button>
        <input className="att-field" data-testid="ct2-search" value={qs} placeholder={mode === 'family' ? T(lang, 'دوّر باسم الأسرة', 'Search by family name') : T(lang, 'دوّر بالاسم', 'Search by name')} onChange={e => setQs(e.target.value)} />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {items.map(i => <button key={i.ref} type="button" data-testid="ct2-pick" className={sel.includes(i.ref) ? 'c2-pick on' : 'c2-pick'} onClick={() => toggle(i.ref)}>
                <span className="c2-av" style={{ background: sel.includes(i.ref) ? undefined : avCol(i.name || '?'), ['--c' as any]: avCol(i.name || '?') }}>{(i.name || '?').trim().charAt(0)}</span><div style={{ flex: 1, minWidth: 0 }}><div style={{ fontWeight: 800, fontSize: 14 }}>{i.name}</div>{mode === 'individual' && <div className="att-sub" style={{ fontSize: 11 }}>{famName((i as any).cls)}</div>}</div>
                <span style={{ width: 22, height: 22, borderRadius: 6, border: '2px solid ' + (sel.includes(i.ref) ? 'var(--orange)' : 'var(--line)'), background: sel.includes(i.ref) ? 'var(--orange)' : 'transparent', color: '#fff', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 14 }}>{sel.includes(i.ref) ? '✓' : ''}</span></button>)}
            {items.length === 0 && <div className="att-sub">{T(lang, 'مفيش نتايج.', 'No results.')}</div>}
        </div>
        {session && ['admin', 'servant'].includes((session as any).role) && p.setQcats && <QBank lang={lang} token={session.token} api={api} num={num} ask={p.askDel || p.ask} icons={icons} qcats={p.qcats || []} setQcats={p.setQcats} />}
        {err && <div className="att-banner">{icons.warn}<div style={{ flex: 1 }}>{err}</div></div>}
        <button type="button" className="att-btn att-btn-orange" data-testid="ct2-save" disabled={busy} onClick={save}>{T(lang, 'حفظ', 'Save')}</button>
    </div>;
}

