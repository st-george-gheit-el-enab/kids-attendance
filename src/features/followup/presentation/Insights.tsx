import React, { useEffect, useState } from 'react';
import { Txt } from '../../../core/ui/Txt';
import { I } from '../../../core/i18n/icons';
import { TI } from '../../../core/i18n/icons';
import { Empty } from '../../../core/ui/Empty';

// Self-learning follow-up (client side). Everything is computed in the browser
// from attendance rows the app already holds. Nothing is sent anywhere.
// Test copy: call results, events and dismissed flags live in localStorage
// until a server store is approved.
export interface KidLite { id: string; cls: string; name: { ar: string; en: string }; phone?: string; motherPhone?: string; kidPhone?: string }
type Lang = 'ar' | 'en';
type Mk = 'p' | 'a';
type Row = [string, string, string, string?];
interface ClsInfo { name: { ar: string; en: string }; color: string }
interface Common { kids: KidLite[]; attRows: Row[]; lang: Lang; clsInfo: (id: string) => ClsInfo; num: (n: number | string) => string; who: string }

const L = (lang: Lang, ar: string, en: string) => (lang === 'ar' ? ar : en);
const SVG = (p: string, s = 18, w = 2) => <svg viewBox="0 0 24 24" width={s} height={s} fill="none" stroke="currentColor" strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" dangerouslySetInnerHTML={{ __html: p }} />;
const IC = {
    phone: SVG('<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/>'),
    wa: SVG('<path d="M21 11.5a8.5 8.5 0 0 1-12.6 7.4L3 20.5l1.7-5A8.5 8.5 0 1 1 21 11.5z"/>'),
    check: SVG('<path d="M5 12.5l4.5 4.5L19 7.5"/>', 16, 3), brain: SVG('<path d="M9 4a3 3 0 0 0-3 3 3 3 0 0 0-2 5 3 3 0 0 0 2 5 3 3 0 0 0 6 1V5a3 3 0 0 0-3-1zM15 4a3 3 0 0 1 3 3 3 3 0 0 1 2 5 3 3 0 0 1-2 5 3 3 0 0 1-6 1"/>', 22),
    warn: SVG('<path d="M12 3l10 18H2L12 3zM12 10v5M12 18v.5"/>'), trend: SVG('<path d="M3 7l6 6 4-4 8 8M21 11v6h-6"/>', 16, 2.4),
    star: SVG('<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9L12 3z"/>'), cal: SVG('<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>'),
    users: SVG('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.5-4 3-6 6.5-6s6 2 6.5 6M17 4.5a3.5 3.5 0 0 1 0 7M21.5 20c-.3-2.6-1.6-4.4-3.5-5.2"/>'),
    plus: SVG('<path d="M12 5v14M5 12h14"/>', 18, 2.6), flag: SVG('<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>'), dup: SVG('<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M4 16V6a2 2 0 0 1 2-2h10"/>'),
    info: SVG('<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8v.5"/>', 16), x: SVG('<path d="M6 6l12 12M18 6L6 18"/>', 14, 2.6),
};

// ---------- tiny local store (test copy) ----------
function useStore<T>(key: string, init: T): [T, (v: T) => void] {
    const read = (): T => { try { const r = localStorage.getItem(key); return r ? JSON.parse(r) as T : init; } catch { return init; } };
    const [v, setV] = useState<T>(read);
    useEffect(() => { const h = () => setV(read()); window.addEventListener('att-ins', h); return () => window.removeEventListener('att-ins', h); }, []);
    const set = (nv: T) => { try { localStorage.setItem(key, JSON.stringify(nv)); } catch { /* ignore */ } setV(nv); window.dispatchEvent(new Event('att-ins')); };
    return [v, set];
}
interface Call { id: string; code: string; d: string; by: string; res: 'back' | 'noans' | 'no' }
interface Ev { id: string; name: string; d: string; type: string }
const useCalls = () => useStore<Call[]>('att_ins_calls', []);
const useEvents = () => useStore<Ev[]>('att_ins_events', []);
const useKeep = () => useStore<string[]>('att_ins_keep', []);

// ---------- model ----------
interface Data { dates: string[]; mk: Record<string, Record<string, Mk>> }
function modeWeekday(dates: string[]): number { const wd: Record<number, number> = {}; dates.forEach(d => { const w = new Date(d + 'T12:00:00').getDay(); wd[w] = (wd[w] || 0) + 1; }); return Number(Object.keys(wd).sort((x, y) => wd[Number(y)] - wd[Number(x)])[0]); }
// serviceOnly: days that are not on the usual service weekday are left out of the learning (they show up in Data check instead).
function dataOf(attRows: Row[], serviceOnly = true): Data {
    const mk: Record<string, Record<string, Mk>> = {}; const ds = new Set<string>();
    attRows.forEach(r => { if (r[3] && r[3] !== 'school') return; if (r[2] !== 'p' && r[2] !== 'a') return; ds.add(String(r[0])); (mk[r[1]] = mk[r[1]] || {})[String(r[0])] = r[2] as Mk; });
    let dates = [...ds].filter(Boolean).sort();
    if (serviceOnly && dates.length >= 5) { const m = modeWeekday(dates); dates = dates.filter(d => new Date(d + 'T12:00:00').getDay() === m); }
    return { dates, mk };
}
const hist = (D: Data, code: string, idx: number, n: number): Mk[] => { const out: Mk[] = []; for (let j = idx - 1; j >= 0 && out.length < n; j--) { const m = D.mk[code]?.[D.dates[j]]; if (m) out.push(m); } return out; };
const absRate = (a: Mk[]) => (a.length ? a.filter(x => x === 'a').length / a.length : 0);
const NF = 7;
function feats(D: Data, code: string, idx: number, famRate: number): number[] | null {
    const a = hist(D, code, idx, 8); if (a.length < 2) return null;
    const last3 = a.slice(0, 3), prev3 = a.slice(3, 6);
    return [a[0] === 'a' ? 1 : 0, a[0] === 'a' && a[1] === 'a' ? 1 : 0, absRate(a.slice(0, 4)), absRate(a), prev3.length >= 2 ? absRate(last3) - absRate(prev3) : 0, famRate, 1];
}
const sig = (z: number) => 1 / (1 + Math.exp(-z));
export interface Pred { code: string; p: number; streak: number; drift: boolean; driftTxt: [number, number] | null; recent: Mk[] }
interface Model { weeks: number; state: 'learning' | 'ok'; next: Pred[]; acc: { M: number; app: number; base: number } | null; expected: { n: number; lo: number; hi: number } | null; counts: number[] }
export function runModel(kids: KidLite[], attRows: Row[]): Model {
    const D = dataOf(attRows); const n = D.dates.length; const codes = kids.map(k => k.id).filter(c => D.mk[c]);
    const famOf: Record<string, string> = {}; kids.forEach(k => { famOf[k.id] = k.cls; });
    const famRate = (cls: string, idx: number) => { if (idx < 1) return 0; const d = D.dates[idx - 1]; let a = 0, t = 0; codes.forEach(c => { if (famOf[c] === cls && D.mk[c][d]) { t++; if (D.mk[c][d] === 'a') a++; } }); return t ? a / t : 0; };
    let w = [0.9, 0.9, 1.4, 1.0, 0.8, 0.6, -1.8];
    const evalFrom = Math.max(3, n - 10); let M = 0, appOk = 0, baseOk = 0;
    for (let idx = 3; idx < n; idx++) {
        const samples: { f: number[]; y: number; base: number }[] = [];
        codes.forEach(c => { const m = D.mk[c][D.dates[idx]]; if (!m) return; const f = feats(D, c, idx, famRate(famOf[c], idx)); if (!f) return; samples.push({ f, y: m === 'a' ? 1 : 0, base: f[0] }); });
        if (idx >= evalFrom) samples.forEach(s => { const pa = sig(w.reduce((q, wi, i) => q + wi * s.f[i], 0)) >= 0.5 ? 1 : 0; if (pa === 1 || s.base === 1) { M++; if (pa === s.y) appOk++; if (s.base === s.y) baseOk++; } });
        samples.forEach(s => { const e = sig(w.reduce((q, wi, i) => q + wi * s.f[i], 0)) - s.y; w = w.map((wi, i) => wi - 0.12 * e * s.f[i]); }); // learn after the week is known
    }
    const next: Pred[] = [];
    codes.forEach(c => {
        const f = feats(D, c, n, famRate(famOf[c], n)); if (!f) return;
        const a = hist(D, c, n, 8); let st = 0; while (st < a.length && a[st] === 'a') st++;
        const p = sig(w.reduce((q, wi, i) => q + wi * f[i], 0));
        const l3 = a.slice(0, 3), p3 = a.slice(3, 6); const drift = p3.length >= 3 && f[4] >= 0.4 && absRate(a) >= 0.3;
        next.push({ code: c, p, streak: st, drift, driftTxt: drift ? [p3.filter(x => x === 'p').length, l3.filter(x => x === 'p').length] : null, recent: a.slice(0, 5) });
    });
    const counts = D.dates.slice(-6).map(d => codes.filter(c => D.mk[c][d] === 'p').length);
    let expected: Model['expected'] = null;
    if (n >= 8) { const l4 = counts.slice(-4); const ws = [1, 2, 3, 4]; const mean = l4.reduce((s, v, i) => s + v * ws[i + 4 - l4.length], 0) / ws.slice(4 - l4.length).reduce((s, v) => s + v, 0); const sd = Math.sqrt(l4.reduce((s, v) => s + (v - mean) ** 2, 0) / l4.length); const r = Math.max(2, Math.round(sd)); expected = { n: Math.round(mean), lo: Math.max(0, Math.round(mean) - r), hi: Math.round(mean) + r }; }
    return { weeks: n, state: n >= 8 ? 'ok' : 'learning', next, acc: M >= 5 ? { M, app: appOk, base: baseOk } : null, expected, counts };
}

// ---------- shared bits ----------
const COLS = ['#F28C28', '#5b6ee1', '#2e9d6a', '#d6537a', '#1e3a5f'];
const waLink = (ph: string) => 'https://wa.me/' + ph.replace(/\D/g, '').replace(/^0/, '20');
const phoneOf = (k: KidLite) => k.phone || k.motherPhone || k.kidPhone || '';

function CallSheet({ kid, who, lang, onClose }: { kid: KidLite; who: string; lang: Lang; onClose: () => void }) {
    const [calls, setCalls] = useCalls(); const [sel, setSel] = useState<Call['res'] | ''>('back');
    const today = new Date().toISOString().slice(0, 10);
    const opts: [Call['res'] | 'not', string][] = [['back', L(lang, 'رجع وهييجي', 'Came back, will attend')], ['noans', L(lang, 'ماردش', 'No answer')], ['no', L(lang, 'قال مش هييجي', 'Said he will not come')], ['not', L(lang, 'لسه ماكلمتهوش', 'Have not called yet')]];
    return <div className="k-ov" onClick={onClose}><div className="k-card k-sheet" onClick={e => e.stopPropagation()}>
        <div className="k-h">{L(lang, `اتصلت بولي أمر ${kid.name.ar}؟`, `Did you call ${kid.name.en}'s parent?`)}</div>
        <div className="k-sub">{L(lang, 'اختار النتيجة. ده اللي بيخلي الاقتراحات تتحسن.', 'Pick the result. This is what makes the suggestions better.')}</div>
        {opts.map(([k, tx]) => <button key={k} type="button" className={'k-opt' + (sel === k ? ' on' : '')} onClick={() => setSel(k as any)}><span className="k-dot">{sel === k ? IC.check : null}</span>{tx}</button>)}
        <button type="button" className="k-b o" style={{ justifyContent: 'center', padding: 12 }} onClick={() => { if (sel && sel !== ('not' as any)) setCalls([...calls, { id: String(Date.now()), code: kid.id, d: today, by: who, res: sel as Call['res'] }]); onClose(); }}>{IC.check} {L(lang, 'تمام', 'Save')}</button>
        <Txt className="k-sub"  s={11.5}>{L(lang, 'النتيجة بتتسجل باسمك وبتتحسب في «مين يكلم مين».', 'The result is saved under your name and counts in "who should call whom".')}</Txt>
    </div></div>;
}

// ---------- Stats: follow-up section ----------
export function FollowUpSection(p: Common) {
    const { kids, attRows, lang, clsInfo, num } = p; const [calls] = useCalls(); const [sheetKid, setSheetKid] = useState<KidLite | null>(null);
    const M = runModel(kids, attRows); const D = dataOf(attRows); const kidOf = (c: string) => kids.find(k => k.id === c)!;
    if (!D.dates.length) return <div className="k-card k-learn" data-testid="ins-learn">
        <div className="k-h"><div className="k-ic">{IC.brain}</div><div>{L(lang, 'التطبيق بيتعلم من حضوركم', 'The app learns from your attendance')}</div></div>
        <div className="k-acc"><div className="t"><span>{L(lang, 'لسه بيتعلم · لسه مفيش حضور متسجل', 'Still learning · no attendance recorded yet')}</span><span className="k-chip k-rule">{L(lang, 'قواعد بسيطة فقط', 'Simple rules only')}</span></div><div className="k-bar"><i className="o" style={{ width: '0%' }} /></div></div>
        <div className="k-sub">{L(lang, 'أول ما تسجلوا الحضور بيبدأ يتعلم، وقايمة "محتاج متابعة" بتظهر هنا. التوقعات بتبقى مفيدة بعد 8 لـ 12 جمعة حضور حقيقي.', 'It starts learning as soon as attendance is recorded, and the follow-up list shows up here. Predictions become useful after 8 to 12 Fridays of real attendance.')}</div>
    </div>;
    const pct = (x: number) => num(Math.round(x * 100)) + (lang === 'ar' ? '٪' : '%');
    // who is best at bringing kids back
    const by: Record<string, { n: number; back: number }> = {}; calls.forEach(c => { if (c.res === 'noans') return; const e = (by[c.by] = by[c.by] || { n: 0, back: 0 }); e.n++; if (c.res === 'back') e.back++; });
    const best = Object.keys(by).filter(k => by[k].n >= 2).sort((a, b) => by[b].back / by[b].n - by[a].back / by[a].n)[0];
    const list = M.state === 'ok'
        ? M.next.filter(x => x.p >= 0.25 || x.drift).sort((a, b) => b.p - a.p).slice(0, 5)
        : M.next.filter(x => x.streak >= 2).sort((a, b) => b.streak - a.streak).slice(0, 5);
    const lvl = (x: number) => (x >= 0.6 ? 'hi' : x >= 0.35 ? 'mid' : 'lo');
    const lvlT = { hi: L(lang, 'عالي', 'High'), mid: L(lang, 'متوسط', 'Medium'), lo: L(lang, 'قليل', 'Low') };
    const lastKey = D.dates[D.dates.length - 1];
    const dateTxt = (d: string) => new Date(d + 'T12:00:00').toLocaleDateString(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', { day: 'numeric', month: 'long' });
    const learnCard = M.state === 'ok'
        ? <div className="k-card k-learn" data-testid="ins-learn">
            <div className="k-h"><div className="k-ic">{IC.brain}</div><div>{L(lang, 'التطبيق بيتعلم من حضوركم', 'The app learns from your attendance')}<div className="k-sub">{L(lang, 'بيتعلم لوحده كل جمعة بعد ما تسجل الحضور.', 'It learns by itself every Friday after you record attendance.')}</div></div></div>
            <Txt className="k-sub"  w={800} style={{ color: '#fff' }}>{L(lang, `اتعلم من ${num(M.weeks)} جمعة`, `Learned from ${M.weeks} Fridays`)}{' · '}{L(lang, 'توقعاته مفيدة', 'predictions are useful')}</Txt>
            {M.acc ? <>
                <Txt className="k-sub"  s={13} w={800} style={{ color: '#F28C28' }}>{L(lang, 'دقة التوقع في آخر 10 جمعات', 'Prediction accuracy over the last 10 Fridays')}</Txt>
                <div className="k-acc"><div className="t"><span>{L(lang, 'توقع التطبيق صح', 'App predicted right')}</span><span>{num(M.acc.app)} {L(lang, 'من', 'of')} {num(M.acc.M)}</span></div><div className="k-bar"><i className="o" style={{ width: (M.acc.app / M.acc.M * 100) + '%' }} /></div></div>
                <div className="k-acc"><div className="t"><span>{L(lang, 'تخمين "زي الجمعة اللي فاتت" صح', 'Guess "same as last Friday" was right')}</span><span>{num(M.acc.base)} {L(lang, 'من', 'of')} {num(M.acc.M)}</span></div><div className="k-bar"><i className="w" style={{ width: (M.acc.base / M.acc.M * 100) + '%' }} /></div></div>
                <Txt className="k-sub"  s={11.5}>{L(lang, 'بنحسب بس الأطفال اللي أي طريقة توقعت غيابهم. التوقع بيتحسب قبل الجمعة من البيانات اللي قبلها بس.', 'We count kids that either method expected to be absent. Each prediction uses only data from before that Friday.')}</Txt></>
                : <div className="k-sub">{L(lang, 'الدقة هتظهر بعد شوية توقعات متسجلة.', 'Accuracy shows after a few more predictions.')}</div>}
        </div>
        : <div className="k-card k-learn" data-testid="ins-learn">
            <div className="k-h"><div className="k-ic">{IC.brain}</div><div>{L(lang, 'التطبيق بيتعلم من حضوركم', 'The app learns from your attendance')}</div></div>
            <div className="k-acc"><div className="t"><span>{L(lang, `لسه بيتعلم · الأسبوع ${num(M.weeks)} من حوالي 10`, `Still learning · week ${M.weeks} of about 10`)}</span><span className="k-chip k-rule">{L(lang, 'قواعد بسيطة فقط', 'Simple rules only')}</span></div><div className="k-bar"><i className="o" style={{ width: Math.min(100, M.weeks / 10 * 100) + '%' }} /></div></div>
            <div className="k-sub">{L(lang, 'التوقعات ضعيفة دلوقتي وبتبقى مفيدة بعد 8 لـ 12 جمعة حضور حقيقي. لحد كده بنعرض قواعد بسيطة بس (مثلًا: غاب مرتين ورا بعض).', 'Predictions are weak for now. They become useful after 8 to 12 Fridays of real attendance. Until then we only show simple rules (for example: missed 2 in a row).')}</div>
            <Txt className="k-sub"  s={11.5}>{L(lang, `الدقة هتظهر بعد 6 جمعات على الأقل (عندنا ${num(M.weeks)}).`, `Accuracy shows here after at least 6 Fridays (we have ${M.weeks}).`)}</Txt>
        </div>;
    const kidCard = (x: Pred, i: number) => {
        const k = kidOf(x.code); if (!k) return null; const c = clsInfo(k.cls); const ph = phoneOf(k); const called = calls.filter(cc => cc.code === k.id && cc.d >= lastKey).length > 0;
        const reason = M.state === 'ok'
            ? (x.driftTxt ? L(lang, `حضوره نزل من ${num(x.driftTxt[0])}/3 إلى ${num(x.driftTxt[1])}/3 في 6 أسابيع`, `Attendance fell from ${x.driftTxt[0]}/3 to ${x.driftTxt[1]}/3 in 6 weeks`) : x.streak >= 1 ? L(lang, `غاب آخر ${num(x.streak)} جمعة · حضر ${num(x.recent.filter(m => m === 'p').length)} من آخر ${num(x.recent.length)}`, `Missed last ${x.streak} Friday${x.streak > 1 ? 's' : ''} · came ${x.recent.filter(m => m === 'p').length} of last ${x.recent.length}`) : L(lang, `حضر ${num(x.recent.filter(m => m === 'p').length)} من آخر ${num(x.recent.length)}`, `Came ${x.recent.filter(m => m === 'p').length} of last ${x.recent.length}`))
            : L(lang, `غاب آخر ${num(x.streak)} جمعات ورا بعض`, `Missed the last ${x.streak} Fridays in a row`);
        return <div className="k-kid" key={k.id} data-testid="ins-kid">
            <div className="k-row"><div className="k-av" style={{ background: COLS[(i + 3) % 5] }}>{k.name[lang][0]}</div>
                <div><div className="k-nm">{k.name[lang]}</div><div className="k-fm">{c.name[lang]}</div>
                    {x.drift && M.state === 'ok' && <span className="k-chip k-mid" style={{ marginTop: 3 }}>{IC.trend} {L(lang, 'بيبعد تدريجيًا', 'Drifting away')}</span>}</div>
                {M.state === 'ok' ? <div className="k-pct"><b dir="ltr">{pct(x.p)}</b><small>{L(lang, 'احتمال الغياب', 'chance of absence')}</small><span className={'k-chip k-' + lvl(x.p)}>{lvlT[lvl(x.p)]}</span></div> : <div className="k-pct"><span className="k-chip k-rule">{L(lang, 'قاعدة', 'Rule')}</span></div>}
            </div>
            <div className="k-why">{IC.info}<span>{reason}</span></div>
            {best && M.state === 'ok' && <div className="k-sug">{L(lang, `اقتراح: خلّي ${best} يكلمه`, `Suggestion: ask ${best} to call`)} <small>{L(lang, `(رجّع ${num(by[best].back)} من ${num(by[best].n)} قبل كده)`, `(brought back ${by[best].back} of ${by[best].n} before)`)}</small></div>}
            <div className="k-btns">
                {ph ? <a className="k-b n" href={'tel:' + ph}>{IC.phone} {L(lang, 'اتصال', 'Call')}</a> : <span className="k-b" style={{ opacity: .5 }}>{IC.phone} {L(lang, 'اتصال', 'Call')}</span>}
                {ph ? <a className="k-b" href={waLink(ph)} target="_blank" rel="noreferrer">{IC.wa} {L(lang, 'واتساب', 'WhatsApp')}</a> : <span className="k-b" style={{ opacity: .5 }}>{IC.wa} {L(lang, 'واتساب', 'WhatsApp')}</span>}
                <button type="button" className={called ? 'k-b k-ok' : 'k-b o'} onClick={() => setSheetKid(k)}>{IC.check} {called ? L(lang, 'اتسجل الاتصال', 'Call saved') : L(lang, 'كلمته', 'I called')}</button>
            </div></div>;
    };
    const fu = <div className="k-card" data-testid="ins-follow"><div className="k-h"><div className="k-ic">{IC.flag}</div><div>{L(lang, 'يحتاج افتقاد الجمعة دي', 'Needs a follow-up this Friday')}<div className="k-sub">{M.state === 'ok' ? L(lang, 'مرتبين من الأكتر احتمال للغياب للأقل. كلمهم قبل الجمعة.', 'Sorted from most to least likely to be absent. Reach out before Friday.') : L(lang, 'أطفال غابوا مرتين ورا بعض أو أكتر.', 'Kids who missed 2 Fridays in a row or more.')}</div></div></div>
        {list.length ? list.map(kidCard) : <Empty compact ic={TI.follow} text={L(lang, 'مفيش حد محتاج افتقاد دلوقتي', 'Nobody needs a follow-up right now')} />}</div>;
    const ex = M.state === 'ok' && M.expected
        ? <div className="k-card"><div className="k-h"><div className="k-ic">{IC.users}</div>{L(lang, 'المتوقع الجمعة الجاية', 'Expected next Friday')}</div>
            <div className="k-big">{L(lang, `${num(M.expected.n)} طفل`, `${M.expected.n} kids`)}</div>
            <Txt className="k-sub"  w={800} style={{ color: 'var(--title)' }}>{L(lang, `غالبًا بين ${num(M.expected.lo)} و${num(M.expected.hi)}`, `Most likely between ${M.expected.lo} and ${M.expected.hi}`)}</Txt>
            <div className="k-chart">{M.counts.map((v, i) => <div key={i}><span>{num(v)}</span><i style={{ height: Math.max(6, v / Math.max(1, ...M.counts, M.expected!.hi) * 72) + '%' }} /><small>{num(i + 1)}</small></div>)}<div><span style={{ color: '#c4660b' }}>{num(M.expected.n)}</span><i className="p" style={{ height: M.expected.n / Math.max(1, ...M.counts, M.expected.hi) * 72 + '%' }} /><small>{L(lang, 'الجاية', 'Next')}</small></div></div>
            <Txt className="k-sub"  w={800}>{L(lang, 'آخر 6 جمعات', 'Last 6 Fridays')}</Txt>
            <Txt className="k-sub"  s={11.5}>{L(lang, 'محسوب من متوسط آخر الجمعات واتجاه الحضور.', 'Based on the average of recent Fridays and the attendance trend.')}</Txt></div>
        : <div className="k-card"><div className="k-h"><div className="k-ic">{IC.users}</div>{L(lang, 'المتوقع الجمعة الجاية', 'Expected next Friday')}</div>
            <Empty compact ic={I.chart} text={L(lang, 'مفيش توقع لسه', 'No forecast yet')} />
            <div className="k-sub">{L(lang, `محتاجين 8 جمعات حضور على الأقل. عندنا ${num(M.weeks)}. آخر جمعة: ${num(M.counts[M.counts.length - 1] || 0)} طفل.`, `We need at least 8 Fridays of attendance. We have ${M.weeks}. Last Friday: ${M.counts[M.counts.length - 1] || 0} kids.`)}</div>
            <div className="k-bar"><i className="o" style={{ width: Math.min(100, M.weeks / 8 * 100) + '%' }} /></div></div>;
    // honor: steadiest attendance over the last 12 Fridays
    const hon = (() => { const ds = D.dates.slice(-12); if (ds.length < 4) return null; const rows = kids.map(k => ({ k, a: ds.filter(d => D.mk[k.id]?.[d] === 'p').length })).filter(x => x.a > 0).sort((a, b) => b.a - a.a).slice(0, 3); if (!rows.length) return null;
        return <div className="k-card"><div className="k-h"><div className="k-ic">{IC.star}</div><div>{L(lang, 'مستحقين التكريم', 'Kids to honor')}<div className="k-sub">{L(lang, `حسب الانتظام في آخر ${num(ds.length)} جمعة`, `By steady attendance over the last ${ds.length} Fridays`)}</div></div></div>
            {rows.map((x, i) => <div className="k-row" key={x.k.id}><div className="k-av" style={{ background: COLS[(i + 3) % 5] }}>{x.k.name[lang][0]}</div><div><div className="k-nm">{x.k.name[lang]}</div><div className="k-fm">{clsInfo(x.k.cls).name[lang]} · {L(lang, `حضر ${num(x.a)} من ${num(ds.length)}`, `Came ${x.a} of ${ds.length}`)}</div></div><span className="k-chip k-ok" style={{ marginInlineStart: 'auto' }}>{IC.star}</span></div>)}</div>; })();
    return <div className="k-wrap" data-testid="insights"><div className="k-col">{learnCard}{fu}</div><div className="k-col">{ex}{hon}</div>{sheetKid && <CallSheet kid={sheetKid} who={p.who} lang={lang} onClose={() => setSheetKid(null)} />}<span style={{ display: 'none' }}>{dateTxt(lastKey)}</span></div>;
}

// ---------- Admin: data check + events ----------
interface Flag { id: string; kind: 'dup' | 'all' | 'nosvc' | 'drop'; title: string; text: string; date?: string }
export function DataCheckPanel(p: Common & { onOpenKids: () => void; onOpenDay: (d: string) => void; part?: 'checks' | 'events'; renderDate?: (v: string, on: (x: string) => void) => React.ReactNode }) {
    const { kids, attRows, lang, clsInfo, num } = p; const [keep, setKeep] = useKeep(); const [events, setEvents] = useEvents();
    const D = dataOf(attRows, false); const flags: Flag[] = []; const dtx = (d: string) => new Date(d + 'T12:00:00').toLocaleDateString(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
    // duplicates: same normalized name, or same parent phone WITH the same first name
    // (his rule 2026-12-02: brothers share the guardian phone — phone alone is not a duplicate).
    const norm = (s: string) => s.replace(/[\u064B-\u065F]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[^\p{L}\p{N}]/gu, '').toLowerCase();
    const seen: Record<string, KidLite> = {};
    kids.forEach(k => { const keys = [norm(k.name.ar), norm(k.name.en)].filter(x => x.length > 3).map(x => 'n' + x); const ph = phoneOf(k).replace(/\D/g, '').slice(-9); const firsts = [norm(String(k.name.ar || '').trim().split(/\s+/)[0] || ''), norm(String(k.name.en || '').trim().split(/\s+/)[0] || '')].filter(x => x.length > 1); if (ph.length === 9) firsts.forEach(f0 => keys.push('p' + ph + ':' + f0)); keys.forEach(key => { const o = seen[key]; if (o && o.id !== k.id && !flags.some(f => f.id === 'dup:' + [o.id, k.id].sort().join('+'))) flags.push({ id: 'dup:' + [o.id, k.id].sort().join('+'), kind: 'dup', title: L(lang, 'طفل ممكن يكون مكرر', 'Possible duplicate kid'), text: L(lang, `«${o.name.ar}» و«${k.name.ar}» ${key[0] === 'p' ? 'نفس رقم ولي الأمر ونفس الاسم الأول' : 'نفس الاسم'}`, `"${o.name.en}" and "${k.name.en}" share the same ${key[0] === 'p' ? 'parent phone and first name' : 'name'}`) }); seen[key] = seen[key] || k; }); });
    const total = (d: string) => Object.keys(D.mk).filter(c => D.mk[c][d]).length; const pres = (d: string) => Object.keys(D.mk).filter(c => D.mk[c][d] === 'p').length;
    const modeWd = modeWeekday(D.dates);
    D.dates.forEach(d => {
        if (total(d) >= 6 && pres(d) === total(d) && D.dates.length >= 4) flags.push({ id: 'all:' + d, kind: 'all', date: d, title: L(lang, 'الكل حاضر بالغلط؟', 'Everyone marked present by mistake?'), text: L(lang, `${dtx(d)}: ${num(pres(d))} من ${num(total(d))} حاضرين (غالبًا اتداس «حضّر الكل»)`, `${dtx(d)}: ${pres(d)} of ${total(d)} present (probably "Mark all present" was tapped)`) });
        if (D.dates.length >= 4 && new Date(d + 'T12:00:00').getDay() !== modeWd) flags.push({ id: 'nosvc:' + d, kind: 'nosvc', date: d, title: L(lang, 'حضور في يوم مفيهوش خدمة', 'Attendance on a day with no service'), text: L(lang, `${dtx(d)}: ${num(total(d))} أطفال اتسجلوا ومفيش خدمة في اليوم ده`, `${dtx(d)}: ${total(d)} kids recorded but there is usually no service on that day`) });
    });
    // sudden drop: a family's latest day vs its previous 4 days
    if (D.dates.length >= 5) { const last = D.dates[D.dates.length - 1]; const fams = [...new Set(kids.map(k => k.cls))];
        fams.forEach(f => { const ids = kids.filter(k => k.cls === f).map(k => k.id); const cnt = (d: string) => ids.filter(c => D.mk[c]?.[d] === 'p').length; const prev = D.dates.slice(-5, -1).map(cnt); const avg = prev.reduce((s, v) => s + v, 0) / prev.length; if (avg >= 4 && cnt(last) < avg * 0.5) flags.push({ id: 'drop:' + f + ':' + last, kind: 'drop', date: last, title: L(lang, 'نزول مفاجئ', 'Sudden drop'), text: L(lang, `${clsInfo(f).name.ar}: ${num(cnt(last))} من ${num(ids.length)} حضروا، وعادةً ${num(Math.round(avg))}`, `${clsInfo(f).name.en}: ${cnt(last)} of ${ids.length} came, usually ${Math.round(avg)}`) }); }); }
    const open = flags.filter(f => !keep.includes(f.id)).slice(0, 12);
    const IK = { dup: IC.dup, all: IC.flag, nosvc: IC.cal, drop: IC.trend };
    const checks = <div className="k-card" data-testid="ins-checks"><div className="k-h"><div className="k-ic">{IC.warn}</div><div>{L(lang, 'مراجعة البيانات', 'Data check')}<div className="k-sub">{L(lang, 'التطبيق بيلاقي تسجيلات غريبة. راجعها قبل ما تتحسب في الإحصائيات. مفيش حاجة بتتغير أو بتتمسح لوحدها.', 'The app spots odd records. Review them before they count in the stats. Nothing is changed or deleted automatically.')}</div></div></div>
        {open.length ? open.map(f => <div className="k-item" key={f.id}><div className="k-ic">{IK[f.kind]}</div><div><b>{f.title}</b><p>{f.text}</p><div className="k-btns">
            <button type="button" className="k-b n" onClick={() => (f.kind === 'dup' ? p.onOpenKids() : p.onOpenDay(f.date!))}>{f.kind === 'dup' ? L(lang, 'راجع الاسمين', 'Review both') : L(lang, 'افتح', 'Open')}</button>
            <button type="button" className="k-b" onClick={() => setKeep([...keep, f.id])}>{L(lang, 'سيبه زي ما هو', 'Keep as is')}</button></div></div></div>)
            : <Empty compact ic={I.check} text={L(lang, 'مفيش حاجة غريبة لقيناها', 'Nothing odd found')} />}</div>;
    // events
    const [nm, setNm] = useState(''); const [dt, setDt] = useState(new Date().toISOString().slice(0, 10)); const [ty, setTy] = useState('trip');
    const types: [string, string, string][] = [['trip', 'رحلة', 'Trip'], ['contest', 'مسابقة', 'Contest'], ['holiday', 'إجازة', 'Holiday'], ['other', 'أخرى', 'Other']];
    const effect = (e: Ev): number | null => { const i = D.dates.indexOf(e.d); if (i < 4) return null; const base = D.dates.slice(i - 4, i).map(pres).reduce((s, v) => s + v, 0) / 4; return Math.round(pres(e.d) - base); };
    const evs = <div className="k-card" data-testid="ins-events"><div className="k-h"><div className="k-ic">{IC.cal}</div><div>{L(lang, 'الفعاليات', 'Events')}<div className="k-sub">{L(lang, 'سجّل رحلة أو مسابقة أو إجازة، والتطبيق يحسب تأثيرها على الحضور.', 'Record a trip, contest or holiday. The app works out how it changes attendance.')}</div></div></div>
        <div><div className="k-lab">{L(lang, 'اسم الفعالية', 'Event name')}</div><input className="k-in" style={{ width: '100%', boxSizing: 'border-box' }} value={nm} onChange={e => setNm(e.target.value)} placeholder={L(lang, 'مثلًا: رحلة الدير', 'For example: Monastery trip')} /></div>
        <div><div className="k-lab">{L(lang, 'التاريخ', 'Date')}</div>{p.renderDate ? p.renderDate(dt, setDt) : <input type="date" className="k-in" style={{ width: '100%', boxSizing: 'border-box' }} value={dt} onChange={e => setDt(e.target.value)} />}</div>
        <div><div className="k-lab">{L(lang, 'النوع', 'Type')}</div><div className="k-seg">{types.map(([id, a, e2]) => <button type="button" key={id} className={ty === id ? 'on' : ''} onClick={() => setTy(id)}>{L(lang, a, e2)}</button>)}</div></div>
        <button type="button" className="k-b o" style={{ justifyContent: 'center', padding: 12, opacity: nm.trim() && dt ? 1 : .55 }} disabled={!nm.trim() || !dt} onClick={() => { setEvents([...events, { id: String(Date.now()), name: nm.trim(), d: dt, type: ty }]); setNm(''); }}>{IC.plus} {L(lang, 'حفظ الفعالية', 'Save event')}</button>
        {events.slice().sort((a, b) => (a.d < b.d ? 1 : -1)).map(e => { const ef = effect(e); const tn = types.find(x => x[0] === e.type)!; return <div className="k-item" key={e.id}><div className="k-ic">{IC.cal}</div><div style={{ flex: 1 }}><b>{e.name} · {new Date(e.d + 'T12:00:00').toLocaleDateString(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', { day: 'numeric', month: 'long' })}</b><p style={{ marginBottom: 0 }}>{L(lang, tn[1], tn[2])} · {ef === null ? L(lang, 'لسه بنحسب التأثير', 'Still working out the effect') : ef === 0 ? L(lang, 'مفيش تغيير واضح في الحضور', 'No clear change in attendance') : ef > 0 ? L(lang, `زوّدت الحضور حوالي ${num(ef)} أطفال`, `Raised attendance by about ${ef} kids`) : L(lang, `قلّلت الحضور حوالي ${num(-ef)} أطفال`, `Lowered attendance by about ${-ef} kids`)}</p></div><button type="button" className="k-x" aria-label="delete" onClick={() => setEvents(events.filter(x => x.id !== e.id))}>{IC.x}</button></div>; })}</div>;
    if (p.part === 'checks') return <div className="k-wrap"><div className="k-col">{checks}</div></div>;
    if (p.part === 'events') return <div className="k-wrap"><div className="k-col">{evs}</div></div>;
    return <div className="k-wrap"><div className="k-col">{checks}</div><div className="k-col">{evs}</div></div>;
}
