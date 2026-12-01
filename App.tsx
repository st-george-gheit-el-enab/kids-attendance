import { PermView } from './PermView';
import { Contests2 } from './Contests2';
import { useSched, FamTimes, validateItems, SchedPanel, TodayBanner, NotRecStats } from './Schedule';
import { FilesStaff, FilesParent, FilesAdmin, DayCompose, DayFilter } from './Files';
import { CHURCH_IMG } from './churchImg';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { useLocalState } from './localState';
import { FollowUpSection, DataCheckPanel } from './Insights';
import { EventsPage, ParentEvents } from './Events';
import { matchKids, type KidLike, type Match } from './kidMatch';
import { saveVerifier, checkVerifier, touchVerifier, QUEUEABLE, enqueue, removeOps, readQueue, addConflict, readConflicts, writeConflicts, newOpId } from './offline';
import { fmtDmy, dobToIso, ageOn, ageLabel, cairoTodayIso, assignProblem, famComplete, genderKey , nameProblem, cleanName, validArName, validEnName } from './people';

// Standalone shims for the hosted kit's wrappers.
const FileCard: React.FC<{ dir?: string; lang?: string; children?: React.ReactNode }> = ({ dir, lang, children }) => <div dir={dir} lang={lang} className="att-filecard">{children}</div>;

// Month-grid calendar where only days with recorded attendance can be picked.
const DayCalendar: React.FC<{ dates: string[]; selected: string; onPick: (d: string) => void; lang: Lang }> = ({ dates, selected, onPick, lang }) => {
    const avail = useMemo(() => new Set(dates), [dates]);
    const todayS = todayLocalIso();
    const init = selected || (dates.length ? dates[dates.length - 1] : todayS);
    const [ym, setYm] = useState(() => { const p = init.split('-'); return { y: +p[0], m: +p[1] }; });
    const first = new Date(ym.y, ym.m - 1, 1);
    const daysIn = new Date(ym.y, ym.m, 0).getDate();
    const startCol = (first.getDay() + 1) % 7; // Saturday-first week
    const cells: (string | null)[] = [];
    for (let i = 0; i < startCol; i++) cells.push(null);
    for (let d = 1; d <= daysIn; d++) cells.push(`${ym.y}-${String(ym.m).padStart(2, '0')}-${String(d).padStart(2, '0')}`);
    const wk = lang === 'ar' ? ['س', 'ح', 'ن', 'ث', 'ر', 'خ', 'ج'] : ['Sa', 'Su', 'Mo', 'Tu', 'We', 'Th', 'Fr'];
    const curMonth = todayS.slice(0, 7);
    const thisYm = `${ym.y}-${String(ym.m).padStart(2, '0')}`;
    const [yearPick, setYearPick] = useState(false);
    const curY = +todayS.slice(0, 4);
    // r75: only months/years that have data can be reached; days without data are not drawn at all.
    const months = useMemo(() => [...new Set(dates.filter(d => d <= todayS).map(d => d.slice(0, 7)))].sort(), [dates, todayS]);
    const years: number[] = [...new Set(months.map(m => +m.slice(0, 4)))].sort((a, b) => b - a);
    const prevM = [...months].reverse().find(m => m < thisYm); const nextM = months.find(m => m > thisYm);
    const goM = (m?: string) => { if (m) setYm({ y: +m.slice(0, 4), m: +m.slice(5, 7) }); };
    const monthName = first.toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-GB', { month: 'long', year: 'numeric' });
    return <div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
            <button type="button" className="att-iconbtn" aria-label="prev month" onClick={() => goM(prevM)} disabled={!prevM} style={lang === 'ar' ? { transform: 'scaleX(-1)', opacity: prevM ? 1 : 0.4 } : { opacity: prevM ? 1 : 0.4 }}>&#8249;</button>
            <button type="button" onClick={() => setYearPick(o => !o)} style={{ flex: 1, textAlign: 'center', fontSize: 13, fontWeight: 800, color: 'var(--title)', background: 'none', border: 'none', fontFamily: 'inherit', cursor: 'pointer', padding: '6px 0' }}>{monthName} ▾</button>
            <button type="button" className="att-iconbtn" aria-label="next month" onClick={() => goM(nextM)} disabled={!nextM} style={lang === 'ar' ? { transform: 'scaleX(-1)', opacity: nextM ? 1 : 0.4 } : { opacity: nextM ? 1 : 0.4 }}>&#8250;</button>
        </div>
        {yearPick && <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, maxHeight: 132, overflowY: 'auto', marginBottom: 6 }}>
            {years.map(y => <button key={y} type="button" className={y === ym.y ? 'att-chip on' : 'att-chip'} onClick={() => { const ms = months.filter(m => +m.slice(0, 4) === y); const same = ms.find(m => +m.slice(5, 7) === ym.m); goM(same || ms[ms.length - 1]); setYearPick(false); }}>{num(y, lang)}</button>)}
        </div>}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 3 }}>
            {wk.map((w, i) => <div key={'w' + i} style={{ textAlign: 'center', fontSize: 10, fontWeight: 800, color: 'var(--muted)', padding: '2px 0' }}>{w}</div>)}
            {cells.map((d, i) => {
                if (!d || !(avail.has(d) && d <= todayS)) return <div key={'x' + i} />;
                const ok = true;
                const sel = d === selected;
                return <button key={d} type="button" disabled={!ok} onClick={() => ok && onPick(d)} style={{
                    minHeight: 34, borderRadius: 9, fontSize: 12, fontWeight: 700, fontFamily: 'inherit',
                    border: sel ? '2px solid var(--orange)' : ok ? '1px solid var(--green)' : '1px solid var(--line)',
                    background: sel ? 'var(--orange)' : ok ? 'var(--cream)' : '#fff',
                    color: sel ? '#fff' : ok ? 'var(--title)' : 'var(--muted)',
                    opacity: ok ? 1 : 0.35, cursor: ok ? 'pointer' : 'default',
                }}>{num(+d.slice(8), lang)}</button>;
            })}
        </div>
    </div>;
};

type Lang = 'ar' | 'en';
type Role = 'servant' | 'admin' | 'parent';
type Mark = 'p' | 'a' | null;

const AR_D = '٠١٢٣٤٥٦٧٨٩';
// A bare zero is always written 0: the Arabic-Indic zero looks like a tiny dot at large sizes. Missing or NaN values show 0, never "undefined".
const num = (n: number | string, lang: Lang) => {
    if (n === undefined || n === null || (typeof n === 'number' && !isFinite(n)) || String(n) === 'undefined' || String(n) === 'NaN') return '0';
    if (String(n) === '0') return '0';
    return lang === 'ar' ? String(n).replace(/[0-9]/g, d => AR_D[+d]) : String(n);
};

// ===== Live Google Sheet backend (Apps Script web app). Empty URL = demo mode. =====
// Seconds per question for every competition that has the timer switched on.
const QUIZ_SECS = 20;
const API_URL = 'https://script.google.com/macros/s/AKfycbxPScek2Y-m_NC8_IWnJ1sin39LsHpOzq12v3LDXteakq9KxYDb-5T0h1p6T8AbtU7XWA/exec';
const loginPreview = (en: string): string => String(en || '').toLowerCase().replace(/[^a-z0-9 ]+/g, '').replace(/\s+/g, ' ').trim();
interface Session { token: string; username: string; name: string; nameEn?: string; role: Role; cls: string | null; perms: Record<string, boolean>; mustChange: boolean; leader?: boolean; leaderStage?: string; leaderSex?: string }
// iPhone Safari/Chrome (WebKit) blocks the cross-origin redirect /exec performs,
// so on any fetch failure we fall back to a JSONP <script> call (no CORS, redirects allowed).
type AskKind = 'add' | 'save' | 'del';
type AskState = { kind: AskKind; fn: () => unknown; msg: string };
// The live server has no round actions yet (restart / past rounds); keep the buttons hidden so nobody hits a connection error.
const ROUNDS_SERVER = false;
let askSet: ((a: AskState | null) => void) | null = null;
// msg === null means "nothing valid to confirm" (e.g. empty name): do nothing.
function askConfirm(kind: AskKind, fn: () => unknown, msg: string | null) { if (msg === null) return; if (askSet) askSet({ kind, fn, msg }); else fn(); }
function ConfirmHost({ lang }: { lang: Lang }) {
    const [a, setA] = React.useState<AskState | null>(null);
    const [run, setRun] = React.useState(false);
    const runRef = React.useRef(false);
    React.useEffect(() => { askSet = setA; return () => { askSet = null; }; }, []);
    if (!a) return null;
    const close = () => { if (!runRef.current) setA(null); };
    return <Sheet onClose={close}>
        <div className="att-banner" style={{ color: 'var(--title)' }}>{I.warn}<div style={{ flex: 1 }}>{a.msg}</div></div>
        <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="att-btn att-btn-orange" style={{ flex: 1, minWidth: 0 }} disabled={run} onClick={async () => { if (runRef.current) return; runRef.current = true; setRun(true); try { await a.fn(); } finally { runRef.current = false; setRun(false); setA(null); } }}>{run ? <span className="att-spinner" /> : I.check}{run ? t('sending', lang) : t(a.kind === 'add' ? 'yesAdd' : a.kind === 'del' ? 'yesDel' : 'yesSave', lang)}</button>
            <button type="button" className="att-btn att-btn-navy" style={{ flex: '0 0 auto', width: 'auto', whiteSpace: 'nowrap', padding: '10px 18px' }} disabled={run} onClick={close}>{t('cancel', lang)}</button>
        </div>
    </Sheet>;
}
// Reads are never de-duplicated; every other action is a write. An identical
// write still in flight (double tap) reuses the first call instead of being sent twice.
const DL_CACHE: Record<string, any> = {};
const READ_ACTIONS = new Set(['bootstrap', 'dayLog', 'kidDay', 'exportReport', 'login', 'retentionPreview', 'session', 'fileList', 'fileGet', 'fileDays', 'fileRetGet']);
const inflightWrites = new Map<string, Promise<any>>();
let netPending = 0;
let netWrites = 0;
const netSubs = new Set<(n: number, w: number) => void>();
function netBump(d: number, write: boolean) { netPending += d; if (write) netWrites += d; netSubs.forEach(f => f(netPending, netWrites)); }
async function apiCall(action: string, payload: Record<string, unknown> = {}): Promise<any> {
    // _bg marks background refreshes: no loading overlay for those.
    const { _bg, ...clean } = payload as Record<string, unknown> & { _bg?: boolean };
    const isWrite = !READ_ACTIONS.has(action);
    const run = async () => {
        // Reads are safe to repeat: retry twice with a short pause before giving up (Apps Script drops a call now and then).
        const call = async () => {
            if (isWrite || action === 'login') return apiCallRaw(action, clean);
            let last: any;
            for (let i = 0; i < 3; i++) {
                try { return await apiCallRaw(action, clean); } catch (e) { last = e; if (i < 2) await new Promise(r => setTimeout(r, i === 0 ? 1200 : 2500)); }
            }
            throw last;
        };
        if (_bg) return call();
        netBump(1, isWrite);
        try { return await call(); } finally { netBump(-1, isWrite); }
    };
    if (READ_ACTIONS.has(action)) return run();
    const key = action + '|' + JSON.stringify(clean);
    const hit = inflightWrites.get(key);
    if (hit) return hit;
    const pr = run().finally(() => { inflightWrites.delete(key); });
    inflightWrites.set(key, pr);
    return pr;
}
function UpdateBanner({ lang }: { lang: Lang }) {
    // A new version took over. Wait until nothing is being saved and nobody is typing in a field,
    // then cover the app with the update screen, count down and reload by itself.
    const [ready, setReady] = React.useState(false);
    const [go, setGo] = React.useState(false);
    const [el, setEl] = React.useState(0);
    React.useEffect(() => { const f = () => setReady(true); window.addEventListener('att-sw-update', f); return () => window.removeEventListener('att-sw-update', f); }, []);
    React.useEffect(() => {
        if (!ready || go) return;
        const t = setInterval(() => {
            const a: any = document.activeElement;
            const typing = !!a && (a.tagName === 'TEXTAREA' || a.tagName === 'SELECT' || (a.tagName === 'INPUT' && !/^(checkbox|radio|button|submit|range|file)$/.test(a.type || 'text')));
            if (netPending <= 0 && !typing) setGo(true);
        }, 400);
        return () => clearInterval(t);
    }, [ready, go]);
    React.useEffect(() => {
        if (!go) return;
        const st = Date.now();
        const t = setInterval(() => { const e = Date.now() - st; setEl(e); if (e >= 3300) { clearInterval(t); try { location.reload(); } catch { /* ignore */ } } }, 100);
        return () => clearInterval(t);
    }, [go]);
    if (!go) return null;
    const ar = lang === 'ar';
    const left = Math.max(1, 3 - Math.floor(el / 1000));
    const digit = (n: number) => ar ? String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[Number(d)]) : String(n);
    const phase = el < 1000 ? 1 : el < 2200 ? 2 : 3;
    const steps = ar ? ['تحميل النسخة الجديدة', 'تجهيز التطبيق', 'فتح تاني لوحده'] : ['Downloading the new version', 'Getting the app ready', 'Reopening by itself'];
    return <div className={'upd-screen' + (el >= 2900 ? ' out' : '')} role="alert" aria-busy="true" dir={ar ? 'rtl' : 'ltr'}>
        <div className="upd-head"><img src={CHURCH_IMG} alt="" className="upd-logo" /><div className="upd-name">{ar ? 'مارجرجس غيط العنب' : 'St George Gheit El Enab'}</div></div>
        <div className="upd-card">
            <div className="upd-row"><div className="upd-title">{ar ? 'تحديث جديد' : 'New update'}</div><div className="upd-count" key={left}>{digit(left)}</div></div>
            {steps.map((t, i) => { const done = phase > i + 1 - 0 && i + 1 < phase; const on = i + 1 === phase; return <div key={i} className={'upd-step' + (done ? ' done' : on ? ' on' : '')}><span className="upd-dot">{done ? '✓' : on ? '●' : ''}</span><span>{t}</span></div>; })}
            <div className="upd-bar"><i /></div>
        </div>
    </div>;
}
// Full-screen blocking overlay: covers the whole app (and any open sheet) and
// swallows all taps until every in-flight operation finishes. Writes get the
// saving wording, reads get the loading wording.
function NetBar() {
    const [st, setSt] = React.useState({ n: netPending, w: netWrites });
    React.useEffect(() => { const f = (n: number, w: number) => setSt({ n, w }); netSubs.add(f); return () => { netSubs.delete(f); }; }, []);
    if (st.n <= 0) return null;
    const en = (() => { try { return String(localStorage.getItem('att.lang.v1') || '').indexOf('en') > -1; } catch { return false; } })();
    const msg = st.w > 0
        ? (en ? 'Saving changes' : 'جاري حفظ التغييرات')
        : (en ? 'Loading data' : 'جاري تحميل البيانات');
    const tabsEl = document.querySelector('.att-tabs') as HTMLElement | null;
    if (st.w <= 0 && tabsEl) {
        const all = Array.from(tabsEl.querySelectorAll('.att-tab'));
        const ix = Math.max(0, all.findIndex(e => e.classList.contains('active')));
        const top = Math.round(tabsEl.getBoundingClientRect().bottom + 6);
        const kind = ['list', 'cards', 'cards', 'tiles', 'rows'][ix] || 'rows';
        const bar = (w: string, h = 13) => <div className="sk-l sh" style={{ width: w, height: h }} />;
        return <div className="att-block att-skelpage" role="status" aria-busy="true" style={{ top: Math.max(0, top) }}><div className="sk-wrap">
            <div className="sk-top"><span className="sk-ic"><i /></span><span className="sk-txt">{en ? 'Loading' : 'بيحمّل'}</span><span className="att-dots" aria-hidden="true"><i /><i /><i /></span></div>
            {kind === 'tiles' && <div className="sk-tiles">{[0, 1, 2, 3].map(i => <div key={i} className="sk-card sk-tile" style={{ animationDelay: (i * 0.08) + 's' }}>{bar('45%')}{bar('70%', 22)}</div>)}</div>}
            {kind === 'list' && <><div className="sk-chips">{[0, 1, 2, 3].map(i => <div key={i} className="sk-chip sh" />)}</div>{[0, 1, 2, 3, 4].map(i => <div key={i} className="sk-card sk-row" style={{ animationDelay: (i * 0.08) + 's' }}><div className="sk-av sh" /><div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>{bar((72 - i * 6) + '%')}{bar('38%', 9)}</div><div className="sk-pill sh" /></div>)}</>}
            {(kind === 'cards' || kind === 'rows') && [0, 1, 2, 3].map(i => <div key={i} className={'sk-card ' + (kind === 'rows' ? 'sk-row' : 'sk-big')} style={{ animationDelay: (i * 0.08) + 's' }}>{kind === 'rows' ? <><div className="sk-av sh" /><div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>{bar((70 - i * 6) + '%')}{bar('40%', 9)}</div><div className="sk-pill sh" /></> : <>{bar('50%', 15)}{bar('90%', 10)}{bar('65%', 10)}</>}</div>)}
        </div></div>;
    }
    return <div className="att-block" role="alert" aria-busy="true"><div className="att-block-card"><div className="att-ld-row"><span>{msg}</span><span className="att-dots" aria-hidden="true"><i /><i /><i /></span></div></div></div>;
}
async function apiCallRaw(action: string, payload: Record<string, unknown> = {}): Promise<any> {
    const diag: string[] = [];
    try {
        const res = await fetch(API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action, ...payload }) });
        if (!res.ok) throw new Error('http_' + res.status);
        return await res.json();
    } catch (e: any) {
        diag.push('fetch: ' + ((e && e.message) || 'failed'));
    }
    try {
        return await jsonpCall(action, payload);
    } catch (e: any) {
        diag.push('jsonp: ' + ((e && e.message) || 'failed'));
    }
    throw new Error(diag.join(' \u00b7 '));
}
function jsonpCall(action: string, payload: Record<string, unknown>): Promise<any> {
    return new Promise((resolve, reject) => {
        const cb = '__attJsonp' + Math.random().toString(36).slice(2);
        const s = document.createElement('script');
        let settled = false;
        const finish = (fn: () => void) => { if (settled) return; settled = true; try { delete (window as any)[cb]; } catch { (window as any)[cb] = undefined; } s.remove(); fn(); };
        (window as any)[cb] = (data: any) => finish(() => resolve(data));
        s.onerror = () => finish(() => reject(new Error('script_load_failed')));
        // Script loaded but callback never fired: the deployed backend predates JSONP support.
        s.onload = () => setTimeout(() => finish(() => reject(new Error('old_backend'))), 800);
        s.src = API_URL + '?action=' + encodeURIComponent(action) + '&callback=' + cb + '&_=' + Date.now() + '&payload=' + encodeURIComponent(JSON.stringify(payload));
        document.head.appendChild(s);
        setTimeout(() => finish(() => reject(new Error('timeout'))), 20000);
    });
}
const AR_MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
const EN_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const AR_WD = ['الأحد', 'الاتنين', 'التلات', 'الأربع', 'الخميس', 'الجمعة', 'السبت'];
const EN_WD = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
function fmtFull(iso: string, lang: Lang): string {
    if (!iso) return '';
    const d = new Date(iso + 'T00:00:00');
    if (isNaN(d.getTime())) return iso;
    return lang === 'ar' ? `${AR_WD[d.getDay()]} ${num(d.getDate(), 'ar')} ${AR_MONTHS[d.getMonth()]}` : `${EN_WD[d.getDay()]}, ${EN_MONTHS[d.getMonth()]} ${d.getDate()}`;
}
function fmtDay(iso: string, lang: Lang): string {
    const d = new Date(iso + 'T00:00:00');
    if (isNaN(d.getTime())) return iso;
    return lang === 'ar' ? `${num(d.getDate(), 'ar')} ${AR_MONTHS[d.getMonth()]}` : `${EN_MONTHS[d.getMonth()]} ${d.getDate()}`;
}
function fmtDayW(iso: string, lang: Lang): string {
    const d = new Date(iso + 'T00:00:00');
    if (isNaN(d.getTime())) return iso;
    const wd = d.toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-US', { weekday: 'long' });
    return wd + ' ' + fmtDay(iso, lang);
}
function buildReport(kidsL: { code: string; name: string; cls: string }[], attL: { d: string; code: string; status: string }[], lang: Lang, t: (k: any, l: Lang) => string, period?: string): { csv: string; html: string } {
    const esc = (v: string) => '"' + String(v).replace(/"/g, '""') + '"';
    const rows = kidsL.map(k => {
        const recs = attL.filter(a => a.code === k.code);
        const p = recs.filter(a => a.status === 'حاضر').length;
        return { name: k.name, cls: k.cls, p, a: recs.length - p, total: recs.length, rate: recs.length ? Math.round(p * 100 / recs.length) + '%' : '-' };
    });
    const csv = '﻿' + [t('repCols', lang), ...rows.map(r => [esc(r.name), esc(r.cls), r.p, r.a, r.total, r.rate].join(','))].join('\n');
    const tds = rows.map(r => '<tr><td>' + r.name + '</td><td>' + r.cls + '</td><td>' + r.p + '</td><td>' + r.a + '</td><td>' + r.total + '</td><td>' + r.rate + '</td></tr>').join('');
    const html = '<html dir="rtl"><head><meta charset="utf-8"><title>' + t('tileReports', lang) + '</title><style>body{font-family:sans-serif;padding:24px}table{border-collapse:collapse;width:100%}td,th{border:1px solid #ccc;padding:8px;text-align:right}th{background:#1F3A5F;color:#fff}thead{display:table-header-group}tr{page-break-inside:avoid}</style></head><body onload="window.print()"><h2>' + t('tileReports', lang) + '</h2>' + (period ? '<p dir="ltr" style="text-align:right">' + period + '</p>' : '') + '<table><thead><tr><th>' + t('repCols', lang).split(',').join('</th><th>') + '</th></tr></thead><tbody>' + tds + '</tbody></table></body></html>';
    return { csv, html };
}
function daysToBirthday(iso: string): number {
    const d = new Date(iso + 'T00:00:00');
    if (isNaN(d.getTime())) return 9999;
    const now = new Date(); now.setHours(0, 0, 0, 0);
    let next = new Date(now.getFullYear(), d.getMonth(), d.getDate());
    if (next < now) next = new Date(now.getFullYear() + 1, d.getMonth(), d.getDate());
    return Math.round((next.getTime() - now.getTime()) / 86400000);
}

// Display names that live in the sheet in Arabic only (families, services, contests, stages).
// English mode shows the English equivalent when we know it; unknown names stay as typed (never invented).
const NAME_EN: Record<string, string> = {
    'السماويين': 'Heavenly', 'الملايكة': 'Angels', 'الملائكة': 'Angels', 'النجوم': 'Stars', 'الأميرات': 'Princesses', 'الفرسان': 'Knights',
    'دميانة': 'St. Damiana', 'أبو سيفين': 'St. Abu Sefein', 'ابو سيفين': 'St. Abu Sefein', 'مارينا': 'St. Marina', 'مارجرجس': 'St. George',
    'قديسة دميانة': 'St. Damiana', 'قديسة مارينا': 'St. Marina', 'مارمينا': 'St. Mina', 'قديسة مريم': 'St. Mary', 'الأنبا أنطونيوس': 'St. Anthony', 'قديسة إيريني': 'St. Irene', 'الأنبا بيشوي': 'St. Bishoy', 'قديسة بربارة': 'St. Barbara', 'الأنبا شنودة': 'St. Shenouda', 'قديسة مارتا': 'St. Martha', 'الأنبا موسى الأسود': 'St. Moses the Black', 'قديسة فيرينا': 'St. Verena', 'مار مرقس': 'St. Mark', 'قديسة تكلا': 'St. Thecla', 'الأنبا كاراس': 'St. Karas', 'قديسة أنسطاسيا': 'St. Anastasia', 'الأنبا بولا': 'St. Paul of Thebes', 'قديسة أثناسيا': 'St. Athanasia', 'مار يوحنا': 'St. John', 'قديسة يوستينا': 'St. Justina', 'مار بطرس': 'St. Peter', 'قديسة صوفيا': 'St. Sophia', 'الأنبا رويس': 'St. Ruwais', 'قديسة كاترين': 'St. Catherine', 'الأنبا صموئيل': 'St. Samuel', 'قديسة مريم المجدلية': 'St. Mary Magdalene', 'الأنبا إبرام': 'St. Abraam', 'قديسة سارة': 'St. Sarah', 'القديس تادرس': 'St. Theodore', 'قديسة ريبكا': 'St. Rebecca', 'الأنبا باخوميوس': 'St. Pachomius', 'قديسة إليصابات': 'St. Elizabeth', 'مار توما': 'St. Thomas', 'قديسة حنة': 'St. Hannah', 'القديس كيرلس': 'St. Cyril', 'القديسة يوليطة': 'St. Julitta', 'الأنبا مقار': 'St. Macarius', 'القديسة هيلانة': 'St. Helen', 'الشهيد أبانوب': 'St. Abanoub', 'الشهيدة فبرونيا': 'St. Febronia',
    'مدارس أحد': 'Sunday school', 'مدارس الأحد': 'Sunday school', 'الألحان': 'Hymns', 'الالحان': 'Hymns', 'ألحان': 'Hymns',
    'مسابقة الخدمة': 'Service contest', 'حضانة': 'Nursery', 'ابتدائي': 'Primary', 'إعدادي': 'Prep', 'اعدادي': 'Prep', 'ثانوي': 'Secondary', 'شباب': 'Youth',
    'ولاد': 'Boys', 'بنات': 'Girls',
};
// One notification row: coloured type icon, title, text, friendly time, unread accent.
const NOTE_STYLE: Record<string, { c: string; d: string }> = {
    follow: { c: '#2E7DE0', d: 'M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z' },
    bday: { c: '#E8735A', d: 'M20 12v9H4v-9M2 7h20v5H2zM12 22V7M12 7H7.5a2.5 2.5 0 1 1 0-5C11 2 12 7 12 7zM12 7h4.5a2.5 2.5 0 1 0 0-5C13 2 12 7 12 7z' },
    address: { c: '#D64545', d: 'M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11zM12 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4' },
    absent: { c: '#D64545', d: 'M12 8v5M12 16.5v.5M10.3 3.9L2.6 17.5A2 2 0 0 0 4.3 20.5h15.4a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z' },
    alert: { c: '#F28C28', d: 'M12 21s-7-4.5-7-10a4 4 0 0 1 7-2 4 4 0 0 1 7 2c0 5.5-7 10-7 10z' },
    assign: { c: '#2E7DE0', d: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M19 8v6M22 11h-6' },
    account: { c: '#7E57C2', d: 'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8' },
    birthday: { c: '#E0577D', d: 'M20 12v9H4v-9M2 7h20v5H2zM12 22V7M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7zM12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z' },
    comp: { c: '#E0A21B', d: 'M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3' },
    broadcast: { c: '#0b1a3a', d: 'M3 11v2a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1zM15.5 8.5a5 5 0 0 1 0 7M18.5 5.500a9 9 0 0 1 0 13' },
    noatt: { c: '#D64545', d: 'M5 12l4 4 10-10' },
    update: { c: '#F28C28', d: 'M21 12a9 9 0 1 1-3-6.7L21 8M21 3v5h-5' },
};
// Cairo wall-clock "now" as a UTC-style number, so it compares with the server's Cairo "yyyy-MM-dd HH:mm" stamps on any device time zone.
function cairoWallNow(): number {
    try {
        const o: Record<string, number> = {};
        new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Cairo', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).formatToParts(new Date()).forEach(x => { if (x.type !== 'literal') o[x.type] = Number(x.value); });
        return Date.UTC(o.year, o.month - 1, o.day, o.hour, o.minute);
    } catch { const n = new Date(); return Date.UTC(n.getFullYear(), n.getMonth(), n.getDate(), n.getHours(), n.getMinutes()); }
}
function Empty({ ic, text }: { ic: React.ReactNode; text: React.ReactNode }) { return <div className="att-empty" data-testid="att-empty"><span className="att-empty-ic">{ic}</span><div>{text}</div></div>; }
function NoteSkel({ n }: { n: number }) {
    return <div role="status" aria-busy="true" data-testid="notif-skel" className="sk-nt" style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 8 }}>
        {Array.from({ length: n }, (_, i) => <div key={i} className="sk-card sk-row" style={{ animationDelay: (i * 0.08) + 's' }}><div className="sk-av sh" /><div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}><div className="sk-l sh" style={{ width: '55%', height: 13 }} /><div className="sk-l sh" style={{ width: '85%', height: 11 }} /></div></div>)}
    </div>;
}
// Notifications must always read newest first by the REAL time, whatever order the rows arrive in.
function noteKey(at: string): number {
    const a = String(at || '');
    let m = a.match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/);
    if (!m) {
        const d = new Date(a); if (isNaN(d.getTime())) return NaN;
        const p = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(d);
        m = p.match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/);
        if (!m) return NaN;
    }
    return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4]), Number(m[5]));
}
function sortNotes<T extends { at: string }>(list: T[]): T[] {
    return list.map((x, i) => ({ x, i, k: noteKey(x.at) })).sort((p, q) => (isNaN(p.k) || isNaN(q.k)) ? p.i - q.i : (q.k - p.k) || p.i - q.i).map(o => o.x);
}
// Facebook-style relative time: "منذ دقيقة", "منذ ساعتين", "منذ 3 أيام" (English: "5 minutes ago").
function noteWhen(at: string, lang: Lang): string {
    const m = String(at || '').match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2}))?/);
    if (!m) { const dd = new Date(String(at || '')); if (at && !isNaN(dd.getTime())) { const p = (x: number) => String(x).padStart(2, '0'); return noteWhen(`${dd.getFullYear()}-${p(dd.getMonth() + 1)}-${p(dd.getDate())}`, lang); } return at || ''; }
    const ar = lang === 'ar';
    const nowW = cairoWallNow();
    const evW = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), m[4] ? Number(m[4]) : 0, m[5] ? Number(m[5]) : 0);
    const unit = (n: number, one: string, two: string, few: string, many: string, enOne: string, enMany: string) =>
        ar ? 'منذ ' + (n === 1 ? one : n === 2 ? two : n <= 10 ? `${n} ${few}` : `${n} ${many}`) : `${n} ${n === 1 ? enOne : enMany} ago`;
    if (!m[4]) {
        const days = Math.round((Date.UTC(new Date(nowW).getUTCFullYear(), new Date(nowW).getUTCMonth(), new Date(nowW).getUTCDate()) - evW) / 86400000);
        if (days <= 0) return ar ? 'النهارده' : 'Today';
        if (days < 30) return unit(days, 'يوم', 'يومين', 'أيام', 'يوم', 'day', 'days');
        return `${m[3]}/${m[2]}/${m[1]}`;
    }
    const mins = Math.max(0, Math.floor((nowW - evW) / 60000));
    if (mins < 1) return ar ? 'الآن' : 'Just now';
    if (mins < 60) return unit(mins, 'دقيقة', 'دقيقتين', 'دقائق', 'دقيقة', 'minute', 'minutes');
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return unit(hrs, 'ساعة', 'ساعتين', 'ساعات', 'ساعة', 'hour', 'hours');
    const days = Math.floor(hrs / 24);
    if (days < 30) return unit(days, 'يوم', 'يومين', 'أيام', 'يوم', 'day', 'days');
    return `${m[3]}/${m[2]}/${m[1]}`;
}
function NoteRow({ testid, kind, title, body, at, unread, go, lang, onClick }: { testid: string; kind: string; title: string; body: string; at: string; unread?: boolean; go?: boolean; lang: Lang; onClick: () => void }) {
    const st = NOTE_STYLE[kind] || { c: '#5b6b86', d: 'M6 17V11a6 6 0 0 1 12 0v6l2 2H4zM10 21a2 2 0 0 0 4 0' };
    return <button type="button" data-testid={testid} onClick={onClick} style={{ display: 'flex', gap: 12, alignItems: 'flex-start', width: '100%', textAlign: 'start', border: unread ? `1px solid ${st.c}33` : '1px solid var(--line)', borderInlineStart: `4px solid ${unread ? st.c : 'transparent'}`, background: unread ? 'var(--soft, #F3F7FC)' : 'var(--card)', borderRadius: 16, padding: '11px 12px', marginBottom: 9, cursor: 'pointer', boxShadow: unread ? '0 4px 14px rgba(11,26,58,.06)' : 'none' }}>
        <span style={{ width: 38, height: 38, borderRadius: 12, background: st.c + '1f', color: st.c, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={st.d} /></svg>
        </span>
        <span style={{ flex: 1, minWidth: 0 }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><b style={{ fontSize: 14, color: 'var(--title)', flex: 1 }}>{title}</b>{unread && <span style={{ width: 8, height: 8, borderRadius: 4, background: 'var(--orange)', flexShrink: 0 }} />}</span>
            <span style={{ display: 'block', fontSize: 13, marginTop: 3, lineHeight: 1.6, color: 'var(--ink, #1F3A5F)' }}>{body}</span>
            {(at || go) && <span style={{ display: 'flex', fontSize: 11, color: 'var(--muted)', marginTop: 4, gap: 8 }}><span style={{ flex: 1 }}>{at ? noteWhen(at, lang) : ''}</span>{go && <b style={{ color: 'var(--title)' }}>{lang === 'ar' ? 'افتح ‹' : 'Open ›'}</b>}</span>}
        </span>
    </button>;
}

// Server notifications are written in Arabic. In English mode: translate the fixed titles/sentences and swap known Arabic names for their English names.
const NOTE_T: [RegExp, string][] = [
    [/^ولي أمر (.+?) بلّغ إن العنوان غلط: (.+)$/, 'The parent of $1 reported the address as wrong: $2'],
    [/^ولي أمر (.+?) بلّغ إن العنوان غلط$/, 'The parent of $1 reported the address as wrong'],
    [/^(.+) غاب ([\d٠-٩]+) مرات ورا بعض$/, '$1 missed $2 times in a row'],
    [/^اتكلفت بأسرة (.+)$/, 'You were assigned to family $1'],
    [/^(.+) اتكلف بأسرة (.+)$/, '$1 was assigned to family $2'],
    [/^(.+) اتضاف بواسطة (.+)$/, '$1 was added by $2'],
    [/^(.+) اتوقف$/, '$1 was blocked'], [/^(.+) اتفعّل$/, '$1 was activated'],
    [/^أسرة (.+) اتضافت للمسابقة$/, 'Family $1 was added to the contest'], [/^أسرة (.+) اتشالت من المسابقة$/, 'Family $1 was removed from the contest'],
    [/^(.+) عيد ميلاده بكرة$/, '$1\'s birthday is tomorrow'], [/^بكرة عيد ميلاد (.+)$/, 'Tomorrow is $1\'s birthday'],
    [/^(.+) اتسجل غايب (.+)$/, '$1 was marked absent on $2'],
    [/^حضور مدارس الأحد النهارده لسه مش متسجل$/, 'Sunday school attendance for today is not recorded yet'],
];
const TITLE_EN: Record<string, string> = {
    'طفل محتاج افتقاد': 'Child needs a follow-up', 'اتكلفت بأسرة': 'You were assigned to a family', 'تكليف أستاذ': 'Teacher assignment', 'تكليف خادم': 'Teacher assignment', 'حساب جديد': 'New account',
    'تغيير حالة حساب': 'Account status changed', 'رسالة من الخدمة': 'Message from the service', 'المسابقة': 'Contest', 'عيد ميلاد بكرة': 'Birthday tomorrow', 'عنوان غلط': 'Address reported wrong',
    'عيد ميلاد سعيد': 'Happy birthday', 'غياب النهارده': 'Absent today', 'الحضور لسه مش متسجل': 'Attendance not recorded yet',
};
function noteEn(text: string, kids: any[], users: any[], classes: any[]): string {
    let x = String(text || '');
    for (const [re, to] of NOTE_T) { if (re.test(x)) { x = x.replace(re, to); break; } }
    const subs: [string, string][] = [];
    kids.forEach(k => { if (k.name && k.name.ar && k.name.en && k.name.ar !== k.name.en) subs.push([k.name.ar, k.name.en]); });
    users.forEach(u => { if (u.name && u.name.ar && u.name.en && u.name.ar !== u.name.en) subs.push([u.name.ar, u.name.en]); });
    classes.forEach(c => { if (c.name && c.name.ar && c.name.en && c.name.ar !== c.name.en) subs.push([c.name.ar, c.name.en]); });
    subs.sort((a, b) => b[0].length - a[0].length).forEach(([a, b]) => { x = x.split(a).join(b); });
    return x;
}

// English names stored in the sheet (tab الأسماء بالإنجليزي): kind:key -> English. Empty = show the Arabic.
let NAMES_EN: Record<string, string> = {};
function nm(kind: string, key: string, ar: string, lang: Lang): string {
    if (lang !== 'en') return ar;
    return NAMES_EN[kind + ':' + key] || trData(ar, 'en');
}
// Staff/parent account names in English (Arabic display name -> English), refreshed from the server on every load.
let STAFF_EN: Record<string, string> = {};
function pn(ar: string | undefined, lang: Lang): string {
    const a = String(ar || '');
    if (lang !== 'en' || !a) return a;
    return STAFF_EN[a] || NAMES_EN['user:' + a] || a;
}
function NameEnRow({ ar, value, lang, onDraft }: { ar: string; value: string; lang: Lang; onDraft: (en: string) => void }) {
    const [v, setV] = useState(value);
    useEffect(() => setV(value), [value]);
    return <div className="att-rowline" style={{ gap: 8, alignItems: 'center' }}>
        <div style={{ flex: 1, minWidth: 0 }}>
            {lang === 'ar' && <div style={{ fontSize: 13, color: 'var(--muted)', overflowWrap: 'anywhere' }}>{ar}</div>}
            <input dir="ltr" value={v} placeholder={lang === 'ar' ? 'الاسم بالإنجليزي' : 'English name'} onChange={e => { setV(e.target.value); onDraft(e.target.value.trim()); }} style={{ width: '100%', boxSizing: 'border-box', marginTop: 4, padding: '8px 10px', borderRadius: 10, border: '1px solid var(--line)', background: 'var(--card)', color: 'var(--title)', fontSize: 14 }} />
            {lang === 'en' && <div dir="rtl" style={{ fontSize: 11, color: 'var(--muted)', marginTop: 3, textAlign: 'left', overflowWrap: 'anywhere' }}>{ar}</div>}
        </div>
    </div>;
}

function trData(name: string, lang: Lang): string {
    if (lang !== 'en') return name;
    const n = String(name || '').trim();
    if (NAME_EN[n]) return NAME_EN[n];
    // "أسرة X" / "فصل X" prefixes and trailing numbers: translate the known part, keep the rest.
    const m = n.match(/^(أسرة|فصل|اسرة)\s+(.+)$/);
    if (m && NAME_EN[m[2].trim()]) return NAME_EN[m[2].trim()] + ' family';
    return n;
}

const CLASSES = [
    { id: 'sky', color: '#E8735A', name: { ar: 'السماويين', en: 'Heavenly' }, stage: 'حضانة', year: 1, sex: 'ولاد' },
    { id: 'mint', color: '#4FBF9A', name: { ar: 'الملايكة', en: 'Angels' }, stage: 'حضانة', year: 1, sex: 'بنات' },
    { id: 'yellow', color: '#F2C84B', name: { ar: 'النجوم', en: 'Stars' }, stage: 'ابتدائي', year: 1, sex: 'ولاد' },
    { id: 'purple', color: '#9B7EDE', name: { ar: 'الأميرات', en: 'Princesses' }, stage: 'ابتدائي', year: 1, sex: 'بنات' },
];

interface Kid {
    id: string; cls: string; streak: number; note: boolean;
    name: { ar: string; en: string }; guardian: { ar: string; en: string };
    birthday: { ar: string; en: string }; sex?: string; hist: Mark[];
    phone?: string; noteText?: string; bdayIso?: string; pts?: number;
    motherName?: string; motherDob?: string; nameEnMissing?: boolean; motherPhone?: string; kidPhone?: string; coins?: number;
    guardianEmail?: string; guardianNameEn?: string; siblings?: { code: string; name: string }[];
}
function ageFrom(iso?: string): number | null { return ageOn(iso, cairoTodayIso()); }
function waNum(ph: string): string { return ph.replace(/\D/g, '').replace(/^0/, '20'); }
// Country-aware phone entry: pick the country (Egypt default), type the national
// number, and the max length follows that country's numbering plan.
// National-number lengths sourced from libphonenumber metadata (ITU E.164 plans).
const COUNTRIES: { iso: string; cc: string; ar: string; en: string; mlen: number[]; mre: string; trunk?: string }[] = [
    { iso: 'EG', cc: '20', ar: 'مصر', en: 'Egypt', mlen: [10], mre: '1[0-25]\\d{8}', trunk: '0' }, // mobile
    { iso: 'SA', cc: '966', ar: 'السعودية', en: 'Saudi Arabia', mlen: [9], mre: '579[0-8]\\d{5}|5(?:[013-689]\\d|7[0-8])\\d{6}', trunk: '0' }, // mobile
    { iso: 'AE', cc: '971', ar: 'الإمارات', en: 'UAE', mlen: [9], mre: '5[02-68]\\d{7}', trunk: '0' }, // mobile
    { iso: 'KW', cc: '965', ar: 'الكويت', en: 'Kuwait', mlen: [8], mre: '(?:41\\d\\d|5(?:(?:[05]\\d|1[0-7]|6[56])\\d|2(?:22|5[25])|7(?:55|77)|88[58]|999)|6(?:(?:0[034679]|5[015-9]|6\\d)\\d|1(?:00|11|6[16])|2[26]2|3[36]3|4[46]4|7(?:0[013-9]|[67]\\d)|8[68]8|9(?:[069]\\d|3[039]))|9(?:(?:[04679]\\d|8[057-9])\\d|1(?:00|1[01]|99)|2(?:00|2\\d)|3(?:00|3[03])|5(?:00|5\\d)))\\d{4}' }, // mobile
    { iso: 'QA', cc: '974', ar: 'قطر', en: 'Qatar', mlen: [8], mre: '[35-7]\\d{7}' }, // mobile
    { iso: 'BH', cc: '973', ar: 'البحرين', en: 'Bahrain', mlen: [8], mre: '(?:3(?:[0-79]\\d|8[0-57-9])\\d|6(?:3(?:00|33|6[16])|441|6(?:3[03-9]|[69]\\d|7[0-689])))\\d{4}' }, // mobile
    { iso: 'OM', cc: '968', ar: 'عُمان', en: 'Oman', mlen: [8], mre: '(?:1505|90[1-9]\\d)\\d{4}|(?:7[124-9]|9[1-9])\\d{6}', trunk: '0' }, // mobile
    { iso: 'JO', cc: '962', ar: 'الأردن', en: 'Jordan', mlen: [9], mre: '(?:427|7(?:11|[29]\\d|[78][0-25-9]))\\d{6}', trunk: '0' }, // mobile
    { iso: 'LB', cc: '961', ar: 'لبنان', en: 'Lebanon', mlen: [7,8], mre: '(?:(?:3|81)\\d|7(?:[01]\\d|6[013-9]|8[7-9]|9[0-4]))\\d{5}', trunk: '0' }, // mobile
    { iso: 'IQ', cc: '964', ar: 'العراق', en: 'Iraq', mlen: [10], mre: '7[3-9]\\d{8}', trunk: '0' }, // mobile
    { iso: 'YE', cc: '967', ar: 'اليمن', en: 'Yemen', mlen: [9], mre: '7[0-378]\\d{7}', trunk: '0' }, // mobile
    { iso: 'SY', cc: '963', ar: 'سوريا', en: 'Syria', mlen: [9], mre: '(?:50|9[03-689])\\d{7}', trunk: '0' }, // mobile
    { iso: 'PS', cc: '970', ar: 'فلسطين', en: 'Palestine', mlen: [9], mre: '5[69]\\d{7}', trunk: '0' }, // mobile
    { iso: 'SD', cc: '249', ar: 'السودان', en: 'Sudan', mlen: [9], mre: '(?:1[0-2]|9[0-3569])\\d{7}', trunk: '0' }, // mobile
    { iso: 'LY', cc: '218', ar: 'ليبيا', en: 'Libya', mlen: [9], mre: '9[1-6]\\d{7}', trunk: '0' }, // mobile
    { iso: 'TN', cc: '216', ar: 'تونس', en: 'Tunisia', mlen: [8], mre: '3(?:001|[12]40)\\d{4}|(?:(?:[259]\\d|4[0-8])\\d|3(?:1[1-35]|6[0-4]|91))\\d{5}' }, // mobile
    { iso: 'DZ', cc: '213', ar: 'الجزائر', en: 'Algeria', mlen: [9], mre: '5(?:4[0-29]|6[0-5])\\d{6}|(?:55|6\\d|7[7-9])\\d{7}', trunk: '0' }, // mobile
    { iso: 'MA', cc: '212', ar: 'المغرب', en: 'Morocco', mlen: [9], mre: '(?:6(?:[0-79]\\d|8[0-247-9])|7(?:[016-8]\\d|2[0-8]|3[01]|5[0-5]))\\d{6}', trunk: '0' }, // mobile
    { iso: 'US', cc: '1', ar: 'أمريكا', en: 'United States', mlen: [10], mre: '[2-9]\\d{9}|3\\d{6}', trunk: '1' }, // gen
    { iso: 'GB', cc: '44', ar: 'بريطانيا', en: 'United Kingdom', mlen: [10], mre: '7(?:457[0-57-9]|700[01]|911[028])\\d{5}|7(?:[1-3]\\d\\d|4(?:[0-46-9]\\d|5[0-689])|5(?:0[0-8]|[13-9]\\d|2[0-35-9])|7(?:0[1-9]|[1-7]\\d|8[02-9]|9[0-689])|8(?:[014-9]\\d|[23][0-8])|9(?:[024-9]\\d|1[02-9]|3[0-689]))\\d{6}', trunk: '0' }, // mobile
    { iso: 'DE', cc: '49', ar: 'ألمانيا', en: 'Germany', mlen: [10,11], mre: '1(?:6[023]|7\\d)\\d{7,8}|15(?:[0-25-9]\\d\\d|3(?:10|33)|410)\\d{6}', trunk: '0' }, // mobile
    { iso: 'FR', cc: '33', ar: 'فرنسا', en: 'France', mlen: [9], mre: '(?:6(?:[0-24-8]\\d|3[0-8]|9[589])|7[3-9]\\d)\\d{6}', trunk: '0' }, // mobile
    { iso: 'IT', cc: '39', ar: 'إيطاليا', en: 'Italy', mlen: [9,10], mre: '3[2-9]\\d{7,8}|(?:31|43)\\d{8}' }, // mobile
    { iso: 'CA', cc: '1', ar: 'كندا', en: 'Canada', mlen: [10], mre: '[2-9]\\d{9}|3\\d{6}', trunk: '1' }, // gen
    { iso: 'AU', cc: '61', ar: 'أستراليا', en: 'Australia', mlen: [9], mre: '4(?:79[01]|83[0-36-9]|9(?:5[0-3]|6[0-4]))\\d{5}|4(?:[0-36]\\d|4[047-9]|[58][0-24-9]|7[02-8]|9[0-47-9])\\d{6}', trunk: '0' }, // mobile
    { iso: 'TR', cc: '90', ar: 'تركيا', en: 'Turkey', mlen: [10], mre: '5(?:61(?:011|61\\d)|82[2-5]\\d\\d)\\d{4}|5(?:[03-5]\\d|1[06]|24|6[24]|7[245]|9[46])\\d{7}', trunk: '0' }, // mobile
];
function splitPhone(v?: string): { iso: string; nat: string } {
    const digits = (v || '').replace(/\D/g, '');
    if (!digits) return { iso: 'EG', nat: '' };
    const byCcLen = [...COUNTRIES].sort((a, b) => b.cc.length - a.cc.length || COUNTRIES.indexOf(a) - COUNTRIES.indexOf(b));
    for (const c of byCcLen) if (digits.startsWith(c.cc) && c.mlen.some(l => digits.length - c.cc.length <= l)) return { iso: c.iso, nat: digits.slice(c.cc.length) };
    for (const c of byCcLen) if (digits.startsWith(c.cc)) return { iso: c.iso, nat: digits.slice(c.cc.length) };
    // Legacy local Egyptian entry (010…) folds into the default country.
    if (digits.startsWith('0') && COUNTRIES[0].mlen.includes(digits.length - 1)) return { iso: 'EG', nat: digits.slice(1) };
    // Anything else (unsupported country, unusual format): keep exactly as stored, never reinterpreted.
    return { iso: 'OTHER', nat: digits };
}
// Digits-only entry: strips anything that is not a digit, and folds
// Arabic-Indic/Persian digits (common on Egyptian keyboards) into ASCII first.
function onlyDigits(raw: string): string {
    return raw.replace(/[٠-٩۰-۹]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d) !== -1 ? '٠١٢٣٤٥٦٧٨٩'.indexOf(d) : '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))).replace(/\D/g, '');
}
function PhoneField({ value, onChange, lang }: { value: string; onChange: (v: string) => void; lang: Lang }) {
    const { iso, nat } = splitPhone(value);
    const c = COUNTRIES.find(x => x.iso === iso) || COUNTRIES[0];
    const isOther = iso === 'OTHER';
    const maxLen = Math.max(...c.mlen);
    // Switching country never drops typed digits: the value is preserved and
    // validation marks it until corrected. Unsupported-country numbers stay
    // byte-identical unless the user edits them.
    const setCountry = (nIso: string) => {
        if (nIso === 'OTHER') return;
        const nc = COUNTRIES.find(x => x.iso === nIso) || COUNTRIES[0];
        let d = nat;
        if (nc.trunk && d.startsWith(nc.trunk)) d = d.replace(/^0+/, '');
        onChange(d ? `+${nc.cc}${d}` : '');
    };
    const setNat = (raw: string) => {
        if (isOther) { const d = onlyDigits(raw).slice(0, 15); onChange(d ? `+${d}` : ''); return; }
        let d = onlyDigits(raw);
        if (c.trunk && d.startsWith(c.trunk)) d = d.replace(/^0+/, '');
        d = d.slice(0, maxLen);
        onChange(d ? `+${c.cc}${d}` : '');
    };
    // Live digit counter under the field: entered vs required for the selected
    // country's MOBILE plan (these fields are all موبايل). Green check means
    // the digits are a valid mobile format for that country (length AND
    // mobile-prefix pattern from the numbering metadata) - a format check
    // only, never a claim that the number is reachable or belongs to anyone.
    // Over the mobile max (only reachable after a country switch, which never
    // drops digits) shows red.
    const sortedLen = [...c.mlen].sort((a, b) => a - b);
    const complete = !isOther && nat.length > 0 && c.mlen.includes(nat.length) && new RegExp(`^(?:${c.mre})$`).test(nat);
    const over = !isOther && nat.length > sortedLen[sortedLen.length - 1];
    return <div>
        <div style={{ display: 'flex', gap: 6, direction: 'ltr' }}>
            <select value={iso} onChange={e => setCountry(e.target.value)} style={{ maxWidth: 132, padding: '10px 6px', borderRadius: 12, border: '1.5px solid var(--line)', background: 'var(--bg)', color: 'var(--title)', fontWeight: 700, fontFamily: 'inherit' }}>
                {COUNTRIES.map(x => <option key={x.iso} value={x.iso}>{(lang === 'ar' ? x.ar : x.en)} +{x.cc}</option>)}
                {isOther && <option value="OTHER">{t('countryOther', lang)}</option>}
            </select>
            <input dir="ltr" inputMode="numeric" style={{ flex: 1, textAlign: 'left' }} value={nat} maxLength={isOther ? 15 : maxLen + (c.trunk ? 1 : 0)} placeholder={`+${isOther ? '' : c.cc}`} onChange={e => setNat(e.target.value)} />
        </div>
        {/* Inline colored digit helper hidden at his 2026-12-01 request; the
            save-time validation and the empty-phone confirmation stay. */}
    </div>;
}
// 12/2/2024 style date (day/month/year, Latin digits) for charts and report lines.
function fmtNumDate(iso: string): string {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || '');
    return m ? `${+m[3]}/${+m[2]}/${m[1]}` : iso;
}
// Stage · year · family line shown under a kid's name in points and prize lists.
function kidWho(k: { cls: string }, lang: Lang): string {
    const c: any = clsOf(k.cls);
    const st: string = c.stage || '';
    const stL = st ? ((PICK_STAGES.find(x => x.ar === st) as any)?.[lang] || st) : '';
    const n = Number(c.year) || 0;
    const yL = gradeText(st, n, lang);
    const fam = k.cls ? (lang === 'ar' ? `أسرة ${c.name[lang]}` : `${c.name[lang]} family`) : '';
    return [yL || stL, fam].filter(Boolean).join(' · ');
}
// Chart label: day/month on the first line, year under it, so six labels fit a phone width.
function BarDate({ label, lang }: { label: string; lang?: Lang }) {
    const nl = (s: string) => (lang ? num(s, lang) : s);
    const m = /^(\d+\/\d+)\/(\d{4})$/.exec(label);
    return <div className="att-bar-w" dir="ltr" title={label}>{m ? <><span>{nl(m[1])}</span><br /><span>{nl(m[2])}</span></> : nl(label)}</div>;
}
function waDefaultMsg(kid: { name: { ar: string; en: string }; streak: number }, who: string, alertAt: number, lang: Lang): string {
    return lang === 'ar'
        ? (kid.streak >= alertAt ? `أهلًا ${who}، مع حضرتك أساتذة خدمة الأطفال، بنطمن على ${kid.name.ar} لأنه غاب آخر ${alertAt} مرات ورا بعض` : `أهلًا ${who}، مع حضرتك أساتذة خدمة الأطفال، حاببين نطمن على ${kid.name.ar}`)
        : `Hi ${who}, this is the kids service team checking in on ${kid.name.en}`;
}

function mkHist(presents: number, streak: number): Mark[] {
    const arr: Mark[] = Array(18).fill('p');
    const abs = 18 - presents;
    for (let i = 0; i < abs; i++) arr[(i * 5 + 2) % 18] = 'a';
    for (let i = 0; i < streak; i++) arr[17 - i] = 'a';
    return arr;
}

type Comp = { id: string; name: string; owner: string; subs: string[]; type?: 'individual' | 'family'; timer?: boolean; run?: number };
type Question = { id: string; cat: string; q: string; choices: string[]; answer: number; round?: number; comp?: string; pts?: number; diff?: number };
const QCATS = [{ ar: 'عامة', en: 'General' }, { ar: 'دينية', en: 'Religious' }, { ar: 'تاريخ', en: 'History' }];
const qCatLbl = (cat: string, lang: 'ar' | 'en') => { const c = QCATS.find(x => x.ar === cat); return c ? c[lang] : cat; };

const DEMO_COMPS: Comp[] = [
    { id: 'main', name: 'مسابقة الخدمة', owner: '', subs: [] },
    { id: 'm-book', name: 'مسابقة حفظ الكتاب', owner: 'كيرلس عماد', subs: ['k1', 'k3', 'k5', 'k7', 'k9', 'k11'] },
];
const DEMO_COMP_PTS: Record<string, Record<string, number>> = { 'm-book': { k1: 40, k3: 35, k5: 30, k7: 25, k9: 20, k11: 15 } };
const DEMO_QUESTIONS: Question[] = [
    { id: 'q1', cat: 'عامة', q: 'عاصمة مصر إيه؟', choices: ['القاهرة', 'الإسكندرية', 'أسوان', 'المنصورة'], answer: 0, round: 1 },
    { id: 'q2', cat: 'دينية', q: 'مين أول بطاركة الكنيسة؟', choices: ['الأنبا مرقس', 'الأنبا أثناسيوس', 'الأنبا كيرلس', 'الأنبا شنودة'], answer: 0, round: 1 },
    { id: 'q3', cat: 'تاريخ', q: 'الكنيسة القبطية اتأسست في القرن الكام؟', choices: ['الأول', 'التالت', 'الرابع', 'العاشر'], answer: 0, round: 1 },
    { id: 'q4', cat: 'دينية', q: 'عدد أجيال المسيح في متى ١ كام جيل؟', choices: ['٤٢ جيل', '٤٠ جيل', '١٤ جيل', '٧٧ جيل'], answer: 0, round: 1 },
    { id: 'q5', cat: 'عامة', q: 'نهر النيل بيصب في أنهي بحر؟', choices: ['البحر المتوسط', 'البحر الأحمر', 'المحيط الأطلنطي', 'بحر قزوين'], answer: 0, round: 2 },
    { id: 'q6', cat: 'تاريخ', q: 'أقدم مدرسة لاهوتية في العالم كانت فين؟', choices: ['الإسكندرية', 'روما', 'أنطاكية', 'القسطنطينية'], answer: 0, round: 2 },
];

declare const SHOT_HOOKS: boolean;

const KIDS: Kid[] = [
    { id: 'k1', cls: 'sky', streak: 4, note: true, name: { ar: 'ماريو صموئيل', en: 'Mario Samuel' }, guardian: { ar: 'أ/ صموئيل فؤاد', en: 'Mr. Samuel Fouad' }, birthday: { ar: '١٥ ديسمبر', en: 'Dec 15' }, hist: mkHist(14, 4), bdayIso: '2018-12-15', motherName: 'م/ مريم', motherPhone: '+201555000001', coins: 45 },
    { id: 'k2', cls: 'sky', streak: 0, note: false, name: { ar: 'ساندي ميلاد', en: 'Sandy Milad' }, guardian: { ar: 'أ/ ميلاد ناجح', en: 'Mr. Milad Naguib' }, birthday: { ar: '٣ مارس', en: 'Mar 3' }, hist: mkHist(16, 0), bdayIso: '2017-03-03', motherName: 'م/ تونيا', motherPhone: '+201555000002', coins: 30 },
    { id: 'k3', cls: 'sky', streak: 1, note: false, name: { ar: 'يوستينا عادل', en: 'Yustina Adel' }, guardian: { ar: 'أ/ عادل رزق', en: 'Mr. Adel Rizk' }, birthday: { ar: '٢٢ يوليو', en: 'Jul 22' }, hist: mkHist(13, 1), bdayIso: '2016-07-22', motherName: 'م/ فيبي', motherPhone: '+201555000003', kidPhone: '+201555000099', coins: 52 },
    { id: 'k4', cls: 'sky', streak: 0, note: false, name: { ar: 'بيتر أشرف', en: 'Peter Ashraf' }, guardian: { ar: 'أ/ أشرف وجيه', en: 'Mr. Ashraf Waguih' }, birthday: { ar: '٩ يناير', en: 'Jan 9' }, hist: mkHist(17, 0) },
    { id: 'k5', cls: 'sky', streak: 0, note: false, name: { ar: 'كاراس فؤاد', en: 'Karas Fouad' }, guardian: { ar: 'أ/ فؤاد حنا', en: 'Mr. Fouad Hanna' }, birthday: { ar: '١١ مايو', en: 'May 11' }, hist: mkHist(15, 0) },
    { id: 'k6', cls: 'sky', streak: 0, note: false, name: { ar: 'مريم إيهاب', en: 'Mariam Ehab' }, guardian: { ar: 'أ/ إيهاب شكري', en: 'Mr. Ehab Shokry' }, birthday: { ar: '٢٥ نوفمبر', en: 'Nov 25' }, hist: mkHist(16, 0), bdayIso: '2016-11-25' },
    { id: 'k7', cls: 'mint', streak: 4, note: true, name: { ar: 'فريدة هاني', en: 'Farida Hany' }, guardian: { ar: 'أ/ هاني زكي', en: 'Mr. Hany Zaki' }, birthday: { ar: '٧ أبريل', en: 'Apr 7' }, hist: mkHist(12, 4), bdayIso: '2017-04-07', motherName: 'م/ نانسي', motherPhone: '+201555000004', coins: 18 },
    { id: 'k8', cls: 'mint', streak: 0, note: false, name: { ar: 'جورج رأفت', en: 'George Rafat' }, guardian: { ar: 'أ/ رأفت سيدهم', en: 'Mr. Rafat Sidhom' }, birthday: { ar: '٢٨ نوفمبر', en: 'Nov 28' }, hist: mkHist(15, 0), bdayIso: '2017-11-28' },
    { id: 'k9', cls: 'mint', streak: 0, note: false, name: { ar: 'كيرا سامح', en: 'Kira Sameh' }, guardian: { ar: 'أ/ سامح بطرس', en: 'Mr. Sameh Botros' }, birthday: { ar: '١٩ سبتمبر', en: 'Sep 19' }, hist: mkHist(17, 0) },
    { id: 'k10', cls: 'mint', streak: 1, note: false, name: { ar: 'أنطون مجدي', en: 'Anton Magdy' }, guardian: { ar: 'أ/ مجدي فهيم', en: 'Mr. Magdy Faheem' }, birthday: { ar: '٢ فبراير', en: 'Feb 2' }, hist: mkHist(14, 1) },
    { id: 'k11', cls: 'mint', streak: 0, note: false, name: { ar: 'ديمة وائل', en: 'Dima Wael' }, guardian: { ar: 'أ/ وائل لمعي', en: 'Mr. Wael Lamai' }, birthday: { ar: '٢٨ أغسطس', en: 'Aug 28' }, hist: mkHist(16, 0) },
    { id: 'k12', cls: 'mint', streak: 0, note: false, name: { ar: 'ماركو إسحاق', en: 'Marco Ishaq' }, guardian: { ar: 'أ/ إسحاق عزيز', en: 'Mr. Ishaq Aziz' }, birthday: { ar: '٥ يونيو', en: 'Jun 5' }, hist: mkHist(15, 0) },
    { id: 'k13', cls: 'yellow', streak: 0, note: false, name: { ar: 'نور أبانوب', en: 'Nour Abanoub' }, guardian: { ar: 'أ/ أبانوب سمير', en: 'Mr. Abanoub Samir' }, birthday: { ar: '١٤ أكتوبر', en: 'Oct 14' }, hist: mkHist(16, 0), bdayIso: '2017-10-14' },
    { id: 'k14', cls: 'yellow', streak: 1, note: false, name: { ar: 'تيا كيرلس', en: 'Tia Kirollos' }, guardian: { ar: 'أ/ كيرلس عوض', en: 'Mr. Kirollos Awad' }, birthday: { ar: '١ نوفمبر', en: 'Nov 1' }, hist: mkHist(13, 1), bdayIso: '2018-11-01' },
    { id: 'k15', cls: 'yellow', streak: 0, note: false, name: { ar: 'يوليا شادي', en: 'Yulia Shady' }, guardian: { ar: 'أ/ شادي فتحي', en: 'Mr. Shady Fathy' }, birthday: { ar: '٢٤ ديسمبر', en: 'Dec 24' }, hist: mkHist(17, 0), bdayIso: '2016-12-24' },
    { id: 'k16', cls: 'yellow', streak: 0, note: false, name: { ar: 'مينا رفيق', en: 'Mina Rafik' }, guardian: { ar: 'أ/ رفيق غالي', en: 'Mr. Rafik Ghaly' }, birthday: { ar: '١٦ فبراير', en: 'Feb 16' }, hist: mkHist(15, 0) },
    { id: 'k17', cls: 'yellow', streak: 0, note: true, name: { ar: 'سيلا فادي', en: 'Sila Fady' }, guardian: { ar: 'أ/ فادي مرقس', en: 'Mr. Fady Morcos' }, birthday: { ar: '٨ يونيو', en: 'Jun 8' }, hist: mkHist(14, 0) },
    { id: 'k18', cls: 'yellow', streak: 0, note: false, name: { ar: 'توني هشام', en: 'Tony Hesham' }, guardian: { ar: 'أ/ هشام صليب', en: 'Mr. Hesham Salib' }, birthday: { ar: '٢٠ أبريل', en: 'Apr 20' }, hist: mkHist(16, 0) },
    { id: 'k19', cls: 'purple', streak: 1, note: false, name: { ar: 'أليكس نبيل', en: 'Alex Nabil' }, guardian: { ar: 'أ/ نبيل حبيب', en: 'Mr. Nabil Habib' }, birthday: { ar: '١٢ يناير', en: 'Jan 12' }, hist: mkHist(13, 1) },
    { id: 'k20', cls: 'purple', streak: 0, note: false, name: { ar: 'ميلار رامي', en: 'Milar Ramy' }, guardian: { ar: 'أ/ رامي توفيق', en: 'Mr. Ramy Tawfik' }, birthday: { ar: '٣٠ مايو', en: 'May 30' }, hist: mkHist(15, 0) },
    { id: 'k21', cls: 'purple', streak: 0, note: false, name: { ar: 'جاسمين عاطف', en: 'Jasmine Atef' }, guardian: { ar: 'أ/ عاطف لبيب', en: 'Mr. Atef Labib' }, birthday: { ar: '٤ سبتمبر', en: 'Sep 4' }, hist: mkHist(17, 0) },
    { id: 'k22', cls: 'purple', streak: 0, note: false, name: { ar: 'رافائيل ماجد', en: 'Rafael Maged' }, guardian: { ar: 'أ/ ماجد فريد', en: 'Mr. Maged Farid' }, birthday: { ar: '٢٥ مارس', en: 'Mar 25' }, hist: mkHist(14, 0) },
    { id: 'k23', cls: 'purple', streak: 0, note: false, name: { ar: 'ناتالي بهاء', en: 'Natalie Bahaa' }, guardian: { ar: 'أ/ بهاء ذكي', en: 'Mr. Bahaa Zaki' }, birthday: { ar: '١٧ يوليو', en: 'Jul 17' }, hist: mkHist(16, 0) },
    { id: 'k24', cls: 'purple', streak: 0, note: false, name: { ar: 'ديفيد مينا', en: 'David Mina' }, guardian: { ar: 'أ/ مينا عياد', en: 'Mr. Mina Ayyad' }, birthday: { ar: '٦ أكتوبر', en: 'Oct 6' }, hist: mkHist(15, 0) },
];

interface Perms { viewAtt: boolean; recAtt: boolean; guardian: boolean; notes: boolean; export: boolean; users: boolean; msgs: boolean; coins: boolean; comp: boolean; nurseryFam?: boolean; siblings?: boolean }
const NO_PERMS: Perms = { viewAtt: false, recAtt: false, guardian: false, notes: false, export: false, users: false, msgs: false, coins: false, comp: false };
const ALL_PERMS: Perms = { viewAtt: true, recAtt: true, guardian: true, notes: true, export: true, users: true, msgs: true, coins: true, comp: true, nurseryFam: true, siblings: true };
const SERVANT_PERMS: Perms = { ...NO_PERMS, viewAtt: true, recAtt: true };
interface SrvUser { nameEnMissing?: boolean; id: string; staffId?: string; sex?: string; dob?: string; name: { ar: string; en: string }; cls: string | null; full: boolean; blocked: boolean; perms: Perms; role?: string; kid?: string; email?: string; leader?: boolean; leaderStage?: string; leaderSex?: string; act?: { marks: number; last: string } }
const INIT_USERS: SrvUser[] = [
    { id: 'u1', name: { ar: 'بشوي عادل', en: 'Beshoy Adel' }, cls: 'sky', full: false, blocked: false, perms: { ...SERVANT_PERMS }, email: 'beshoy.demo@mail.com' },
    { id: 'u2', name: { ar: 'مريم سامي', en: 'Mariam Samy' }, cls: 'mint', full: false, blocked: false, perms: { ...SERVANT_PERMS, guardian: true }, email: 'mariam.demo@mail.com' },
    { id: 'u3', name: { ar: 'كيرلس عماد', en: 'Kirollos Emad' }, cls: 'yellow', full: false, blocked: false, perms: { ...SERVANT_PERMS }, email: 'kirollos.demo@mail.com' },
    { id: 'u4', name: { ar: 'مونا فؤاد', en: 'Mona Fouad' }, cls: 'purple', full: false, blocked: true, perms: { ...NO_PERMS } },
    { id: 'u5', name: { ar: 'أبونا / المسؤول', en: 'Fr. / Admin' }, cls: null, full: true, blocked: false, perms: { ...ALL_PERMS } },
];

interface Lesson { id: string; title: { ar: string; en: string }; cls: string | null; date: { ar: string; en: string }; prep: { ar: string; en: string }; done: boolean }
const INIT_LESSONS: Lesson[] = [
    { id: 'l1', title: { ar: 'درس: العبرانيين في أرض مصر', en: 'Lesson: The Hebrews in Egypt' }, cls: 'sky', date: { ar: 'الجمعة ٢٧ نوفمبر', en: 'Friday, Nov 27' }, prep: { ar: 'هات صور موسى النبي + نشيد الافتتاح', en: 'Bring Moses pictures + opening hymn' }, done: true },
    { id: 'l2', title: { ar: 'نشاط: ألعاب روحية', en: 'Activity: spiritual games' }, cls: 'mint', date: { ar: 'الجمعة ٢٧ نوفمبر', en: 'Friday, Nov 27' }, prep: { ar: 'تجهيز كروت الأسئلة', en: 'Prepare question cards' }, done: false },
    { id: 'l3', title: { ar: 'درس: التوبة', en: 'Lesson: repentance' }, cls: 'yellow', date: { ar: 'الجمعة ٤ ديسمبر', en: 'Friday, Dec 4' }, prep: { ar: 'قراءة الدرس + تحضير مثال العشار', en: 'Read the lesson + prepare the example' }, done: false },
    { id: 'l4', title: { ar: 'رحلة: مزار مار جرجس', en: 'Trip: St. George shrine' }, cls: null, date: { ar: 'الجمعة ١١ ديسمبر', en: 'Friday, Dec 11' }, prep: { ar: 'حجز الأتوبيس وقائمة الأسماء', en: 'Book the bus and the name list' }, done: false },
];

// Owner account: no other admin may edit, delete, block or change it (enforced on the server too).
const OWNER_USERNAME = 'OWNER_EMAIL_1';
const ownerLockedFor = (targetId: string, me: string | undefined): boolean => String(targetId || '').trim().toLowerCase() === OWNER_USERNAME && String(me || '').trim().toLowerCase() !== OWNER_USERNAME;
const PUSH_APP_ID: string = 'bc0db7db-2653-4434-ad79-6319feed2305'; // OneSignal App ID, filled when push is switched on
// Unlink this device from the signed-in user (OneSignal), waiting at most 1.5 s so a reload right after is not held up.
const pushUnlink = (): Promise<void> => {
    if (!PUSH_APP_ID) return Promise.resolve();
    const w = window as any; w.OneSignalDeferred = w.OneSignalDeferred || [];
    return Promise.race([
        new Promise<void>(res => { w.OneSignalDeferred.push(async (OS: any) => { try { await OS.logout(); } catch { /* ignore */ } res(); }); }),
        new Promise<void>(res => window.setTimeout(res, 1500)),
    ]);
};
const FOLLOW_STATUS = ['pending', 'called', 'visited'] as const;
type FollowStatus = typeof FOLLOW_STATUS[number];

const BDAY_DAYS: Record<string, number> = { k6: 2, k8: 5, k1: 21, k15: 30, k4: 46, k19: 49 };

const FAKE_HYMNS = [
    { id: 'h1', name: 'تيشوري' },
    { id: 'h2', name: 'أبنوس اوشي' },
    { id: 'h3', name: 'آف نان نان' },
    { id: 'h4', name: 'مرد مزمور التسبحة' },
    { id: 'h5', name: 'أليلويا فاي بيهوي' },
];
const FAKE_PROG: Record<string, string[]> = { k1: ['h1', 'h2'], k2: ['h1'], k4: ['h1', 'h2', 'h3'], k7: ['h2'], k9: ['h1', 'h4'] };

const INIT_AUDIT = [
    { ar: 'المسؤول حظر مونا فؤاد', en: 'Admin blocked Mona Fouad', when: { ar: '٢٤ نوفمبر، ١:١٠ م', en: 'Nov 24, 1:10 PM' } },
    { ar: 'المسؤول غيّر صلاحية كيرلس عماد لـ تحضير بس', en: 'Admin set Kirollos Emad to attendance only', when: { ar: '٢٢ نوفمبر، ٧:٤٥ م', en: 'Nov 22, 7:45 PM' } },
    { ar: 'المسؤول أضاف مريم سامي كأستاذة', en: 'Admin added Mariam Samy as a teacher', when: { ar: '٢٠ نوفمبر، ٦:٠٠ م', en: 'Nov 20, 6:00 PM' } },
];

const WEEK = [18, 20, 17, 21, 19, 22];
const WEEK_LABELS = {
    ar: ['16/10/2026', '23/10/2026', '30/10/2026', '6/11/2026', '13/11/2026', '20/11/2026'],
    en: ['16/10/2026', '23/10/2026', '30/10/2026', '6/11/2026', '13/11/2026', '20/11/2026'],
};
function todayLocalIso(): string { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }

const T = {
    appTitle: { ar: 'مارجرجس غيط العنب', en: 'St. George - Gheit El Enab' },
    appSub: { ar: 'سجل حضور أطفالك بضغطة واحدة', en: 'Mark attendance with one tap' },
    demo: { ar: 'بيانات تجريبية', en: 'Demo data' },
    live: { ar: 'متصل بالشيت', en: 'Linked to the Sheet' },
    loading: { ar: 'بيحمّل...', en: 'Loading...' },
    wrongCreds: { ar: 'اسم المستخدم أو كلمة السر غير صحيحة. برجاء المحاولة مرة أخرى.', en: 'Incorrect username or password. Please try again.' },
    blockedMsg: { ar: 'تم إيقاف هذا الحساب مؤقتًا. برجاء التواصل مع مسؤول الخدمة.', en: 'This account is currently suspended. Please contact the service admin.' },
    unclassHintAdmin: { ar: 'فيه أسر من غير مرحلة وسنة، مش بتظهر في الحضور. حددهم من المسؤول > الأسر.', en: 'Some families have no stage/year and are hidden from attendance. Set them under Admin > Families.' },
    unclassHintUser: { ar: 'أسرتك لسه ملهاش مرحلة وسنة. المسؤول لازم يحددهم الأول.', en: 'Your family has no stage/year yet. The admin must set it first.' },
    sexKidBoy: { ar: 'ولد', en: 'Boy' }, sexKidGirl: { ar: 'بنت', en: 'Girl' },
    sexStaffM: { ar: 'ذكر', en: 'Male' }, sexStaffF: { ar: 'أنثى', en: 'Female' },
    sexPerson: { ar: 'النوع', en: 'Gender' }, ageLbl: { ar: 'العمر', en: 'Age' }, dobLbl: { ar: 'تاريخ الميلاد (يوم/شهر/سنة)', en: 'Date of birth (DD/MM/YYYY)' },
    nameArLbl: { ar: 'الاسم بالعربي (إلزامي)', en: 'Name in Arabic (required)' },
    nameEnLbl: { ar: 'الاسم بالإنجليزي (إلزامي)', en: 'Name in English (required)' },
    errNameArMissing: { ar: 'اكتب الاسم بالعربي', en: 'Enter the Arabic name' },
    errNameArLang: { ar: 'خانة الاسم العربي تقبل حروف عربية بس', en: 'The Arabic name field accepts Arabic letters only' },
    errNameEnMissing: { ar: 'اكتب الاسم بالإنجليزي', en: 'Enter the English name' },
    errNameEnLang: { ar: 'خانة الاسم الإنجليزي تقبل حروف إنجليزية بس', en: 'The English name field accepts English letters only' },
    motherDobLbl: { ar: 'تاريخ ميلاد الأم (اختياري)', en: 'Mother date of birth (optional)' },
    errKidSexReq: { ar: 'لازم تحدد الطفل ولد ولا بنت الأول', en: 'Set the kid as boy or girl first' },
    errFamReq: { ar: 'لازم تختار أسرة للأستاذ الأول', en: 'Choose a family for the teacher first' },
    delFamTeachers: { ar: 'الأساتذة دول مالهمش أسرة تانية', en: 'These teachers have no other family' },
    delFamMoveTo: { ar: 'اختار أسرة ينتقلوا لها قبل الحذف', en: 'Pick a family to move them to before deleting' },
    delFamPick: { ar: '— اختار أسرة —', en: '— Pick a family —' },
    errStaffSexReq: { ar: 'لازم تحدد النوع (ذكر/أنثى) الأول', en: 'Set gender (male/female) first' },
    errMismatch: { ar: 'النوع مش مطابق لنوع الأسرة (ولاد/بنات)', en: 'Gender does not match the family (boys/girls)' },
    errClassIncomplete: { ar: 'الأسرة دي ناقص تصنيفها (مرحلة وسنة وولاد/بنات). كمّلها الأول من الأسر', en: 'This family is incomplete (stage, year, boys/girls). Complete it under Families first' },
    showTemp: { ar: 'إظهار', en: 'Show' }, hideTemp: { ar: 'إخفاء', en: 'Hide' }, closeTemp: { ar: 'إغلاق', en: 'Close' },
    errBadDob: { ar: 'تاريخ الميلاد مش صحيح', en: 'Date of birth is not valid' },
    gapsTitle: { ar: 'بيانات ناقصة للمراجعة', en: 'Missing data to review' },
    connErr: { ar: 'تعذّر الاتصال بالشيت. برجاء المحاولة مرة أخرى.', en: 'Could not reach the sheet. Please try again.' },
    connErrOld: { ar: 'الشيت يحتاج إلى تحديث بسيط من المسؤول.', en: 'The sheet needs a small update from the admin.' },
    newPass: { ar: 'كلمة السر الجديدة', en: 'New password' },
    newPass2: { ar: 'تأكيد كلمة السر', en: 'Confirm password' },
    mustChange: { ar: 'لازم تغيّر كلمة السر الافتراضية أول مرة', en: 'You must change the default password on first login' },
    changePass: { ar: 'تغيير كلمة السر', en: 'Change password' },
    passWeak: { ar: 'كلمة السر لازم ٦ حروف على الأقل', en: 'Password needs at least 6 characters' },
    forgotLink: { ar: 'نسيت كلمة السر؟', en: 'Forgot your password?' },
    forgotTitle: { ar: 'استرجاع كلمة السر', en: 'Reset password' },
        forgotSub: { ar: 'اكتب إيميل حسابك.', en: 'Enter your account email.' },
    fgEmailLbl: { ar: 'الإيميل', en: 'Email' },
        fgSentTo: { ar: 'لو الإيميل ده ينفع يتسترجع، بعتنا كود من ٦ أرقام. اكتبه أو الصقه هنا.', en: 'If this email can be reset, we sent a 6-digit code. Type or paste it here.' },
    fgContinue: { ar: 'متابعة', en: 'Continue' },
    fgResendIn: { ar: 'إعادة الإرسال بعد', en: 'Resend code in' },
    fgResend: { ar: 'ابعت الكود تاني', en: 'Resend code' },
    fgResent: { ar: 'اتبعت كود جديد (لو الإيميل صح).', en: 'A new code was sent (if the email is right).' },
    fgChangeEmail: { ar: 'تغيير الإيميل', en: 'Change email' },
    fgNewPassSub: { ar: 'اختار كلمة سر جديدة.', en: 'Choose a new password.' },
    chgEmailBtn: { ar: 'تغيير إيميل الدخول', en: 'Change login email' },
    chgEmailLbl: { ar: 'الإيميل الجديد', en: 'New email' },
    chgEmailSave: { ar: 'حفظ وتسجيل خروج المستخدم', en: 'Save and sign the user out' },
    chgEmailWarn: { ar: 'هيتسجل خروج المستخدم من كل أجهزته ويدخل بالإيميل الجديد وكلمة سره الحالية.', en: 'The user is signed out everywhere and signs in with the new email and the same password.' },
    chgEmailTaken: { ar: 'الإيميل ده مستخدم في حساب تاني', en: 'That email is already used by another account' },
    chgEmailSame: { ar: 'ده نفس الإيميل الحالي', en: 'That is already the current email' },
    chgEmailOk: { ar: 'اتغير الإيميل وتم تسجيل خروج المستخدم', en: 'Email changed and the user was signed out' },
    chgEmailOnly: { ar: 'تغيير الإيميل للمالك فقط', en: 'Only the owner can change this' },
    sendCode: { ar: 'ابعت الكود', en: 'Send code' },
        forgotAnswer: { ar: 'لو الإيميل ده مسجل لحساب ينفع يتسترجع، هيوصله كود لإعادة تعيين كلمة السر. غير كده تواصل مع المسؤول.', en: 'If this email belongs to an account that can be reset here, a reset code has been sent to it. Otherwise please contact the admin.' },
    codeLbl: { ar: 'الكود (٦ أرقام)', en: 'Code (6 digits)' },
    resetBtn: { ar: 'غيّر كلمة السر', en: 'Change password' },
    backLogin: { ar: 'رجوع لتسجيل الدخول', en: 'Back to sign in' },
    resetDone: { ar: 'تم تغيير كلمة السر. سجّل دخولك بالكلمة الجديدة.', en: 'Password changed. Sign in with the new one.' },
    errEmailShape: { ar: 'اكتب الإيميل بشكل صحيح، مثال: name@gmail.com', en: 'Enter a valid email, for example name@gmail.com' },
    errCode6: { ar: 'الكود ٦ أرقام', en: 'The code is 6 digits' },
    errCodeBad: { ar: 'الكود غلط أو انتهت صلاحيته', en: 'The code is wrong or has expired' },
    errCodeLocked: { ar: 'محاولات كتير غلط. استنى ١٥ دقيقة وجرب تاني', en: 'Too many wrong tries. Wait 15 minutes and try again' },
    errPassBlank: { ar: 'كلمة السر مينفعش تبقى فاضية أو مسافات', en: 'The password cannot be empty or spaces' },
    errPassLong: { ar: 'كلمة السر أطول من ٦٤ حرف', en: 'The password is longer than 64 characters' },
    errPassDefault: { ar: 'مينفعش تستخدم كلمة السر المؤقتة 123456', en: 'You cannot use the temporary password 123456' },
    errPassSame: { ar: 'كلمة السر الجديدة زي القديمة', en: 'The new password is the same as the old one' },
    passWeak8: { ar: 'كلمة السر لازم ٨ حروف على الأقل', en: 'Password needs at least 8 characters' },
    passMismatch: { ar: 'كلمتا السر مش زي بعض', en: 'Passwords do not match' },
    addName: { ar: 'الاسم', en: 'Name' },
    addUsername: { ar: 'الإيميل (اسم الدخول)', en: 'Email (login)' },
    tempPass: { ar: 'كلمة سر مؤقتة', en: 'Temporary password' },
    createUser: { ar: 'إنشاء الحساب', en: 'Create account' },
    servant: { ar: 'أستاذ', en: 'Teacher' },
    admin: { ar: 'مسؤول', en: 'Admin' },
    phone: { ar: 'اسم المستخدم', en: 'Username' },
    password: { ar: 'كلمة السر', en: 'Password' },
    signIn: { ar: 'دخول', en: 'Sign in' },
    rememberMe: { ar: 'تذكرني على الجهاز ده (سنة)', en: 'Remember me on this device (1 year)' },
    loginHint: { ar: 'كل أستاذ يشوف الفصل بتاعه بس', en: 'Each teacher sees only their own class' },
    demoCreds: { ar: 'للتجربة: admin / admin', en: 'Demo login: admin / admin' },
    back: { ar: 'رجوع', en: 'Back' },
    tileUsers: { ar: 'المستخدمين والصلاحيات', en: 'Users & permissions' },
    tileSrvAtt: { ar: 'حضور الأساتذة', en: 'Teacher attendance' },
    tileLessons: { ar: 'الدروس والأنشطة', en: 'Lessons & activities' },
    tileFollow: { ar: 'الافتقاد', en: 'Follow-up' },
    tileDcheck: { ar: 'مراجعة البيانات', en: 'Data check' },
    dcheckSub: { ar: 'تسجيلات غريبة بتحتاج مراجعة', en: 'Odd records to review' },
    alertsTitle: { ar: 'تنبيهات البيانات', en: 'Data alerts' },
    alertsSub: { ar: 'كل تنبيه بيقول السبب — راجعه وقرر', en: 'Each alert shows the reason — review and decide' },
    tileEvents: { ar: 'الفعاليات', en: 'Events' },
    eventsSub: { ar: 'رحلة أو مسابقة أو إجازة وتأثيرها على الحضور', en: 'Trips, contests, holidays and how they change attendance' },
    notifTitle: { ar: 'الإشعارات', en: 'Notifications' },
    notifMore: { ar: 'المزيد', en: 'More' },
    notifGo: { ar: 'افتح', en: 'Open' },
    notifEmpty: { ar: 'مفيش إشعارات لسه', en: 'No notifications yet' },
    notifMarkAll: { ar: 'علّم الكل مقروء', en: 'Mark all read' },
    pushEnable: { ar: 'فعّل إشعارات الموبايل', en: 'Turn on phone notifications' },
    pushOn: { ar: 'إشعارات الموبايل شغالة على الجهاز ده ✅', en: 'Phone notifications are on for this device ✅' },
    pushBlocked: { ar: 'الإشعارات متقفولة من إعدادات المتصفح. افتحها من هناك.', en: 'Notifications are blocked in browser settings.' },
    pushIos: { ar: 'على الآيفون: افتح الموقع في المتصفح، اضغط مشاركة ثم «إضافة للشاشة الرئيسية»، وافتحه من الأيقونة، وبعدين فعّل الإشعارات.', en: 'On iPhone: open the site in your browser, tap Share, Add to Home Screen, open it from the icon, then turn notifications on.' },
    tileAssign: { ar: 'تكليف الأسر', en: 'Family assignments' },
    tileCompAccess: { ar: 'صلاحيات المسابقة', en: 'Contest access' },
    compAccessSub: { ar: 'حدد لكل أستاذ الأسر الإضافية اللي يشوفها في المسابقة', en: 'Pick the extra families each teacher can see in the contest' },
    compAccessAssigned: { ar: 'أسر مكلف بها', en: 'Assigned families' },
    compAccessExtra: { ar: 'أسر إضافية في المسابقة', en: 'Extra families in the contest' },
    assignSub: { ar: 'حدد استاذ مدارس الأحد واستاذ الألحان لكل أسرة وصلاحيات كل واحد فيهم', en: 'Pick the Sunday-school and hymns teacher for each family and what each may do' },
    permAll: { ar: 'كل الصلاحيات', en: 'Everything' },
    leaderChip: { ar: 'أمين خدمة', en: 'Service lead' },
    ostazLbl: { ar: 'أستاذ', en: 'Ostaz' },
    tasoniLbl: { ar: 'تاسوني', en: 'Tasoni' },
    scopeFamsT: { ar: 'أسر نطاقه', en: 'Families in his scope' },
    scopeFamsTF: { ar: 'أسر نطاقها', en: 'Families in her scope' },
    leaderScopeF: { ar: 'مسؤولة عن أسر', en: 'Leads families of' },
    leaderCreateShort: { ar: 'إنشاء حسابات أساتذة لأسر نطاقه بس', en: 'Creates staff accounts for his scope families only' },
    leaderCreateShortF: { ar: 'إنشاء حسابات أساتذة لأسر نطاقها بس', en: 'Creates staff accounts for her scope families only' },
    leaderInheritedNoteF: { ar: 'أمينة خدمة: صلاحيات الأسر المعلّمة دي جاية من الرتبة نفسها', en: 'Service lead (girls): the marked family powers come from the rank itself' },
    evalT: { ar: 'تقييم النهاردة', en: "Today's evaluation" },
    evalNotePh: { ar: 'ملاحظة (اختياري)', en: 'Note (optional)' },
    parEvalT: { ar: 'تقييمه في الخدمة', en: 'His service evaluation' },
    parNoEval: { ar: 'لسه مفيش تقييم', en: 'No evaluation yet' },
    staffActT: { ar: 'النشاط', en: 'Activity' },
    staffActNone: { ar: 'مفيش نشاط مسجّل في السجلات المحمّلة', en: 'No activity in the loaded records' },
    leaderChipF: { ar: 'أمينة خدمة', en: 'Service lead (girls)' },
    leaderPickHint: { ar: 'اختار المرحلة والفرع اللي هيكون مسؤول عنهم:', en: 'Pick the stage and branch they will lead:' },
    leaderScope: { ar: 'مسؤول عن أسر', en: 'Leads families of' },
    stageLbl: { ar: 'المرحلة', en: 'Stage' },
    yearLbl: { ar: 'السنة', en: 'Year' },
    sexLbl2: { ar: 'ولاد / بنات', en: 'Boys / girls' },
    sexBoys: { ar: 'ولاد', en: 'Boys' },
    sexGirls: { ar: 'بنات', en: 'Girls' },
    addScopedHint: { ar: 'أمين/أمينة الخدمة ينشئ حساب أستاذ لأسر مرحلته وفرعه فقط', en: 'A service lead creates teacher accounts for families of his stage and branch only' },
    leaderNote: { ar: 'أمين الخدمة ليه صلاحية كل الأسر ويقدر يكلّف الأساتذة بيها ويحدد صلاحياتهم', en: 'The service lead has authority over every family and can assign teachers and set their powers' },
    noClassesForYou: { ar: 'مفيش أسر متاحة ليك حاليًا — كلم أمين الخدمة أو الأدمن يكلّفك بأسرة', en: 'No families available to you right now - ask the service lead or admin to assign you one' },
    attBestTitle: { ar: 'أفضل حضور', en: 'Best attendance' },
    attBestSub: { ar: 'أكثر ٣ أطفال التزامًا بالحضور', en: 'Top 3 kids by presence' },
    attDaysUnit: { ar: 'يوم', en: 'days' },
    cmtAdd: { ar: '+ تعليق', en: '+ Comment' },
    cmtPh: { ar: 'اكتب تعليقًا لأهل الطفل…', en: 'Write a comment for the parents…' },
    commentsLbl: { ar: 'تعليقات الأطفال', en: 'Child comments' },
    noteVisLbl: { ar: 'الأهل يشوفوها', en: 'Visible to parents' },
    generalLbl: { ar: 'عامة', en: 'General' },
    noTeacher: { ar: '— بدون —', en: '- None -' },
    tileBdays: { ar: 'أعياد الميلاد', en: 'Birthdays' },
    tileBroadcast: { ar: 'رسالة للأهالي', en: 'Message parents' },
    tilePoints: { ar: 'النقط والجوائز', en: 'Points & rewards' },
    tileSettings: { ar: 'الإعدادات والنسخ', en: 'Settings & backup' },
    tileReports: { ar: 'التقارير', en: 'Reports' },
    tilePerms: { ar: 'الصلاحيات', en: 'Permissions' },
    permsSub: { ar: 'مين يقدر يعمل إيه (للاطلاع فقط)', en: 'Who can do what (view only)' },
    tileFiles: { ar: 'مدة حفظ الملفات', en: 'How long files are kept' },
    filesSub: { ar: 'حدد المدة اللي كل ملفات التطبيق بتفضل فيها قبل ما تتمسح', en: 'Choose how long all files in the app stay before they are deleted' },
    tileSched: { ar: 'خدمة النهاردة ومواعيد الأسر', en: "Today's service & family times" },
    schedSub: { ar: 'شوف خدمة النهاردة، حدد مواعيد كل أسرة، وألغي خدمة', en: 'See today\'s service, set each family\'s times, cancel a service' },
    perm_viewAtt: { ar: 'مشاهدة الحضور', en: 'View attendance' },
    perm_recAtt: { ar: 'تسجيل الحضور', en: 'Record attendance' },
    perm_guardian: { ar: 'بيانات الأهالي', en: 'Guardian contacts' },
    perm_notes: { ar: 'الملاحظات الخاصة', en: 'Private notes' },
    perm_export: { ar: 'تصدير التقارير', en: 'Export reports' },
    perm_users: { ar: 'إدارة المستخدمين', en: 'Manage users' },
    perm_msgs: { ar: 'إرسال رسائل', en: 'Send messages' },
    perm_siblings: { ar: 'إدارة الإخوة', en: 'Manage siblings' },
    perm_nurseryFam: { ar: 'إضافة أسر في الحضانة', en: 'Add nursery families' },
    perm_coins: { ar: 'إضافة الكوينز', en: 'Give coins' },
    hymnGroupT: { ar: 'مجموعة الألحان', en: 'Hymns group' },
    hymnAllKidsGroup: { ar: 'مجموعة كل الأطفال', en: 'All-children group' },
    hymnAllGroupNote: { ar: 'المجموعة دي بتشمل كل الأطفال تلقائيًا — اختار بس الأستاذ المسؤول عنها', en: 'This group includes every child automatically — just pick the responsible teacher' },
    hymnSession: { ar: 'حصة الألحان', en: 'Hymns session' },
    hymnLessonPh: { ar: 'اسم درس الألحان', en: 'Hymn lesson name' },
    hymnPresent: { ar: 'حضر', en: 'Present' },
    hymnAbsent: { ar: 'غاب', en: 'Absent' },
    dayLog: { ar: 'سجل اليوم', en: 'Day log' },
    dayLogSub: { ar: 'اختار التاريخ وشوف الدروس والمسؤولين والحضور والملاحظات', en: 'Pick a date to see lessons, responsible teachers, attendance and notes' },
    lessonLbl: { ar: 'الدرس', en: 'Lesson' },
    respLbl: { ar: 'المسؤول', en: 'Responsible' },
    recByLbl: { ar: 'سجّل', en: 'Recorded by' },
    notesLbl: { ar: 'ملاحظات اليوم', en: 'Day notes' },
    addNotePh: { ar: 'اكتب ملاحظة عن اليوم…', en: 'Write a note about the day…' },
    noDayData: { ar: 'مفيش تسجيل في اليوم ده', en: 'Nothing recorded that day' },
    hymnAttLbl: { ar: 'حضور الألحان', en: 'Hymns attendance' },
    hymnTeacherLbl: { ar: 'الأستاذ المسؤول', en: 'Assigned teacher' },
    hymnNoTeacher: { ar: 'لسه مفيش أستاذ متعين', en: 'No teacher assigned yet' },
    hymnAllKids: { ar: 'كل أطفال الأسرة', en: 'All family kids' },
    hymnPickKids: { ar: 'تحديد الأطفال', en: 'Pick kids' },
    hymnEnrolled: { ar: 'مشترك في الألحان', en: 'In the hymns group' },
    qRound: { ar: 'السؤال رقم', en: 'Question no.' },
    qShuffleHint: { ar: 'علّم على الإجابة الصح، والنظام هيخلط مكانها لوحده عند الحفظ', en: 'Mark the correct answer; the system shuffles its place on save' },
    classAssign: { ar: 'الفصل المسؤول عنه', en: 'Assigned class' },
    tapToEdit: { ar: 'اضغط على أي مستخدم لتعديل صلاحياته', en: 'Tap a user to edit permissions' },
    srvAttSub: { ar: 'سجل حضور الأساتذة النهارده', en: "Record today's teacher attendance" },
    saveSrv: { ar: 'حفظ حضور الأساتذة', en: 'Save teacher attendance' },
    prep: { ar: 'التحضير', en: 'Prep' },
    prepared: { ar: 'تم التحضير', en: 'Prepared' },
    notYet: { ar: 'لسه', en: 'Pending' },
    addLesson: { ar: 'إضافة درس أو نشاط +', en: 'Add lesson or activity +' },
    followSub: { ar: 'الأطفال اللي غابوا ومحتاجين افتقاد', en: 'Absent kids who need a follow-up' },
    stPending: { ar: 'لسه', en: 'Pending' },
    stCalled: { ar: 'اتصلنا', en: 'Called' },
    stVisited: { ar: 'اتزار', en: 'Visited' },
    daysLeft: { ar: 'باقي', en: 'in' },
    daysUnit: { ar: 'يوم', en: 'days' },
    bcTo: { ar: 'لأهالي فصل', en: 'To parents of' },
    bcAll: { ar: 'كل الفصول', en: 'All classes' },
    bcPh: { ar: 'اكتب الرسالة هنا...', en: 'Write the message here...' },
    bcSend: { ar: 'تجهيز الرسالة', en: 'Prepare message' },
    bcNote: { ar: 'الرسالة بتتجهز هنا وتتبعت بإيدك، مفيش إرسال أوتوماتيك', en: 'The message is prepared here and sent by you, nothing automatic' },
    bcDone: { ar: 'الرسالة جاهزة للإرسال', en: 'Message ready to send' },
    ptsUnit: { ar: 'نقطة', en: 'pts' },
    award: { ar: '+٥', en: '+5' },
    pointsSub: { ar: 'نقط تشجيع على المواظبة', en: 'Reward points for consistency' },
    autoBackup: { ar: 'نسخ احتياطي تلقائي كل أسبوع', en: 'Automatic weekly backup' },
    offlineMode: { ar: 'يشتغل بدون نت ويرفع بعدين', en: 'Works offline, syncs later' },
    exportExcel: { ar: 'تصدير CSV (يفتح في Excel)', en: 'Export CSV (opens in Excel)' },
    exportPdf: { ar: 'تصدير PDF', en: 'Export PDF' },
    exportNote: { ar: 'التقرير بيتعمل من البيانات الحالية: CSV بينزل ملف يفتح في Excel، وPDF بيفتح صفحة طباعة', en: 'Reports build from current data: CSV downloads a file Excel opens, PDF opens a print page' },
    repCols: { ar: 'الاسم,الأسرة,حاضر,غائب,إجمالي الأيام,نسبة الحضور', en: 'Name,Class,Present,Absent,Total days,Attendance rate' },
    noPerms: { ar: 'مفيش صلاحية تصدير للحساب ده', en: 'This account has no export permission' },
    exportReportsT: { ar: 'تصدير التقارير', en: 'Export reports' },
    perClass: { ar: 'حضور كل فصل', en: 'Attendance by class' },
    topKids: { ar: 'أكثر الأطفال مواظبة', en: 'Most consistent kids' },
    today: { ar: 'حضور النهارده', en: "Today's attendance" },
    histLegend: { ar: 'آخر ٥ مرات', en: 'Last 5 times' },
    histP: { ar: 'حاضر', en: 'present' },
    histA: { ar: 'غايب', en: 'absent' },
    histDir: { ar: 'الأحدث على الشمال', en: 'latest on the right' },
    yourClass: { ar: 'فصلك', en: 'Your class' },
    searchPh: { ar: 'دوّر بالاسم أو الكود...', en: 'Search by name or ID...' },
    searchFamPh: { ar: 'دوّر بالاسم...', en: 'Search by name...' },
    searchStaffPh: { ar: 'دوّر بالاسم أو الـ ID...', en: 'Search by name or ID...' },
    staffFams: { ar: 'الأسر المكلّف بيها', en: 'Assigned families' },
    staffNoFams: { ar: 'لسه مش متكلّف بأسرة', en: 'No family assigned yet' },
    staffPermsT: { ar: 'الصلاحيات', en: 'Permissions' },
    noSearchResults: { ar: 'مفيش نتائج بالاسم ده هنا', en: 'No names match here' },
    parStaffT: { ar: 'الأساتذة المسؤولين عنه', en: 'His teachers' },
    parNoStaff: { ar: 'لسه مفيش أستاذ متكلّف على أسرته', en: 'No teacher assigned to his family yet' },
    parContestsT: { ar: 'المسابقات اللي شارك فيها', en: 'Contests he joined' },
    parTop3: { ar: 'أول ٣ مراكز', en: 'Top 3' },
    parYourKid: { ar: 'ابنك', en: 'your child' },
    parNoContests: { ar: 'لسه مشاركش في مسابقات لسه', en: 'No contests yet' },
    parPtsUnit: { ar: 'نقطة', en: 'pts' },
    present: { ar: 'حاضر', en: 'Present' },
    absent: { ar: 'غايب', en: 'Absent' },
    presentOf: { ar: 'حاضر من', en: 'present of' },
    parFromT: { ar: 'من', en: 'From' },
    parToT: { ar: 'إلى', en: 'To' },
    parApplyT: { ar: 'عرض', en: 'Show' },
    parNoInRange: { ar: 'مفيش اجتماعات في الفترة دي', en: 'No meetings in this range' },
    parStripHint: { ar: 'الأحدث أولًا', en: 'newest first' },
    parAttScope: { ar: 'اجتماعات مدارس الأحد المسجّلة بس', en: 'Recorded Sunday school meetings only' },
    parEvHint: { ar: 'اختار يوم واحد من الأيام اللي فيها بيانات', en: 'Pick one day from the days that have records' },
    parEvDay: { ar: 'اليوم', en: 'Day' },
    parTodayChip: { ar: 'النهاردة', en: 'Today' },
    parNoEventsDay: { ar: 'مفيش أحداث في اليوم ده', en: 'No activity on this day' },
    parHymnNoDay: { ar: 'مفيش نشاط ألحان في اليوم ده', en: 'No hymns activity on this day' },
    parHymnProg: { ar: 'حفظ', en: 'Memorized' },
    parHymnOf: { ar: 'من', en: 'of' },
    parRangeBad: { ar: 'تاريخ النهاية قبل تاريخ البداية', en: 'End date is before the start date' },
    tapHint: { ar: 'اضغط حاضر أو غايب', en: 'Tap present or absent' },
    save: { ar: 'حفظ حضور النهارده', en: "Save today's attendance" },
    savedOk: { ar: 'اتحفظ الحضور', en: 'Attendance saved' },
    conflictMsg: { ar: 'فيه تغييرات اتعملت من غير نت والسيستم رفضها لما النت رجع (مثلا الصلاحية اتغيرت). راجعها وسجلها تاني لو محتاج', en: 'Some changes made offline were rejected by the server on sync (for example a permission changed). Please review and redo if needed' },
    conflictOk: { ar: 'تمام', en: 'OK' },
    offlineMsg: { ar: 'مفيش نت — شغال على آخر نسخة محفوظة على الموبايل، وأي تغيير هيتسجل هنا', en: 'Offline — working from the last saved copy on this device; changes are queued here' },
    queuedMsg: { ar: 'اتسجل على الموبايل — هيتحفظ في الشيت أول ما النت يرجع', en: 'Saved on this device — it will sync to the sheet when the connection is back' },
    syncedMsg: { ar: 'النت رجع واتحفظ كل حاجة في الشيت', en: 'Back online — everything synced to the sheet' },
    createdOk: { ar: 'اتعمل الحساب بنجاح', en: 'Account created' },
    createdNote: { ar: 'اديله البيانات دي — أول دخول هيطلب منه يغير الباسورد', en: 'Give them these credentials — their first login will ask for a new password' },
    scanQr: { ar: 'مسح QR', en: 'Scan QR' },
    qrTitle: { ar: 'امسح كود الطفل', en: "Scan the kid's code" },
    qrHint: { ar: 'وجّه الكاميرا على الكود بتاع الطفل', en: 'Point the camera at the kid\'s code' },
    qrSim: { ar: 'محاكاة مسح ناجح', en: 'Simulate a scan' },
    close: { ar: 'قفل', en: 'Close' },
    kidPage: { ar: 'صفحة الطفل', en: 'Kid profile' },
    alert3: { ar: 'غاب ٤ مرات ورا بعض، كلم ولي الأمر', en: 'Missed 4 times in a row, call the guardian' },
    rate: { ar: 'نسبة الحضور', en: 'Attendance rate' },
    daysP: { ar: 'يوم حضور', en: 'days present' },
    daysA: { ar: 'يوم غياب', en: 'days absent' },
    guardian: { ar: 'ولي الأمر', en: 'Guardian' },
    call: { ar: 'اتصال', en: 'Call' },
    notes: { ar: 'ملاحظات (للمسؤول بس)', en: 'Notes (admin only)' },
    noteBody: { ar: 'عنده حساسية من الفول السوداني. بابا مسافر شغل، التواصل مع ماما.', en: 'Peanut allergy. Dad travels for work, contact mom.' },
    noContactPerm: { ar: 'مفيش رقم ولي أمر مسجل لسه', en: 'No guardian phone recorded yet' },
    phoneOf: { ar: 'من', en: 'of' },
    countryOther: { ar: 'أخرى +', en: 'Other +' },
    recent: { ar: 'آخر الحضور', en: 'Recent attendance' },
    stats: { ar: 'الإحصائيات', en: 'Stats' },
    svcRate: { ar: 'حضور آخر جمعة', en: 'Last Friday' },
    kidsCount: { ar: 'طفل مسجل', en: 'kids registered' },
    alertCount: { ar: 'تنبيه غياب', en: 'absence alerts' },
    chartTitle: { ar: 'حضور آخر ٦ أسابيع', en: 'Last 6 weeks' },
    bdTitle: { ar: 'أعياد ميلاد الأسبوع الجاي', en: 'Birthdays next week' },
    bdMonth: { ar: 'أعياد ميلاد الشهر الجاي (٣٠ يوم)', en: 'Birthdays, next 30 days' },
    noBdays: { ar: 'مفيش أعياد ميلاد الشهر ده', en: 'No birthdays this month' },
    noBdaysWeek: { ar: 'مفيش أعياد ميلاد الأسبوع الجاي', en: 'No birthdays next week' },
    noBdays30: { ar: 'مفيش أعياد ميلاد في التلاتين يوم الجايين', en: 'No birthdays in the next 30 days' },
    streakTitle: { ar: 'غابوا مرات ورا بعض', en: 'Missed in a row' },
    alertSetT: { ar: 'تنبيه الغياب المتتالي', en: 'Consecutive-absence alert' },
    alertSetSub: { ar: 'التنبيه يظهر لما طفل يغيب العدد ده من المرات ورا بعض (أيام مش متسجلة مش بتتحسب غياب)', en: 'Alert shows after this many consecutive misses (unmarked days do not count)' },
    alertSave: { ar: 'حفظ', en: 'Save' },
    report: { ar: 'عرض تقرير الشهر', en: 'View monthly report' },
    hideReport: { ar: 'إخفاء التقرير', en: 'Hide report' },
    reportTitle: { ar: 'تقرير شهر نوفمبر', en: 'November report' },
    adminPanel: { ar: 'لوحة تحكم المسؤول', en: 'Admin dashboard' },
    adminSub: { ar: 'إدارة الخدمة كلها من مكان واحد', en: 'Manage the whole service in one place' },
    kidsTile: { ar: 'الأطفال', en: 'Kids' },
    servantsTile: { ar: 'الأساتذة', en: 'Teachers' },
    classesTile: { ar: 'الفصول', en: 'Classes' },
    reportsTile: { ar: 'كل التقارير', en: 'All reports' },
    servantsPerms: { ar: 'المستخدمين وصلاحياتهم', en: 'Users and permissions' },
    block: { ar: 'حظر', en: 'Block' },
    unblock: { ar: 'فك الحظر', en: 'Unblock' },
    makeFull: { ar: 'صلاحية كاملة', en: 'Make full' },
    makeAtt: { ar: 'تحضير بس', en: 'Attendance only' },
    blockedTag: { ar: 'محظور', en: 'Blocked' },
    auditTitle: { ar: 'سجل العمليات', en: 'Audit log' },
    auditSub: { ar: 'كل حركة بتتسجل في جدول Google Sheets', en: 'Every action is recorded in the Google Sheet' },
    addServant: { ar: 'إضافة أستاذ +', en: 'Add teacher +' },
    logout: { ar: 'خروج', en: 'Log out' },
    instTitle: { ar: 'تثبّت التطبيق على موبايلك؟', en: 'Install the app on your phone?' },
    instSub: { ar: 'يفتح بسرعة من الشاشة الرئيسية زي أي تطبيق، وبيشتغل حتى من غير إنترنت.', en: 'Opens fast from your home screen like any app, and works even without internet.' },
    instYes: { ar: 'تثبيت', en: 'Install' },
    instLater: { ar: 'مش دلوقتي', en: 'Not now' },
    instIosHow: { ar: 'على الآيفون التثبيت بخطوتين من قايمة المشاركة في المتصفح:', en: 'On iPhone, installing takes two steps from the browser Share menu:' },
    instIos1: { ar: 'دوس على زر المشاركة', en: 'Tap the Share button' },
    instIos2: { ar: 'اختار «إضافة إلى الشاشة الرئيسية»', en: 'Choose "Add to Home Screen"' },
    tileNamesEn: { ar: 'الأسماء بالإنجليزي', en: 'English names' },
    namesEnSub: { ar: 'اكتب الاسم الإنجليزي للأسر والخدمات والمسابقات ودروس الألحان. اللي مش مكتوب بيظهر بالعربي.', en: 'Type the English name of families, services, contests and hymn lessons. Anything left empty shows in Arabic.' },
    namesEnSave: { ar: 'حفظ', en: 'Save' },
    namesFam: { ar: 'الأسر', en: 'Families' },
    namesSvc: { ar: 'الخدمات', en: 'Services' },
    namesComp: { ar: 'المسابقات', en: 'Contests' },
    namesLesson: { ar: 'دروس الألحان', en: 'Hymn lessons' },
    instHow: { ar: 'طريقة التثبيت', en: 'How to install' },
    instOpen: { ar: 'التطبيق متثبت عندك. افتحه من أيقونته على الشاشة الرئيسية.', en: 'The app is installed. Open it from its home-screen icon.' },
    instClose: { ar: 'إغلاق', en: 'Close' },
    updTitle: { ar: 'اتحدّث التطبيق لآخر نسخة', en: 'The app was updated' },
    updBody: { ar: 'فيه شكل جديد وتحسينات: شاشة ترحيب متحركة، أيقونة أسرة القديس مارجرجس، وتنبيه تثبيت التطبيق.', en: 'New look and improvements: animated welcome screen, St George icon, and an install prompt.' },
    instDone: { ar: 'تمام', en: 'Got it' },
    quick: { ar: 'إجراءات سريعة', en: 'Quick actions' },
    newClass: { ar: 'فصل جديد', en: 'New class' },
    addKid: { ar: 'إضافة طفل', en: 'Add kid' },
    msgParents: { ar: 'رسالة للأهالي', en: 'Message parents' },
    fullReport: { ar: 'عرض تقرير الخدمة الكامل', en: 'Open full service report' },
    permAtt: { ar: 'تحضير بس', en: 'Attendance only' },
    permFull: { ar: 'صلاحية كاملة', en: 'Full access' },
    allClasses: { ar: 'كل الفصول', en: 'All classes' },
    demoNote: { ar: 'دي نسخة تجريبية، الزرار ده هيشتغل في النسخة الحقيقية', en: 'Demo only, this action works in the real build' },
    tabs: { attendance: { ar: 'الحضور', en: 'Attendance' }, stats: { ar: 'الإحصائيات', en: 'Stats' }, admin: { ar: 'المسؤول', en: 'Admin' }, comp: { ar: 'المسابقة', en: 'Contest' }, daylog: { ar: 'سجل اليوم', en: 'Day log' } },
    compSub: { ar: 'النقاط بتتجمع من الحضور والتسميع', en: 'Points from attendance and hymns' },
    compRename: { ar: 'تغيير اسم المسابقة', en: 'Rename contest' },
    compTypeLbl: { ar: 'نوع المسابقة', en: 'Contest type' },
    compTypeInd: { ar: 'أفراد', en: 'Individuals' },
    compTypeFam: { ar: 'أسر', en: 'Families' },
    compTimerOpt: { ar: 'تايمر ٢٠ ثانية لكل سؤال', en: '20s timer per question' },
    subsHintInd: { ar: 'دخل اسم كل شخص يشترك', en: 'Add each person who joins' },
    subsHintFam: { ar: 'دخل اسم كل أسرة تشترك', en: 'Add each family that joins' },
    quizTimeUp: { ar: 'انتهى الوقت — السؤال اتفشل', en: "Time's up — question failed" },
    roundLbl: { ar: 'الجولة ', en: 'Round ' },
    compRestartBtn: { ar: 'بدء من جديد', en: 'Restart' },
    compRestartArm: { ar: 'متأكد؟ هتفتح جولة جديدة من الصفر والقديمة تفضل محفوظة — اضغط تاني للتأكيد', en: 'Sure? A fresh round starts from zero, the old one stays saved — tap again to confirm' },
    roundsHistBtn: { ar: 'الجولات السابقة', en: 'Past rounds' },
    delRoundBtn: { ar: 'حذف النتايج', en: 'Delete results' },
    delRoundArmLbl: { ar: 'متأكد من حذف نتايج الجولة دي نهائيًا؟ اضغط تاني للتأكيد', en: 'Permanently delete this round\'s results? Tap again to confirm' },
    addParent: { ar: 'إضافة ولي أمر +', en: 'Add parent +' },
    parentScopeNote: { ar: 'بتضيف وبتدير حسابات أولياء الأمور اللي أنشأتها بنفسك، ولأطفال أسرتك بس', en: 'You add and manage only the parent accounts you created, for children of your own family' },
    fixNoAssign: { ar: 'يحتاج تكليف أسرة', en: 'Needs family assignment' },
    fixClsMismatch: { ar: 'ربط أسرة مختلف عن التكليف', en: 'Binding differs from assignment' },
    quizUsedCnt: { ar: 'سؤال اتفتح', en: 'questions opened' },
    quizAnsCnt: { ar: 'إجابة', en: 'answers' },
    hymnsSub: { ar: 'سجّل حضور حصة الألحان واسم درسها، وتابع التسميع تحت', en: 'Record hymns session attendance and its lesson, recitation below' },
    hymnReciteSec: { ar: 'متابعة التسميع', en: 'Recitation progress' },
    hymnSessionDate: { ar: 'تاريخ الحصة', en: 'Session date' },
    addHymn: { ar: 'إضافة لحن', en: 'Add hymn' },
    hymnNamePh: { ar: 'اسم اللحن الجديد', en: 'New hymn name' },
    noHymns: { ar: 'مفيش ألحان لسه، ضيف أول لحن', en: 'No hymns yet, add the first one' },
    parentTitle: { ar: 'متابعة ابنك', en: 'Your child' },
    parentPoints: { ar: 'نقاط المسابقة', en: 'Contest points' },
    compsT: { ar: 'المسابقات', en: 'Contests' },
    compsSub: { ar: 'دوس على المسابقة وهتفتحلك على طول جاهزة للعب', en: 'Tap a contest, it opens ready to play' },
    compOwnerLbl: { ar: 'ماسكها', en: 'Run by' },
    compSubsN: { ar: 'مشترك', en: 'joined' },
    compAllAuto: { ar: 'كل الأطفال مشتركين فيها تلقائيًا', en: 'All kids are in it automatically' },
    compAddT: { ar: 'مسابقة جديدة', en: 'New contest' },
    compNamePh: { ar: 'اسم المسابقة', en: 'Contest name' },
    compOwnerPh: { ar: 'مين ماسكها (اختياري)', en: 'Who runs it (optional)' },
    compBoard: { ar: 'الترتيب', en: 'Board' },
    compGold: { ar: 'ذهبي', en: 'Gold' },
    compSilver: { ar: 'فضي', en: 'Silver' },
    compBronze: { ar: 'برونزي', en: 'Bronze' },
    compAnsN: { ar: 'إجابة مسجلة', en: 'answered' },
    compAnsNone: { ar: 'لسه مفيش إجابات مسجلة', en: 'No answers recorded yet' },
    compMissingKid: { ar: 'ملف الطفل مش موجود', en: 'Profile missing' },
    qPtsField: { ar: 'النقاط', en: 'Points' },
    compSubsTab: { ar: 'المشتركين', en: 'Joined' },
    compBank: { ar: 'بنك الأسئلة', en: 'Question bank' },
    compPlay: { ar: 'ابدأ اللعب', en: 'Play' },
    quizPickRound: { ar: 'اختار الفئة', en: 'Pick a category' },
    quizReveal: { ar: 'أظهر الإجابة', en: 'Reveal the answer' },
    quizWhoCorrect: { ar: 'مين جاوب صح؟', en: 'Who answered right?' },
    quizNext: { ar: 'السؤال اللي بعده', en: 'Next question' },
    quizDone: { ar: 'الأسئلة خلصت', en: 'All questions done' },
    quizRestart: { ar: 'ابدأ من الأول', en: 'Restart' },
    quizNoQs: { ar: 'مفيش أسئلة في الفئة دي للمسابقة دي', en: 'No questions in this category for this contest' },
    diffEasy: { ar: 'سهل', en: 'Easy' },
    diffMed: { ar: 'متوسط', en: 'Medium' },
    diffHard: { ar: 'صعب', en: 'Hard' },
    qDiffField: { ar: 'المستوى', en: 'Level' },
    quizPickDiff: { ar: 'اختار المستوى', en: 'Pick a level' },
    quizExhausted: { ar: 'أسئلة المستوى ده خلصت في الفئة دي — السؤال اللي ظهر مش بيرجع تاني', en: 'This level is done in this category - shown questions never repeat' },
    quizPickOther: { ar: 'اختار مستوى تاني', en: 'Pick another level' },
    quizAwarded: { ar: 'اتسجلت لـ', en: 'Awarded to' },
    compBack: { ar: 'كل المسابقات', en: 'All contests' },
    compAddSub: { ar: 'ضيف مشترك', en: 'Add' },
    compNoSubs: { ar: 'لسه مفيش مشتركين', en: 'No one joined yet' },
    qAdd: { ar: 'ضيف سؤال', en: 'Add question' },
    qPh: { ar: 'اكتب السؤال', en: 'Write the question' },
    qChoicePh: { ar: 'اختيار', en: 'Choice' },
    qAnswer: { ar: 'الإجابة الصح', en: 'Correct answer' },
    qEmpty: { ar: 'مفيش أسئلة في الفئة دي', en: 'No questions in this category' },
    delCompWarn: { ar: 'حذف المسابقة بيشيل نقاطها، والأسئلة بتفضل في البنك', en: 'Deleting the contest removes its points; questions stay in the bank' },
    delQWarn: { ar: 'السؤال هيتحذف من البنك نهائيًا', en: 'The question is permanently removed from the bank' },
    parentRank: { ar: 'المركز', en: 'Rank' },
    parentAtt: { ar: 'سجل الحضور', en: 'Attendance record' },
    parLast5: { ar: 'آخر ٥ مرات', en: 'Last 5 times' },
    parPickDay: { ar: 'اختار يوم من التقويم', en: 'Pick a day from the calendar' },
    familyLbl: { ar: 'الأسرة', en: 'Family' },
    allYouth: { ar: 'كل الشباب', en: 'All youth' },
    pickFamilyFirst: { ar: 'اختار الأسرة من الخطوات فوق', en: 'Pick a family from the steps above' },
    pickKind: { ar: 'اختار نوع الخدمة', en: 'Choose the service type' },
    pickFamily: { ar: 'اختار الأسرة', en: 'Choose the family' },
    pickStage: { ar: 'اختار المرحلة', en: 'Choose the stage' },
    pickYear: { ar: 'اختار السنة', en: 'Choose the year' },
    pickCohort: { ar: 'الدفعة', en: 'Cohort' },
    cohortLbl: { ar: 'الدفعة (اختياري)', en: 'Cohort (optional)' },
    errNameTaken: { ar: 'الاسم ده مستخدم قبل كده لأسرة تانية', en: 'That name is already used by another family' },
    pickSex: { ar: 'ولاد ولا بنات؟', en: 'Boys or girls?' },
    noStageFams: { ar: 'أسر بدون مرحلة', en: 'Families without a stage' },
    tileSvcTypes: { ar: 'أنواع الخدمة', en: 'Service types' },
    svcSub: { ar: 'ضيف وعدّل واحذف أنواع الخدمة', en: 'Add, edit and delete service types' },
    svcNamePh: { ar: 'اسم نوع الخدمة الجديد', en: 'New service type name' },
    addSvcBtn: { ar: 'ضيف نوع الخدمة', en: 'Add service type' },
    svcArchivedB: { ar: 'مؤرشف', en: 'Archived' },
    svcRestoreB: { ar: 'استعادة', en: 'Restore' },
    svcDelKeep: { ar: 'النوع ده ليه سجل حضور. السجل كله هيفضل محفوظ، والنوع هيختفي بس من الاختيارات.', en: 'This type has attendance records. All history stays saved; the type only leaves the selectors.' },
    svcDelNone: { ar: 'النوع ده ملوش أي سجل حضور وهيتمسح نهائي.', en: 'This type has no attendance records and will be permanently removed.' },
    svcRecordsN: { ar: 'سجل محفوظ', en: 'saved records' },
    attKindSchool: { ar: 'مدارس أحد', en: 'Sunday school' },
    attKindHymn: { ar: 'الألحان', en: 'Hymns' },
    calOpen: { ar: 'التقويم', en: 'Calendar' },
    calNoDays: { ar: 'مفيش أيام مسجّلة لسه', en: 'No recorded days yet' },
    parDayDetail: { ar: 'تفاصيل اليوم', en: 'Day details' },
    noRecord: { ar: 'مفيش تسجيل لليوم ده', en: 'No record for this day' },
    recCoins: { ar: 'كوينز اتسجلت', en: 'Coins recorded' },
    parEvEvalLbl: { ar: 'تقييم الأستاذ', en: 'Teacher evaluation' },
    parentHymns: { ar: 'الألحان', en: 'Hymns' },
    parentOnly: { ar: 'الحساب ده للمتابعة بس: بيشوف بيانات ابنك فقط', en: 'This is a follow-up account: it only sees your own child' },
    roleParent: { ar: 'ولي أمر', en: 'Parent' },
    pickKid: { ar: 'اختار الطفل', en: 'Pick the child' },
    tileKids: { ar: 'الأطفال', en: 'Kids' },
    kidsSub: { ar: 'إضافة وتعديل وحذف الأطفال', en: 'Add, edit and delete kids' },
    addKidTitle: { ar: 'إضافة طفل', en: 'Add kid' },
    kidNamePh: { ar: 'اسم الطفل', en: 'Kid name' },
    bdayPh: { ar: 'تاريخ الميلاد', en: 'Date of birth' },
    guardianPh: { ar: 'اسم ولي الأمر', en: 'Guardian name' },
    gPhonePh: { ar: 'موبايل ولي الأمر', en: 'Guardian phone' },
    delKid: { ar: 'حذف الطفل', en: 'Delete kid' },
    delUser: { ar: 'حذف المستخدم', en: 'Delete user' },
    resetPw: { ar: 'إعادة تعيين الباسورد', en: 'Reset password' },
    resetTempMsg: { ar: 'باسورد مؤقت جديد — بيظهر مرة واحدة بس، وصاحب الحساب هيغيّره أول ما يدخل', en: 'New temporary password — shown once, the holder changes it on next login' },
    ownCreatedNote: { ar: 'بتشوف وتدير بس الحسابات اللي أنشأتها بنفسك', en: 'You only see and manage accounts you created' },
    emailLbl: { ar: 'اسم المستخدم', en: 'Username' },  // value shown is the login ID
    confirmDel: { ar: 'متأكد؟ الحذف نهائي', en: 'Sure? Deletion is final' },
    delFamWarn: { ar: 'الأسرة دي فيها', en: 'This family has' },
    delKidWarn: { ar: 'هيتمسح الطفل نهائيًا وكل سجلاته (الحضور والألحان والمسابقات والتقييم والكوينز)، وحساب ولي الأمر المرتبط بيه هيتحذف. لو الحساب مشترك مع إخواته هيفضل شغال لباقي أولاده', en: 'The kid and all his records (attendance, hymns, competitions, evaluations, coins) are permanently removed, and the linked parent account is deleted. An account shared with siblings stays active for them' },
    parentAutoNote: { ar: 'حساب ولي الأمر اتعمل تلقائي مع الطفل', en: 'Guardian account created automatically with the kid' },
    delFamOnly: { ar: 'الأسرة بس — الأطفال يفضلوا «بدون أسرة»', en: 'Family only — kids stay as "Unassigned"' },
    delFamAll: { ar: 'الأسرة وكل أطفالها — حذف نهائي', en: 'Family and ALL its kids — permanent' },
    delFamAllWarn: { ar: 'ده هيحذف الأطفال نهائيًا من الحضور والألحان والمسابقات، وحسابات أولياء أمورهم هتتقفل. سجل الكوينز بيفضل محفوظ للمراجعة', en: 'This permanently deletes the kids from attendance, hymns and competitions, and disables their parent accounts. The coins ledger stays for audit' },
    delFamTypeN: { ar: 'اكتب عدد الأطفال للتأكيد النهائي', en: 'Type the kid count to confirm' },
    qDemoBadge: { ar: 'أسئلة للتجربة بس', en: 'Sample questions only' },
    qCatsManage: { ar: 'إدارة الفئات', en: 'Manage categories' },
    qCatField: { ar: 'الفئة', en: 'Category' },
    qCatAddPh: { ar: 'اسم الفئة الجديدة', en: 'New category name' },
    qCatDup: { ar: 'الفئة دي موجودة بالفعل', en: 'Category already exists' },
    qCatHasQ: { ar: 'الفئة دي فيها أسئلة، انقلهم أو امسحهم الأول', en: 'This category has questions, move or delete them first' },
    qCatQsN: { ar: 'سؤال فيها', en: 'questions in it' },
    delQcatWarn: { ar: 'الفئة هتتشال من قائمة الفئات نهائيًا', en: 'The category is permanently removed from the list' },
    qcatDelMove: { ar: 'انقل الأسئلة لفئة تانية الأول', en: 'Move the questions to another category first' },
    qcatDelWith: { ar: 'امسح الفئة وكل أسئلتها', en: 'Delete the category and ALL its questions' },
    qcatMoveTo: { ar: 'الفئة اللي هينتقلوا ليها', en: 'Category to move them to' },
    delFamKeep: { ar: 'الأطفال وكل سجلاتهم هيفضلوا موجودين تحت «بدون أسرة»', en: 'The kids and all their records stay, under "Unassigned"' },
    delErr: { ar: 'الحذف ما تمش، جرب تاني', en: 'Delete failed, try again' },
    yesDel: { ar: 'أيوه، احذف', en: 'Yes, delete' },
    cancel: { ar: 'إلغاء', en: 'Cancel' },
    logoutAsk: { ar: 'متأكد إنك عايز تخرج؟', en: 'Are you sure you want to log out?' },
    logoutYes: { ar: 'أيوه، اخرج', en: 'Yes, log out' },
    logoutNo: { ar: 'لا، خليني', en: 'No, stay' },
    saveChanges: { ar: 'حفظ التعديلات', en: 'Save changes' },
    kidSaved: { ar: 'اتحفظ', en: 'Saved' },
    hymnDone: { ar: 'اتسمّع', en: 'Done' },
    tileFamilies: { ar: 'الأسر', en: 'Families' },
    tileKidsFams: { ar: 'الأطفال والأسر', en: 'Children & families' },
    famSub: { ar: 'إضافة وتعديل وحذف الأسر', en: 'Add, edit and delete families' },
    famSubNur: { ar: 'إضافة أسر في الحضانة', en: 'Add nursery families' },
    addFam: { ar: 'إضافة أسرة', en: 'Add family' },
    famNamePh: { ar: 'اسم الأسرة الجديدة', en: 'New family name' },
    classInUse: { ar: 'الأسرة دي فيها أطفال، انقلهم لأسرة تانية الأول', en: 'This family has kids, move them first' },
    mostAbsent: { ar: 'الأكثر غيابًا', en: 'Most absent' },
    mostAbsentSub: { ar: 'عدد الغياب في الفترة المختارة (الأيام غير المسجلة لا تُحسب)', en: 'Explicit absences in the selected period (unmarked days not counted)' },
    periodFrom: { ar: 'من', en: 'From' },
    periodTo: { ar: 'إلى', en: 'To' },
    ackDone: { ar: 'تم التواصل مع الأهل', en: 'Family contacted' },
    ackYes: { ar: 'أيوه، تم التواصل', en: 'Yes, contacted' },
    ackSureQ: { ar: 'هل أنت متأكد؟', en: 'Are you sure?' },
    saving: { ar: 'بيحفظ…', en: 'Saving…' },
    leaderInherited: { ar: 'بالرتبة', en: 'by rank' },
    leaderInheritedNote: { ar: 'أمين خدمة: صلاحيات الأسر المعلّمة دي جاية من الرتبة نفسها', en: 'Service lead: the marked family powers come from the rank itself' },
    addAssignee: { ar: '+ ضيف أستاذ', en: '+ Add an ostaz' },
    removeAssignee: { ar: 'شيل التكليف', en: 'Remove assignment' },
    moveAssignee: { ar: 'انقله لأسرة…', en: 'Move to family…' },
    oneFamilyBusy: { ar: 'مكلّف بأسرة تانية', en: 'assigned to another family' },
    leaderScopeBusy: { ar: 'أمين مرحلة تانية', en: 'leader of another scope' },
    assignInertLeader: { ar: 'تعيين بلا قيمة · أمين مرحلة تانية', en: 'inert · leader of another scope' },
    leaderManageNote: { ar: 'بتشوف وتدير أساتذة مرحلتك وفرعك بس', en: 'You see and manage the teachers of your stage and branch only' },
    editName: { ar: 'تعديل الاسم', en: 'Edit name' },
    oneFamilyErr: { ar: 'الأستاذ العادي يتكلّف بأسرة واحدة بس — شيله من أسرته الحالية الأول', en: 'An ordinary ostaz is assigned one family only - remove him from his current family first' },
    ownerProt: { ar: 'حساب مالك النظام محمي ولا يمكن تعديله', en: 'The owner account is protected and cannot be changed' },
    noPermGen: { ar: 'مفيش صلاحية للحساب ده', en: 'This account has no permission' },
    ackStale: { ar: 'الغياب اتغيّر — القايمة اتحدّثت، راجع التنبيه تاني', en: 'Attendance changed — the list was refreshed, review the alert again' },
    noAlerts: { ar: 'مفيش غياب محتاج متابعة دلوقتي', en: 'No absence follow-ups right now' },
    absencesUnit: { ar: 'غياب', en: 'absent' },
    noAbsences: { ar: 'مفيش غياب مسجل', en: 'No absences recorded' },
    bestEver: { ar: 'أحسن يوم حضور', en: 'Best attendance day' },
    kidsCount2: { ar: 'طفل', en: 'kids' },
    delFam: { ar: 'حذف الأسرة', en: 'Delete family' },
    motherNm: { ar: 'اسم الأم', en: 'Mother name' },
    motherNmReq: { ar: 'اسم ولي الأمر بالعربي (إلزامي)', en: 'Guardian name in Arabic (required)' },
    motherNmArOpt: { ar: 'اسم الأم بالعربي (اختياري)', en: 'Mother name in Arabic (optional)' },
    motherNmEnOpt: { ar: 'اسم الأم بالإنجليزي (اختياري)', en: 'Mother name in English (optional)' },
    motherNmPairNote: { ar: 'لو كتبت الاسم بالعربي لازم الإنجليزي يتكتب، والعكس.', en: 'Enter the name in both languages or neither.' },
    guardianEmailLbl: { ar: 'إيميل ولي الأمر (اختياري، جيميل فقط)', en: 'Guardian email (optional, Gmail only)' },
    guardianNmArReq: { ar: 'اسم ولي الأمر بالعربي', en: 'Guardian name in Arabic' },
    guardianNmEnReq: { ar: 'اسم ولي الأمر بالإنجليزي', en: 'Guardian name in English' },
    guardianPhoneOpt: { ar: 'موبايل ولي الأمر (اختياري)', en: 'Guardian phone (optional)' },
    sibSuggestT: { ar: 'محتمل يكون أخ لـ:', en: 'Possible sibling of:' },
    sibUseGuardian: { ar: 'نفس ولي الأمر', en: 'Same guardian' },
    emailAskT: { ar: 'الإيميل ده متسجل قبل كده', en: 'This email is already registered' },
    emailAskQ: { ar: 'ده ولي أمر الطفل اللي بتضيفه؟', en: 'Is this the guardian of the kid you are adding?' },
    emailAskYes: { ar: 'أيوه، نفس ولي الأمر', en: 'Yes, same guardian' },
    emailAskNo: { ar: 'لا، غيّر الإيميل', en: 'No, change the email' },
    emailAskKids: { ar: 'أولاده', en: 'Children' },
    emailSuggest: { ar: 'إيميل مقترح فاضي', en: 'Suggested free email' },
    emailLinkedNote: { ar: 'الطفل اتربط بحساب ولي الأمر الموجود، من غير حساب جديد.', en: 'The kid was linked to the existing guardian account; no new login was created.' },
    phoneEmptyWarn: { ar: 'موبايل ولي الأمر فاضي. متأكد إنك عايز تحفظ من غير موبايل؟', en: 'Guardian phone is empty. Save without a phone?' },
    kidSiblings: { ar: 'الأخوات', en: 'Siblings' },
    noSiblings: { ar: 'مفيش أخوات مسجلين', en: 'No siblings registered' },
    moveGuardian: { ar: 'نقل لولي أمر', en: 'Move to guardian' },
    moveGuardianPick: { ar: 'اختار حساب ولي الأمر الجديد', en: 'Pick the new guardian account' },
    moveGuardianHere: { ar: 'نقل هنا', en: 'Move here' },
    moveGuardianAsk: { ar: 'هينتقل الطفل لحساب ولي الأمر ده وهيبقى ظاهر مع باقي أولاده على نفس الحساب. متأكد؟', en: 'The kid moves to this guardian account and shows with the rest of the children on it. Sure?' },
    moveGuardianDone: { ar: 'اتنقل الطفل لحساب ولي الأمر الجديد', en: 'Kid moved to the new guardian account' },
    addKidSameGuardian: { ar: '＋ طفل جديد لنفس ولي الأمر', en: '+ New kid for the same guardian' },
    guardSearchPh: { ar: 'دوّر باسم ولي الأمر أو الإيميل أو الموبايل', en: 'Search guardian by name, email or phone' },
    guardOnAccount: { ar: 'الأطفال على الحساب', en: 'Kids on the account' },
    guardPickBtn: { ar: 'اختار', en: 'Pick' },
    guardNewChip: { ar: 'ولي أمر جديد', en: 'New guardian' },
    guardOldChip: { ar: 'ولي أمر مسجل قبل كده', en: 'Registered guardian' },
    guardPickedClear: { ar: 'تغيير', en: 'Change' },
    phoneClashT: { ar: 'نفس رقم الموبايل مسجل قبل كده', en: 'This phone is already registered' },
    phoneClashB: { ar: 'في حساب ولي أمر مسجل بنفس رقم الموبايل ده بس بإيميل مختلف. لو هو نفس الشخص، استخدم الحساب المسجل عشان العيلة تفضل على حساب واحد.', en: 'A guardian account with this phone already exists under a different email. If it is the same person, use the registered account so the family stays on one account.' },
    guardWhoQ: { ar: 'مين ولي أمر الطفل ده؟', en: 'Who is this kid\'s guardian?' },
    guardWhoHint: { ar: 'لو ولي الأمر مسجل قبل كده (طفله موجود هنا)، اختاره من الزرار عشان الطفل ينضم لحسابه. لو لأ، كمّل البيانات تحت وهيتعمل حساب جديد.', en: 'If the guardian is already registered, pick him so the kid joins his account. If not, fill the fields below and a new account is created.' },
    guardUse: { ar: 'ده ولي الأمر', en: 'This is the guardian' },
    guardReqsT: { ar: 'طلبات أولياء الأمور', en: 'Guardian requests' },
    reqAttachPh: { ar: 'دوّر باسم الطفل', en: 'Search by child name' },
    missingSent: { ar: 'الطلب اتبعت ✅', en: 'Request sent.' },
    phoneClashUseOld: { ar: 'استخدم الحساب المسجل', en: 'Use the registered account' },
    phoneClashKeepNew: { ar: 'سيب الإيميل الجديد منفصل', en: 'Keep the new email separate' },
    notMyKid: { ar: 'ده مش ابني', en: 'Not my child' },
    notMyKidAsk: { ar: 'هيتم إخفاء الطفل ده من حسابك فورًا، وهيوصل بلاغ للمسؤول يراجع الربط. مفيش حاجة بتتمسح. متأكد إن ده مش ابنك؟', en: 'The child is hidden from your account at once and the admin gets a review notice. Nothing is deleted. Sure this is not your child?' },
    notMyKidDone: { ar: 'اتخفى من حسابك، والبلاغ وصل للمسؤول', en: 'Hidden from your account; the admin was notified' },
    myKidMissing: { ar: 'ابني مش ظاهر', en: 'My child is missing' },
    myKidMissingHint: { ar: 'اكتب كل اللي تعرفه عن ابنك في خانة واحدة: الاسم الكامل، سنه، الفصل أو المرحلة، واسم العيلة لو تعرفه. مش لازم تعرف كله. المسؤول هيدوّر ويضيفه لحسابك بعد المراجعة.', en: 'Write what you know about your child in one box: full name, age, class or stage, family if you know it. You do not need all of it. The admin will search and add them after review.' },
    myKidMissingAgePh: { ar: 'السن أو سنة الميلاد (مثال: ٤ أو ٢٠٢٢)', en: 'Age or birth year (e.g. 4 or 2022)' },
    myKidMissingFamPh: { ar: 'اسم العيلة (لو تعرفه، اختياري)', en: 'Family name (if you know it, optional)' },
    reqMatchesT: { ar: 'أطفال ممكن يكونوا هم:', en: 'Possible matches:' },
    reqNoMatchAuto: { ar: 'مفيش طفل بيطابق الاسم والسن. دوّر يدوي تحت.', en: 'No child matches the name and age. Search manually below.' },
    reqAgeL: { ar: 'السن/المواليد', en: 'Age/birth year' },
    reqFamL: { ar: 'العيلة', en: 'Family' },
    reqNameL: { ar: 'الاسم', en: 'Name' },
    myKidMissingPh: { ar: 'مثال: فادي صموئيل، ٤ سنين، حضانة، عيلة السماويين', en: 'e.g. Fady Samuel, 4 years, nursery, Heavenly family' },
    myKidMissingSend: { ar: 'إرسال الطلب', en: 'Send request' },
    myKidMissingDone: { ar: 'الطلب وصل للمسؤول. ابنك هيظهر في حسابك بعد المراجعة.', en: 'Request sent. Your child appears after admin review.' },
    reqKindNotMine: { ar: 'بلاغ: ده مش ابني', en: 'Report: not my child' },
    reqKindMissing: { ar: 'طلب: ابني مش ظاهر', en: 'Request: my child is missing' },
    reqDetachBtn: { ar: 'فصل الطفل من الحساب', en: 'Detach kid from account' },
    reqKeepBtn: { ar: 'الربط صح', en: 'Link is right' },
    reqAttachBtn: { ar: 'ضيف لحساب ولي الأمر', en: 'Attach to the guardian account' },
    reqProposeAsk: { ar: 'هيتبعت لولي الأمر كارت يتأكد إن ده ابنه. الطفل مش هيتضاف غير لما يوافق. متأكد؟', en: 'The guardian gets a card to confirm this is their child. Nothing is attached until they say yes. Sure?' },
    reqWaitingFlash: { ar: 'اتبعت لولي الأمر يتأكد', en: 'Sent to the guardian to confirm' },
    reqWaitingT: { ar: 'مستني رد ولي الأمر. اتبعتله كارت يتأكد إن ده ابنه.', en: 'Waiting for the guardian to confirm.' },
    reqAcceptedT: { ar: 'ولي الأمر أكد إن ده ابنه، واتضاف لحسابه.', en: 'The guardian confirmed. The child was attached.' },
    reqDeclinedT: { ar: 'ولي الأمر قال ده مش ابنه. ماتضافش حاجة. ابحث تاني أو اقفل الطلب.', en: 'The guardian said this is not their child. Nothing was attached.' },
    reqSearchAgain: { ar: 'ابحث تاني', en: 'Search again' },
    reqClose: { ar: 'اقفل الطلب', en: 'Close request' },
    reqMatchPct: { ar: 'تطابق', en: 'match' },
    confCardT: { ar: 'في طفل بالبيانات دي، هل ده ابنك؟', en: 'We found a child with these details. Is this your child?' },
    confYes: { ar: 'أيوه، ده ابني', en: 'Yes, my child' },
    confNo: { ar: 'لأ، مش ابني', en: 'No, not my child' },
    confYesDone: { ar: 'تمام، الطفل اتضاف لحسابك.', en: 'Done. The child was added to your account.' },
    confNoDone: { ar: 'تمام، مش هيتضاف. هنرجّع الطلب للإدارة.', en: 'OK, nothing was added. The request goes back to the admin.' },
    reqRejectBtn: { ar: 'رفض الطلب', en: 'Reject request' },
    reqFromParent: { ar: 'من ولي الأمر', en: 'From guardian' },
    guardianCardT: { ar: 'ولي الأمر', en: 'Guardian' },
    guardianEnLbl: { ar: 'اسم ولي الأمر بالإنجليزي', en: 'Guardian name in English' },
    switchKidLbl: { ar: 'أولادي', en: 'My kids' },
    sibNoMatch: { ar: 'مفيش نتيجة', en: 'No match' },
    guardianPhoneWarn: { ar: 'لو سبت الموبايل فاضي، هيسألك تتأكد إنك متأكد قبل الحفظ.', en: 'If left empty, you will be asked to confirm before saving.' },
    motherNmEn: { ar: 'اسم ولي الأمر بالإنجليزي (إلزامي)', en: 'Guardian name in English (required)' },
    motherEmailLbl: { ar: 'إيميل ولي الأمر (إلزامي)', en: 'Guardian email (required)' },
    errMotherPhone: { ar: 'موبايل ولي الأمر إلزامي', en: 'Guardian phone is required' },
    errMotherEmail: { ar: 'إيميل ولي الأمر إلزامي', en: 'Guardian email is required' },
    motherEmailHint: { ar: 'ده اسم دخول حساب ولي الأمر، وكلمة سر مؤقتة بتتعمل تلقائي وتفضل شغالة لحد ما تغيرها', en: "This is the mother's login; a temporary password is created and stays valid until she changes it" },
    errBadEmail: { ar: 'الإيميل مش مظبوط', en: 'That email looks wrong' },
    errEmailTaken: { ar: 'الإيميل ده مستخدم قبل كده كاسم دخول', en: 'That email is already used as a login' },
    motherPh: { ar: 'موبايل الأم', en: 'Mother phone' },
    kidPh: { ar: 'موبايل الطفل (اختياري)', en: 'Kid phone (optional)' },
    ageUnit: { ar: 'سنين', en: 'years old' },
    coinsLbl: { ar: 'كوينز', en: 'coins' },
    coinsCardT: { ar: 'الكوينز', en: 'Coins' },
    coinsBalanceLbl: { ar: 'الرصيد الحالي', en: 'Current balance' },
    coinsReasonPh: { ar: 'السبب (اختياري): إجابة، تسميع، سلوك...', en: 'Reason (optional): answer, recital, behavior...' },
    coinsAddB: { ar: 'إضافة', en: 'Add' },
    coinsSubB: { ar: 'خصم', en: 'Deduct' },
    coinsOk: { ar: 'اتسجلت الكوينز', en: 'Coins recorded' },
    coinsAskAdd: { ar: 'متأكد إنك عايز تضيف', en: 'Add' },
    coinsAskSub: { ar: 'متأكد إنك عايز تخصم', en: 'Deduct' },
    coinsAskTo: { ar: 'لـ', en: 'for' },
    coinsAskFrom: { ar: 'من', en: 'from' },
    yesAdd: { ar: 'أيوه، أضف', en: 'Yes, add' },
    askAddGen: { ar: 'هتضيف دلوقتي. متأكد؟', en: 'You are about to add this. Are you sure?' },
    askSaveGen: { ar: 'هتحفظ التغييرات دي. متأكد؟', en: 'You are about to save these changes. Are you sure?' },
    sending: { ar: 'جاري الحفظ...', en: 'Saving...' },
    yesSave: { ar: 'أيوه، احفظ', en: 'Yes, save' },
    evalAsk: { ar: 'هتحفظ تقييم النهاردة:', en: 'Save today\'s rating:' },
    evalSavedOk: { ar: 'اتحفظ التقييم', en: 'Rating saved' },
    coinsNotChanged: { ar: 'لم يتم تغيير الرصيد', en: 'Balance not changed' },
    coinsNoFunds: { ar: 'الرصيد مش كفاية للخصم ده', en: 'Balance too low for this deduction' },
    coinsCustomPh: { ar: 'أي عدد', en: 'Any amount' },
    coinsClearB: { ar: 'خصم كل الرصيد', en: 'Deduct all' },
    coinsClearAsk: { ar: 'هل أنت متأكد؟ هيتم خصم كل رصيد', en: 'Are you sure? This deducts the whole balance of' },
    coinsClearZero: { ar: 'ورصيده هيبقى صفر', en: 'and the balance becomes zero' },
    yesDeduct: { ar: 'أيوه، اخصم', en: 'Yes, deduct' },
    coinsClearChanged: { ar: 'الرصيد اتغير دلوقتي، راجع المبلغ الجديد وأكّد تاني', en: 'The balance just changed - review the new amount and confirm again' },
    waMother: { ar: 'واتساب للأم', en: 'WhatsApp mother' },
    motherLbl: { ar: 'الأم', en: 'Mother' },
    pastDay: { ar: 'يوم سابق · للعرض فقط', en: 'Past day · view only' },
    pastTitle: { ar: 'حضور يوم سابق', en: 'Past day attendance' },
    backToday: { ar: 'النهارده', en: 'Today' },
    savingFor: { ar: 'هيتسجل حضور يوم', en: 'Attendance will be recorded for the day' },
    attInPeriod: { ar: 'حضوره في فترة معينة', en: 'Attendance in a period' },
    wkLbl: { ar: 'أسبوع', en: 'Week' },
    moLbl: { ar: 'شهر', en: 'Month' },
    yrLbl: { ar: 'سنة', en: 'Year' },
    allTime: { ar: 'جميع الأوقات', en: 'All time' },
    allKids: { ar: 'كل الأطفال', en: 'All kids' },
    fromL: { ar: 'من', en: 'From' },
    toL: { ar: 'لحد', en: 'To' },
    noRecords: { ar: 'مفيش تسجيل في الفترة دي', en: 'No records in this range' },
    demoNums: { ar: 'أرقام تجريبية، أزرار الاتصال مش شغالة في المعاينة', en: 'Demo numbers, contact buttons inert in preview' },
    parentTimeline: { ar: 'آخر الأحداث', en: 'Recent activity' },
    evHymnAtt: { ar: 'حضر فصل الألحان', en: 'Attended hymns class' },
    evHymnAbsent: { ar: 'غاب عن فصل الألحان', en: 'Missed hymns class' },
    evLesson: { ar: 'درس مدارس الأحد', en: 'Sunday school lesson' },
    evHymn: { ar: 'سمّع لحن', en: 'Recited' },
    best: { ar: 'أحسن أسبوع', en: 'Best week' },
    waComposeT: { ar: 'رسالة واتساب لولي الأمر', en: 'WhatsApp message to the guardian' },
    waComposeHint: { ar: 'دي الرسالة اللي هتتبعت، تقدر تعدلها قبل ما تفتح واتساب', en: 'This is the message that will be sent. You can edit it before opening WhatsApp' },
    waComposeGo: { ar: 'فتح واتساب وإرسال', en: 'Open WhatsApp and send' },
    waComposeTo: { ar: 'إلى', en: 'To' },
    repPeriodT: { ar: 'فترة التقرير', en: 'Report period' },
    repThisMonth: { ar: 'الشهر ده', en: 'This month' },
    repLastMonth: { ar: 'الشهر اللي فات', en: 'Last month' },
    repSummary: { ar: 'ملخص الفترة', en: 'Period summary' },
    repNoData: { ar: 'مفيش تسجيل حضور في الفترة دي', en: 'No attendance recorded in this period' },
    repDays: { ar: 'أيام مسجلة', en: 'Days recorded' },
    repPresentTotal: { ar: 'حضور', en: 'Present' },
    repAbsentTotal: { ar: 'غياب', en: 'Absent' },
    saveAsk: { ar: 'متأكد إنك عايز تحفظ التعديلات على', en: 'Save the changes to' },
    saveYes: { ar: 'أيوه، احفظ', en: 'Yes, save' },
    noChangesSaved: { ar: 'لم يتم حفظ أي تعديل', en: 'No changes were saved' },
    coinsManageB: { ar: 'إدارة الكوينز', en: 'Manage balance' },
    noFamInStage: { ar: 'مفيش أسر في المرحلة دي لسه', en: 'No families in this stage yet' },
    avg: { ar: 'متوسط الحضور', en: 'Average attendance' },
    sheetBadge: { ar: 'الشكل مطابق لجدول Google Sheets', en: 'Mirrors the Google Sheet structure' },
};
const t = (k: keyof typeof T, lang: Lang): string => (T[k] as any)[lang];

const I = {
    moon: <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" /></svg>,
    sun: <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="#F2C84B" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>,
    church: <svg width="42" height="42" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2v3M10.5 3.5h3M5 21v-8l7-5.5L19 13v8M3 21h18" /><path d="M10 21v-4a2 2 0 0 1 4 0v4" /></svg>,
    search: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="M21 21l-4.3-4.3" /></svg>,
    phone: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 2 .7 2.9a2 2 0 0 1-.4 2.1L8.1 10a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.9.6 2.9.7a2 2 0 0 1 1.6 1.9z" /></svg>,
    chat: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 11.5a8.4 8.4 0 0 1-8.5 8.4 8.6 8.6 0 0 1-3.7-.8L3 21l1.9-5.7a8.3 8.3 0 0 1-.9-3.8A8.4 8.4 0 0 1 12.5 3a8.4 8.4 0 0 1 8.5 8.5z" /></svg>,
    warn: <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0zM12 9v4M12 17h.01" /></svg>,
    gift: <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#F2C84B" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="8" width="18" height="4" rx="1" /><path d="M12 8v13M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7M7.5 8a2.5 2.5 0 0 1 0-5C11 3 12 8 12 8s1-5 4.5-5a2.5 2.5 0 0 1 0 5" /></svg>,
    qr: <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><path d="M14 14h3v3h-3zM21 14v.01M14 21v.01M18 18h.01M21 21v.01" /></svg>,
    check: <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>,
    kid: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="9" /><path d="M8.5 14.2s1.2 1.8 3.5 1.8 3.5-1.8 3.5-1.8M9 9.6h.01M15 9.6h.01" /></svg>,
    person: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5" /></svg>,
    book: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20M4 19.5A2.5 2.5 0 0 0 6.5 22H20V2H6.5A2.5 2.5 0 0 0 4 4.5v15z" /></svg>,
    chart: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M3 3v18h18M8.5 17v-5M13 17V8M17.5 17v-8" /></svg>,
    plus: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>,
    mega: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 11l18-7v16L3 13v-2zM11.6 16.8a3 3 0 1 1-5.8-1.6" /></svg>,
    globe: <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18" /></svg>,
    back: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M9 6l6 6-6 6" /></svg>,
    trophy: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4zM7 5H4v2a3 3 0 0 0 3 3M17 5h3v2a3 3 0 0 1-3 3" /></svg>,
    coin: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="4.5" /><path d="M12 3v1.5M12 19.5V21M3 12h1.5M19.5 12H21M5.6 5.6l1 1M17.4 17.4l1 1M18.4 5.6l-1 1M6.6 17.4l-1 1" /></svg>,
    music: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 18V5l12-2v13" /><circle cx="6" cy="18" r="3" /><circle cx="18" cy="16" r="3" /></svg>,
    trash: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" /></svg>,
    pencil: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 3a2.8 2.8 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z" /></svg>,
    sheet: <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><rect x="3" y="3" width="18" height="18" rx="3" /><path d="M3 9h18M3 15h18M9 3v18M15 3v18" /></svg>,
    eye: <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></svg>,
    eyeOff: <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10.6 5.6A10.9 10.9 0 0 1 12 5.5c6.4 0 10 6.5 10 6.5a17.4 17.4 0 0 1-3.1 4M6.3 7.2A16.8 16.8 0 0 0 2 12s3.6 6.5 10 6.5a10.6 10.6 0 0 0 3.6-.6" /><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" /><path d="M3 3l18 18" /></svg>,
};

const TI: Record<string, React.ReactNode> = {
    sched: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>,
    users: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><circle cx="9" cy="8" r="3.2" /><circle cx="17" cy="9" r="2.4" /><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6" /><path d="M16 14.2c2.8.2 5 2.4 5 5.3" /></svg>,
    kids: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9" /><path d="M8.5 14.2s1.2 1.8 3.5 1.8 3.5-1.8 3.5-1.8" /><path d="M9 9.6h.01" /><path d="M15 9.6h.01" /></svg>,
    families: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z" /></svg>,
    kidsFams: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M3 10.5l9-6.5 9 6.5V20a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z" /><circle cx="9.2" cy="12.4" r="1.6" /><circle cx="14.8" cy="12.4" r="1.6" /><path d="M6.8 18.8c0-1.3 1.1-2.4 2.4-2.4s2.4 1.1 2.4 2.4" /><path d="M12.4 18.8c0-1.3 1.1-2.4 2.4-2.4s2.4 1.1 2.4 2.4" /></svg>,
    assign: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c0-3.3 2.9-6 6.5-6" /><path d="M18 8v6" /><path d="M15 11h6" /></svg>,
    bdays: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M20 12v9H4v-9" /><path d="M2 7h20v5H2z" /><path d="M12 21V7" /><path d="M12 7H8a2.5 2.5 0 1 1 0-5c2.5 0 4 5 4 5z" /><path d="M12 7h4a2.5 2.5 0 1 0 0-5c-2.5 0-4 5-4 5z" /></svg>,
    svcs: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M3 10h18" /><path d="M8 3v4" /><path d="M16 3v4" /></svg>,
    compaccess: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><circle cx="8" cy="15" r="4" /><path d="M10.8 12.2L20 3" /><path d="M16 7l3 3" /><path d="M14 9l2 2" /></svg>,
    dcheck: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3l10 18H2L12 3zM12 10v5M12 18v.5" /></svg>,
    follow: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z" /></svg>,
    srvatt: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><rect x="6" y="4" width="12" height="17" rx="2" /><path d="M9 4h6v3H9z" /><path d="M9 14l2 2 4-4" /></svg>,
    points: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" /></svg>,
    reports: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M4 20V10" /><path d="M10 20V4" /><path d="M16 20v-7" /><path d="M22 20H2" /></svg>,
    broadcast: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M3 11v3l12 5V6L3 11z" /><path d="M15 9a3 3 0 0 1 0 6" /><path d="M7 15v4" /></svg>,
    names: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9" /><path d="M3 12h18" /><path d="M12 3c2.5 2.7 3.7 5.7 3.7 9s-1.2 6.3-3.7 9c-2.5-2.7-3.7-5.7-3.7-9S9.5 5.7 12 3z" /></svg>,
    settings: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><circle cx="16" cy="7" r="2" /><circle cx="8" cy="17" r="2" /><path d="M4 7h10" /><path d="M18 7h2" /><path d="M4 17h2" /><path d="M10 17h10" /></svg>,
};

let CLASSES_LIVE = CLASSES;
const UNASSIGNED = { id: 'none', color: '#B0A892', name: { ar: 'بدون أسرة', en: 'Unassigned' } };
// A family without a color (or still the default gray) gets a stable color from its id. Display only, never written back.
const NOBLUE = ['#E8735A', '#E87BA6', '#C98B3F', '#3DBE8B', '#F2B84B', '#9B7EDE'];
const famColor = (id: any, col: any): string => {
    const c = String(col || '').trim().toLowerCase();
    const pal = ['#E8735A', '#3DBE8B', '#9B7EDE', '#F2B84B', '#E87BA6', '#C98B3F', '#4CAF7A'];
    const hk = (v: any) => { let h = 0; const k = String(v); for (let i = 0; i < k.length; i++) h = (h * 31 + k.charCodeAt(i)) >>> 0; return h; };
    let out = (c && c !== '#888' && c !== '#888888' && c !== 'gray' && c !== 'grey') ? String(col) : pal[hk(id) % pal.length];
    const m = /^#([0-9a-f]{6})$/i.exec(out.trim());
    if (m) {
        const r = parseInt(m[1].slice(0, 2), 16) / 255, g = parseInt(m[1].slice(2, 4), 16) / 255, bl = parseInt(m[1].slice(4, 6), 16) / 255;
        const mx = Math.max(r, g, bl), mn = Math.min(r, g, bl), d = mx - mn;
        if (d > 0.15) {
            let h = mx === r ? ((g - bl) / d) % 6 : mx === g ? (bl - r) / d + 2 : (r - g) / d + 4; h = (h * 60 + 360) % 360;
            if (h >= 185 && h <= 265) out = NOBLUE[hk(id) % NOBLUE.length];
        }
    }
    return out;
};
const clsOf = (id: string) => (CLASSES_LIVE.find(c => c.id === id) || (!id || id === 'none' ? UNASSIGNED : CLASSES_LIVE[0]))!;

type FamOpt = { id: string; name: string; color?: string; count?: number };
function FamChips({ lang, value, onChange, opts, allLabel, label }: { lang: Lang; value: string; onChange: (v: string) => void; opts: FamOpt[]; allLabel: string; label?: string }) {
    const ar = lang === 'ar';
    const [open, setOpen] = useState(false);
    const cur = opts.find(o => o.id === value);
    const badge = (o: FamOpt | undefined) => <span className="att-fam-b" style={{ background: o?.color || 'linear-gradient(135deg,#F28C28,#f4b942)' }}>{o ? (o.name.replace(/^ال/, '')[0] || '•') : '★'}</span>;
    const pick = (v: string) => { onChange(v); setOpen(false); };
    return <div className="att-fam" data-testid="fam-picker">
        <button type="button" className={open ? 'att-fam-card open' : 'att-fam-card'} onClick={() => setOpen(v => !v)} aria-expanded={open}>
            {badge(cur)}
            <span style={{ flex: 1, textAlign: 'start' }}><span className="att-fam-l">{label || (ar ? 'الأسرة' : 'Family')}</span><b style={{ display: 'block', fontSize: 17 }}>{cur ? cur.name : allLabel}</b></span>
            <span className="att-fam-chev">{open ? '▴' : '▾'}</span>
        </button>
        {open && <div className="att-fam-list">
            <button type="button" className={value === 'all' ? 'att-fam-row on' : 'att-fam-row'} onClick={() => pick('all')}>{badge(undefined)}<b style={{ flex: 1, textAlign: 'start' }}>{allLabel}</b>{value === 'all' && <span className="att-fam-ck">✓</span>}</button>
            {opts.map(o => <button key={o.id} type="button" className={value === o.id ? 'att-fam-row on' : 'att-fam-row'} onClick={() => pick(o.id)}>{badge(o)}<b style={{ flex: 1, textAlign: 'start' }}>{o.name}</b>{o.count !== undefined && <span className="att-fam-n">{num(o.count, lang)} {ar ? 'طفل' : 'kids'}</span>}{value === o.id && <span className="att-fam-ck">✓</span>}</button>)}
        </div>}
    </div>;
}

type FSec = { key: string; label: string; allLabel: string; allOn: boolean; onAll: () => void; opts: { id: string; label: string; color?: string; count?: number }[]; sel: string[]; onToggle: (id: string) => void; locked?: boolean };
const ATT_FILTER_VARIANT: 'a' | 'b' | 'c' | 'd' | 'e' | 'f' | 'g' = 'g';
function gndSec(lang: Lang, val: 'all' | 'm' | 'f', set: (v: 'all' | 'm' | 'f') => void, maleLabel?: string, femaleLabel?: string): FSec {
    const ar = lang === 'ar';
    return { key: 'gnd', label: ar ? 'النوع' : 'Gender', allLabel: ar ? 'الكل' : 'All', allOn: val === 'all', onAll: () => set('all'), opts: [{ id: 'm', label: maleLabel || (ar ? 'ولاد' : 'Boys') }, { id: 'f', label: femaleLabel || (ar ? 'بنات' : 'Girls') }], sel: val === 'all' ? [] : [val], onToggle: (id) => set(val === id ? 'all' : (id as 'm' | 'f')) };
}

function AttFilter({ lang, secs, testid }: { lang: Lang; secs: FSec[]; testid: string }) {
    const ar = lang === 'ar';
    const [openKey, setOpenKey] = useState<string>('');
    const [more, setMore] = useState<Record<string, boolean>>({});
    const chipRow = (s: FSec) => {
        const shown = more[s.key] ? s.opts : s.opts.slice(0, 8);
        const rest = s.opts.length - shown.length;
        return <div className="att-chips" style={{ flexWrap: 'wrap' }}>
            <button type="button" className={'att-chip' + (s.allOn ? ' on' : '')} onClick={s.onAll}>{s.allLabel}</button>
            {shown.map(o => <button key={o.id} type="button" className={'att-chip' + (s.sel.includes(o.id) ? ' on' : '')} onClick={() => s.onToggle(o.id)}>{o.color ? <span className="att-dot" style={{ background: o.color }} /> : null}{o.label}{o.count !== undefined ? <span style={{ color: 'var(--muted)', fontWeight: 700, marginInlineStart: 4 }}>{num(o.count, lang)}</span> : null}</button>)}
            {rest > 0 && <button type="button" className="att-chip" style={{ borderStyle: 'dashed' }} onClick={() => setMore(m => ({ ...m, [s.key]: true }))}>{ar ? `المزيد (${num(rest, lang)})` : `More (${rest})`}</button>}
            {more[s.key] && s.opts.length > 8 && <button type="button" className="att-chip" style={{ borderStyle: 'dashed' }} onClick={() => setMore(m => ({ ...m, [s.key]: false }))}>{ar ? 'أقل' : 'Less'}</button>}
        </div>;
    };
    const summary = (s: FSec) => {
        if (s.allOn || !s.sel.length) return s.allLabel;
        const names = s.sel.map(id => { const o = s.opts.find(x => x.id === id); return o ? o.label : id; });
        return names.slice(0, 2).join('، ') + (names.length > 2 ? ` +${num(names.length - 2, lang)}` : '');
    };
    const [open, setOpen] = useState(false);
    const activeN = secs.reduce((n, s) => n + (s.allOn ? 0 : s.sel.length), 0);
    const body = <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {secs.map(s => <div key={s.key} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ fontWeight: 800, fontSize: 12.5, color: 'var(--muted)' }}>{s.label}</div>
            {chipRow(s)}
        </div>)}
    </div>;
    const fBtn = (onClick: () => void) => <button type="button" className="att-btn att-btn-ghost" data-testid={testid + '-open'} onClick={onClick} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>{ar ? 'فلتر' : 'Filter'}{activeN > 0 ? <span style={{ background: 'var(--orange)', color: '#1b1204', fontWeight: 900, borderRadius: 999, padding: '1px 8px', fontSize: 12 }}>{num(activeN, lang)}</span> : null}</button>;
    if (ATT_FILTER_VARIANT === 'd') return <div data-testid={testid}>
        {fBtn(() => setOpen(true))}
        {open && <div onClick={() => setOpen(false)} style={{ position: 'fixed', inset: 0, background: 'rgba(4,12,24,.55)', zIndex: 70, display: 'flex', alignItems: 'flex-end' }}>
            <div onClick={e => e.stopPropagation()} data-testid={testid + '-sheet'} style={{ width: '100%', maxHeight: '86vh', overflowY: 'auto', background: 'var(--card)', borderRadius: '22px 22px 0 0', padding: '14px 16px 18px', display: 'flex', flexDirection: 'column', gap: 12, borderTop: '3px solid var(--orange)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><b style={{ flex: 1, fontSize: 16 }}>{ar ? 'الفلتر' : 'Filter'}</b><button type="button" onClick={() => setOpen(false)} style={{ background: 'none', border: 0, color: 'inherit', fontSize: 20, cursor: 'pointer' }}>✕</button></div>
                {body}
                <button type="button" className="att-btn att-btn-orange" data-testid={testid + '-apply'} onClick={() => setOpen(false)}>{ar ? 'تطبيق' : 'Apply'}</button>
            </div>
        </div>}
    </div>;
    if (ATT_FILTER_VARIANT === 'e') return <div className="att-card" data-testid={testid} style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: '10px 12px' }}>
        {secs.map(s => <div key={s.key} style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
            <div style={{ minWidth: 52, fontWeight: 800, fontSize: 12, color: 'var(--muted)' }}>{s.label}</div>
            <div style={{ display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 2, flex: 1, minWidth: 0 }}>
                <button type="button" className={'att-chip' + (s.allOn ? ' on' : '')} style={{ flex: '0 0 auto' }} onClick={s.onAll}>{s.allLabel}</button>
                {s.opts.map(o => <button key={o.id} type="button" className={'att-chip' + (s.sel.includes(o.id) ? ' on' : '')} style={{ flex: '0 0 auto' }} onClick={() => s.onToggle(o.id)}>{o.color ? <span className="att-dot" style={{ background: o.color }} /> : null}{o.label}</button>)}
            </div>
        </div>)}
    </div>;
    if (ATT_FILTER_VARIANT === 'f') return <div data-testid={testid}>
        {fBtn(() => setOpen(true))}
        {open && <div onClick={() => setOpen(false)} style={{ position: 'fixed', inset: 0, background: 'rgba(4,12,24,.5)', zIndex: 70 }}>
            <div onClick={e => e.stopPropagation()} data-testid={testid + '-drawer'} style={{ position: 'absolute', top: 0, bottom: 0, insetInlineStart: 0, width: '88%', maxWidth: 380, background: 'var(--card)', padding: '16px 14px', display: 'flex', flexDirection: 'column', gap: 12, overflowY: 'auto', borderInlineEnd: '3px solid var(--orange)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><b style={{ flex: 1, fontSize: 16 }}>{ar ? 'الفلتر' : 'Filter'}</b><button type="button" onClick={() => setOpen(false)} style={{ background: 'none', border: 0, color: 'inherit', fontSize: 20, cursor: 'pointer' }}>✕</button></div>
                {body}
                <button type="button" className="att-btn att-btn-orange" data-testid={testid + '-apply'} onClick={() => setOpen(false)}>{ar ? 'تطبيق' : 'Apply'}</button>
            </div>
        </div>}
    </div>;
    if (ATT_FILTER_VARIANT === 'g') return <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }} data-testid={testid}>
        {secs.map(s => { const open = openKey === s.key; const one = s.sel.length === 1 ? s.opts.find(o => o.id === s.sel[0]) : undefined; return <div className="att-fam" key={s.key}>
            {s.locked ? <div className="att-fam-card" data-testid={testid + '-' + s.key} data-locked="1" style={{ opacity: .92 }}>
                <span className="att-fam-b" style={{ background: one && one.color ? one.color : 'linear-gradient(135deg,#F28C28,#f4b942)' }}>{s.allOn ? '★' : (s.sel.length ? num(s.sel.length, lang) : '★')}</span>
                <span style={{ flex: 1, textAlign: 'start', minWidth: 0 }}><span className="att-fam-l">{s.label}</span><b style={{ display: 'block', fontSize: 16, overflowWrap: 'anywhere' }}>{summary(s)}</b></span>
                <span className="att-fam-chev" style={{ opacity: .45 }}>🔒</span>
            </div> : <button type="button" className={open ? 'att-fam-card open' : 'att-fam-card'} onClick={() => setOpenKey(open ? '' : s.key)} aria-expanded={open} data-testid={testid + '-' + s.key}>
                <span className="att-fam-b" style={{ background: one && one.color ? one.color : 'linear-gradient(135deg,#F28C28,#f4b942)' }}>{s.allOn ? '★' : (s.sel.length ? num(s.sel.length, lang) : '★')}</span>
                <span style={{ flex: 1, textAlign: 'start', minWidth: 0 }}><span className="att-fam-l">{s.label}</span><b style={{ display: 'block', fontSize: 16, overflowWrap: 'anywhere' }}>{summary(s)}</b></span>
                <span className="att-fam-chev">{open ? '▴' : '▾'}</span>
            </button>}
            {open && !s.locked && <div className="att-fam-list" style={{ maxHeight: 'none', overflowY: 'visible' }}>
                <button type="button" className={s.allOn ? 'att-fam-row on' : 'att-fam-row'} onClick={() => s.onAll()}>
                    <span className="att-fam-b" style={{ background: 'linear-gradient(135deg,#F28C28,#f4b942)' }}>★</span>
                    <b style={{ flex: 1, textAlign: 'start' }}>{s.allLabel}</b>
                    {s.allOn && <span className="att-fam-ck">✓</span>}
                </button>
                {s.opts.map(o => <button key={o.id} type="button" className={s.sel.includes(o.id) ? 'att-fam-row on' : 'att-fam-row'} onClick={() => s.onToggle(o.id)}>
                    <span className="att-fam-b" style={{ background: o.color || 'var(--navy)' }}>{(o.label.replace(/^ال/, '')[0] || '•')}</span>
                    <b style={{ flex: 1, textAlign: 'start' }}>{o.label}</b>
                    {o.count !== undefined && <span className="att-fam-n">{num(o.count, lang)}</span>}
                    {s.sel.includes(o.id) && <span className="att-fam-ck">✓</span>}
                </button>)}
            </div>}
        </div>; })}
    </div>;
    if (ATT_FILTER_VARIANT === 'a') return <div className="att-card" data-testid={testid} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {secs.map(s => <div key={s.key} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ fontWeight: 800, fontSize: 12.5, color: 'var(--muted)' }}>{s.label}</div>
            {chipRow(s)}
        </div>)}
    </div>;
    if (ATT_FILTER_VARIANT === 'c') return <div className="att-card" data-testid={testid} style={{ display: 'flex', flexDirection: 'column', gap: 4, padding: '10px 12px' }}>
        {secs.map((s, idx) => <div key={s.key} style={{ display: 'flex', gap: 8, alignItems: 'flex-start', paddingTop: idx ? 8 : 0, borderTop: idx ? '1px solid var(--line)' : 'none' }}>
            <div style={{ minWidth: 58, fontWeight: 800, fontSize: 12, color: 'var(--muted)', paddingTop: 9 }}>{s.label}</div>
            <div style={{ flex: 1, minWidth: 0 }}>{chipRow(s)}</div>
        </div>)}
    </div>;
    return <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }} data-testid={testid}>
        {secs.map(s => { const open = openKey === s.key; return <div key={s.key} className={open ? 'att-fam-card open' : 'att-fam-card'} style={{ flexDirection: 'column', alignItems: 'stretch', gap: 8 }}>
            <button type="button" onClick={() => setOpenKey(open ? '' : s.key)} style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'none', border: 0, color: 'inherit', font: 'inherit', padding: 0, cursor: 'pointer', textAlign: 'start', width: '100%' }}>
                <span style={{ flex: 1, minWidth: 0 }}><span className="att-fam-l">{s.label}</span><b style={{ display: 'block', fontSize: 15, overflowWrap: 'anywhere' }}>{summary(s)}</b></span>
                <span className="att-fam-chev">{open ? '▴' : '▾'}</span>
            </button>
            {open && chipRow(s)}
        </div>; })}
    </div>;
}

function AdminScreen({ titleKey, subKey, lang, onBack, children }: { titleKey: keyof typeof T; subKey?: keyof typeof T; lang: Lang; onBack: () => void; children: React.ReactNode }) {
    return <div className="att-shell">
        <div className="att-topbar">
            <button type="button" className="att-iconbtn" onClick={onBack} style={lang === 'ar' ? {} : { transform: 'scaleX(-1)' }} aria-label="back">{I.back}</button>
            <div style={{ flex: 1 }}>
                <div className="att-title" style={{ fontSize: 19 }}>{t(titleKey, lang)}</div>
                {subKey && <div className="att-sub">{t(subKey, lang)}</div>}
            </div>
            <span style={{ width: 40 }} />
        </div>
        {children}
    </div>;
}

function ModeButtons({ dark, setDark, lang, setLang }: { dark: boolean; setDark: (v: boolean) => void; lang: Lang; setLang: (l: Lang) => void }) {
    return <div style={{ display: 'flex', gap: 8 }}>
        <button type="button" className="att-iconbtn" onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')} aria-label="language">
            <span style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 12.5, fontWeight: 800 }}>{I.globe}{lang === 'ar' ? 'English' : 'العربية'}</span>
        </button>
        <button type="button" className="att-iconbtn" onClick={() => setDark(!dark)} aria-label="theme">{dark ? I.sun : I.moon}</button>
    </div>;
}


// ---- required-field feedback: lists ALL missing fields at once, marks them, polite AR/EN ----
type ReqItem = [string, string, string, boolean];
const reqStore: { bad: string[]; msg: string | null; subs: Set<() => void>; tm: any } = { bad: [], msg: null, subs: new Set(), tm: null };
function reqEmit() { reqStore.subs.forEach(f => f()); }
function reqClear() { if (reqStore.bad.length || reqStore.msg) { reqStore.bad = []; reqStore.msg = null; reqEmit(); } }
function reqText(items: ReqItem[], lang: Lang): string | null {
    const bad = items.filter(x => !x[3]);
    if (!bad.length) return null;
    const names = bad.map(x => lang === 'ar' ? x[1] : x[2]).join(lang === 'ar' ? '، ' : ', ');
    return lang === 'ar' ? `برجاء استكمال البيانات المطلوبة: ${names}.` : `Please complete the required fields: ${names}.`;
}
function reqCheck(items: ReqItem[], lang: Lang): boolean {
    const msg = reqText(items, lang);
    clearTimeout(reqStore.tm);
    if (!msg) { reqClear(); return true; }
    reqStore.bad = items.filter(x => !x[3]).map(x => x[0]); reqStore.msg = msg; reqEmit();
    reqStore.tm = setTimeout(reqClear, 10000);
    setTimeout(() => { const el: any = document.querySelector('[data-bad="1"]'); if (el && el.scrollIntoView) el.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, 60);
    return false;
}
function useReq() { const [, f] = useState(0); React.useEffect(() => { const sb = () => f(x => x + 1); reqStore.subs.add(sb); return () => { reqStore.subs.delete(sb); }; }, []); return reqStore; }
const rbF = (k: string): any => reqStore.bad.indexOf(k) > -1 ? { className: 'att-field att-bad', 'data-bad': '1' } : { className: 'att-field' };
const rbP = (k: string): any => reqStore.bad.some(x => x.indexOf(k) === 0) ? { className: 'att-field att-bad', 'data-bad': '1' } : { className: 'att-field' };
const rbC = (k: string, base: string): any => reqStore.bad.indexOf(k) > -1 ? { className: base + ' att-bad', 'data-bad': '1' } : { className: base };
const REQ = <span className="att-req" aria-hidden="true">*</span>;
const reqHint = (lang: Lang) => <div className="att-sub att-reqhint">{REQ} {lang === 'ar' ? 'خانة مطلوبة' : 'required field'}</div>;
function reqNames(pre: string, ar: string, en: string, lAr: string, lEn: string, enAr: string, enEn: string, needEn = true): ReqItem[] {
    const aOk = !!cleanName(ar), aV = validArName(ar), eOk = !!cleanName(en), eV = validEnName(en);
    const out: ReqItem[] = [[pre + '.ar', aOk && !aV ? lAr + ' (حروف عربية فقط)' : lAr, aOk && !aV ? enAr + ' (Arabic letters only)' : enAr, aOk && aV]];
    if (needEn) out.push([pre + '.en', eOk && !eV ? lEn + ' (حروف إنجليزية فقط)' : lEn, eOk && !eV ? enEn + ' (English letters only)' : enEn, eOk && eV]);
    return out;
}

// Shared password rules (the server checks the same ones again). Returns a message or null.
function pwProblem(p1: string, p2: string | null, lang: Lang, minLen: number, oldPw?: string): string | null {
    if (!p1.trim()) return t('errPassBlank', lang);
    if (p1.length > 64) return t('errPassLong', lang);
    if (p1.length < minLen) return t(minLen >= 8 ? 'passWeak8' : 'passWeak', lang);
    if (p1 === '123456') return t('errPassDefault', lang);
    if (oldPw && p1 === oldPw) return t('errPassSame', lang);
    if (p2 !== null && p1 !== p2) return t('passMismatch', lang);
    return null;
}
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const AR_DIG = '٠١٢٣٤٥٦٧٨٩';
function ForgotPassword({ lang, onBack }: { lang: Lang; onBack: (done: boolean) => void }) {
    const [step, setStep] = useState<1 | 2 | 3>(1);
    const [email, setEmail] = useState('');
    const [digits, setDigits] = useState<string[]>(['', '', '', '', '', '']);
    const [p1, setP1] = useState('');
    const [p2, setP2] = useState('');
    const [err, setErr] = useState<string | null>(null);
    const [note, setNote] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);
    const [left, setLeft] = useState(0);
    const refs = React.useRef<(HTMLInputElement | null)[]>([]);
    const em = email.trim().toLowerCase();
    const code = digits.join('');
    useEffect(() => { if (left <= 0) return; const id = setTimeout(() => setLeft(l => l - 1), 1000); return () => clearTimeout(id); }, [left]);
    const mm = (n: number) => Math.floor(n / 60) + ':' + ('0' + (n % 60)).slice(-2);
    const norm = (v: string) => v.replace(/[٠-٩]/g, d => String(AR_DIG.indexOf(d))).replace(/\D/g, '');
    const fill = (from: number, raw: string) => {
        const v = norm(raw); if (!v) return;
        const nd = digits.slice();
        for (let k = 0; k < v.length && from + k < 6; k++) nd[from + k] = v[k];
        setDigits(nd); setErr(null);
        const nx = Math.min(5, from + v.length); const el = refs.current[nx]; if (el) el.focus();
    };
    const request = async (resend: boolean) => {
        if (busy) return;
        if (!em || em.length > 120 || !EMAIL_RE.test(em)) { setErr(t('errEmailShape', lang)); return; }
        setErr(null); setNote(null); setBusy(true);
        try { const r = await apiCall('ownerForgot', { email: em }); if (r && r.error === 'bad_email') { setErr(t('errEmailShape', lang)); setBusy(false); return; } } catch { setErr(t('connErr', lang)); setBusy(false); return; }
        setBusy(false); setLeft((window as any).__fgLeft || 120); setDigits(['', '', '', '', '', '']);
        if (resend) setNote(t('fgResent', lang)); else setStep(2);
    };
    const toPass = () => { if (!/^\d{6}$/.test(code)) { setErr(t('errCode6', lang)); return; } setErr(null); setNote(null); setStep(3); };
    const reset = async () => {
        if (busy) return;
        if (!/^\d{6}$/.test(code)) { setErr(t('errCode6', lang)); setStep(2); return; }
        const pe = pwProblem(p1, p2, lang, 8); if (pe) { setErr(pe); return; }
        setErr(null); setBusy(true);
        try {
            const r = await apiCall('ownerReset', { email: em, code, newPassword: p1 });
            if (r && r.ok) { setBusy(false); onBack(true); return; }
            const e = r && r.error;
            if (e === 'bad_code' || e === 'code_locked' || e === 'bad_code_format') { setErr(e === 'code_locked' ? t('errCodeLocked', lang) : e === 'bad_code_format' ? t('errCode6', lang) : t('errCodeBad', lang)); setDigits(['', '', '', '', '', '']); setStep(2); setBusy(false); return; }
            setErr(e === 'weak_password' ? t('passWeak8', lang) : e === 'default_password' ? t('errPassDefault', lang) : e === 'same_password' ? t('errPassSame', lang) : e === 'password_too_long' ? t('errPassLong', lang) : e === 'bad_email' ? t('errEmailShape', lang) : t('errCodeBad', lang));
        } catch { setErr(t('connErr', lang)); }
        setBusy(false);
    };
    const sub = step === 1 ? t('forgotSub', lang) : step === 2 ? t('fgSentTo', lang) : t('fgNewPassSub', lang);
    return <div className="att-shell" style={{ justifyContent: 'center', minHeight: 520 }}>
        <div style={{ textAlign: 'center' }}><div className="att-title" style={{ fontSize: 22 }}>{t('forgotTitle', lang)}</div><div className="att-sub">{sub}</div>
            <div data-testid="fg-dots" style={{ display: 'flex', gap: 6, justifyContent: 'center', marginTop: 10 }}>{[1, 2, 3].map(n => <span key={n} style={{ width: n === step ? 22 : 8, height: 8, borderRadius: 8, background: n <= step ? '#F28C28' : 'var(--line)', transition: 'width .2s' }} />)}</div></div>
        <div className="att-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {step === 1 && <>
                <div className="att-field"><label>{t('fgEmailLbl', lang)}</label><input data-testid="fg-email" dir="ltr" style={{ textAlign: 'left' }} type="email" inputMode="email" maxLength={120} value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" onKeyDown={e => { if (e.key === 'Enter') request(false); }} /></div>
                <div data-testid="fg-answer" style={{ fontSize: 13, lineHeight: 1.7, color: 'var(--title)', background: 'var(--chip)', border: '1px solid var(--line)', borderRadius: 12, padding: '10px 12px' }}>{t('forgotAnswer', lang)}</div>
            </>}
            {step === 2 && <>
                <div data-testid="fg-answer" style={{ fontSize: 13, lineHeight: 1.7, color: 'var(--title)', background: 'var(--chip)', border: '1px solid var(--line)', borderRadius: 12, padding: '10px 12px' }}>{t('forgotAnswer', lang)}</div>
                <div dir="ltr" data-testid="fg-boxes" style={{ display: 'flex', gap: 8, justifyContent: 'center' }}>
                    {digits.map((d, n) => <input key={n} ref={el => { refs.current[n] = el; }} data-testid={'fg-d' + n} dir="ltr" inputMode="numeric" autoComplete={n === 0 ? 'one-time-code' : 'off'} maxLength={6} value={d}
                        aria-label={t('codeLbl', lang) + ' ' + (n + 1)}
                        style={{ width: 44, height: 56, textAlign: 'center', fontSize: 26, fontWeight: 800, borderRadius: 12, border: d ? '2px solid #F28C28' : '2px solid var(--line)', background: 'var(--chip)', color: 'var(--title)', padding: 0, outline: 'none' }}
                        onFocus={e => e.target.select()}
                        onPaste={e => { e.preventDefault(); fill(n === 0 || norm(e.clipboardData.getData('text')).length >= 6 ? 0 : n, e.clipboardData.getData('text')); }}
                        onChange={e => { const v = norm(e.target.value); if (!v) { const nd = digits.slice(); nd[n] = ''; setDigits(nd); return; } fill(n, v); }}
                        onKeyDown={e => { if (e.key === 'Backspace' && !digits[n] && n > 0) { const el = refs.current[n - 1]; if (el) el.focus(); } if (e.key === 'Enter') toPass(); }} />)}
                </div>
                <div data-testid="fg-timer" style={{ textAlign: 'center', fontSize: 13, color: 'var(--sub)', fontWeight: 700 }}>
                    {left > 0 ? <span>{t('fgResendIn', lang)} <b dir="ltr" style={{ color: '#F28C28' }}>{mm(left)}</b></span> : <button type="button" data-testid="fg-resend" disabled={busy} onClick={() => request(true)} style={{ background: 'none', border: 0, color: '#F28C28', fontWeight: 800, fontSize: 14, cursor: 'pointer', textDecoration: 'underline' }}>{t('fgResend', lang)}</button>}
                </div>
            </>}
            {step === 3 && <>
                <div className="att-field"><label>{t('newPass', lang)}</label><input data-testid="fg-p1" dir="ltr" style={{ textAlign: 'left' }} type="password" maxLength={80} value={p1} onChange={e => setP1(e.target.value)} autoComplete="new-password" /></div>
                <div className="att-field"><label>{t('newPass2', lang)}</label><input data-testid="fg-p2" dir="ltr" style={{ textAlign: 'left' }} type="password" maxLength={80} value={p2} onChange={e => setP2(e.target.value)} autoComplete="new-password" onKeyDown={e => { if (e.key === 'Enter') reset(); }} /></div>
            </>}
            {note && <div data-testid="fg-note" style={{ color: 'var(--title)', fontSize: 13, fontWeight: 700, textAlign: 'center' }}>{note}</div>}
            {err && <div data-testid="fg-err" style={{ color: 'var(--red)', fontSize: 13, fontWeight: 700, textAlign: 'center' }}>{err}</div>}
            {step === 1 && <button type="button" data-testid="fg-send" className="att-btn att-btn-orange" disabled={busy} onClick={() => request(false)}>{busy ? t('loading', lang) : t('sendCode', lang)}</button>}
            {step === 2 && <button type="button" data-testid="fg-next" className="att-btn att-btn-orange" onClick={toPass}>{t('fgContinue', lang)}</button>}
            {step === 3 && <button type="button" data-testid="fg-reset" className="att-btn att-btn-orange" disabled={busy} onClick={reset}>{busy ? t('loading', lang) : t('resetBtn', lang)}</button>}
            {step === 2 && <button type="button" className="att-btn att-btn-ghost" data-testid="fg-change" onClick={() => { setStep(1); setErr(null); setNote(null); }}>{t('fgChangeEmail', lang)}</button>}
            <button type="button" className="att-btn att-btn-ghost" onClick={() => onBack(false)}>{t('backLogin', lang)}</button>
        </div>
    </div>;
}

function Login({ lang, onPick, onLiveLogin, dark, setDark, setLang }: { lang: Lang; onPick: (r: Role) => void; onLiveLogin: (u: string, p: string, remember: boolean) => Promise<string | null>; dark: boolean; setDark: (v: boolean) => void; setLang: (l: Lang) => void }) {
    const [role, setRole] = useState<Role>('servant');
    const [u, setU] = useState('');
    const [p, setP] = useState('');
    const [remember, setRemember] = useState(false);
    const [err, setErr] = useState<string | null>(() => { try { if (sessionStorage.getItem('att_kicked')) { sessionStorage.removeItem('att_kicked'); return lang === 'ar' ? 'اتقفل الحساب ده على الجهاز ده لأنه اتفتح على جهاز تاني. سجّل دخول تاني.' : 'This account was opened on another device, so you were signed out here. Sign in again.'; } } catch {} return null; });
    const [busy, setBusy] = useState(false);
    const [forgot, setForgot] = useState(false);
    const [showPw, setShowPw] = useState(false);
    const [resetOk, setResetOk] = useState(false);
    const live = !!API_URL;
    useReq();
    const submit = async () => {
        if (!live) { onPick(role); return; }
        if (u.includes('@') && !EMAIL_RE.test(u.trim())) { setErr(t('errEmailShape', lang)); return; }
        { const m = reqText([['lg.u', 'اسم المستخدم', 'Username', !!u.trim()], ['lg.p', 'كلمة السر', 'Password', !!p]], lang); if (m) { reqCheck([['lg.u', 'اسم المستخدم', 'Username', !!u.trim()], ['lg.p', 'كلمة السر', 'Password', !!p]], lang); setErr(m); return; } }
        setBusy(true); setErr(null);
        const e = await onLiveLogin(u.trim(), p, true);
        setBusy(false);
        if (e) setErr(e);
    };
    if (forgot) return <ForgotPassword lang={lang} onBack={done => { setForgot(false); if (done) setResetOk(true); }} />;
    return <div className="att-shell" style={{ justifyContent: 'center', minHeight: 520 }}>
        <div className="att-topbar"><span className="att-chip" style={{ border: 'none', background: 'var(--chip)' }}>{t(live ? 'live' : 'demo', lang)}</span><ModeButtons dark={dark} setDark={setDark} lang={lang} setLang={setLang} /></div>
        <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'center', marginTop: 12 }}>
            <img src={CHURCH_IMG} alt="" style={{ width: 104, height: 104, borderRadius: '50%', objectFit: 'cover', border: '3px solid var(--orange)', boxShadow: '0 8px 20px rgba(31,58,95,.3)' }} />
            <div className="att-title" style={{ fontSize: 26 }}>{t('appTitle', lang)}</div>
            <div className="att-sub">{t('appSub', lang)}</div>
        </div>
        <div className="att-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {!live && <div className="att-login-roles">
                <button type="button" className={role === 'servant' ? 'att-login-role on' : 'att-login-role'} onClick={() => setRole('servant')}>{t('servant', lang)}</button>
                <button type="button" className={role === 'admin' ? 'att-login-role on' : 'att-login-role'} onClick={() => setRole('admin')}>{t('admin', lang)}</button>
                <button type="button" className={role === 'parent' ? 'att-login-role on' : 'att-login-role'} onClick={() => setRole('parent')}>{t('roleParent', lang)}</button>
            </div>}
            <div {...rbF('lg.u')}>
                <label>{t('phone', lang)}{REQ}</label>
                <input dir="ltr" style={{ textAlign: 'left' }} value={live ? u : 'admin'} readOnly={!live} onChange={e => setU(e.target.value)} autoComplete="username" />
            </div>
            <div {...rbF('lg.p')}>
                <label>{t('password', lang)}{REQ}</label>
                <div style={{ position: 'relative' }}><input dir="ltr" style={{ textAlign: 'left', paddingInlineEnd: 48 }} type={showPw ? 'text' : 'password'} value={live ? p : 'admin'} readOnly={!live} onChange={e => setP(e.target.value)} autoComplete="current-password" onKeyDown={e => { if (e.key === 'Enter') submit(); }} /><button type="button" data-testid="pw-eye" aria-label={lang === 'ar' ? (showPw ? 'إخفاء كلمة السر' : 'إظهار كلمة السر') : (showPw ? 'Hide password' : 'Show password')} onClick={() => setShowPw(v => !v)} style={{ position: 'absolute', insetInlineStart: 6, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 0, cursor: 'pointer', color: 'var(--title)', padding: 6, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', lineHeight: 0 }}>{showPw ? I.eyeOff : I.eye}</button></div>
            </div>
                        {err && <div style={{ color: 'var(--red)', fontSize: 13, fontWeight: 700, textAlign: 'center' }}>{err.split('\n')[0]}{err.includes('\n') && <div dir="ltr" style={{ fontSize: 10, fontWeight: 400, opacity: .75, marginTop: 4, wordBreak: 'break-all' }}>{err.split('\n').slice(1).join(' ')}</div>}</div>}
            {resetOk && <div data-testid="fg-done" style={{ color: 'var(--green, #2e7d32)', fontSize: 13, fontWeight: 700, textAlign: 'center' }}>{t('resetDone', lang)}</div>}
            <button type="button" className="att-btn att-btn-orange" disabled={busy} onClick={submit}>{busy ? t('loading', lang) : t('signIn', lang)}</button>
            {live && <button type="button" data-testid="fg-link" style={{ background: 'none', border: 'none', color: 'var(--title)', fontWeight: 700, fontSize: 13, cursor: 'pointer', padding: 4 }} onClick={() => { setErr(null); setResetOk(false); setForgot(true); }}>{t('forgotLink', lang)}</button>}
        </div>
        <div className="att-sub" style={{ textAlign: 'center' }}>{t('loginHint', lang)}</div>
        {!live && <div className="att-sub" style={{ textAlign: 'center', fontWeight: 700, color: 'var(--orange)' }}>{t('demoCreds', lang)}</div>}
    </div>;
}

function ChangePassword({ lang, onSubmit }: { lang: Lang; onSubmit: (p1: string, p2: string) => Promise<string | null> }) {
    const [p1, setP1] = useState('');
    const [p2, setP2] = useState('');
    const [err, setErr] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);
    useReq();
    return <div className="att-shell" style={{ justifyContent: 'center', minHeight: 520 }}>
        <div style={{ textAlign: 'center' }}><div className="att-title" style={{ fontSize: 22 }}>{t('changePass', lang)}</div><div className="att-sub">{t('mustChange', lang)}</div></div>
        <div className="att-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div {...rbF('cp.1')}><label>{t('newPass', lang)}{REQ}</label><input dir="ltr" style={{ textAlign: 'left' }} type="password" value={p1} onChange={e => setP1(e.target.value)} autoComplete="new-password" /></div>
            <div {...rbF('cp.2')}><label>{t('newPass2', lang)}{REQ}</label><input dir="ltr" style={{ textAlign: 'left' }} type="password" value={p2} onChange={e => setP2(e.target.value)} autoComplete="new-password" /></div>
            {err && <div style={{ color: 'var(--red)', fontSize: 13, fontWeight: 700, textAlign: 'center' }}>{err}</div>}
            <button type="button" className="att-btn att-btn-orange" disabled={busy} onClick={async () => {
                { const its: ReqItem[] = [['cp.1', 'كلمة السر الجديدة', 'New password', !!p1], ['cp.2', 'تأكيد كلمة السر', 'Confirm password', !!p2]]; const m = reqText(its, lang); if (m) { reqCheck(its, lang); setErr(m); return; } }
                { const pe = pwProblem(p1, null, lang, 6, (window as any).__pw || ''); if (pe) { reqCheck([['cp.1', '', '', false]], lang); setErr(pe); return; } }
                if (p1 !== p2) { reqCheck([['cp.2', '', '', false]], lang); setErr(t('passMismatch', lang)); return; }
                setBusy(true); const e = await onSubmit(p1, p2); setBusy(false); if (e) setErr(e);
            }}>{busy ? t('loading', lang) : t('changePass', lang)}</button>
        </div>
    </div>;
}

// Natural spoken-Arabic grade names: كي جي وان / كي جي تو, أولى ابتدائي, تانية ثانوي. English: KG 1, Primary 1, Secondary 2.
function gradeText(st: string, n: number, lang: Lang): string {
    if (st === 'حضانة') return (PICK_STAGES.find(x => x.ar === st) as any)?.[lang] || st; // nursery has no school year: families sit directly under the stage
    const sn: string = (PICK_STAGES.find(x => x.ar === st) as any)?.[lang] || st;
    if (st === 'شباب' || !n) return sn;
    const w = lang === 'ar' ? PICK_YEARS.ar[n - 1] : '';
    return lang === 'ar' ? (w ? `${w} ${sn}` : sn) : `${sn} ${n}`;
}
const PICK_YEARS: Record<Lang, string[]> = { ar: ['أولى', 'تانية', 'تالتة', 'رابعة', 'خامسة', 'سادسة'], en: ['1st', '2nd', '3rd', '4th', '5th', '6th'] };
const PICK_STAGES = [
    { ar: 'حضانة', en: 'Nursery' }, { ar: 'ابتدائي', en: 'Primary' }, { ar: 'إعدادي', en: 'Prep' }, { ar: 'ثانوي', en: 'Secondary' }, { ar: 'كلية', en: 'College' }, { ar: 'شباب', en: 'Youth' },
];
// Virtual family id for mixed youth attendance: the union of ONLY the شباب
// families the signed-in user may record for (recAtt). Backend stays
// unchanged: saveAttendance derives each kid's class and checks per-kid
// permission server-side, so a mixed save is exactly as authorized as the
// same marks entered family by family.
const YOUTH_MIXED = '__youthMixed';
// Visible unique ID next to a name, and search by name or ID (Arabic digits and a leading # are accepted).
const normQ = (v: string) => String(v || '').trim().toLowerCase().replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/[\u064B-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه');
const matchQ = (name: string, id: string, q: string) => { const n = normQ(q); if (!n) return true; return normQ(name).includes(n) || normQ(id).includes(n.replace(/^#/, '')); };
function IdTag({ id }: { id: string }) { return <span dir="ltr" style={{ display: 'inline-block', marginInlineStart: 6, padding: '1px 7px', borderRadius: 8, fontSize: 10.5, fontWeight: 800, letterSpacing: .3, color: 'var(--muted)', background: 'var(--surface)', border: '1px solid var(--line)', verticalAlign: 'middle' }}>{id}</span>; }

// Stage → year → boys/girls → family, limited to the families the signed-in user may already see.
// A level with only one option is skipped, so a servant with one family sees nothing extra.
function FamilyPicker({ classes, current, onPick, lang, extra, extraFor, allStages, mixedOn }: { classes: any[]; current: string; onPick: (id: string) => void; lang: Lang; extra?: React.ReactNode; extraFor?: string; allStages?: boolean; mixedOn?: boolean }) {
    const explicit = !!allStages; // admin: always show every step, even when a step has one option
    const cur = classes.find(c => c.id === current);
    const [stage, setStage] = useState<string>('');
    const [year, setYear] = useState<number | null>(null);
    const [sex, setSex] = useState<string>('');
    const NONE = '__none';
    const hasNone = classes.some(c => !c.stage);
    const stages = [...PICK_STAGES.map(x => x.ar).filter(a => !!allStages || classes.some(c => c.stage === a)), ...classes.map(c => c.stage).filter((a: string) => a && !PICK_STAGES.some(x => x.ar === a)).filter((a: string, i: number, arr: string[]) => arr.indexOf(a) === i), ...(hasNone ? [NONE] : [])];
    const effStage = stages.includes(stage) ? stage : (stages.length === 1 ? stages[0] : (cur ? (cur.stage || NONE) : ''));
    const inStage = classes.filter(c => (c.stage || NONE) === effStage);
    const years = [...new Set(inStage.map(c => Number(c.year) || 0))].sort((a, b) => a - b);
    // Progressive disclosure (his rule 2026-11-26): picking a stage reveals its
    // years/cohorts, picking one reveals boys/girls, picking that reveals the
    // families. The current family does NOT pre-fill year/sex — rows appear
    // only as he narrows; single-option levels still skip themselves.
    const effYear = year !== null && years.includes(year) ? year : (years.length === 1 ? years[0] : null);
    const inYear = effYear === null ? [] : inStage.filter(c => (Number(c.year) || 0) === effYear);
    const sexes = [...new Set(inYear.map(c => c.sex || ''))];
    const effSex = sex && sexes.includes(sex) ? sex : (sexes.length === 1 ? sexes[0] : null);
    const fams = effSex === null ? [] : inYear.filter(c => (c.sex || '') === effSex);
    const stageLbl = (a: string) => a === NONE ? t('noStageFams', lang) : (PICK_STAGES.find(x => x.ar === a)?.[lang] || a);
    const yearLbl = (n: number, st: string) => { if (st === 'شباب') return n ? (lang === 'ar' ? `دفعة ${num(n, lang)}` : `Cohort ${n}`) : (lang === 'ar' ? 'عام' : 'General'); if (!n) return lang === 'ar' ? 'عام' : 'General'; return gradeText(st, n, lang) || String(n); };
    const sexLbl = (x: string) => x === 'ولاد' ? t('sexBoys', lang) : x === 'بنات' ? t('sexGirls', lang) : (lang === 'ar' ? 'مختلط' : 'Mixed');
    const only = fams.length === 1 ? fams[0] : null;
    // A virtual selection (mixed youth) is never overridden by auto-picks.
    React.useEffect(() => { if (only && current !== 'none' && current !== YOUTH_MIXED && only.id !== current) onPick(only.id); }, [only?.id, current]);
    const autoPick = (list: any[]) => { if (list.length === 1 && current !== YOUTH_MIXED) onPick(list[0].id); };
    const chip = (key: string, on: boolean, label: React.ReactNode, onClick: () => void) => <button key={key} type="button" className={on ? 'att-chip on' : 'att-chip'} onClick={onClick}>{label}</button>;
    const lbl = (k: keyof typeof T) => <div className="att-sub" style={{ fontWeight: 700, marginBottom: 2 }}>{t(k, lang)}</div>;
    return <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {!mixedOn && (explicit || stages.length > 1) && <div>{lbl('pickStage')}<div className="att-chips">{stages.map(a => chip(a, effStage === a, stageLbl(a), () => { setStage(a); setYear(null); setSex(''); const ins = classes.filter(c => (c.stage || NONE) === a); const ys = [...new Set(ins.map(c => Number(c.year) || 0))]; if (ys.length === 1) { const ss = [...new Set(ins.map(c => c.sex || ''))]; if (ss.length === 1) { autoPick(ins); return; } } if (current !== YOUTH_MIXED && current !== 'none' && !ins.some(c => c.id === current)) onPick(''); }))}</div></div>}
        {!mixedOn && effStage && effStage !== NONE && inStage.length === 0 && <div className="att-sub">{t('noFamInStage', lang)}</div>}
        {!mixedOn && effStage && effStage !== NONE && effStage !== 'حضانة' && (explicit || years.length > 1 || (extra && extraFor === effStage)) && <div>{lbl(effStage === 'شباب' ? 'pickCohort' : 'pickYear')}<div className="att-chips">{years.map(n => chip('y' + n, effYear === n, yearLbl(n, effStage), () => { setYear(n); setSex(''); const iy = inStage.filter(c => (Number(c.year) || 0) === n); const ss = [...new Set(iy.map(c => c.sex || ''))]; if (ss.length === 1) { autoPick(iy); return; } if (current !== YOUTH_MIXED && current !== 'none' && !iy.some(c => c.id === current)) onPick(''); }))}
            {!mixedOn && extra && extraFor === effStage ? extra : null}
        </div></div>}
        {!mixedOn && effYear !== null && effStage !== NONE && (explicit || sexes.length > 1) && <div>{lbl('pickSex')}<div className="att-chips">{sexes.map(x => chip('s' + x, effSex === x, sexLbl(x), () => { setSex(x); const isx = inYear.filter(c => (c.sex || '') === x); if (isx.length === 1) { autoPick(isx); return; } if (current !== YOUTH_MIXED && current !== 'none' && !isx.some(c => c.id === current)) onPick(''); }))}</div></div>}
        {((!mixedOn && fams.length > 1) || (mixedOn && extra && (!extraFor || effStage === extraFor))) && <div>{lbl(mixedOn ? 'allYouth' : 'pickFamily')}<div className="att-chips">
            {!mixedOn && fams.map(c => <button key={c.id} type="button" className={current === c.id ? 'att-chip on' : 'att-chip'} onClick={() => onPick(c.id)}><span className="att-dot" style={{ background: c.color }} />{lang === 'ar' ? `أسرة ${c.name[lang]}` : `${c.name[lang]} family`}</button>)}
            {mixedOn && extra && (!extraFor || effStage === extraFor) ? extra : null}
        </div></div>}
    </div>;
}

// Date field that always shows day/month/year; the native picker stays underneath for selection.
function DateInput({ value, min, max, onChange }: { value: string; min?: string; max?: string; onChange: (e: React.ChangeEvent<HTMLInputElement>) => void }) {
    return <div className="att-dateinp">
        <span dir="ltr" className="att-dateinp-v">{value ? fmtDmy(value) : 'dd/mm/yyyy'}</span>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15" rx="2.5" /><path d="M8 3v4M16 3v4M3.5 10h17" /></svg>
        <input type="date" value={value} min={min} max={max} onChange={onChange} onClick={e => { try { (e.currentTarget as any).showPicker?.(); } catch { /* picker already open */ } }} />
    </div>;
}

// r75: single-day picker for viewing a past day. Opens the day calendar, which only draws days that have data.
function DayInput({ value, dates, onPick, lang }: { value: string; dates: string[]; onPick: (d: string) => void; lang: Lang }) {
    const [open, setOpen] = useState(false);
    return <div style={{ minWidth: 0 }}>
        <button type="button" className="att-dateinp" data-testid="day-input" onClick={() => setOpen(o => !o)} style={{ width: '100%', fontFamily: 'inherit', color: 'inherit', cursor: 'pointer', textAlign: 'start' }}>
            <span dir="ltr" className="att-dateinp-v">{value ? fmtDmy(value) : 'dd/mm/yyyy'}</span>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15" rx="2.5" /><path d="M8 3v4M16 3v4M3.5 10h17" /></svg>
        </button>
        {open && <div className="att-card" style={{ marginTop: 6 }}>{dates.length ? <DayCalendar dates={value && !dates.includes(value) ? [...dates, value].sort() : dates} selected={value} lang={lang} onPick={d => { setOpen(false); onPick(d); }} /> : <div className="att-sub">{t('calNoDays', lang)}</div>}</div>}
    </div>;
}

// ---- Install prompt (Android native prompt, iPhone guided card). Never nags: "not now" is remembered. ----
let deferredInstall: any = null;
if (typeof window !== 'undefined') {
    window.addEventListener('beforeinstallprompt', (e: any) => { e.preventDefault(); deferredInstall = e; window.dispatchEvent(new Event('att-install-ready')); });
    window.addEventListener('appinstalled', () => { deferredInstall = null; try { localStorage.setItem('att.install.done', '1'); } catch { /* ignore */ } window.dispatchEvent(new Event('att-install-ready')); });
}
const INSTALL_SNOOZE_MS = 14 * 24 * 3600 * 1000;   // explicit "Not now"
const INSTALL_REMIND_MS = 6 * 3600 * 1000;          // swipe / close / auto-hide: comes back after 6 hours of use
const APP_VER = 'r29';
function installEnv() {
    let standalone = false, done = false;
    try {
        standalone = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || (navigator as any).standalone === true;
        done = localStorage.getItem('att.install.done') === '1';
    } catch { /* ignore */ }
    const ua = navigator.userAgent || '';
    const ios = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && (navigator as any).maxTouchPoints > 1);
    return { standalone, done, ios };
}
function InstallCard({ lang, panel }: { lang: Lang; panel?: boolean }) {
    const [, force] = useState(0);
    const [hidden, setHidden] = useState(false);
    const [ready, setReady] = useState(!!panel);
    const [steps, setSteps] = useState(!!panel);
    const [out, setOut] = useState(false);
    const [dy, setDy] = useState(0);
    const y0 = React.useRef<number | null>(null);
    useEffect(() => {
        const on = () => force(n => n + 1);
        window.addEventListener('att-install-ready', on);
        let tm = 0; let chk = 0;
        if (panel) setReady(true);
        else {
            const eligible = () => {
                try {
                    const e = installEnv();
                    if (e.standalone) return false;
                    if (Date.now() < Number(localStorage.getItem('att.install.snooze') || 0)) return false;
                    if (Date.now() < Number(localStorage.getItem('att.install.next') || 0)) return false;
                    return true;
                } catch { return false; }
            };
            const tryShow = () => { if (document.visibilityState === 'visible' && eligible() && !document.querySelector('[data-testid=install-card]')) { setHidden(false); setOut(false); setDy(0); setSteps(false); setReady(true); } };
            tm = window.setTimeout(tryShow, 2500);
            chk = window.setInterval(tryShow, 10 * 60 * 1000);
        }
        return () => { window.removeEventListener('att-install-ready', on); window.clearTimeout(tm); window.clearInterval(chk); };
    }, []);
    // auto-hide after 10s (paused while the steps are open)
    useEffect(() => {
        if (panel || !ready || hidden || steps) return;
        const tm = window.setTimeout(() => dismiss(false), 10000);
        return () => window.clearTimeout(tm);
    }, [ready, hidden, steps]);
    const env = installEnv();
    const { standalone, done, ios } = env;
    const dismiss = (explicit: boolean) => {
        if (panel) { setHidden(true); return; }
        try {
            if (explicit) localStorage.setItem('att.install.snooze', String(Date.now() + INSTALL_SNOOZE_MS));
            else localStorage.setItem('att.install.next', String(Date.now() + INSTALL_REMIND_MS));
        } catch { /* ignore */ }
        setOut(true); window.setTimeout(() => { setHidden(true); setReady(false); setOut(false); setDy(0); }, 350);
    };
    if (!ready || hidden) return null;
    if (standalone) return null;
    let snoozed = false;
    try { snoozed = !panel && Date.now() < Number(localStorage.getItem('att.install.snooze') || 0); } catch { /* ignore */ }
    if (snoozed) return null;
    // Already installed (told us so, or the app reports itself): point to the icon instead of re-installing.
    const installedHint = done && (ios || !deferredInstall);
    if (!ios && !deferredInstall && !installedHint) return null;
    const install = async () => {
        const d = deferredInstall; if (!d) return;
        try { d.prompt(); const r = await d.userChoice; deferredInstall = null; if (r && r.outcome === 'accepted') { try { localStorage.setItem('att.install.done', '1'); } catch { /* ignore */ } dismiss(false); } else dismiss(false); } catch { dismiss(false); }
    };
    const finish = () => { try { localStorage.setItem('att.install.done', '1'); } catch { /* ignore */ } dismiss(false); };
    const shareIc = <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 15V3M8 7l4-4 4 4" /><path d="M5 11v8a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-8" /></svg>;
    const ghost = { flex: 1, color: '#fff', background: 'transparent', border: '1.5px solid rgba(255,255,255,.4)' } as const;
    const showSteps = ios && steps;
    const style: React.CSSProperties = panel
        ? { margin: '10px 0' }
        : { position: 'fixed', top: 10, insetInline: 12, zIndex: 80, maxWidth: 460, margin: '0 auto', touchAction: 'pan-x',
            transform: out ? 'translateY(-130%)' : `translateY(${dy}px)`, opacity: out ? 0 : 1,
            transition: y0.current === null ? 'transform .35s cubic-bezier(.2,.9,.3,1), opacity .35s' : 'none',
            animation: 'att-slide-down .5s cubic-bezier(.2,.9,.3,1)' };
    return <div data-testid={panel ? 'install-panel' : 'install-card'} role="dialog" aria-label={t('instTitle', lang)}
        onTouchStart={panel ? undefined : e => { y0.current = e.touches[0].clientY; }}
        onTouchMove={panel ? undefined : e => { if (y0.current !== null) setDy(Math.min(0, e.touches[0].clientY - y0.current)); }}
        onTouchEnd={panel ? undefined : () => { const d = dy; y0.current = null; if (d < -40) dismiss(false); else setDy(0); }}
        style={{ ...style, background: 'var(--navy)', color: '#fff', borderRadius: 22, padding: '14px 16px 14px', boxShadow: '0 18px 50px rgba(0,0,0,.4)', border: '1px solid rgba(255,255,255,.12)' }}>
        <style>{'@keyframes att-slide-down{from{transform:translateY(-130%);opacity:0}to{transform:none;opacity:1}}'}</style>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <img src={CHURCH_IMG} alt="" style={{ width: 46, height: 46, borderRadius: 13, objectFit: 'cover', border: '2px solid var(--orange)', flexShrink: 0 }} />
            <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 800, fontSize: 16 }}>{installedHint ? t('instOpen', lang) : t('instTitle', lang)}</div>
                {!installedHint && <div style={{ fontSize: 12.5, opacity: .8, lineHeight: 1.5 }}>{t('instSub', lang)}</div>}
            </div>
            {!panel && <button type="button" aria-label={t('instClose', lang)} data-testid="install-x" onClick={() => dismiss(false)} style={{ background: 'rgba(255,255,255,.12)', border: 'none', color: '#fff', width: 28, height: 28, borderRadius: 14, fontSize: 16, lineHeight: '28px', cursor: 'pointer', flexShrink: 0 }}>×</button>}
        </div>
        {showSteps && <div style={{ marginTop: 12, background: 'rgba(255,255,255,.08)', borderRadius: 14, padding: '10px 12px', fontSize: 13.5, lineHeight: 1.9 }}>
            <div style={{ opacity: .85 }}>{t('instIosHow', lang)}</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><b style={{ color: 'var(--orange)' }}>1</b><span style={{ color: 'var(--orange)', display: 'inline-flex' }}>{shareIc}</span>{t('instIos1', lang)}</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><b style={{ color: 'var(--orange)' }}>2</b>{t('instIos2', lang)}</div>
        </div>}
        <div style={{ display: 'flex', gap: 10, marginTop: 12 }}>
            {installedHint ? <button type="button" className="att-btn att-btn-orange" style={{ flex: 1 }} onClick={() => dismiss(false)}>{t('instDone', lang)}</button>
                : ios ? (showSteps
                    ? <button type="button" className="att-btn att-btn-orange" style={{ flex: 1 }} onClick={finish}>{t('instDone', lang)}</button>
                    : <button type="button" className="att-btn att-btn-orange" style={{ flex: 1 }} onClick={() => setSteps(true)}>{t('instHow', lang)}</button>)
                : <button type="button" className="att-btn att-btn-orange" style={{ flex: 1 }} onClick={install}>{t('instYes', lang)}</button>}
            {!installedHint && <button type="button" className="att-btn att-btn-ghost" style={ghost} onClick={() => dismiss(true)}>{t('instLater', lang)}</button>}
        </div>
    </div>;
}

function Sheet({ onClose, children }: { onClose: () => void; children: React.ReactNode }) {
    const ref = React.useRef<HTMLDialogElement>(null);
    React.useEffect(() => { try { ref.current?.showModal?.(); } catch { /* already open */ } }, []);
    return <dialog ref={ref} className="att-dialog" onClose={e => { if (e.target === e.currentTarget) onClose(); }} onClick={e => { if (e.target === ref.current) onClose(); }}>
        <div className="att-sheet" onClick={e => e.stopPropagation()}>{children}<NetBar /></div>
    </dialog>;
}

// ===== v50: follow-up log (visits + calls), addresses, month calendar =====
interface FuRow { id: string; kid: string; kind: 'visit' | 'call'; status: 'done' | 'planned'; date: string; time: string; result: string; note: string; by: string; byName: string }
interface AddrRow { kid: string; text: string; lat: number | ''; lng: number | ''; status: string; note: string; at: string }
const isoAdd = (iso: string, n: number) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const mapLinkIn = (t: string): string => { const m = String(t || '').match(/https?:\/\/(?:maps\.app\.goo\.gl|goo\.gl\/maps|(?:www\.)?google\.[a-z.]+\/maps|maps\.google\.[a-z.]+)[^\s]*/i); return m ? m[0] : ''; };
const mapsUrlOf = (text: string, lat: number | '' | string, lng: number | '' | string): string => (lat !== '' && lng !== '') ? `https://www.google.com/maps/search/?api=1&query=${lat},${lng}` : mapLinkIn(text) || (String(text || '').trim() ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(String(text).trim())}` : '');
const mapsUrl = (a?: AddrRow | null): string => !a ? '' : mapsUrlOf(a.text, a.lat, a.lng);
const parsePoint = (s0: string): { lat: number; lng: number } | null => {
    let s = String(s0 || '').trim(); try { s = decodeURIComponent(s); } catch { /* keep raw */ }
    const n = '(-?\\d{1,3}(?:\\.\\d+)?)';
    const m = s.match(new RegExp('@' + n + ',' + n)) || s.match(new RegExp('[?&](?:q|query|ll|destination)=' + n + ',\\s*' + n)) || s.match(new RegExp('!3d' + n + '!4d' + n)) || s.match(new RegExp('^\\s*' + n + '\\s*[,\\s]\\s*' + n + '\\s*$'));
    if (!m) return null; const lat = +m[1], lng = +m[2];
    return Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? { lat, lng } : null;
};
const fuWhen = (r: { date: string; time: string }, lang: Lang) => num(fmtDmy(r.date), lang) + (r.time ? ' ' + num(r.time, lang) : '');

function MonthCal({ ym, marks, sel, onPick, onNav, lang }: { ym: string; marks: Record<string, number>; sel: string; onPick: (iso: string) => void; onNav: (d: number) => void; lang: Lang }) {
    const [y, m] = ym.split('-').map(Number);
    const first = new Date(y, m - 1, 1); const dim = new Date(y, m, 0).getDate();
    const lead = (first.getDay() + 1) % 7; // week starts on Saturday
    const names = lang === 'ar' ? ['س', 'ح', 'ن', 'ث', 'ر', 'خ', 'ج'] : ['Sa', 'Su', 'Mo', 'Tu', 'We', 'Th', 'Fr'];
    const title = new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG' : 'en-US', { month: 'long', year: 'numeric' }).format(first);
    const cells: (number | null)[] = [...Array(lead).fill(null), ...Array.from({ length: dim }, (_, i) => i + 1)];
    const today = cairoTodayIso();
    return <div className="att-cal" data-testid="month-cal">
        <div className="att-cal-h">
            <button type="button" className="att-mini att-mini-ghost" aria-label="prev" onClick={() => onNav(-1)}>‹</button>
            <b>{title}</b>
            <button type="button" className="att-mini att-mini-ghost" aria-label="next" onClick={() => onNav(1)}>›</button>
        </div>
        <div className="att-cal-g">
            {names.map(n => <span key={n} className="att-cal-n">{n}</span>)}
            {cells.map((d, i) => { if (d === null) return <span key={'e' + i} />; const iso = `${ym}-${String(d).padStart(2, '0')}`; const c = marks[iso] || 0;
                return <button type="button" key={iso} className={'att-cal-d' + (c ? ' has' : '') + (iso === sel ? ' sel' : '') + (iso === today ? ' today' : '')} onClick={() => onPick(iso)}>{num(d, lang)}{c > 0 && <i>{num(c, lang)}</i>}</button>; })}
        </div>
    </div>;
}

function AddrEditor({ kid, lang, addr, canEdit, onAddr }: { kid: Kid; lang: Lang; addr: AddrRow | null; canEdit: boolean; onAddr: (kid: string, text: string, lat: number | '', lng: number | '') => Promise<boolean> }) {
    const ar = lang === 'ar'; const [busy, setBusy] = useState(false);
    const [aText, setAText] = useState(addr ? addr.text : ''); const [aLat, setALat] = useState(addr && addr.lat !== '' ? String(addr.lat) : ''); const [aLng, setALng] = useState(addr && addr.lng !== '' ? String(addr.lng) : '');
    const [aPaste, setAPaste] = useState(''); const [aMsg, setAMsg] = useState(''); const [aQ, setAQ] = useState(''); const [aSug, setASug] = useState<{ label: string; lat: number; lng: number }[]>([]);
    useEffect(() => { const q = aQ.trim(); if (q.length < 3) { setASug([]); return; } let dead = false; const tm = setTimeout(() => { fetch('https://photon.komoot.io/api/?limit=5&lat=30.37&lon=30.53&lang=default&q=' + encodeURIComponent(q)).then(r => r.json()).then(d => { if (dead) return; setASug(((d && d.features) || []).map((f: any) => { const pr = f.properties || {}; const c = f.geometry && f.geometry.coordinates || []; return { label: [pr.name, pr.street, pr.district, pr.city].filter(Boolean).join('، '), lat: +c[1], lng: +c[0] }; }).filter((x: any) => x.label && isFinite(x.lat) && isFinite(x.lng))); }).catch(() => { if (!dead) setASug([]); }); }, 600); return () => { dead = true; clearTimeout(tm); }; }, [aQ]);
    useEffect(() => { setAText(addr ? addr.text : ''); setALat(addr && addr.lat !== '' ? String(addr.lat) : ''); setALng(addr && addr.lng !== '' ? String(addr.lng) : ''); }, [kid.id, addr && addr.text, addr && addr.lat, addr && addr.lng]);
    const saveAddr = async () => {
        if (busy) return; setBusy(true); setAMsg('');
        let lat: number | '' = '', lng: number | '' = '';
        if (aLat.trim() !== '' || aLng.trim() !== '') { const la = Number(aLat), ln = Number(aLng); if (!isFinite(la) || !isFinite(ln) || Math.abs(la) > 90 || Math.abs(ln) > 180) { setAMsg(ar ? 'الإحداثيات غلط' : 'Bad coordinates'); setBusy(false); return; } lat = la; lng = ln; }
        const ok = await onAddr(kid.id, aText.trim(), lat, lng); setBusy(false); setAMsg(ok ? (ar ? 'اتحفظ' : 'Saved') : (ar ? 'ماتحفظش' : 'Not saved'));
    };
    const usePaste = () => { const raw = aPaste.trim(); const p = parsePoint(raw); if (p) { setALat(String(p.lat)); setALng(String(p.lng)); setAPaste(''); setAMsg(ar ? 'اتحددت النقطة، اضغط حفظ العنوان' : 'Point set, press Save address'); return; }
        const lk = mapLinkIn(raw); if (lk) { setAText(t0 => (t0.replace(/\s*https?:\/\/\S*(maps|goo\.gl)\S*/gi, '').trim() + ' ' + lk).trim()); setAPaste(''); setAMsg(ar ? 'اتحفظ الرابط مع العنوان، اضغط حفظ العنوان وبعدين افتح الخريطة تتأكد' : 'Link added to the address, press Save address, then open the map to check'); return; }
        setAMsg(ar ? 'ده مش رابط جوجل ماب ولا إحداثيات. الصق الرابط بعد ما تضغط مشاركة في جوجل ماب' : 'Not a Google Maps link or coordinates. Paste the link after tapping Share in Google Maps'); };
    const here = () => { if (!navigator.geolocation) { setAMsg(ar ? 'الموقع مش متاح' : 'Location not available'); return; } navigator.geolocation.getCurrentPosition(p => { setALat(p.coords.latitude.toFixed(6)); setALng(p.coords.longitude.toFixed(6)); setAMsg(ar ? 'اتحددت النقطة، اضغط حفظ العنوان' : 'Point set, press Save address'); }, () => setAMsg(ar ? 'ماقدرتش أحدد موقعك' : 'Could not get your location'), { enableHighAccuracy: true, timeout: 15000 }); };
    const url = mapsUrlOf(aText, aLat, aLng); const searchUrl = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(aQ.trim());
    return <>
        <div className="att-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }} data-testid="addr-card">
            <div className="att-section-t">{ar ? 'العنوان' : 'Address'}</div>
            {addr && addr.status === 'hidden' && <div className="att-sub" data-testid="addr-hidden">{ar ? 'الأسرة اختارت عدم المشاركة' : 'The family chose not to share'}</div>}
            {addr && addr.status === 'wrong' && <div className="att-sub" style={{ color: 'var(--red)' }}>{ar ? 'ولي الأمر بلّغ إن العنوان غلط' : 'Parent says the address is wrong'}{addr.note ? ': ' + addr.note : ''}</div>}
            {addr && addr.status === 'ok' && <div className="att-sub" style={{ color: 'var(--green)' }}>{ar ? 'ولي الأمر أكد إن العنوان صح' : 'Parent confirmed the address'}</div>}
            {canEdit && !(addr && addr.status === 'hidden') && <>
                <textarea className="att-textarea" rows={2} maxLength={300} placeholder={ar ? 'العنوان بالتفصيل (اختياري)' : 'Detailed address (optional)'} value={aText} onChange={e => setAText(e.target.value)} />
                <div className="att-sub" style={{ fontSize: 12 }}>{ar ? 'اختار طريقة: (1) موقعك دلوقتي، أو (2) اكتب العنوان في خانة البحث واضغط ابحث، اختار المكان في جوجل ماب، دوس مشاركة ثم نسخ الرابط، ارجع هنا والصقه في الخانة اللي تحت واضغط خد، وبعدين حفظ العنوان.' : 'Pick one: (1) your location now, or (2) type the address in the search box and press Search, pick the place in Google Maps, tap Share then Copy link, come back, paste it in the box below, press Use, then Save address.'}</div>
                <div className="att-sub">{ar ? 'موقع على الخريطة (اختياري)' : 'Map location (optional)'}: {aLat && aLng ? <b dir="ltr">{aLat}, {aLng}</b> : (ar ? 'غير محدد' : 'not set')}</div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <button type="button" className="att-mini att-mini-ghost" onClick={here}>{ar ? '1) استخدم موقعي الحالي' : '1) Use my current location'}</button>
                    
                    {(aLat || aLng) && <button type="button" className="att-mini att-mini-ghost" onClick={() => { setALat(''); setALng(''); }}>{ar ? 'مسح النقطة' : 'Clear point'}</button>}
                </div>
                <div className="att-sub" style={{ fontWeight: 700 }}>{ar ? '2) دوّر على مكان في خرائط جوجل' : '2) Search a place in Google Maps'}</div>
                <div style={{ display: 'flex', gap: 8 }}><input className="att-textarea" style={{ flex: 1, minWidth: 0, width: 'auto' }} placeholder={ar ? 'اكتب عنوان الطفل أو اسم المكان' : "Type the child's address or place"} value={aQ} onChange={e => setAQ(e.target.value)} />{aQ.trim() ? <a className="att-mini att-mini-ghost" style={{ textDecoration: 'none', color: 'inherit', display: 'inline-flex', alignItems: 'center' }} href={searchUrl} target="_blank" rel="noopener noreferrer" data-testid="addr-search">{ar ? 'ابحث' : 'Search'}</a> : <button type="button" className="att-mini att-mini-ghost" data-testid="addr-search" onClick={() => setAMsg(ar ? 'اكتب العنوان اللي عايز تدوّر عليه الأول' : 'Type the address to search first')}>{ar ? 'ابحث' : 'Search'}</button>}</div>
                {aSug.length > 0 && <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }} data-testid="addr-sugs">
                    <div className="att-sub" style={{ fontSize: 12 }}>{ar ? 'اقتراحات (اختياري)، دوس على المكان الصح:' : 'Suggestions (optional), tap the right place:'}</div>
                    {aSug.map((x, i) => <button type="button" key={i} className="att-mini att-mini-ghost" style={{ textAlign: ar ? 'right' : 'left', whiteSpace: 'normal', height: 'auto', padding: '8px 10px' }} onClick={() => { setALat(x.lat.toFixed(6)); setALng(x.lng.toFixed(6)); setAText(t0 => t0.trim() ? t0 : x.label); setASug([]); setAQ(''); setAMsg(ar ? 'اتحددت النقطة من الاقتراح، راجعها بزرار افتح الخريطة وبعدين حفظ العنوان' : 'Point set from the suggestion. Check it with the map button, then Save address'); }}>{x.label}</button>)}
                </div>}
                <div style={{ display: 'flex', gap: 8 }}><input className="att-textarea" dir="ltr" style={{ flex: 1, minWidth: 0, width: "auto" }} placeholder={ar ? 'الصق رابط جوجل ماب أو lat,lng' : 'Paste a Google Maps link or lat,lng'} value={aPaste} onChange={e => setAPaste(e.target.value)} /><button type="button" className="att-mini" onClick={usePaste}>{ar ? 'خد' : 'Use'}</button></div>
                <button type="button" className="att-btn att-btn-orange" disabled={busy} onClick={saveAddr}>{ar ? 'حفظ العنوان' : 'Save address'}</button>
            </>}
            {aMsg && <div className="att-sub">{aMsg}</div>}
            {!(addr && addr.status === 'hidden') && (url ? <a className="att-btn att-btn-ghost" style={{ textAlign: 'center', textDecoration: 'none' }} href={url} target="_blank" rel="noopener noreferrer" data-testid="addr-map"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ verticalAlign: '-3px', marginInline: '0 6px' }}><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></svg>{ar ? 'افتح في خرائط جوجل' : 'Open in Google Maps'}</a> : canEdit && <div className="att-sub" style={{ textAlign: 'center' }}>{ar ? 'اكتب عنوان أو حدد نقطة وزرار "افتح في خرائط جوجل" هيظهر هنا' : 'Type an address or set a point and the "Open in Google Maps" button shows here'}</div>)}
            {!canEdit && addr && addr.text && <div style={{ overflowWrap: 'anywhere' }}>{addr.text}</div>}
        </div>
    </>;
}

function FollowLogSheet({ kid, lang, rows, addr, canEdit, initKind, initTab, onClose, onAdd, onEdit, onDel, onAddr }: {
    kid: Kid; initKind?: 'visit' | 'call'; initTab?: 'log' | 'hist' | 'addr'; lang: Lang; rows: FuRow[]; addr: AddrRow | null; canEdit: boolean; onClose: () => void;
    onAdd: (p: { kid: string; kind: string; status: string; date: string; time: string; result: string; note: string }) => Promise<boolean>;
    onEdit: (id: string, patch: Record<string, string>) => Promise<boolean>; onDel: (id: string) => Promise<boolean>;
    onAddr: (kid: string, text: string, lat: number | '', lng: number | '') => Promise<boolean>;
}) {
    const ar = lang === 'ar'; const today = cairoTodayIso();
    const [tab, setTab] = useState<'log' | 'hist' | 'addr'>(initTab || (canEdit ? 'log' : 'hist'));
    const [kind, setKind] = useState<'visit' | 'call'>(initKind || 'visit'); const [status, setStatus] = useState<'done' | 'planned'>('done');
    const [date, setDate] = useState(today); const [time, setTime] = useState(''); const [result, setResult] = useState('answered'); const [note, setNote] = useState('');
    const [busy, setBusy] = useState(false); const [err, setErr] = useState('');
    const [per, setPer] = useState<'m' | '6m' | 'y' | 'c'>('m'); const [from, setFrom] = useState(isoAdd(today, -30)); const [to, setTo] = useState(today);
    const mine = rows.filter(r => r.kid === kid.id).sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));
    const lastOf = (k: string) => mine.find(r => r.kind === k && r.status === 'done');
    const rg = per === 'm' ? [isoAdd(today, -30), today] : per === '6m' ? [isoAdd(today, -182), today] : per === 'y' ? [isoAdd(today, -365), today] : [from, to];
    const inRg = (r: FuRow) => r.status === 'done' && r.date >= rg[0] && r.date <= rg[1];
    const nV = mine.filter(r => r.kind === 'visit' && inRg(r)).length; const nC = mine.filter(r => r.kind === 'call' && inRg(r)).length;
    const nCa = mine.filter(r => r.kind === 'call' && inRg(r) && r.result === 'answered').length;
    const save = async () => {
        if (busy) return; if (!date) { setErr(ar ? 'اختار التاريخ' : 'Pick a date'); return; }
        setBusy(true); setErr('');
        const ok = await onAdd({ kid: kid.id, kind, status, date, time, result: kind === 'call' && status === 'done' ? result : '', note: note.trim() });
        setBusy(false); if (ok) { setNote(''); setTime(''); } else setErr(ar ? 'ماتسجلش، جرب تاني' : 'Could not save, try again');
    };
    const url = mapsUrl(addr);
    const lbl = (r: FuRow) => (r.kind === 'visit' ? (ar ? 'زيارة' : 'Visit') : (ar ? 'اتصال' : 'Call')) + (r.status === 'planned' ? (ar ? ' (مخططة)' : ' (planned)') : r.kind === 'call' ? (r.result === 'noanswer' ? (ar ? ' · ماردش' : ' · no answer') : (ar ? ' · رد' : ' · answered')) : '');
    return <Sheet onClose={onClose}>
        <div className="att-title" style={{ fontSize: 18, overflowWrap: 'anywhere' }}>{ar ? 'الافتقاد: ' : 'Follow-up: '}{kid.name[lang]}</div>
        <div className="att-sub" style={{ display: 'flex', gap: 14, flexWrap: 'wrap' }}>
            <span>{ar ? 'آخر زيارة' : 'Last visit'}: <b>{lastOf('visit') ? fuWhen(lastOf('visit')!, lang) : (ar ? 'لسه' : 'none')}</b></span>
            <span>{ar ? 'آخر اتصال' : 'Last call'}: <b>{lastOf('call') ? fuWhen(lastOf('call')!, lang) : (ar ? 'لسه' : 'none')}</b></span>
        </div>
        <div className="att-chips" style={{ gap: 8 }}>
            {canEdit && <button type="button" className={tab === 'log' ? 'att-chip on' : 'att-chip'} onClick={() => setTab('log')}>{ar ? 'سجّل زيارة أو اتصال' : 'Log a visit or call'}</button>}
            <button type="button" className={tab === 'hist' ? 'att-chip on' : 'att-chip'} onClick={() => setTab('hist')}>{ar ? 'السجل والعدد' : 'History'}</button>
            <button type="button" className={tab === 'addr' ? 'att-chip on' : 'att-chip'} onClick={() => setTab('addr')}>{ar ? 'العنوان' : 'Address'}</button>
        </div>
        {tab === 'log' && canEdit && <div className="att-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }} data-testid="fu-form">
            <div className="att-chips">
                <button type="button" className={kind === 'visit' ? 'att-chip on' : 'att-chip'} onClick={() => setKind('visit')}>{ar ? 'زيارة' : 'Visit'}</button>
                <button type="button" className={kind === 'call' ? 'att-chip on' : 'att-chip'} onClick={() => setKind('call')}>{ar ? 'اتصال' : 'Call'}</button>
            </div>
            <div className="att-chips">
                <button type="button" className={status === 'done' ? 'att-chip on' : 'att-chip'} onClick={() => setStatus('done')}>{ar ? 'تمت' : 'Done'}</button>
                <button type="button" className={status === 'planned' ? 'att-chip on' : 'att-chip'} onClick={() => setStatus('planned')}>{ar ? 'مخططة (فكرني)' : 'Planned (remind me)'}</button>
            </div>
            {kind === 'call' && status === 'done' && <div className="att-chips">
                <button type="button" className={result === 'answered' ? 'att-chip on' : 'att-chip'} onClick={() => setResult('answered')}>{ar ? 'رد' : 'Answered'}</button>
                <button type="button" className={result === 'noanswer' ? 'att-chip on' : 'att-chip'} onClick={() => setResult('noanswer')}>{ar ? 'ماردش' : 'No answer'}</button>
            </div>}
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                <div style={{ flex: '1 1 150px', minWidth: 0 }}><DateInput value={date} onChange={e => setDate(e.target.value)} /></div>
                <input type="time" className="att-textarea" style={{ flex: "1 1 110px", minWidth: 0, width: "auto" }} value={time} onChange={e => setTime(e.target.value)} aria-label={ar ? 'الوقت' : 'Time'} />
            </div>
            <textarea className="att-textarea" rows={2} maxLength={500} placeholder={ar ? 'ملاحظة (اختياري)' : 'Note (optional)'} value={note} onChange={e => setNote(e.target.value)} />
            {err && <div className="att-sub" style={{ color: 'var(--red)' }}>{err}</div>}
            <button type="button" className="att-btn att-btn-orange" disabled={busy} onClick={save}>{ar ? 'حفظ' : 'Save'}</button>
        </div>}
        {tab === 'hist' && <div className="att-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div className="att-section-t">{ar ? 'العدد في فترة' : 'Count in a period'}</div>
            <div className="att-chips">{([['m', ar ? 'شهر' : 'Month'], ['6m', ar ? '٦ شهور' : '6 months'], ['y', ar ? 'سنة' : 'Year'], ['c', ar ? 'فترة محددة' : 'Custom']] as ['m' | '6m' | 'y' | 'c', string][]).map(([k, l]) => <button key={k} type="button" className={per === k ? 'att-chip on' : 'att-chip'} onClick={() => setPer(k)}>{l}</button>)}</div>
            {per === 'c' && <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}><div style={{ flex: '1 1 140px', minWidth: 0 }}><DateInput value={from} max={to} onChange={e => setFrom(e.target.value)} /></div><div style={{ flex: '1 1 140px', minWidth: 0 }}><DateInput value={to} min={from} onChange={e => setTo(e.target.value)} /></div></div>}
            <div className="att-stats3"><div className="att-stat"><div className="att-stat-v" style={{ color: 'var(--green)' }}>{num(nV, lang)}</div><div className="att-stat-l">{ar ? 'زيارات' : 'Visits'}</div></div><div className="att-stat"><div className="att-stat-v" style={{ color: 'var(--title)' }}>{num(nC, lang)}</div><div className="att-stat-l">{ar ? 'اتصالات' : 'Calls'}</div></div><div className="att-stat"><div className="att-stat-v" style={{ color: 'var(--orange)' }}>{num(nCa, lang)}</div><div className="att-stat-l">{ar ? 'رد عليها' : 'Answered'}</div></div></div>
        </div>}
        {tab === 'hist' && <div className="att-card" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div className="att-section-t">{ar ? 'السجل' : 'History'}</div>
            {mine.length === 0 && <div className="att-sub">{ar ? 'مفيش زيارات أو اتصالات متسجلة' : 'No visits or calls recorded'}</div>}
            {mine.map(r => <div key={r.id} className="att-rowline" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 4 }}>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}><b style={{ fontSize: 13 }}>{lbl(r)}</b><span className="att-sub">{fuWhen(r, lang)}</span>{r.byName && <span className="att-sub">· {r.byName}</span>}</div>
                {r.note && <div className="att-sub" style={{ overflowWrap: 'anywhere' }}>{r.note}</div>}
                {canEdit && <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {r.status === 'planned' && <button type="button" className="att-mini att-mini-green" onClick={() => onEdit(r.id, { status: 'done', ...(r.kind === 'call' ? { result: 'answered' } : {}) })}>{ar ? 'تمت' : 'Mark done'}</button>}
                    {r.kind === 'call' && r.status === 'done' && <button type="button" className="att-mini att-mini-ghost" onClick={() => onEdit(r.id, { result: r.result === 'noanswer' ? 'answered' : 'noanswer' })}>{r.result === 'noanswer' ? (ar ? 'غيّر لـ رد' : 'Set answered') : (ar ? 'غيّر لـ ماردش' : 'Set no answer')}</button>}
                    <button type="button" className="att-mini att-mini-ghost" onClick={() => { if (window.confirm(ar ? 'تمسح السطر ده؟' : 'Delete this entry?')) onDel(r.id); }}>{ar ? 'مسح' : 'Delete'}</button>
                </div>}
            </div>)}
        </div>}
        {tab === 'addr' && <AddrEditor kid={kid} lang={lang} addr={addr} canEdit={canEdit} onAddr={onAddr} />}
        <button type="button" className="att-btn att-btn-ghost" onClick={onClose}>{ar ? 'إغلاق' : 'Close'}</button>
    </Sheet>;
}

function ParentAddress({ lang, addr, onSet }: { lang: Lang; addr: AddrRow | null; onSet: (status: string, note: string) => Promise<boolean> }) {
    const ar = lang === 'ar';
    const [wrong, setWrong] = useState(false); const [note, setNote] = useState(''); const [busy, setBusy] = useState(false); const [msg, setMsg] = useState('');
    const go = async (st: string, n: string) => { if (busy) return; setBusy(true); setMsg(''); const ok = await onSet(st, n); setBusy(false); if (ok) { setWrong(false); setNote(''); setMsg(ar ? 'تمام، اتسجل' : 'Recorded'); } else setMsg(ar ? 'ماتسجلش، جرب تاني' : 'Could not save, try again'); };
    const url = mapsUrl(addr); const has = !!(addr && (addr.text || addr.lat !== '')); const st = addr ? addr.status : '';
    if (!has && st !== 'hidden') return null;
    return <div className="att-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }} data-testid="parent-addr">
        <div className="att-section-t">{ar ? 'عنوان الطفل' : "Child's address"}</div>
        {st === 'hidden' ? <div className="att-sub">{ar ? 'اخترت عدم مشاركة العنوان' : 'You chose not to share the address'}</div> : <>
            {addr && addr.text && <div style={{ overflowWrap: 'anywhere' }}>{addr.text}</div>}
            {url && <a className="att-btn att-btn-ghost" style={{ textAlign: 'center', textDecoration: 'none' }} href={url} target="_blank" rel="noopener noreferrer">{ar ? 'افتح في خرائط جوجل' : 'Open in Google Maps'}</a>}
        </>}
        {st === 'ok' && <div className="att-sub" style={{ color: 'var(--green)' }}>{ar ? 'أكدت إن العنوان صح' : 'You confirmed the address'}</div>}
        {st === 'wrong' && <div className="att-sub" style={{ color: 'var(--red)' }}>{ar ? 'بلّغت إن العنوان غلط' : 'You reported the address as wrong'}{addr && addr.note ? ': ' + addr.note : ''}</div>}
        {wrong && <><textarea className="att-textarea" rows={2} maxLength={300} placeholder={ar ? 'اكتب العنوان الصح أو ملاحظة (اختياري)' : 'Write the right address or a note (optional)'} value={note} onChange={e => setNote(e.target.value)} />
            <div style={{ display: 'flex', gap: 8 }}><button type="button" className="att-btn att-btn-orange" disabled={busy} onClick={() => go('wrong', note.trim())}>{ar ? 'إرسال' : 'Send'}</button><button type="button" className="att-btn att-btn-ghost" onClick={() => setWrong(false)}>{ar ? 'إلغاء' : 'Cancel'}</button></div></>}
        {!wrong && <div className="att-chips">
            <button type="button" className={st === 'ok' ? 'att-chip on' : 'att-chip'} disabled={busy} onClick={() => go('ok', '')}>{ar ? 'العنوان صح' : 'Address is right'}</button>
            <button type="button" className={st === 'wrong' ? 'att-chip on' : 'att-chip'} disabled={busy} onClick={() => setWrong(true)}>{ar ? 'العنوان غلط' : 'Address is wrong'}</button>
            <button type="button" className={st === 'hidden' ? 'att-chip on' : 'att-chip'} disabled={busy} onClick={() => go('hidden', '')}>{ar ? 'مش عايز أبينه' : "Don't want to share"}</button>
        </div>}
        {msg && <div className="att-sub">{msg}</div>}
    </div>;
}

function WaComposer({ draft, lang, onClose, inert }: { draft: { phone: string; who: string; text: string }; lang: Lang; onClose: () => void; inert?: boolean }) {
    const [text, setText] = useState(draft.text);
    return <Sheet onClose={onClose}>
        <div className="att-title" style={{ fontSize: 17 }}>{t('waComposeT', lang)}</div>
        <div className="att-sub">{t('waComposeTo', lang)}: <strong style={{ color: 'var(--title)' }}>{draft.who || draft.phone}</strong> <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>{draft.phone}</span></div>
        <div className="att-sub">{t('waComposeHint', lang)}</div>
        <div className="att-field" style={{ margin: 0 }}><textarea className="att-wa-text" rows={5} value={text} onChange={e => setText(e.target.value)} /></div>
        <a className="att-btn att-btn-green" style={{ textDecoration: 'none', ...(text.trim() ? {} : { opacity: .5, pointerEvents: 'none' as const }) }} target="_blank" rel="noreferrer"
            href={inert ? undefined : `https://wa.me/${waNum(draft.phone)}?text=${encodeURIComponent(text)}`} onClick={inert ? e => e.preventDefault() : () => setTimeout(onClose, 300)}>{I.chat}{t('waComposeGo', lang)}</a>
        <button type="button" className="att-btn att-btn-ghost" onClick={onClose}>{t('cancel', lang)}</button>
    </Sheet>;
}

function QrOverlay({ lang, onClose, onScan }: { lang: Lang; onClose: () => void; onScan: () => void }) {
    const cells = useMemo(() => {
        const out: boolean[] = [];
        for (let i = 0; i < 144; i++) {
            const r = Math.floor(i / 12), c = i % 12;
            const f = (r < 5 && c < 5) ? [r, c] : (r < 5 && c > 6) ? [r, c - 7] : (r > 6 && c < 5) ? [r - 7, c] : null;
            if (f) out.push(f[0] === 0 || f[0] === 4 || f[1] === 0 || f[1] === 4 || (f[0] === 2 && f[1] === 2));
            else out.push((r * 31 + c * 17 + r * c) % 5 < 2);
        }
        return out;
    }, []);
    return <Sheet onClose={onClose}>
        <div className="att-title" style={{ fontSize: 18, textAlign: 'center' }}>{t('qrTitle', lang)}</div>
        <div className="att-sub" style={{ textAlign: 'center' }}>{t('qrHint', lang)}</div>
        <div className="att-qr">{cells.map((b, i) => <i key={i} className={b ? '' : 'w'} />)}</div>
        <button type="button" className="att-btn att-btn-orange" onClick={onScan}>{t('qrSim', lang)}</button>
        <button type="button" className="att-btn att-btn-ghost" onClick={onClose}>{t('close', lang)}</button>
    </Sheet>;
}

const EVAL_LEVELS = ['يحتاج تشجيع', 'كويس', 'ممتاز'];
const evalLevelEn = (lv: string) => lv === 'ممتاز' ? 'Excellent' : lv === 'كويس' ? 'Good' : 'Needs encouragement';
const evalLevelColor = (lv: string) => lv === 'ممتاز' ? 'var(--green)' : lv === 'كويس' ? 'var(--navy)' : 'var(--orange)';
interface GuardAcct { email: string; nameAr: string; nameEn: string; phone: string; kids: { id: string; name: string }[] }
function KidOverlay({ kid, lang, addrCard, onClose, dates, alertThreshold, acked, onAck, coinsCtl, evalCtl, sibCtl, onOpenKid }: { kid: Kid; lang: Lang; addrCard?: React.ReactNode; onClose: () => void; dates: string[]; alertThreshold?: number; acked?: boolean; onAck?: () => void; coinsCtl?: { busy: boolean; onSubmit: (delta: number, reason: string) => Promise<boolean>; onClearAll: (reason: string) => Promise<'ok' | 'changed' | 'fail'> }; evalCtl?: { kind: string; level: string; busy: boolean; onSave: (level: string, note: string) => Promise<boolean> }; sibCtl?: { canEdit: boolean; busy: boolean; guardians: GuardAcct[]; currentEmail: string; onMove: (email: string) => void; onAddKid: () => void }; onOpenKid?: (code: string) => void }) {
    const alertAt = alertThreshold || 4;
    const now0 = new Date();
    const todayS = `${now0.getFullYear()}-${String(now0.getMonth() + 1).padStart(2, '0')}-${String(now0.getDate()).padStart(2, '0')}`;
    const dayAgo = (n: number) => { const d = new Date(now0); d.setDate(d.getDate() - n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
    const wStart = dayAgo(6);
    const moStart = dayAgo(29);
    const yStart = dayAgo(364);
    const demoLong = !API_URL && typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('shot') === 'kidlong';
    const [waDraftK, setWaDraftK] = React.useState<{ phone: string; who: string; text: string } | null>(null);
    const [sibQ, setSibQ] = React.useState('');
    const [sibOpen, setSibOpen] = React.useState(false);
    const [rFrom, setRFrom] = React.useState(demoLong ? '' : todayS.slice(0, 7) + '-01');
    const [rTo, setRTo] = React.useState(demoLong ? '' : todayS);
    const [coinAmtStr, setCoinAmtStr] = React.useState('1');
    const coinAmt = Math.max(0, parseInt(coinAmtStr, 10) || 0);
    const [coinReason, setCoinReason] = React.useState('');
    const [coinJustSaved, setCoinJustSaved] = React.useState(false);
    const [coinClearAsk, setCoinClearAsk] = React.useState(false);
    const [coinClearChanged, setCoinClearChanged] = React.useState(false);
    const [evalLevel, setEvalLevel] = React.useState(evalCtl ? evalCtl.level : '');
    const [evalNote, setEvalNote] = React.useState('');
    const [evalJustSaved, setEvalJustSaved] = React.useState(false);
    const [evalAsk, setEvalAsk] = React.useState(false);
    const [coinAsk, setCoinAsk] = React.useState<1 | -1 | null>(null);
    const [coinCancelled, setCoinCancelled] = React.useState(false);
    const rqK = useReq();
    const rqInline = (pre: string) => rqK.msg && rqK.bad.some(x => x.indexOf(pre) === 0) ? <div className="att-banner" role="alert">{I.warn}<div style={{ flex: 1 }}>{rqK.msg}</div></div> : null;
    const submitCoins = async (dir: 1 | -1) => {
        if (!coinsCtl || coinsCtl.busy || coinAmt <= 0) return;
        const ok = await coinsCtl.onSubmit(dir * coinAmt, coinReason.trim());
        if (ok) { setCoinJustSaved(true); setCoinReason(''); setTimeout(() => setCoinJustSaved(false), 2500); }
    };
    const off = dates.length - kid.hist.length;
    const recs = kid.hist.map((h, i) => ({ d: dates[i + off], h })).filter(r => r.d && r.h);
    const inRange = recs.filter(r => (!rFrom || r.d >= rFrom) && (!rTo || r.d <= rTo));
    const rp = inRange.filter(r => r.h === 'p').length;
    const ra = inRange.filter(r => r.h === 'a').length;
    const inert = !API_URL;
    const p = kid.hist.filter(h => h === 'p').length;
    const a = kid.hist.filter(h => h === 'a').length;
    const rate = Math.round((p / kid.hist.length) * 100);
    const c = clsOf(kid.cls);
    const last = kid.hist.slice(-6);
    return <Sheet onClose={onClose}>
        <>
            <div className="att-topbar">
                <button type="button" className="att-iconbtn" onClick={onClose} style={lang === 'ar' ? {} : { transform: 'scaleX(-1)' }}>{I.back}</button>
                <div className="att-title" style={{ fontSize: 18 }}>{t('kidPage', lang)}</div>
                <span style={{ width: 40 }} />
            </div>
            <div className="att-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div className="att-avatar" style={{ width: 54, height: 54, fontSize: 22, background: c.color }}>{kid.name[lang][0]}</div>
                    <div style={{ flex: 1, minWidth: 0, fontWeight: 800, fontSize: 18, color: 'var(--title)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{kid.name[lang]}</div>
                    {<div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3, flexShrink: 0 }}>
                        <span style={{ fontSize: 10, fontWeight: 600, color: 'var(--muted)', whiteSpace: 'nowrap' }}>{t('coinsBalanceLbl', lang)}</span>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4, background: 'var(--chip)', border: '1.5px solid var(--line)', borderRadius: 999, padding: '4px 6px 4px 10px' }}>
                            <strong style={{ color: 'var(--title)', fontSize: 17, fontWeight: 800, lineHeight: 1.1 }}>{num(kid.coins || 0, lang)}</strong>
                            <span style={{ fontSize: 10, fontWeight: 600, color: 'var(--muted)' }}>{t('coinsLbl', lang)}</span>
                            <span className="att-coin-disc" style={{ width: 24, height: 24, borderRadius: '50%', background: 'linear-gradient(135deg,#F6A93B,#E07F10)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', flexShrink: 0 }}>{I.coin}</span>
                        </div>
                    </div>}
                </div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                    <span className="att-chip" style={{ padding: '3px 10px', fontSize: 11, whiteSpace: 'normal' }}><span className="att-dot" style={{ background: c.color }} />{kidWho(kid, lang)}</span>
                    <span style={{ fontSize: 12, color: 'var(--muted)', display: 'flex', alignItems: 'center', gap: 4, whiteSpace: 'nowrap' }}>{I.gift}{kid.birthday[lang]}{ageFrom(kid.bdayIso) !== null ? ` · ${num(ageFrom(kid.bdayIso)!, lang)} ${t('ageUnit', lang)}` : ''}</span>
                </div>
            </div>
            {(!!kid.guardian?.ar || !!kid.guardianEmail || (kid.siblings && kid.siblings.length > 0) || (sibCtl && sibCtl.canEdit)) && <div className="att-card" data-testid="kid-guardian-card" style={{ display: 'flex', flexDirection: 'column', gap: 8, color: 'var(--title)' }}>
                <div style={{ fontWeight: 800, fontSize: 14 }}>{t('guardianCardT', lang)}</div>
                {!!kid.guardian?.ar && <div className="att-rowline"><div style={{ flex: 1 }}>{kid.guardian[lang] || kid.guardian.ar}{kid.guardianNameEn ? <span dir="ltr" style={{ color: 'var(--muted)', fontSize: 12 }}> · {kid.guardianNameEn}</span> : null}</div>{kid.phone ? <span dir="ltr" style={{ fontSize: 13 }}>{kid.phone}</span> : null}</div>}
                {!!kid.motherDob && <div className="att-sub" style={{ margin: 0 }}>{lang === 'ar' ? 'تاريخ ميلاد ولي الأمر' : 'Guardian birth date'}: {kid.motherDob}{ageFrom(kid.motherDob) !== null ? ` · ${t('ageLbl', lang)}: ${num(ageFrom(kid.motherDob)!, lang)}` : ''}</div>}
                {!!kid.guardianEmail && <div className="att-rowline"><div style={{ flex: 1 }}>{t('fgEmailLbl', lang)}</div><span dir="ltr" style={{ fontSize: 13, fontWeight: 700 }}>{kid.guardianEmail}</span></div>}
                <div style={{ fontWeight: 800, fontSize: 14, marginTop: 2 }}>{t('kidSiblings', lang)}</div>
                {(!kid.siblings || kid.siblings.length === 0) && <div className="att-sub" style={{ margin: 0 }}>{t('noSiblings', lang)}</div>}
                {(kid.siblings || []).map(s2 => <div key={s2.code} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <button type="button" data-testid={'sib-open-' + s2.code} className="att-mini att-mini-ghost" style={{ flex: 1, textAlign: 'start' }} onClick={() => onOpenKid && onOpenKid(s2.code)}>{s2.name}</button>
                </div>)}
                {sibCtl && sibCtl.canEdit && <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <button type="button" data-testid="guard-addkid" className="att-mini att-mini-or" disabled={sibCtl.busy} onClick={() => sibCtl.onAddKid()}>{t('addKidSameGuardian', lang)}</button>
                    <button type="button" data-testid="guard-move-open" className="att-mini att-mini-ghost" disabled={sibCtl.busy} onClick={() => setSibOpen(o => !o)}>{t('moveGuardian', lang)}</button>
                </div>}
                {sibCtl && sibCtl.canEdit && sibOpen && (() => {
                    const qq = sibQ.trim().toLowerCase();
                    const qd = sibQ.trim().replace(/\D/g, '');
                    const list = sibCtl.guardians.filter(g => g.email !== sibCtl.currentEmail && (!qq || g.nameAr.indexOf(sibQ.trim()) !== -1 || g.nameEn.toLowerCase().indexOf(qq) !== -1 || g.email.toLowerCase().indexOf(qq) !== -1 || (!!qd && g.phone.replace(/\D/g, '').indexOf(qd) !== -1))).slice(0, 6);
                    return <div data-testid="guard-move-panel" className="att-sibbox" style={{ display: 'flex', flexDirection: 'column', gap: 8, color: 'var(--title)' }}>
                        <div style={{ fontWeight: 800, fontSize: 13.5 }}>{t('moveGuardianPick', lang)}</div>
                        <div className="att-field" style={{ margin: 0 }}><input data-testid="guard-move-search" placeholder={t('guardSearchPh', lang)} value={sibQ} onChange={e => setSibQ(e.target.value)} /></div>
                        {list.length === 0 && <div className="att-sub" style={{ margin: 0 }}>{t('sibNoMatch', lang)}</div>}
                        {list.map(g => <div key={g.email} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <div style={{ flex: 1, minWidth: 0, fontSize: 13.5 }}>{g.nameAr}<div style={{ color: 'var(--muted)', fontSize: 12 }}><span dir="ltr">{g.email}</span> · {t('guardOnAccount', lang)}: {g.kids.map(x => x.name).join('، ')}</div></div>
                            <button type="button" data-testid={'guard-move-' + g.email} className="att-mini att-mini-or" disabled={sibCtl.busy} onClick={() => { setSibQ(''); setSibOpen(false); sibCtl.onMove(g.email); }}>{t('moveGuardianHere', lang)}</button>
                        </div>)}
                    </div>;
                })()}
            </div>}
            {addrCard}
            {evalCtl && <div className="att-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div className="att-section-t">{t('evalT', lang)}{REQ}</div>
                <div {...rbC('ev.level', 'att-chips')} style={{ margin: 0 }}>{EVAL_LEVELS.map(lv => <button key={lv} type="button" className={evalLevel === lv ? 'att-chip on' : 'att-chip'} onClick={() => setEvalLevel(lv)}>{lang === 'ar' ? lv : evalLevelEn(lv)}</button>)}</div>
                <div className="att-field" style={{ margin: 0 }}><label>{t('evalNotePh', lang)}</label><input value={evalNote} onChange={e => setEvalNote(e.target.value)} /></div>
                {rqInline('ev.')}
                <button type="button" className="att-btn att-btn-orange" disabled={evalCtl.busy} onClick={() => { if (!reqCheck([['ev.level', 'مستوى التقييم', 'Evaluation level', !!evalLevel]], lang)) return; setEvalAsk(true); }}>{evalCtl.busy ? <span className="att-spinner" /> : I.check}{evalJustSaved ? t('savedOk', lang) : t('alertSave', lang)}</button>
                {evalJustSaved && <div className="att-saved">{I.check}{t('evalSavedOk', lang)}</div>}
            </div>}
            {evalCtl && evalAsk && <Sheet onClose={() => setEvalAsk(false)}>
                <div className="att-title" style={{ fontSize: 16 }}>{kid.name[lang]}</div>
                <div className="att-banner" style={{ color: 'var(--title)' }}>{I.warn}<div style={{ flex: 1 }}>{t('evalAsk', lang)} <strong>{lang === 'ar' ? evalLevel : evalLevelEn(evalLevel)}</strong>{evalNote.trim() ? ` (${evalNote.trim()})` : ''}؟</div></div>
                <div style={{ display: 'flex', gap: 8 }}>
                    <button type="button" className="att-btn att-btn-orange" disabled={evalCtl.busy} onClick={async () => { const ok = await evalCtl.onSave(evalLevel, evalNote.trim()); setEvalAsk(false); if (ok) { setEvalJustSaved(true); setTimeout(() => setEvalJustSaved(false), 2500); } }}>{evalCtl.busy ? <span className="att-spinner" /> : I.check}{evalCtl.busy ? t('sending', lang) : t('yesSave', lang)}</button>
                    <button type="button" className="att-btn att-btn-navy" onClick={() => setEvalAsk(false)}>{t('cancel', lang)}</button>
                </div>
            </Sheet>}
            {coinsCtl && <div className="att-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div className="att-field" style={{ margin: 0 }}><label>{t('coinsReasonPh', lang)}</label><input value={coinReason} onChange={e => setCoinReason(e.target.value)} /></div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end' }}>
                    <div className="att-chips" style={{ flexWrap: 'nowrap', overflowX: 'visible', margin: 0 }}>{[1, 5, 10].map(v => <button key={v} type="button" className={coinAmtStr === String(v) ? 'att-chip on' : 'att-chip'} onClick={() => setCoinAmtStr(String(v))}>{num(v, lang)}</button>)}</div>
                    <div {...rbF('co.amt')} style={{ margin: 0, flex: 1 }}><label>{t('coinsCustomPh', lang)}{REQ}</label><input inputMode="numeric" dir="ltr" style={{ textAlign: 'left' }} value={coinAmtStr} onChange={e => setCoinAmtStr(e.target.value.replace(/[^0-9]/g, ''))} /></div>
                </div>
                {rqInline('co.')}
                <div style={{ display: 'flex', gap: 8 }}>
                    <button type="button" className="att-btn att-btn-orange" style={{ flex: 1 }} disabled={coinsCtl.busy} onClick={() => { if (!reqCheck([['co.amt', 'عدد العملات (أكبر من صفر)', 'Number of coins (more than zero)', coinAmt > 0]], lang)) return; setCoinCancelled(false); setCoinAsk(1); }}>+ {t('coinsAddB', lang)}</button>
                    <button type="button" className="att-btn" style={{ flex: 1, background: 'var(--a-off-bg)', color: 'var(--red)' }} disabled={coinsCtl.busy} onClick={() => { if (!reqCheck([['co.amt', coinAmt > (kid.coins || 0) ? 'عدد العملات (أكبر من رصيد الطفل)' : 'عدد العملات (أكبر من صفر)', coinAmt > (kid.coins || 0) ? 'Number of coins (more than the child has)' : 'Number of coins (more than zero)', coinAmt > 0 && coinAmt <= (kid.coins || 0)]], lang)) return; setCoinCancelled(false); setCoinAsk(-1); }}>− {t('coinsSubB', lang)}</button>
                </div>
                <button type="button" className="att-mini att-mini-red" style={{ width: '100%', padding: '10px' }} disabled={coinsCtl.busy || (kid.coins || 0) <= 0} onClick={() => setCoinClearAsk(true)}>{t('coinsClearB', lang)}</button>
                {coinJustSaved && <div className="att-saved">{I.check}{t('coinsOk', lang)}</div>}
                {coinCancelled && <div className="att-sub" style={{ textAlign: 'center' }}>{t('coinsNotChanged', lang)}</div>}
            </div>}
            {coinsCtl && coinAsk && <Sheet onClose={() => { setCoinAsk(null); setCoinCancelled(true); }}>
                <div className="att-title" style={{ fontSize: 16 }}>{kid.name[lang]}</div>
                <div className="att-banner" style={coinAsk < 0 ? { background: 'color-mix(in srgb, var(--red) 16%, var(--bg))', borderColor: 'var(--red)', color: 'var(--title)' } : { color: 'var(--title)' }}>{I.warn}<div style={{ flex: 1 }}>{t(coinAsk > 0 ? 'coinsAskAdd' : 'coinsAskSub', lang)} <strong>{num(coinAmt, lang)}</strong> {t('coinsLbl', lang)} {t(coinAsk > 0 ? 'coinsAskTo' : 'coinsAskFrom', lang)} {kid.name[lang]}؟</div></div>
                <div style={{ display: 'flex', gap: 8 }}>
                    <button type="button" className="att-btn att-btn-orange" disabled={coinsCtl.busy} onClick={async () => { const d = coinAsk; await submitCoins(d); setCoinAsk(null); }}>{coinsCtl.busy ? <span className="att-spinner" /> : I.check}{coinsCtl.busy ? t('sending', lang) : t(coinAsk > 0 ? 'yesAdd' : 'yesDeduct', lang)}</button>
                    <button type="button" className="att-btn att-btn-navy" onClick={() => { setCoinAsk(null); setCoinCancelled(true); }}>{t('cancel', lang)}</button>
                </div>
            </Sheet>}
            {coinsCtl && coinClearAsk && <Sheet onClose={() => { setCoinClearAsk(false); setCoinCancelled(true); }}>
                <div className="att-title" style={{ fontSize: 16 }}>{t('coinsClearB', lang)}</div>
                {coinClearChanged && <div className="att-banner" style={{ background: 'color-mix(in srgb, var(--orange) 16%, var(--bg))', color: 'var(--title)' }}>{I.warn}<div style={{ flex: 1 }}>{t('coinsClearChanged', lang)}</div></div>}
                <div className="att-banner" style={{ background: 'color-mix(in srgb, var(--red) 16%, var(--bg))', borderColor: 'var(--red)', color: 'var(--title)' }}>{I.warn}<div style={{ flex: 1 }}>{t('coinsClearAsk', lang)} {kid.name[lang]} ({num(kid.coins || 0, lang)} {t('coinsLbl', lang)}) {t('coinsClearZero', lang)}.</div></div>
                <div style={{ display: 'flex', gap: 8 }}>
                    <button type="button" className="att-btn" style={{ background: 'var(--red)', color: '#fff' }} disabled={coinsCtl.busy || (kid.coins || 0) <= 0} onClick={async () => { const st = await coinsCtl.onClearAll(coinReason.trim()); if (st === 'ok') { setCoinClearAsk(false); setCoinClearChanged(false); setCoinReason(''); setCoinJustSaved(true); setTimeout(() => setCoinJustSaved(false), 2500); } else if (st === 'changed') { setCoinClearChanged(true); } }}>{coinsCtl.busy ? <><span className="att-spinner" />{t('sending', lang)}</> : t('yesDeduct', lang)}</button>
                    <button type="button" className="att-btn att-btn-navy" onClick={() => { setCoinClearAsk(false); setCoinCancelled(true); }}>{t('cancel', lang)}</button>
                </div>
            </Sheet>}
            {kid.streak >= alertAt && !acked && <div className="att-banner">{I.warn}<div style={{ flex: 1 }}>{lang === 'ar' ? `غاب ${num(alertAt, lang)} مرات ورا بعض، كلم ولي الأمر` : `Missed ${alertAt} times in a row, call the guardian`}</div>{onAck && <button type="button" className="att-mini att-mini-ghost" onClick={onAck}><span className="att-ack-dot" />{t('ackDone', lang)}</button>}</div>}
            <div className="att-stats3">
                <div className="att-stat"><div className="att-stat-v" style={{ color: 'var(--green)' }}>{num(rate, lang)}{lang === 'en' ? '%' : '٪'}</div><div className="att-stat-l">{t('rate', lang)}</div></div>
                <div className="att-stat"><div className="att-stat-v" style={{ color: 'var(--title)' }}>{num(p, lang)}</div><div className="att-stat-l">{t('daysP', lang)}</div></div>
                <div className="att-stat"><div className="att-stat-v" style={{ color: 'var(--red)' }}>{num(a, lang)}</div><div className="att-stat-l">{t('daysA', lang)}</div></div>
            </div>
            <div className="att-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div className="att-section-t" style={{ marginBottom: 0 }}>{t('attInPeriod', lang)}</div>
                <div className="att-daterow">
                    <div className="att-field" style={{ flex: 1 }}><label>{t('fromL', lang)}</label><DateInput value={rFrom} onChange={e => setRFrom(e.target.value)} /></div>
                    <div className="att-field" style={{ flex: 1 }}><label>{t('toL', lang)}</label><DateInput value={rTo} onChange={e => setRTo(e.target.value)} /></div>
                </div>
                <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--title)' }}>{t('present', lang)} {num(rp, lang)} · {t('absent', lang)} {num(ra, lang)}</div>
                {inRange.length === 0 && <div className="att-sub">{t('noRecords', lang)}</div>}
                <div style={{ maxHeight: 170, overflowY: 'auto', WebkitOverflowScrolling: 'touch', overscrollBehavior: 'contain', display: 'flex', flexDirection: 'column', gap: 4 }}>
                    {[...inRange].reverse().map(r => <div key={r.d} style={{ display: 'flex', alignItems: 'center', fontSize: 12 }}>
                        <span style={{ flex: 1, color: 'var(--muted)' }}>{fmtFull(r.d!, lang)}</span>
                        <span style={{ fontWeight: 700, color: r.h === 'p' ? 'var(--green)' : 'var(--red)' }}>{r.h === 'p' ? t('present', lang) : t('absent', lang)}</span>
                    </div>)}
                </div>
            </div>
            <div className="att-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ fontWeight: 800, fontSize: 14, color: 'var(--title)' }}>{t('guardian', lang)}: {kid.guardian[lang]}</div>
                {kid.motherName ? <div style={{ fontSize: 13, color: 'var(--muted)' }}>{t('motherLbl', lang)}: {kid.motherName}</div> : null}
                {API_URL && !kid.phone ? <div className="att-sub" style={{ textAlign: 'center' }}>{t('noContactPerm', lang)}</div> : <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <div style={{ display: 'flex', gap: 10 }}>
                        <a className="att-btn att-btn-navy" style={{ flex: 1, textDecoration: 'none' }} href={inert ? undefined : `tel:${kid.phone || ''}`} onClick={inert ? e => e.preventDefault() : undefined}>{I.phone}{t('call', lang)}</a>
                        <button type="button" className="att-btn att-btn-green" style={{ flex: 1 }} onClick={() => setWaDraftK({ phone: kid.phone || '', who: kid.guardian[lang], text: waDefaultMsg(kid, kid.guardian[lang], alertAt, lang) })}>{I.chat}WhatsApp</button>
                    </div>
                    {kid.motherPhone && <button type="button" className="att-btn att-btn-green" onClick={() => setWaDraftK({ phone: kid.motherPhone || '', who: kid.motherName || '', text: waDefaultMsg(kid, kid.motherName || '', alertAt, lang) })}>{I.chat}{t('waMother', lang)}</button>}
                    {inert && <div className="att-sub" style={{ textAlign: 'center' }}>{t('demoNums', lang)}</div>}
                </div>}
            </div>
            {waDraftK && <WaComposer draft={waDraftK} lang={lang} inert={inert} onClose={() => setWaDraftK(null)} />}
            {kid.note && <div className="att-note"><div className="att-note-title">{t('notes', lang)}</div><div style={{ fontSize: 13.5 }}>{kid.noteText || t('noteBody', lang)}</div></div>}
            <div className="att-card">
                <div className="att-section-t">{t('recent', lang)}</div>
                <div className="att-history">{last.map((h, i) => <div key={i} className={h === 'p' ? 'att-hcell att-hp' : 'att-hcell att-ha'}>{h === 'p' ? '✓' : '✕'}</div>)}</div>
            </div>
        </>
    </Sheet>;
}

class EB extends React.Component<{ children: React.ReactNode }, { err: string | null }> {
    constructor(p: { children: React.ReactNode }) { super(p); this.state = { err: null }; }
    static getDerivedStateFromError(e: unknown) { return { err: String((e as Error)?.stack || e) }; }
    render() { return this.state.err ? <pre dir="ltr" style={{ padding: 16, fontSize: 11, whiteSpace: 'pre-wrap', textAlign: 'left' }}>{this.state.err}</pre> : this.props.children; }
}

export function App() {
    const [lang, setLang] = useLocalState<Lang>('att.lang.v1', 'ar');
    const [dark, setDark] = useLocalState<boolean>('att.dark.v1', (() => { try { return !!window.matchMedia('(prefers-color-scheme: dark)').matches; } catch { return false; } })());
    useEffect(() => { document.body.style.background = dark ? '#1D2B47' : '#FFF8EC'; document.documentElement.style.background = dark ? '#1D2B47' : '#FFF8EC'; const tc = document.querySelector('meta[name="theme-color"]'); if (tc) tc.setAttribute('content', dark ? '#1D2B47' : '#FFF8EC'); }, [dark]);
    // No saved choice yet: follow the phone's light/dark setting live. A manual toggle is saved and wins from then on.
    useEffect(() => {
        let mq: MediaQueryList | null = null; try { mq = window.matchMedia('(prefers-color-scheme: dark)'); } catch { /* no matchMedia */ }
        if (!mq) return;
        const on = () => { try { if (localStorage.getItem('att.dark.v1') == null) setDark(mq!.matches), localStorage.removeItem('att.dark.v1'); } catch { /* ignore */ } };
        mq.addEventListener('change', on); return () => mq!.removeEventListener('change', on);
    }, []);
    const [role, setRole] = useState<Role | null>(null);
    const [session, setSession] = useState<Session | null>(null);
    // Signed out (logout, kicked, expired): unlink this device from the previous user so his pushes stop arriving here.
    const hadSession = useRef(false);
    useEffect(() => {
        if (session) { hadSession.current = true; return; }
        if (!hadSession.current || !PUSH_APP_ID) return;
        hadSession.current = false;
        void pushUnlink();
    }, [!!session]);
    const [mustChange, setMustChange] = useState(false);
    const [logoutAsk, setLogoutAsk] = useState(false);
    const [kids, setKids] = useState<Kid[]>(KIDS);
    const [week, setWeek] = useState<number[]>(API_URL ? [] : WEEK);
    const [weekAbs, setWeekAbs] = useState<number[]>([]);
    const [weekLabels, setWeekLabels] = useState(API_URL ? { ar: [] as string[], en: [] as string[] } : WEEK_LABELS);
    const [classAtt, setClassAtt] = useState<Record<string, number> | null>(null);
    const [todayIso, setTodayIso] = useState('');
    const [activeCls, setActiveCls] = useState('');
    const [query, setQuery] = useState('');
    const [selectedKid, setSelectedKid] = useState<Kid | null>(null);
    // Keep the open kid page in sync with refreshes (sibling link/unlink
    // changes land through refresh(true); a stale captured object would keep
    // showing the old sibling list).
    const selectedKidRef = React.useRef(selectedKid);
    selectedKidRef.current = selectedKid;
    useEffect(() => { const sk = selectedKidRef.current; if (!sk) return; const k2 = kids.find(x => x.id === sk.id); if (k2 && k2 !== sk) setSelectedKid(k2); }, [kids]);
    const [fuRows, setFuRows] = useState<FuRow[]>([]);
    const [addrs, setAddrs] = useState<AddrRow[]>([]);
    const [fuKid, setFuKid] = useState<Kid | null>(null);
    const [fuAll, setFuAll] = useState(false);
    const [fuYm, setFuYm] = useState(cairoTodayIso().slice(0, 7));
    const [fuDay, setFuDay] = useState('');
    const [lread, setLread] = useLocalState<string[]>('att.lread.v1', []);
    const [bdFrom, setBdFrom] = useState(isoAdd(cairoTodayIso(), -7));
    const [bdTo, setBdTo] = useState(isoAdd(cairoTodayIso(), 7));
    const [bdYm, setBdYm] = useState(cairoTodayIso().slice(0, 7));
    const [bdDay, setBdDay] = useState('');
    const [bdTypes, setBdTypes] = useState<string[]>([]);
    const [bdStages, setBdStages] = useState<string[]>([]);
    const [bdFams, setBdFams] = useState<string[]>([]);
    const [bdGnd, setBdGnd] = useState<'all' | 'm' | 'f'>('all');
    const fuLoad = async () => {
        if (!session || !(role === 'admin' || role === 'servant' || role === 'parent')) return;
        try { const r = await apiCall('followLoad', { token: session.token, _bg: true }); if (r && r.ok) { setFuRows(r.visits || []); setAddrs(r.addrs || []); } } catch { /* offline: keep what we have */ }
    };
    useEffect(() => { fuLoad(); }, [session && session.token, role]);
    const [qrOpen, setQrOpen] = useState(false);
    const [schedOpen, setSchedOpen] = useState<number | null>(null);
    const { d: schedD, setD: setSchedD } = useSched((a, p) => apiCall(a, { token: session ? session.token : '', ...(p || {}) }), !!session && role !== 'parent');
    const [saved, setSaved] = useState(false);
    const [reportOpen, setReportOpen] = useState(false);
    const [demoMsg, setDemoMsg] = useState<string | null>(null);
    const [users, setUsers] = useState<SrvUser[]>(INIT_USERS);
    const [resetTemp, setResetTemp] = useState<{ id: string; temp: string } | null>(null);
    const [tempShown, setTempShown] = useState(false);
    useEffect(() => { if (!resetTemp) return; const tm = setTimeout(() => { setResetTemp(null); setTempShown(false); }, 120000); return () => clearTimeout(tm); }, [resetTemp]);
    const [audit, setAudit] = useState(INIT_AUDIT);
    const [, setNamesV] = useState(0);
    const [hymnLessons, setHymnLessons] = useState<string[]>([]);
    const [adminView, setAdminView] = useState<'home' | 'names' | 'users' | 'kids' | 'families' | 'assign' | 'compaccess' | 'svcs' | 'srvatt' | 'lessons' | 'follow' | 'dcheck' | 'events' | 'bdays' | 'broadcast' | 'points' | 'settings' | 'reports' | 'sched' | 'files' | 'perms'>('home');
    const [expandedUser, setExpandedUser] = useState<string | null>(null);
    const [nuName, setNuName] = useState('');
    const [nuNameEn, setNuNameEn] = useState('');
    const [nuCls, setNuCls] = useState<string | null>(null);
    const [nuStage, setNuStage] = useState('');
    const [nuSex, setNuSex] = useState('');
    const [nuDob, setNuDob] = useState('');
    const [sexEdits, setSexEdits] = useState<Record<string, string>>({});
    const [dobEdits, setDobEdits] = useState<Record<string, string>>({});
    const [srvMarks, setSrvMarks] = useState<Record<string, Mark>>(() => ({ u1: 'p', u2: 'p', u3: 'a', u4: null, u5: 'p' }));
    const [srvSaved, setSrvSaved] = useState(false);
    const [svRoles, setSvRoles] = useState<string[]>([]);
    const [svStages, setSvStages] = useState<string[]>([]);
    const [svFams, setSvFams] = useState<string[]>([]);
    const [svGnd, setSvGnd] = useState<'all' | 'm' | 'f'>('all');
    useEffect(() => { const u = session && session.username; if (!u) return; setSrvMarks(m => (m[u] === 'p' ? m : { ...m, [u]: 'p' })); }, [session && session.username]);
    const [lessons, setLessons] = useState<Lesson[]>(INIT_LESSONS);
    const [followSt, setFollowSt] = useState<Record<string, { runStart: string; status: string }>>({});
    const [followBusy, setFollowBusy] = useState(false);
    const [notifLoaded, setNotifLoaded] = useState(false);
    const [notifs, setNotifs] = useState<{ items: { id: string; type: string; title: string; body: string; at: string; read: boolean }[]; unread: number; more?: boolean }>({ items: [], unread: 0 });
    const [notifFresh, setNotifFresh] = useState<string[]>([]);
    const [notifMoreBusy, setNotifMoreBusy] = useState(false);
    const [notifOpen, setNotifOpen] = useState(false);
    const lastPull = React.useRef(0);
    const notifOpenedAt = React.useRef(0);
    const lastSessChk = React.useRef(0);
    const [pushState, setPushState] = useState<'off' | 'on' | 'blocked' | 'na'>('off');
    const [iosGuideN, setIosGuideN] = useState(0);
    // "App was updated" notice: shown once per version to people who already used the app (in-app list + a short top toast).
    const [updNote, setUpdNote] = useState<boolean>(() => {
        try {
            const v = localStorage.getItem('att.ver');
            if (v !== APP_VER) {
                localStorage.setItem('att.ver', APP_VER);
                if (v || localStorage.getItem('att.session.v1')) localStorage.setItem('att.upd.unread', APP_VER);
            }
            return localStorage.getItem('att.upd.unread') === APP_VER;
        } catch { return false; }
    });
    const [updToast, setUpdToast] = useState<boolean>(() => { try { return localStorage.getItem('att.upd.unread') === APP_VER && localStorage.getItem('att.upd.toast') !== APP_VER; } catch { return false; } });
    useEffect(() => { if (!updToast) return; try { localStorage.setItem('att.upd.toast', APP_VER); } catch { /* ignore */ } const tm = window.setTimeout(() => setUpdToast(false), 7000); return () => window.clearTimeout(tm); }, [updToast]);
    const todayI = cairoTodayIso();
    const localNotes: { id: string; type: string; title: string; body: string }[] = (session && (role === 'admin' || role === 'servant')) ? [
        ...fuRows.filter(r => r.status === 'planned' && r.by === session.username && r.date <= isoAdd(todayI, 1)).map(r => { const k = kids.find(x => x.id === r.kid); return { id: 'f:' + r.id, type: 'follow', title: lang === 'ar' ? (r.kind === 'visit' ? 'زيارة مخططة' : 'اتصال مخطط') : (r.kind === 'visit' ? 'Planned visit' : 'Planned call'), body: (k ? k.name[lang] : r.kid) + ' · ' + num(fmtDmy(r.date), lang) + (r.time ? ' ' + num(r.time, lang) : '') }; }),
        ...kids.filter(k => k.bdayIso && daysToBirthday(k.bdayIso) <= 7).sort((a, b) => daysToBirthday(a.bdayIso!) - daysToBirthday(b.bdayIso!)).map(k => { const dl = daysToBirthday(k.bdayIso!); return { id: 'b:' + k.id + ':' + todayI.slice(0, 4), type: 'bday', title: lang === 'ar' ? 'عيد ميلاد قريب' : 'Birthday coming up', body: k.name[lang] + ' · ' + (dl === 0 ? (lang === 'ar' ? 'النهارده' : 'today') : lang === 'ar' ? 'بعد ' + num(dl, lang) + ' يوم' : 'in ' + dl + ' days') }; }),
    ] : [];
    const localUnread = localNotes.filter(n => lread.indexOf(n.id) === -1).length;
    const blankUnread = notifs.items.filter(n => !n.read && !(String(n.title || '').trim() || String(n.body || '').trim())).length;
    const shownUnread = localUnread + Math.max(0, notifs.unread - blankUnread);
    // Installed-app name follows the chosen language: Android reads the manifest at install, iPhone reads the page title / apple title at "Add to Home Screen".
    useEffect(() => {
        try {
            const en = lang === 'en';
            const ml = document.getElementById('att-manifest') as HTMLLinkElement | null;
            if (ml) ml.href = en ? 'manifest-en.webmanifest' : 'manifest.webmanifest';
            document.title = en ? 'St. George Gheit El-Enab' : 'مارجرجس غيط العنب';
            const mt = document.querySelector('meta[name="apple-mobile-web-app-title"]') as HTMLMetaElement | null;
            if (mt) mt.content = en ? 'St. George' : 'مارجرجس';
        } catch { /* ignore */ }
    }, [lang]);
    // Home-screen icon badge (Badging API): number of unread notifications. Cleared when read or on logout.
    const badgeN = session ? shownUnread + (updNote ? 1 : 0) : 0;
    useEffect(() => {
        try {
            const nav: any = navigator;
            if (nav.setAppBadge) { if (badgeN > 0) nav.setAppBadge(badgeN).catch(() => { /* not permitted */ }); else if (nav.clearAppBadge) nav.clearAppBadge().catch(() => { /* ignore */ }); }
            if ('caches' in window) caches.open('att-badge').then(c => c.put('n', new Response(String(badgeN)))).catch(() => { /* ignore */ });
        } catch { /* unsupported */ }
    }, [badgeN]);
    const readUpd = () => { setUpdNote(false); try { localStorage.removeItem('att.upd.unread'); } catch { /* ignore */ } };
    const [points, setPoints] = useState<Record<string, number>>(() => {
        const p: Record<string, number> = {};
        KIDS.forEach(k => { p[k.id] = k.hist.filter(h => h === 'p').length * 5; });
        return p;
    });
    const [settings, setSettings] = useState({ backup: true, offline: true });
    const [bcCls, setBcCls] = useState<string | null>(null);
    const [bcText, setBcText] = useState('');
    const [bcSent, setBcSent] = useState(false);
    const [exportView, setExportView] = useState<'excel' | 'pdf' | null>(null);
    const [lsSession, setLsSession, sessSaved] = useLocalState<Session | null>('att.session.v1', null);
    const [lsCache, setLsCache, cacheSaved] = useLocalState<any>('att.cache.v1', null);
    const [lsQueue, setLsQueue] = useLocalState<any[]>('att.queue.v1', []);
    const [offline, setOffline] = useState(false);
    const [conflictN, setConflictN] = useState(() => readConflicts().length);
    const [queued, setQueued] = useState(false);
    const [syncMsg, setSyncMsg] = useState<string | null>(null);
    const [nuPerms, setNuPerms] = useState<Record<string, boolean>>({ viewAtt: true, recAtt: true });
    const [nuRole, setNuRole] = useState<'servant' | 'admin' | 'parent'>('servant');
    const [nuKid, setNuKid] = useState<string | null>(null);
    const [hymns, setHymns] = useState<{ id: string; name: string }[]>(FAKE_HYMNS);
    const [hymnProg, setHymnProg] = useState<Record<string, string[]>>(FAKE_PROG);
    const [hymnKid, setHymnKid] = useState<Kid | null>(null);
    const [newHymn, setNewHymn] = useState('');
    const [compName, setCompName] = useState('مسابقة الخدمة');
    const [comps, setComps] = useState<Comp[]>(DEMO_COMPS);
    const [compPts, setCompPts] = useState<Record<string, Record<string, number>>>(DEMO_COMP_PTS);
    const [questions, setQuestions] = useState<Question[]>(DEMO_QUESTIONS);
    const [qcats, setQcats] = useState<string[]>(QCATS.map(x => x.ar));
    const [qcatMgmt, setQcatMgmt] = useState(false);
    const [qcatNew, setQcatNew] = useState('');
    const [qcatEditName, setQcatEditName] = useState<string | null>(null);
    const [qcatDraft, setQcatDraft] = useState('');
    const [qcatBusy, setQcatBusy] = useState(false);
    const [openComp, setOpenComp] = useState<string | null>(null);
    const [compTab, setCompTab] = useState<'board' | 'subs' | 'bank' | 'play'>('board');
    const [quizCat, setQuizCat] = useState('');
    const [quizRevealed, setQuizRevealed] = useState(false);
    // Next question claimed in the background right after Reveal, so «next» shows instantly.
    const quizPrefRef = React.useRef<{ key: string; p: Promise<Question | null> } | null>(null);
    const [quizAwards, setQuizAwards] = useState<Record<string, string>>({});
    // Batch save: «who answered» taps stay local (pending) until ONE save.
    const [quizPend, setQuizPend] = useState<Record<string, string>>({});
    const [quizSaveErr, setQuizSaveErr] = useState('');
    const [quizSavedMsg, setQuizSavedMsg] = useState(false);
    // Participants: local draft selection, saved once.
    const [subDraft, setSubDraft] = useState<string[] | null>(null);
    const [pickQ, setPickQ] = useState('');
    const [subSaveErr, setSubSaveErr] = useState('');
    const [quizDiff, setQuizDiff] = useState(0);
    const [quizQueue, setQuizQueue] = useState<Question[]>([]);
    const [quizCur, setQuizCur] = useState<Question | null>(null);
    const [quizShown, setQuizShown] = useState(0);
    const [quizTotal, setQuizTotal] = useState(0);
    const [quizBusy, setQuizBusy] = useState(false);
    const [quizServed, setQuizServed] = useState<Record<string, string>>({});
    const [quizOutcomes, setQuizOutcomes] = useState<Record<string, string>>({});
    const [mainRoundPts, setMainRoundPts] = useState<Record<string, number>>({});
    const [assignIssues, setAssignIssues] = useState<{ username: string; name: string; cls?: string; assigned?: string; kind: string }[]>([]);
    const [roundsInfo, setRoundsInfo] = useState<{ current: number; rounds: number[] } | null>(null);
    const [roundExp, setRoundExp] = useState<number | null>(null);
    const [roundRes, setRoundRes] = useState<{ scores: { code: string; pts: number }[]; answered: number; used: number } | null>(null);
    const [delRoundArm, setDelRoundArm] = useState<number | null>(null);
    const [restartArm, setRestartArm] = useState(false);
    const [compAddOpen, setCompAddOpen] = useState(false);
    const [newComp, setNewComp] = useState<{ name: string, owner: string, type: 'individual' | 'family', timer: boolean }>({ name: '', owner: '', type: 'individual', timer: false });
    const [compOwnerDraft, setCompOwnerDraft] = useState('');
    const [qForm, setQForm] = useState<{ id: string | null; cat: string; q: string; choices: string[]; answer: number; round: number; pts: number; diff: number } | null>(null);
    const [compKidDetail, setCompKidDetail] = useState<string | null>(null);
    const [compTypeDraft, setCompTypeDraft] = useState<'individual' | 'family'>('individual');
    const [compTimerDraft, setCompTimerDraft] = useState(false);
    const [quizLeft, setQuizLeft] = useState<number | null>(null);
    const [quizFailed, setQuizFailed] = useState(false);
    // Question timer (his «تايمر ١٥ ث»): opening a question in a timed contest
    // starts a 15-second countdown; no answer in time = the question fails.
    const curTimerOn = !!openComp; // single retained competition: always timed (QUIZ_SECS = 20)
    useEffect(() => {
        if (!quizCur || quizRevealed || !curTimerOn) { setQuizLeft(null); return; }
        // Timestamp-based, not tick-counted: a backgrounded tab throttles
        // intervals, so counting ticks would stretch the 15 seconds. The
        // deadline is wall-clock; the first tick after any throttle catches
        // up and fails the question if time really ran out. Deps are the
        // question identity and reveal state only, so a plain rerender or a
        // sub-tab switch never restarts the clock, and an opened question is
        // already server-claimed (quizClaim) so it can never be re-served.
        const deadline = Date.now() + QUIZ_SECS * 1000;
        setQuizLeft(QUIZ_SECS);
        const iv = setInterval(() => {
            const left = Math.ceil((deadline - Date.now()) / 1000);
            if (left <= 0) {
                clearInterval(iv); setQuizLeft(0); setQuizFailed(true); setQuizRevealed(true);
                // Record the failure on the server too (idempotent): the
                // timeout row is what durably closes the question against
                // any later award, the banner is only its display.
                if (session && quizCur) apiCall('quizTimeout', { token: session.token, comp: openComp, qid: quizCur.id }).then(() => refresh(true)).catch(() => { });
            }
            else setQuizLeft(l => (l === left ? l : left));
        }, 250);
        return () => clearInterval(iv);
    }, [quizCur, quizRevealed, curTimerOn]);
    const [bankCat, setBankCat] = useState('الكل');
    const [subPick, setSubPick] = useState('');
    const [parentEvents, setParentEvents] = useState<{ d: string; t: string; txt: string }[]>([]);
    const [parCmtDates, setParCmtDates] = useState<string[]>([]);
    const [hymnGroups, setHymnGroups] = useState<Record<string, { teacher: string; teacherName: string; kids: string[] }>>({
        sky: { teacher: 'u3', teacherName: 'كيرلس عماد', kids: [] },
        mint: { teacher: 'u2', teacherName: 'مريم سامي', kids: ['k7', 'k8', 'k9'] },
        all: { teacher: 'u2', teacherName: 'مريم سامي', kids: [] },
    });
    const [hymnGroupEdit, setHymnGroupEdit] = useState<string | null>(null);
    const [hgTeacher, setHgTeacher] = useState('');
    const [hgKids, setHgKids] = useState<string[]>([]);
    const [hymnAtt, setHymnAtt] = useState<Record<string, { d: string; lesson: string; status: string; g?: string }[]>>({ k1: [{ d: todayLocalIso(), lesson: 'أبينا إبراهيم', status: 'حاضر' }], k2: [{ d: todayLocalIso(), lesson: 'أبينا إبراهيم', status: 'غائب' }], k7: [{ d: todayLocalIso(), lesson: 'هيتنصب', status: 'حاضر' }], k5: [{ d: todayLocalIso(), lesson: 'مرد الذكصولوجية', status: 'حاضر', g: 'all' }] });
    const [hymnSessCls, setHymnSessCls] = useState<string | null>(null);
    const [hymnReciteOpen, setHymnReciteOpen] = useState(false);
    const [hymnLesson, setHymnLesson] = useState('');
    const [hymnSessDate, setHymnSessDate] = useState(todayLocalIso());
    const [dayLogDate, setDayLogDate] = useState(todayLocalIso());
    const [alertThreshold, setAlertThreshold] = useState(4);
    const [alertDec, setAlertDec] = useState<Record<string, string>>({});
    const [alertOpenKey, setAlertOpenKey] = useState<string>('');
    const [alertBusy, setAlertBusy] = useState<string>('');
    const [alertSheet, setAlertSheet] = useState(false);
    const [alertFromBell, setAlertFromBell] = useState(false);
    const [absenceAcks, setAbsenceAcks] = useState<Record<string, { runStart: string; by: string; at: string }>>({});
    const [ackConfirmId, setAckConfirmId] = useState<string | null>(null);
    const [waDraft, setWaDraft] = useState<{ phone: string; who: string; text: string } | null>(null);
    const [repFrom, setRepFrom] = useState(() => todayLocalIso().slice(0, 7) + '-01');
    const [repTo, setRepTo] = useState(() => todayLocalIso());
    const [saveAskId, setSaveAskId] = useState<string | null>(null);
    const [ackBusy, setAckBusy] = useState(false);
    const [saveBusy, setSaveBusy] = useState(false);
    const [nuBusy, setNuBusy] = useState(false);
    const [kidBusy, setKidBusy] = useState(false);
    const [moveBusy, setMoveBusy] = useState(false);
    const [phoneClash, setPhoneClash] = useState<null | { acct: GuardAcct; email: string }>(null);
    const [hiddenKids, setHiddenKids] = useState<string[]>([]);
    const [guardReqs, setGuardReqs] = useState<{ id: string; kind: 'notmine' | 'missing'; parent: string; kidCode?: string; kidName: string; kidAge?: string; famName?: string; done: boolean; status?: 'waiting' | 'accepted' | 'declined'; propKid?: string; prop?: any }[]>([]);
    const [reqAttachQ, setReqAttachQ] = useState<Record<string, string>>({});
    const [notMineAsk, setNotMineAsk] = useState(false);
    const [missingOpen, setMissingOpen] = useState(false);
    const [missingName, setMissingName] = useState('');
    const [missingAge, setMissingAge] = useState('');
    const [missingFam, setMissingFam] = useState('');
    const [missingSent, setMissingSent] = useState(false);
    const [kidEmailAsk, setKidEmailAsk] = useState<null | { owner: any; email: string; ctx: 'add' | 'edit'; kidId?: string }>(null);
    const [parentMyKids, setParentMyKids] = useState<{ code: string; name: string }[]>([]);
    const [delBusy, setDelBusy] = useState(false);
    const [uBusy, setUBusy] = useState<string | null>(null);
    const [emEdit, setEmEdit] = useState<{ id: string; val: string; err: string | null; busy: boolean } | null>(null);
    const [nameEdits, setNameEdits] = useState<Record<string, string>>({});
    const [ptsBusy, setPtsBusy] = useState<string | null>(null);
    const [bcBusy, setBcBusy] = useState(false);
    const parDayReq = React.useRef(0);
    // Guardian requests: live mode reads them from the server (parent: own, admin/siblings: all); preview keeps them local.
    const greqSyncRef = useRef<() => void>(() => {});
    useEffect(() => {
        if (!API_URL || !session) return;
        const okRole = role === 'parent' || role === 'admin' || !!(session as any)?.perms?.siblings;
        if (!okRole) return;
        let alive = true;
        const pull = async () => {
            if (document.visibilityState !== 'visible') return;
            const r = await apiCall('greqList', { token: session.token, _bg: true }).catch(() => null);
            if (alive && r && r.ok) setGuardReqs((r.reqs || []).map((x: any) => ({ id: x.id, kind: x.kind, parent: x.parent, kidCode: x.kidCode || undefined, kidName: x.kind === 'notmine' ? (x.kidCode || '') : x.text, done: false, status: x.status === 'open' ? undefined : x.status, propKid: x.propKid || undefined, prop: x.prop })));
        };
        greqSyncRef.current = pull;
        pull();
        const iv = window.setInterval(pull, 60000);
        const vis = () => { if (document.visibilityState === 'visible') pull(); };
        document.addEventListener('visibilitychange', vis);
        return () => { alive = false; window.clearInterval(iv); document.removeEventListener('visibilitychange', vis); };
    }, [session?.token, role]);
    useEffect(() => { if (!API_URL || role !== 'parent') return; setHiddenKids(guardReqs.filter(r => r.kind === 'notmine' && !r.done && r.kidCode).map(r => String(r.kidCode))); }, [guardReqs, role]);
    const srvErrKey = (r: any): string => { const e = r && typeof r.error === 'string' ? r.error.replace(/^mother_/, '') : r && r.error; if (r && r.error === 'mother_email_missing') return 'errMotherEmail'; if (r && r.error === 'mother_phone_missing') return 'errMotherPhone'; return e === 'owner_protected' ? 'ownerProt' : e === 'no_permission' ? 'noPermGen' : e === 'kid_sex_required' ? 'errKidSexReq' : e === 'staff_sex_required' ? 'errStaffSexReq' : e === 'family_required' ? 'errFamReq' : e === 'last_family' ? 'errFamReq' : e === 'gender_mismatch' ? 'errMismatch' : e === 'class_incomplete' ? 'errClassIncomplete' : e === 'bad_email' ? 'errBadEmail' : e === 'email_taken' ? 'errEmailTaken' : e === 'bad_dob' || e === 'bad_mother_dob' ? 'errBadDob' : e === 'name_ar_missing' ? 'errNameArMissing' : e === 'name_ar_not_arabic' ? 'errNameArLang' : e === 'name_en_missing' ? 'errNameEnMissing' : e === 'name_en_not_english' ? 'errNameEnLang' : e === 'name_taken' ? 'errNameTaken' : 'connErr'; };
    const nameKey = (ar: string, en: string): string | null => { const p = nameProblem(ar, en); return p === 'ar_missing' ? 'errNameArMissing' : p === 'ar_not_arabic' ? 'errNameArLang' : p === 'en_missing' ? 'errNameEnMissing' : p === 'en_not_english' ? 'errNameEnLang' : null; };
    const probKey = (pr: string) => pr === 'class_incomplete' ? 'errClassIncomplete' : pr === 'gender_mismatch' ? 'errMismatch' : '';
    const famOf = (id: string | null | undefined) => clsList.find((c: any) => c.id === id) as any;
    const rq = useReq();
    const flashErr = (key: string) => { setSyncMsg(t(key as any, lang)); setTimeout(() => setSyncMsg(null), key === 'connErr' ? 15000 : 4000); };
    // Run a server mutation honestly: returns the response on ok, otherwise
    // flashes an error and (by default) resyncs from the server so optimistic
    // local state never misstates access, attendance or scores.
    const runMut = async (action: string, payload: Record<string, unknown>, resyncOnFail: boolean = true): Promise<any | null> => {
        if (!session) return { ok: true };
        if (offline && QUEUEABLE.has(action)) { setLsQueue(enqueue({ type: 'mut', action, payload, user: session.username })); return { ok: true, queued: true }; }
        try {
            const r = await apiCall(action, { token: session.token, ...payload });
            if (r && r.ok) return r;
            const errCode = r && r.error ? String(r.error) : '';
            if (errCode === 'not_logged_in') { try { sessionStorage.setItem('att_kicked', '1'); } catch {} setSession(null); setLsSession(null); setRole(null); return null; }
            flashErr(errCode.indexOf('no_perm') === 0 ? 'noPermGen' : errCode === 'one_family' ? 'oneFamilyErr' : errCode === 'insufficient_coins' ? 'coinsNoFunds' : srvErrKey(r));
            if (resyncOnFail) refresh(true);
            return null;
        } catch {
            if (QUEUEABLE.has(action)) { setLsQueue(enqueue({ type: 'mut', action, payload, user: session.username })); setOffline(true); return { ok: true, queued: true }; }
            flashErr('connErr');
            if (resyncOnFail) refresh(true);
            return null;
        }
    };
    const [coinBusy, setCoinBusy] = useState(false);
    const canManageCoins = (kid: Kid) => !session || effCan(kid.cls, null, 'coins');
    const canEvalKid = (kid: Kid) => !!session && session.role !== 'parent' && (effCan(kid.cls, null, 'recAtt') || (session.role === 'servant' && !!session.leader && visibleClasses.some(c => c.id === kid.cls)));
    const saveEval = async (kid: Kid, level: string, note: string): Promise<boolean> => {
        if (evalBusy) return false;
        setEvalBusy(true);
        try {
            if (!session) { setTodayEvals(ev => ({ ...ev, [kid.id]: { ...(ev[kid.id] || {}), [attKindRef.current]: level } })); return true; }
            const r = await runMut('kidEvalSet', { date: todayIso, code: kid.id, kind: attKindRef.current, level, note });
            if (!r) return false;
            setTodayEvals(ev => ({ ...ev, [kid.id]: { ...(ev[kid.id] || {}), [attKindRef.current]: level } }));
            return true;
        } finally { setEvalBusy(false); }
    };
    const awardCoins = async (kid: Kid, delta: number, reason: string): Promise<boolean> => {
        if (coinBusy) return false;
        setCoinBusy(true);
        try {
            if (session) {
                const r = await runMut('addCoins', { code: kid.id, delta, reason });
                if (!r) return false;
                setKids(ks => ks.map(x => x.id === kid.id ? { ...x, coins: r.coins } : x));
                setSelectedKid(k => k && k.id === kid.id ? { ...k, coins: r.coins } : k);
                return true;
            }
            const nv = Math.max(0, (kid.coins || 0) + delta);
            setKids(ks => ks.map(x => x.id === kid.id ? { ...x, coins: nv } : x));
            setSelectedKid(k => k && k.id === kid.id ? { ...k, coins: nv } : k);
            return true;
        } finally { setCoinBusy(false); }
    };
    // Clear-all re-reads the live balance before committing: if it moved since
    // the confirmation opened, nothing is deducted and the popup re-shows the
    // fresh amount for a second confirmation.
    const clearCoins = async (kid: Kid, reason: string): Promise<'ok' | 'changed' | 'fail'> => {
        if (coinBusy) return 'fail';
        setCoinBusy(true);
        try {
            if (session) {
                const shown = kid.coins || 0;
                const r = await apiCall('addCoins', { token: session.token, code: kid.id, delta: -shown, reason, expected: shown }).catch(() => null);
                if (r && !r.ok && r.error === 'balance_changed') {
                    const fb = Number(r.coins || 0);
                    setKids(ks => ks.map(x => x.id === kid.id ? { ...x, coins: fb } : x));
                    setSelectedKid(k => k && k.id === kid.id ? { ...k, coins: fb } : k);
                    return 'changed';
                }
                if (!r || !r.ok) { flashErr(r && String(r.error).indexOf('no_perm') === 0 ? 'noPermGen' : r && r.error === 'insufficient_coins' ? 'coinsNoFunds' : 'connErr'); refresh(true); return 'fail'; }
                setKids(ks => ks.map(x => x.id === kid.id ? { ...x, coins: r.coins } : x));
                setSelectedKid(k => k && k.id === kid.id ? { ...k, coins: r.coins } : k);
                return 'ok';
            }
            setKids(ks => ks.map(x => x.id === kid.id ? { ...x, coins: 0 } : x));
            setSelectedKid(k => k && k.id === kid.id ? { ...k, coins: 0 } : k);
            return 'ok';
        } finally { setCoinBusy(false); }
    };
    const [absFrom, setAbsFrom] = useState(() => todayLocalIso().slice(0, 7) + '-01');
    const [attTopCls, setAttTopCls] = useState('all');
    const [absTo, setAbsTo] = useState(() => todayLocalIso());
    const [alertDraft, setAlertDraft] = useState(4);
    const alertDirtyRef = React.useRef(false);
    const [dayNote, setDayNote] = useState('');
    const [compCls, setCompCls] = useState('all');
    const [hymnCls, setHymnCls] = useState('all');
    const [compEdit, setCompEdit] = useState(false);
    const [compDraft, setCompDraft] = useState('');
    const [parentKid, setParentKid] = useState<any | null>(null);
    const [confirmDel, setConfirmDel] = useState<{ kind: 'kid' | 'user' | 'hymn' | 'cls' | 'comp' | 'question' | 'svc' | 'qcat'; id: string; name: string; count?: number; withKids?: boolean; typed?: string; mode?: string; moveTo?: string; tTeachers?: { username: string; name: string }[]; tMove?: string } | null>(null);
    const [kidForm, setKidForm] = useState({ sex: '', name: '', nameEn: '', cls: 'sky', birthday: '', guardianName: '', guardianPhone: '', motherName: '', motherNameEn: '', motherDob: '', motherEmail: '', motherPhone: '', kidPhone: '', momName: '', momNameEn: '' });
    const [kidsFilter, setKidsFilter] = useState('all');
    const [kidsSort, setKidsSort] = useState<'name' | 'age' | 'cls'>('name');
    useEffect(() => { if (kidsFilter !== 'all' && kidsSort === 'cls') setKidsSort('name'); }, [kidsFilter]);
    const [kidsMenu, setKidsMenu] = useState(false);
    const [selKind, setSelKind] = useState<null | 'cls' | 'user' | 'kid'>(null);
    const [selIds, setSelIds] = useState<string[]>([]);
    const [nmTick, setNmTick] = useState(0);
    const nmDrafts = useRef<Record<string, { kind: string; key: string; en: string; old: string }>>({});
    const [nmBusy, setNmBusy] = useState(false);
    const [fuTab, setFuTab] = useState<'need' | 'all' | 'cal'>('need');
    const [fuKind, setFuKind] = useState<'visit' | 'call'>('call');
    const [fuTabInit, setFuTabInit] = useState<'log' | 'hist' | 'addr'>('log');
    const [fuSel, setFuSel] = useState<string[] | null>(null);
    const [fuBK, setFuBK] = useState<'visit' | 'call'>('visit');
    const [fuBD, setFuBD] = useState('');
    const [fuBusy, setFuBusy] = useState(false);
    const [asDraft, setAsDraft] = useState<Record<string, { on: boolean; perms: string }>>({});
    const [asOpen, setAsOpen] = useState<string | null>(null);
    const [asPerm, setAsPerm] = useState<string | null>(null);
    const [asQ, setAsQ] = useState('');
    const [asSaving, setAsSaving] = useState(false);
    const [ptsSel, setPtsSel] = useState<string[] | null>(null);
    const [bdel, setBdel] = useState<null | { kind: 'cls' | 'user' | 'kid'; ids: string[] }>(null);
    const [bdelTxt, setBdelTxt] = useState('');
    const [bulkOpen, setBulkOpen] = useState(false);
    const [bulkTxt, setBulkTxt] = useState('');
    const [bulkRun, setBulkRun] = useState(false);
    const [bulkProg, setBulkProg] = useState<{ done: number; total: number; failed: boolean }>({ done: 0, total: 0, failed: false });
    const [kidsQ, setKidsQ] = useState('');
    const [usersQ, setUsersQ] = useState('');
    const [statsPeriod, setStatsPeriod] = useState<'all' | 'month' | '3m' | 'year' | 'custom'>('all');
    const [stFrom, setStFrom] = useState(''); const [stTo, setStTo] = useState('');
    const [usersRole, setUsersRole] = useState<'all' | 'admin' | 'leader' | 'servant' | 'parent' | 'blocked'>('all');
    // One search box shared by the admin list screens; cleared when the screen changes.
    const [aq, setAq] = useState('');
    useEffect(() => { setAq(''); }, [adminView]);
    const [selectedUser, setSelectedUser] = useState<SrvUser | null>(null);
    const [viewDate, setViewDate] = useState('');
    const [attKind, setAttKind] = useState<string>('school');
    const attKindRef = { current: 'school' as string };
    attKindRef.current = attKind;
    const [calOpen, setCalOpen] = useState(false);
    const [attLesson, setAttLesson] = useState('');
    const [dlCalOpen, setDlCalOpen] = useState(false);
    const [dlFilter, setDlFilter] = useState<DayFilter>({ stages: [], sex: '', fams: [] });
    const [dlFilesTick, setDlFilesTick] = useState(0);
    const [fuFam, setFuFam] = useState('all');
    const [fuStages, setFuStages] = useState<string[]>([]);
    const [fuFams, setFuFams] = useState<string[]>([]);
    const [fuGnd, setFuGnd] = useState<'all' | 'm' | 'f'>('all');
    const [dlShowEmpty, setDlShowEmpty] = useState(false);
    const [dlData, setDlDataRaw] = useState<any>(null);
    const setDlData = (r: any) => { if (r && r.ok && r.date) DL_CACHE[(session ? session.username : '') + '|' + r.date] = r; setDlDataRaw(r); };
    const [dlNoteKind, setDlNoteKind] = useState<'school' | 'hymn'>('school');
    const [dlNoteVis, setDlNoteVis] = useState(true);
    const [retPrev, setRetPrev] = useState<null | { cutoff: string; enabled: boolean; tabs: { key: string; total: number; old: number }[] } | 'err'>(null);
    const [retBusy, setRetBusy] = useState(false);
    const [dlForms, setDlForms] = useState<Record<string, { kind: 'school' | 'hymn'; vis: boolean; txt: string }>>({});
    React.useEffect(() => { setDlForms({}); setCmtFor(null); setCmtTxt(''); }, [dayLogDate]);
    const [cmtFor, setCmtFor] = useState<string | null>(null);
    const [cmtTxt, setCmtTxt] = useState('');
    const [parCalOpen, setParCalOpen] = useState(false);
    const [attRows, setAttRows] = useState<[string, string, string, string?][]>([]);
    const [parentDates, setParentDates] = useState<string[]>([]);
    const [parentOcc, setParentOcc] = useState<string[]>([]);
    const [parDay, setParDay] = useState('');
    const [parEvDate, setParEvDate] = useState('');
    const [parHymnDate, setParHymnDate] = useState('');
    const [parHymnDayData, setParHymnDayData] = useState<{ date: string; rows: any[] } | null>(null);
    const parHymnReq = React.useRef(0);
    const [parFrom, setParFrom] = useState('');
    const [parTo, setParTo] = useState('');
    const [parRangeOn, setParRangeOn] = useState(false);
    const [parentHymnOcc, setParentHymnOcc] = useState<string[]>([]);
    const [parentPresentOcc, setParentPresentOcc] = useState<string[]>([]);
    const [parDayData, setParDayData] = useState<any | null>(null);
    const [editKidId, setEditKidId] = useState<string | null>(null);
    const [kidDraft, setKidDraft] = useState<any>(null);
    const [clsList, setClsList] = useState(CLASSES);
    const [svcTypes, setSvcTypes] = useState<{ id: string; name: string; archived?: boolean }[]>([{ id: 'school', name: 'مدارس أحد' }, { id: 'hymn', name: 'الألحان' }]);
    const [parOccByType, setParOccByType] = useState<Record<string, { all: string[]; present: string[] }>>({});
    const [svcForm, setSvcForm] = useState('');
    const [svcEdit, setSvcEdit] = useState<string | null>(null);
    const [svcSel, setSvcSel] = useState(false);
    const [svcSelIds, setSvcSelIds] = useState<string[]>([]);
    const [svcBusy, setSvcBusy] = useState(false);
    const [svcDraft, setSvcDraft] = useState('');
    const [svcErr, setSvcErr] = useState('');
    const [admQ, setAdmQ] = useState('');
    const [admChip, setAdmChip] = useState('all');
    const [bestEver, setBestEver] = useState<{ label: { ar: string; en: string }; count: number } | null>(null);
    const [famForm, setFamForm] = useState<any>({ name: '', color: '' });
    const [famEdit, setFamEdit] = useState<string | null>(null);
    const [famDraft, setFamDraft] = useState<any>(null);
    const [famTeachers, setFamTeachers] = useState<{ cls: string; kind: string; teacher: string; perms?: string }[]>([]);
    // Competition-access grants: extra families an ostaz may SEE in the
    // competition, picked per teacher from «صلاحيات المسابقة» (admin: any
    // family; أمين خدمة: only families inside his stage+branch).
    const [compAccess, setCompAccess] = useState<{ teacher: string; cls: string }[]>([]);
    const [caSel, setCaSel] = useState(false);
    const [caSelT, setCaSelT] = useState<string[]>([]);
    const [caDraft, setCaDraft] = useState<Record<string, boolean>>({});
    const [caSaving, setCaSaving] = useState(false);
    const [todayEvals, setTodayEvals] = useState<Record<string, Record<string, string>>>({});
    const [evalBusy, setEvalBusy] = useState(false);
    // Effective permission for the current user in a family context, mirroring
    // the server: an assignment row of his for (family, type) decides exactly;
    // otherwise his global perms apply. Demo mode (no session) shows all.
    const myUsername = session?.username || '';
    const effCan = (cls: string, kind: 'school' | 'hymn' | null, perm: keyof Perms): boolean => {
        if (!session || session.role === 'admin') return true;
        if (session.leader) return true; // أمين خدمة: authority over every family
        const rows = famTeachers.filter(x => x.cls === cls && x.teacher === myUsername);
        // Strict exclusivity: only his own assignment rows decide — global
        // perms and class binding grant an ordinary ostaz nothing.
        if (!rows.length) return false;
        const has = (r: { perms?: string }) => !r.perms || r.perms === 'all' || r.perms.split(',').map(s => s.trim()).indexOf(perm) !== -1;
        if (kind) { const r = rows.find(x => x.kind === kind); if (r) return has(r); return false; }
        return rows.some(has);
    };
    const [famErr, setFamErr] = useState<string | null>(null);
    const [nuDone, setNuDone] = useState<{ username: string; password?: string; linked?: boolean; generated?: boolean } | null>(null);
    const [kidDone, setKidDone] = useState<{ username: string; password?: string; linked?: boolean; generated?: boolean } | null>(null);
    const [nuOpen, setNuOpen] = useState(false);
    const [nuPicked, setNuPicked] = useState(false);
    const [nuLead, setNuLead] = useState(false);
    const [nuLStage, setNuLStage] = useState('');
    const [nuLSex, setNuLSex] = useState('');
    const [kidAddOpen, setKidAddOpen] = useState(false);
    const [kidGuardPick, setKidGuardPick] = useState<GuardAcct | null>(null);
    const [kidPickOpen, setKidPickOpen] = useState(false);
    const [kidPickQ, setKidPickQ] = useState('');
    const [famAddOpen, setFamAddOpen] = useState(false);
    const famNewTimes = React.useRef<{ l: any[]; err: string | null }>({ l: [], err: null });
    const [famTimesKey, setFamTimesKey] = useState(0);
    const [svcAddOpen, setSvcAddOpen] = useState(false);
    const [marks, setMarks] = useState<Record<string, Mark>>(() => {
        const m: Record<string, Mark> = {};
        KIDS.forEach((k, i) => { m[k.id] = i % 6 === 4 ? null : (i % 7 === 2 ? 'a' : 'p'); });
        return m;
    });
    // Live mirror of marks for async flows + a dirty flag: a background
    // refresh landing mid-marking must never wipe taps it didn't know about.
    const marksRef = React.useRef(marks);
    const marksDirtyRef = React.useRef(false);
    React.useEffect(() => { marksRef.current = marks; });
    // The cached bootstrap copy belongs to ONE account: the username stamped
    // at write time, or the embedded session user for pre-stamp copies. A
    // foreign cache is never rendered (account switching on a shared device).
    const cacheOwner = (c: any): string => String((c && (c.user || (c.data && c.data.user && c.data.user.username))) || '');

    const liveLogin = async (username: string, password: string, remember: boolean): Promise<string | null> => {
        try {
            const r = await apiCall('login', { username, password, remember, withBoot: true });
            if (!r.ok) return r.error === 'blocked' ? t('blockedMsg', lang) : (r.error ? t('wrongCreds', lang) : t('connErrOld', lang));
            const sess: Session = { token: r.token, username: r.user.username, name: r.user.name, nameEn: r.user.nameEn || undefined, role: r.user.role, cls: r.user.cls, perms: Object.fromEntries((r.user.perms || []).map((p: string) => [p, true])), mustChange: r.mustChange, leader: !!r.user.leader, leaderStage: r.user.leaderStage || '', leaderSex: r.user.leaderSex || '' };
            (window as any).__pw = password;
            saveVerifier(username, password, sess).catch(() => {});
            setSession(sess);
            if (r.mustChange) { setMustChange(true); return null; }
            if (sessSaved.ready) setLsSession(sess);
            marksDirtyRef.current = false;
            if (r.boot && r.boot.ok) { applyBootstrap(r.boot); touchVerifier(sess.username); if (cacheSaved.ready) setLsCache({ at: Date.now(), user: sess.username, data: r.boot }); setOffline(false); }
            else await bootstrap(sess);
            setRole(sess.role);
            return null;
        } catch (e: any) {
            // No connection: this device can log in offline only for an account that signed in here
            // online before, and only when the password matches the one checked at that sign-in.
            const uname = username.trim().toLowerCase();
            const chk = await checkVerifier(uname, password);
            if (chk.ok && chk.profile && lsCache && lsCache.data && cacheOwner(lsCache) === uname) {
                const prof = { ...chk.profile, mustChange: false } as Session;
                setSession(prof);
                if (sessSaved.ready) setLsSession(prof);
                applyBootstrap(lsCache.data);
                setOffline(true);
                setRole(prof.role);
                return null;
            }
            if (chk.reason === 'wrong') return t('wrongCreds', lang);
            if (chk.reason === 'expired') return t('connErr', lang) + '\n' + (lang === 'ar' ? 'برجاء تسجيل الدخول مرة واحدة عبر الإنترنت لتجديد الدخول على هذا الجهاز' : 'Sign in once online to renew access on this device');
            return e && e.message === 'old_backend' ? t('connErrOld', lang) : t('connErr', lang) + '\n' + ((e && e.message) || 'offline');
        }
    };
    const applyBootstrap = (r: any) => {
        setTodayIso(r.today);
        if (r.namesEn) { NAMES_EN = r.namesEn; setNamesV(n => n + 1); }
        if (r.staffNamesEn) { STAFF_EN = r.staffNamesEn; setNamesV(n => n + 1); }
        if (r.kid && r.kid.namesEn) { STAFF_EN = r.kid.namesEn; setNamesV(n => n + 1); }
        if (r.hymnLessons) setHymnLessons(r.hymnLessons);
        const liveCls = r.classes && r.classes.length ? r.classes.map((c: any) => ({ id: c.id, name: { ar: c.name, en: nm('class', String(c.id), c.name, 'en') }, color: famColor(c.id, c.color), stage: c.stage || '', year: c.stage === 'حضانة' ? 1 : (c.year || 0), sex: c.sex || '' })) : CLASSES;
        CLASSES_LIVE = liveCls;
        setClsList(liveCls);
        const mapped: Kid[] = (r.kids || []).map((k: any) => ({
            id: k.code, cls: k.cls, sex: k.sex || '', streak: k.streak || 0, note: !!k.note,
            name: { ar: k.name, en: k.nameEn || k.name }, nameEnMissing: !k.nameEn,
            guardian: { ar: k.guardianName, en: k.guardianName },
            birthday: { ar: fmtDay(k.birthday, 'ar'), en: fmtDay(k.birthday, 'en') },
            motherName: k.motherName || '', motherDob: k.motherDob || '', motherPhone: k.motherPhone || '', kidPhone: k.kidPhone || '', coins: k.coins || 0,
            guardianEmail: k.guardianEmail || '', guardianNameEn: k.guardianNameEn || '', siblings: k.siblings || [],
            bdayIso: k.birthday, hist: k.hist || [], phone: k.guardianPhone, noteText: k.note, pts: k.points || 0,
        }));
        setKids(mapped);
        const pts: Record<string, number> = {};
        mapped.forEach(k => { pts[k.id] = k.pts || 0; });
        setPoints(pts);
        const byDate: Record<string, { p: number; n: number }> = {};
        (r.attendance || []).forEach((row: [string, string, string]) => {
            byDate[row[0]] = byDate[row[0]] || { p: 0, n: 0 };
            byDate[row[0]].n++;
            if (row[2] === 'p') byDate[row[0]].p++;
        });
        const dates = Object.keys(byDate).sort().slice(-6);
        if (!dates.length) { setWeek([]); setWeekAbs([]); setWeekLabels({ ar: [], en: [] }); }
        if (dates.length) {
            setWeek(dates.map(d => byDate[d].p));
            setWeekAbs(dates.map(d => byDate[d].n - byDate[d].p));
            setWeekLabels({ ar: dates.map(d => fmtNumDate(d)), en: dates.map(d => fmtNumDate(d)) });
            const ca: Record<string, number> = {};
            liveCls.forEach((c: any) => {
                const codes = new Set(mapped.filter(k => k.cls === c.id).map(k => k.id));
                let p = 0, n = 0;
                (r.attendance || []).forEach((row: [string, string, string]) => { if (codes.has(row[1])) { n++; if (row[2] === 'p') p++; } });
                ca[c.id] = n ? Math.round((p / n) * 100) : 0;
            });
            setClassAtt(ca);
        }
        const byAll: Record<string, number> = {};
        (r.attendance || []).forEach((row: [string, string, string, string?]) => { if (row[2] === 'p' && (!row[3] || row[3] === 'school')) byAll[row[0]] = (byAll[row[0]] || 0) + 1; });
        const be = Object.keys(byAll).sort((a, b2) => byAll[b2] - byAll[a])[0];
        if (be) { const wd = (l: string) => { try { return new Date(be + 'T12:00:00').toLocaleDateString(l, { weekday: 'long' }); } catch { return ''; } }; setBestEver({ label: { ar: (wd('ar-EG') + ' ' + fmtNumDate(be)).trim(), en: (wd('en-GB') + ' ' + fmtNumDate(be)).trim() }, count: byAll[be] }); }
        setAttRows((r.attendance || []) as [string, string, string, string?][]);
        if (r.serviceTypes && r.serviceTypes.length) setSvcTypes(r.serviceTypes);
        const todayMarks: Record<string, Mark> = {};
        mapped.forEach(k => { todayMarks[k.id] = null; });
        const bootKind = attKindRef.current === 'hymn' ? 'hymn' : attKindRef.current;
        (r.attendance || []).forEach((row: [string, string, string, string?]) => { const rk = row[3] || 'school'; if (row[0] === r.today && rk === (bootKind === 'hymn' ? '' : bootKind)) todayMarks[row[1]] = row[2] as Mark; });
        if (bootKind === 'hymn' && r.hymnAtt) Object.keys(r.hymnAtt).forEach(code => { const hx = (r.hymnAtt[code] as any[]).find(x => String(x.d) === r.today); if (hx && code in todayMarks) todayMarks[code] = String(hx.status || 'حاضر') === 'غائب' ? 'a' : 'p'; });
        (lsQueue || []).forEach((op: any) => { if (op && op.type === 'saveAttendance' && op.date === r.today && (op.kind || 'school') === bootKind) Object.assign(todayMarks, op.marks); });
        // Marks tapped while a background refresh was in flight win over the
        // incoming snapshot; untouched kids follow the server.
        if (marksDirtyRef.current) { const cur = marksRef.current; Object.keys(cur).forEach(k => { if (cur[k]) todayMarks[k] = cur[k]; }); marksDirtyRef.current = false; }
        setMarks(todayMarks);
        if (r.users) {
            setUsers(r.users.map((u: any) => ({
                id: u.username, staffId: u.staffId || '', sex: u.sex || '', dob: u.dob || '', name: { ar: u.name, en: u.nameEn || u.name }, nameEnMissing: !u.nameEn && u.role !== 'parent', cls: u.cls, role: u.role, kid: u.kid,
                full: (u.perms || []).length >= 8, blocked: !!u.blocked, leader: !!u.leader, leaderStage: u.leaderStage || '', leaderSex: u.leaderSex || '', act: u.act || { marks: 0, last: '' },
                perms: { ...NO_PERMS, ...Object.fromEntries((u.perms || []).map((p: string) => [p, true])) },
            })));
        }
        if (r.audit) {
            setAudit(r.audit.map((row: [string, string, string, string]) => ({
                ar: `${row[2]}: ${row[3]} (${row[1]})`, en: `${row[2]}: ${row[3]} (${row[1]})`,
                when: { ar: row[0], en: row[0] },
            })));
        }
        if (r.followStatus) setFollowSt(r.followStatus);
        if (r.notifs) { setNotifs({ ...r.notifs, items: sortNotes(r.notifs.items || []) }); setNotifLoaded(true); }
        if (r.hymns) setHymns(r.hymns.map((h: any) => ({ id: h.id, name: h.name })));
        if (r.alertThreshold) { setAlertThreshold(r.alertThreshold); if (!alertDirtyRef.current) setAlertDraft(r.alertThreshold); }
        if (r.alertDecisions) { const m: Record<string, string> = {}; (r.alertDecisions as any[]).forEach((d: any) => { if (d && d.key) m[String(d.key)] = String(d.decision || ''); }); setAlertDec(m); }
        if (r.absenceAcks) setAbsenceAcks(r.absenceAcks);
        if (r.hymnProg) setHymnProg(r.hymnProg);
        if (r.hymnAtt) setHymnAtt(() => { const m: Record<string, { d: string; lesson: string; status: string; g?: string }[]> = {}; Object.keys(r.hymnAtt).forEach(code => { m[code] = (r.hymnAtt[code] as any[]).map(x => ({ d: String(x.d), lesson: String(x.lesson || ''), status: String(x.status || 'حاضر'), g: x.group ? String(x.group) : undefined })); }); return m; });
        if (r.comp && r.comp.name) setCompName(r.comp.name);
        if (r.comps && r.comps.length) setComps(r.comps);
        if (r.questions) setQuestions(r.questions);
        if (r.qcats) setQcats(r.qcats);
        if (r.compPoints) setCompPts(r.compPoints);
        if (r.quizAnswers) setQuizAwards(r.quizAnswers);
        if (r.quizServed) setQuizServed(r.quizServed);
        if (r.quizOutcomes) setQuizOutcomes(r.quizOutcomes);
        if (r.mainRound) setMainRoundPts(r.mainRound);
        if (r.assignIssues) setAssignIssues(r.assignIssues);
        if (r.famTeachers) setFamTeachers(r.famTeachers);
        if (r.compAccess) setCompAccess(r.compAccess);
        if (r.todayEvals) setTodayEvals(r.todayEvals);
        if (r.events) setParentEvents(r.events);
        if (r.commentDates) setParCmtDates(r.commentDates);
        if (r.hymnGroups) setHymnGroups(() => { const m: Record<string, { teacher: string; teacherName: string; kids: string[] }> = {}; (r.hymnGroups as { cls: string; teacher: string; kids: string[] }[]).forEach(g => { const u = (r.users || []).find((x: { username: string; name: string }) => x.username === g.teacher); m[g.cls] = { teacher: g.teacher, teacherName: u ? u.name : g.teacher, kids: g.kids || [] }; }); return m; });
        if (r.kid) setParentKid(r.kid);
        if (r.myKids) setParentMyKids(r.myKids);
        if (r.dates) setParentDates(r.dates);
        if (r.occDates) setParentOcc(r.occDates);
        if (r.occHymnDates) setParentHymnOcc(r.occHymnDates);
        if (r.occPresentDates) setParentPresentOcc(r.occPresentDates);
        if (r.occByType) setParOccByType(r.occByType);
        if (r.serviceTypes && r.serviceTypes.length) setSvcTypes(r.serviceTypes);
    };
    const bootstrap = async (sess: Session, bg: boolean = false, kid?: string) => {
        try {
            const r = await apiCall('bootstrap', { token: sess.token, _bg: bg, ...(kid ? { kid } : {}) });
            if (!r.ok) {
                if (r.error === 'not_logged_in') { try { sessionStorage.setItem('att_kicked', '1'); } catch {} }
                // Session rejected (expired token): back to the login screen,
                // and clear any queued offline saves so they can never replay
                // under a different account on the same device.
                setSession(null); setLsSession(null); setRole(null);
                return;
            }
            applyBootstrap(r);
            touchVerifier(sess.username);
            if (cacheSaved.ready) setLsCache({ at: Date.now(), user: sess.username, data: r });
            setOffline(false);
        } catch {
            if (lsCache && lsCache.data && cacheOwner(lsCache) === sess.username) { applyBootstrap(lsCache.data); setOffline(true); }
        }
    };
    // Restore a previous signed-in session on page load. Sessions still pending a
    // forced password change are dropped: the old password is never kept on the device,
    // so a fresh login is required for them.
    React.useEffect(() => {
        if (!session && lsSession && lsSession.token) {
            if (lsSession.mustChange) { setLsSession(null); return; }
            setSession(lsSession);
            // Open instantly from the last synced copy, then refresh quietly in
            // the background (_bg: no blocking overlay on open). The very first
            // open on a new device has no cache and keeps the blocking load.
            if (lsCache && lsCache.data && cacheOwner(lsCache) === lsSession.username) { applyBootstrap(lsCache.data); bootstrap(lsSession, true); }
            else bootstrap(lsSession);
            setRole(lsSession.role);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);
    // Demo-only screenshot hook: ?shot=<name> auto-enters a role/view (no backend).
    // Stripped from the publish bundle via --define:SHOT_HOOKS=false.
    const reloadDayLog = () => { if (session && session.role !== 'parent') apiCall('dayLog', { token: session.token, date: dayLogDate }).then(r => { if (r && r.ok) setDlData(r); else flashErr('connErr'); }).catch(() => { flashErr('connErr'); }); };
    const loc = useLocation();
    const navigate = useNavigate();
    useEffect(() => { setAq(''); }, [loc.pathname]);
    // Notifications: light poll while the app is visible; push (OneSignal) is linked to the username.
    useEffect(() => {
        if (!session) return;
        const tok = session.token;
        const pull = async () => { if (document.visibilityState !== 'visible' || netPending > 0) return; try { const r = await apiCall('notifList', { token: tok, _bg: true }); if (r && r.ok) setNotifLoaded(true); if (r && r.ok) setNotifs(prev => { const first: any[] = r.items || []; const ids: Record<string, boolean> = {}; first.forEach(x => { ids[x.id] = true; }); const extra = prev.items.slice(first.length).filter(x => !ids[x.id]); return { items: sortNotes([...first, ...extra]), unread: r.unread || 0, more: extra.length ? prev.more : !!r.more }; }); } catch { /* offline */ } };
        const iv = window.setInterval(pull, 120000);
        const vis = () => { const now = Date.now(); if (now - lastPull.current < 45000) return; lastPull.current = now; pull(); };
        document.addEventListener('visibilitychange', vis);
        return () => { window.clearInterval(iv); document.removeEventListener('visibilitychange', vis); };
    }, [session?.token]);
    useEffect(() => {
        if (!session || !PUSH_APP_ID) return;
        const w = window as any; w.OneSignalDeferred = w.OneSignalDeferred || [];
        w.OneSignalDeferred.push(async (OS: any) => {
            try {
                await OS.login(session.username);
                const perm = OS.Notifications.permission;
                setPushState(perm && OS.User.PushSubscription.optedIn ? 'on' : (typeof Notification !== 'undefined' && Notification.permission === 'denied' ? 'blocked' : 'off'));
            } catch { setPushState('na'); }
        });
    }, [session?.username]);
    const enablePush = () => {
        const w = window as any; w.OneSignalDeferred = w.OneSignalDeferred || [];
        w.OneSignalDeferred.push(async (OS: any) => {
            try {
                await OS.Notifications.requestPermission();
                await OS.User.PushSubscription.optIn();
                setPushState(OS.User.PushSubscription.optedIn ? 'on' : (typeof Notification !== 'undefined' && Notification.permission === 'denied' ? 'blocked' : 'off'));
            } catch { setPushState('na'); }
        });
    };
    const markNotifs = async (ids: string[] | 'all') => {
        if (!session) return;
        if (ids === 'all') setLread(localNotes.map(n => n.id));
        setNotifs(n => ({ ...n, items: n.items.map(x => (ids === 'all' || ids.indexOf(x.id) !== -1) ? { ...x, read: true } : x), unread: ids === 'all' ? 0 : Math.max(0, n.unread - ids.filter(i => n.items.some(x => x.id === i && !x.read)).length) }));
        try { await apiCall('notifRead', ids === 'all' ? { token: session.token, all: true, _bg: true } : { token: session.token, ids, _bg: true }); } catch { /* retried next open */ }
    };
    // Next page is fetched quietly while the sheet is open, so "More" shows it instantly.
    const notifNext = useRef<{ off: number; r: any } | null>(null);
    const notifPre = useRef<number>(-1);
    const applyNotifPage = (r: any) => setNotifs(prev => { const have: Record<string, boolean> = {}; prev.items.forEach(x => { have[x.id] = true; }); return { items: sortNotes([...prev.items, ...(r.items || []).filter((x: any) => !have[x.id])]), unread: r.unread || 0, more: !!r.more }; });
    const prefetchNotifs = async (off: number) => {
        if (!session || notifPre.current === off || (notifNext.current && notifNext.current.off === off)) return;
        notifPre.current = off;
        try { const r = await apiCall('notifList', { token: session.token, offset: off, limit: 10, _bg: true }); if (r && r.ok) notifNext.current = { off, r }; } catch { /* the More button fetches normally */ }
        if (notifPre.current === off) notifPre.current = -1;
    };
    React.useEffect(() => { if (notifOpen && notifs.more) void prefetchNotifs(notifs.items.length); }, [notifOpen, notifs.items.length, notifs.more]);
    React.useEffect(() => { if (!notifOpen) { notifNext.current = null; notifPre.current = -1; } }, [notifOpen]);
    const loadMoreNotifs = async () => {
        if (!session || notifMoreBusy) return;
        const off = notifs.items.length;
        const pre = notifNext.current;
        if (pre && pre.off === off) { notifNext.current = null; applyNotifPage(pre.r); return; }
        setNotifMoreBusy(true);
        try {
            const r = await apiCall('notifList', { token: session.token, offset: off, limit: 10, _bg: true });
            if (r && r.ok) applyNotifPage(r);
        } catch { flashErr('connErr'); }
        setNotifMoreBusy(false);
    };
    // Opening the bell counts what is on screen as seen: the badge drops without tapping each one.
    // Rows stay highlighted while the sheet is open so he can still tell which were new.
    React.useEffect(() => {
        if (!notifOpen || !session) return;
        const ids = notifs.items.filter(n => !n.read && (String(n.title || '').trim() || String(n.body || '').trim())).map(n => n.id);
        if (!ids.length) return;
        const h = window.setTimeout(() => { setNotifFresh(f => [...f, ...ids.filter(i => f.indexOf(i) === -1)]); markNotifs(ids); }, 1200);
        return () => window.clearTimeout(h);
    }, [notifOpen, notifs.items]);
    React.useEffect(() => { if (!notifOpen) setNotifFresh([]); }, [notifOpen]);
    // Tap a notification: open the screen where the thing happened.
    const noteTarget = (type: string): (() => void) | null => {
        const adm = role === 'admin';
        const go = (path: string, view?: typeof adminView) => () => { if (view) setAdminView(view); setNotifOpen(false); navigate(path); };
        if (type === 'alert' || type === 'follow' || type === 'address') return adm ? go('/admin', 'follow') : role === 'servant' ? go('/follow') : go('/');
        if (type === 'account') return adm ? go('/admin', 'users') : null;
        if (type === 'birthday' || type === 'bday') return adm ? go('/admin', 'bdays') : go('/');
        if (type === 'comp') return go('/comp');
        if (type === 'assign' || type === 'absent' || type === 'noatt' || type === 'cancel') return go('/');
        return null;
    };
    // Day log loads only when its screen is open: opening the app used to cost
    // a second blocking round-trip for a screen most opens never visit.
    React.useEffect(() => { setDlDataRaw((session && DL_CACHE[session.username + '|' + dayLogDate]) || null); if (session && session.role !== 'parent' && loc.pathname.startsWith('/daylog')) { let live = true; apiCall('dayLog', { token: session.token, date: dayLogDate }).then(r => { if (live && r && r.ok) setDlData(r); else if (live) flashErr('connErr'); }).catch(() => { if (live) flashErr('connErr'); }); return () => { live = false; }; } }, [dayLogDate, session?.token, loc.pathname]);
    React.useEffect(() => {
        if (!SHOT_HOOKS) return;
        if (!API_URL) (window as any).__att = { parent: () => setRole('parent'), admin: () => setRole('admin') };
        const shot = new URLSearchParams(window.location.search).get('shot');
        if (!shot) return;
        if (shot === 'livecheck') {
            (async () => {
                const out: Record<string, unknown> = {};
                try {
                    const lp = await apiCall('login', { username: 'parent1', password: 'ppass' });
                    out.parentLogin = lp.ok === true && lp.user && lp.user.role === 'parent';
                    const bp = await apiCall('bootstrap', { token: lp.token });
                    out.parentBootstrapOwnKidOnly = bp.ok === true && bp.kid && bp.kid.code === 'K001' && !bp.kids && Array.isArray(bp.occDates) && bp.occDates.indexOf('2026-11-20') >= 0;
                    const kd = await apiCall('kidDay', { token: lp.token, date: '2026-11-20' });
                    out.kidDay = kd.ok === true && kd.status === 'p' && !('notes' in kd);
                    const kdNone = await apiCall('kidDay', { token: lp.token, date: '2026-11-05' });
                    out.kidDayNoneNotAbsent = kdNone.ok === true && kdNone.status === 'none';
                    const kdBad = await apiCall('kidDay', { token: lp.token, date: 'x' });
                    out.kidDayBadDateRejected = kdBad.ok === false;
                    const ls = await apiCall('login', { username: 'servant1', password: 'pass1' });
                    const bs = await apiCall('bootstrap', { token: ls.token });
                    out.servantScoped = bs.ok === true && bs.kids.length === 1 && bs.kids[0].code === 'K001';
                    const qa = await apiCall('quizAnswer', { token: ls.token, comp: 'm-book', round: 3, qid: 'ql1', code: 'K001' });
                    const qa2 = await apiCall('quizAnswer', { token: ls.token, comp: 'm-book', round: 3, qid: 'ql1', code: 'K001' });
                    out.quizDedupe = qa.ok === true && qa2.ok === false && qa2.error === 'already_answered';
                    const bs2 = await apiCall('bootstrap', { token: ls.token });
                    out.quizDerived = bs2.compPoints && bs2.compPoints['m-book'] && bs2.compPoints['m-book']['K001'] === 5;
                    const exNoPerm = await apiCall('exportReport', { token: ls.token });
                    const la = await apiCall('login', { username: 'admin', password: 'admin' });
                    const au = await apiCall('addUser', { token: la.token, username: 'exp1', name: 'مصدّر', role: 'servant', cls: 'sky', perms: ['viewAtt', 'export'], tempPassword: 'exppass' });
                    const le0 = await apiCall('login', { username: 'exp1', password: 'exppass' });
                    await apiCall('changePassword', { token: le0.token, oldPassword: 'exppass', newPassword: 'exppass2' });
                    const le = await apiCall('login', { username: 'exp1', password: 'exppass2' });
                    const ex = await apiCall('exportReport', { token: le.token });
                    const exP = await apiCall('exportReport', { token: lp.token });
                    out.exportScoping = exNoPerm.ok === false && au.ok === true && ex.ok === true && ex.kids.length === 1 && exP.ok === false;
                    const dl = await apiCall('dayLog', { token: lp.token, date: '2026-11-20' });
                    out.parentDayLogRejected = dl.ok === false;
                    const hg = await apiCall('setHymnGroup', { token: la.token, cls: 'all', teacher: 'servant1', kids: [] });
                    const ha = await apiCall('setHymnAtt', { token: ls.token, code: 'K002', date: '2026-11-21', group: 'all', present: true, lesson: 'أليلويا' });
                    const haForeign = await apiCall('setHymnAtt', { token: ls.token, code: 'K001', date: '2026-11-21', group: 'mint', present: true, lesson: 'x' });
                    out.hymnAllGroup = hg.ok === true && ha.ok === true && haForeign.ok === false;
                    const xp = await apiCall('ping');
                    out.ping = xp.ok === true;
                } catch (e) { out.error = String(e); }
                const pre = document.createElement('pre');
                pre.id = 'liveout';
                pre.textContent = JSON.stringify(out, null, 2);
                document.body.innerHTML = '';
                document.body.appendChild(pre);
            })();
            return;
        }
        if (API_URL) return;
        if (shot === 'parent') { setRole('parent'); return; }
        setRole('admin');
        if (shot === 'alertdetail' || shot === 'notif' || shot === 'kidguard' || shot === 'addkid' || shot === 'phoneclash') setSession({ token: 'shot', username: 'u5', name: 'أبونا / المسؤول', nameEn: 'Fr. / Admin', role: 'admin', cls: null, perms: { ...ALL_PERMS }, mustChange: false });
        if (shot === 'adminkids') setAdminView('kids');
        if (shot === 'families') setAdminView('families');
        if (shot === 'adminusers') setAdminView('users');
        if (shot === 'hymnkid') setHymnKid(KIDS[0]);
        if (shot === 'stats') window.location.hash = '#/stats';
        if (shot === 'statsack') { window.location.hash = '#/stats'; setTimeout(() => { const k = KIDS.find(x => x.streak >= 4); if (k) ackContact(k); }, 600); }
        if (shot === 'statsconfirm') { window.location.hash = '#/stats'; setTimeout(() => { const k = KIDS.find(x => x.streak >= 4); if (k) setAckConfirmId(k.id); }, 600); }
        if (shot === 'statsperiod') { window.location.hash = '#/stats'; setAbsFrom('2026-10-01'); setAbsTo('2026-10-31'); }
        if (shot === 'settings') setAdminView('settings');
        if (shot === 'alertdetail') { window.location.hash = '#/admin'; const injectK = () => { const id = KIDS[0].id; setKids(ks => ks.map(k => k.id === id ? { ...k, sex: '' } as any : k)); setTimeout(() => setAlertOpenKey('kidnogender:' + id), 500); }; [1200, 3000, 5000, 7500].forEach(d => setTimeout(injectK, d)); }
        if (shot === 'notif') { setTimeout(() => setNotifOpen(true), 400); }
        if (shot === 'kidpage') { setTimeout(() => setSelectedKid(KIDS[0]), 400); }
        if (shot === 'addkid') { window.location.hash = '#/admin'; setAdminView('kids'); setKidAddOpen(true); }
        // Guardian-model shots (his 2026-12-01 redesign): seed demo guardian accounts so the
        // picker, the move panel, the phone clash and the parent flows have data to show.
        const GSEED = ['addkid', 'kidguard', 'phoneclash', 'parentkids', 'parentflag'];
        if (GSEED.indexOf(shot) !== -1) setTimeout(() => setKids(ks => ks.some(x => x.guardianEmail) ? ks : ks.map(x => {
            if (x.id === 'k1') return { ...x, guardianEmail: 'samuel.fouad@gmail.com', guardianNameEn: 'Samuel Fouad', phone: '+201555000001', siblings: [{ code: 'k5', name: 'كاراس فؤاد' }] };
            if (x.id === 'k5') return { ...x, guardianEmail: 'samuel.fouad@gmail.com', guardianNameEn: 'Samuel Fouad', phone: '+201555000001', siblings: [{ code: 'k1', name: 'ماريو صموئيل' }] };
            if (x.id === 'k2') return { ...x, guardianEmail: 'milad.naguib@gmail.com', guardianNameEn: 'Milad Naguib' };
            if (x.id === 'k3') return { ...x, guardianEmail: 'adel.rizk@gmail.com', guardianNameEn: 'Adel Rizk' };
            return x;
        })), 900);
        if (shot === 'kidguard') setTimeout(() => { setSelectedKid({ ...KIDS[0], guardianEmail: 'samuel.fouad@gmail.com', guardianNameEn: 'Samuel Fouad', phone: '+201555000001', siblings: [{ code: 'k5', name: 'كاراس فؤاد' }] }); setTimeout(() => { const b = document.querySelector('[data-testid="guard-move-open"]') as any; if (b) b.click(); }, 600); }, 1100);
        if (shot === 'phoneclash') { window.location.hash = '#/admin'; setAdminView('kids'); setKidAddOpen(true); setTimeout(() => setPhoneClash({ acct: { email: 'samuel.fouad@gmail.com', nameAr: 'أ/ صموئيل فؤاد', nameEn: 'Samuel Fouad', phone: '+201555000001', kids: [{ id: 'k1', name: 'ماريو صموئيل' }, { id: 'k5', name: 'كاراس فؤاد' }] }, email: 'samuel.new@gmail.com' }), 1000); }
        if (shot === 'parentkids' || shot === 'parentflag') { setRole('parent'); setParentMyKids([{ code: 'k1', name: 'ماريو صموئيل' }, { code: 'k5', name: 'كاراس فؤاد' }]); }
        if (shot === 'parentflag') setTimeout(() => setNotMineAsk(true), 700);
        if (shot === 'guardmessy') { setGuardReqs([{ id: 'm1', kind: 'missing', parent: 'samuel.fouad@gmail.com', kidName: 'بتير اشراف ٤ سنين KG', done: false }, { id: 'm2', kind: 'missing', parent: 'samuel.fouad@gmail.com', kidName: 'ميناا يوسف 1 ابتدايى', done: false }, { id: 'm3', kind: 'missing', parent: 'samuel.fouad@gmail.com', kidName: '٤ سنين', done: false }]); setKids(ks => { const k4 = ks.find(x => x.id === 'k4'); if (!k4 || ks.some(x => x.id === 'kdec')) return ks; return [...ks.map(x => x.id === 'k4' ? { ...x, bdayIso: '2022-01-09' } as any : x), { ...k4, id: 'kdec', name: { ar: 'بيتر مجدي', en: 'Peter Maged' }, guardian: { ar: 'أ/ مجدي سمير', en: 'Mr. Maged Samir' }, bdayIso: '2018-06-03', guardianEmail: 'maged.samir@gmail.com' } as any, { ...k4, id: 'kmina', cls: 'yellow', name: { ar: 'مينا يوسف', en: 'Mina Youssef' }, guardian: { ar: 'أ/ يوسف رزق', en: 'Mr. Youssef Rizk' }, bdayIso: '2020-04-01', guardianEmail: 'youssef.rizk@gmail.com' } as any]; }); setAdminView('dcheck'); }
        if (shot === 'guardreqs') { setGuardReqs([{ id: 'rshot1', kind: 'notmine', parent: 'samuel.fouad@gmail.com', kidCode: 'k5', kidName: 'كاراس فؤاد', done: false }, { id: 'rshot2', kind: 'missing', parent: 'samuel.fouad@gmail.com', kidName: 'بيتر أشرف، حوالي ٤ سنين، حضانة، عيلة السماويين', done: false }]); setKids(ks => { const k4 = ks.find(x => x.id === 'k4'); if (!k4 || ks.some(x => x.id === 'kdec')) return ks.map(x => x.id === 'k4' ? { ...x, bdayIso: '2022-01-09' } as any : x); return [...ks.map(x => x.id === 'k4' ? { ...x, bdayIso: '2022-01-09' } as any : x), { ...k4, id: 'kdec', name: { ar: 'بيتر مجدي', en: 'Peter Maged' }, guardian: { ar: 'أ/ مجدي سمير', en: 'Mr. Maged Samir' }, bdayIso: '2018-06-03', guardianEmail: 'maged.samir@gmail.com' } as any]; }); setAdminView('dcheck'); }
        if (shot === 'hymnsall' || shot === 'hymnsalledit') {
            window.location.hash = '#/hymns';
            if (shot === 'hymnsall') setHymnSessCls('all'); else { setHymnGroupEdit('all'); setHgTeacher(hymnGroups['all'] ? hymnGroups['all'].teacher : ''); setHgKids([]); }
            setTimeout(() => {
                const card = document.getElementById('hymn-all-card');
                if (!card) return;
                const shell = card.parentElement;
                if (shell) [...shell.children].forEach(el => { if (el !== card && !el.contains(card)) (el as HTMLElement).style.display = 'none'; });
                window.scrollTo(0, 0);
            }, 300);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);
    const changePw = async (p1: string): Promise<string | null> => {
        if (!session) return null;
        try {
            const r = await apiCall('changePassword', { token: session.token, oldPassword: (window as any).__pw || '', newPassword: p1 });
            if (!r.ok) return r.error === 'weak_password' ? t('passWeak', lang) : r.error === 'default_password' ? t('errPassDefault', lang) : r.error === 'same_password' ? t('errPassSame', lang) : r.error === 'password_too_long' ? t('errPassLong', lang) : t('wrongCreds', lang);
            setMustChange(false);
            if (sessSaved.ready) setLsSession({ ...session, mustChange: false });
            await bootstrap(session);
            setRole(session.role);
            return null;
        } catch { return t('connErr', lang); }
    };
    const dir = lang === 'ar' ? 'rtl' : 'ltr';
    const servantCls = session?.cls || 'sky';
    // An ostaz also sees the families assigned to him, not only his bound class.
    // أمين خدمة sees every family; an ordinary ostaz sees ONLY his assigned
    // families — his bound class no longer grants access by itself.
    // أمين خدمة الشباب covers BOTH boys' and girls' youth families (his rule,
    // voice note 2026-11-26): for شباب leadership the sex scope does not apply.
    const visibleClasses = role === 'admin' ? clsList : session?.leader ? clsList.filter((c: any) => c.stage && c.stage === session.leaderStage && (session.leaderStage === 'شباب' || c.sex === session.leaderSex)) : clsList.filter(c => famTeachers.some(x => x.cls === c.id && x.teacher === myUsername));
    // Competition-only visibility (his Nov 27 follow-up): an ordinary ostaz
    // sees his assigned families PLUS the extra families granted to him from
    // «صلاحيات المسابقة». This widens ONLY competition views — attendance,
    // kids and every other screen keep the strict assignment scope, and the
    // server mirrors it when sending competition points.
    const compVisibleClasses = (role === 'admin' || session?.leader) ? visibleClasses : clsList.filter(c => famTeachers.some(x => x.cls === c.id && x.teacher === myUsername) || compAccess.some(x => x.cls === c.id && x.teacher === myUsername));
    const attClasses = visibleClasses.filter((c: any) => !!c.stage); // unclassified families are never offered for attendance; admin fixes them in Families
    // Mixed youth attendance unions ONLY the شباب families this user can record
    // for (effCan recAtt, school kind) — permissions preserved exactly, and
    // view-only families stay single-family views. Admin passes effCan everywhere.
    const youthRecFams = attClasses.filter((c: any) => c.stage === 'شباب' && effCan(c.id, 'school', 'recAtt'));
    const youthMixedOk = youthRecFams.length >= 2;
    const pickerShown = role === 'admin' || attClasses.length > 1;
    const currentCls = activeCls === YOUTH_MIXED && youthMixedOk ? YOUTH_MIXED : (activeCls === '' ? (pickerShown ? '' : (visibleClasses[0]?.id || servantCls || '')) : (role === 'admin' ? (attClasses.some((c: any) => c.id === activeCls) ? activeCls : (attClasses[0]?.id || activeCls)) : (visibleClasses.some(c => c.id === activeCls) ? activeCls : (visibleClasses[0]?.id || servantCls))));
    const saveHymnGroup = async (clsId: string) => {
        const teacherUser = users.find(x => x.id === hgTeacher);
        if (session) { const r = await runMut('setHymnGroup', { cls: clsId, teacher: hgTeacher, kids: hgKids }); if (!r) return; }
        setHymnGroups(g => ({ ...g, [clsId]: { teacher: hgTeacher, teacherName: teacherUser ? teacherUser.name[lang] : '', kids: hgKids } }));
        setHymnGroupEdit(null);
    };
    const hymnGroupOf = (clsId: string) => hymnGroups[clsId] || null;
    const addHymn = async () => {
        const name = newHymn.trim(); if (!name) return;
        if (session) {
            const r = await runMut('addHymn', { name }, false);
            if (r) setHymns(hs => [...hs, { id: r.id, name }]);
        } else setHymns(hs => [...hs, { id: 'h' + Date.now(), name }]);
        setNewHymn('');
    };
    const inCls = (k: Kid) => currentCls === YOUTH_MIXED ? youthRecFams.some((c: any) => c.id === k.cls) : (currentCls === 'none' ? !k.cls : k.cls === currentCls);
    const classKids = kids.filter(k => inCls(k) && matchQ(k.name[lang], k.id, query));
    const allInClass = kids.filter(inCls);
    const hasUnassigned = kids.some(k => !k.cls);
    // Historical day viewing: past service days (live: from attendance rows; demo: last 6 Fridays).
    const todayStr = session && todayIso ? todayIso : todayLocalIso();
    // Selected service type (falls back to Sunday school if it gets archived).
    const effKind = svcTypes.some(s2 => s2.id === attKind && !s2.archived) ? attKind : 'school';
    const curAttKind = effKind === 'hymn' ? 'school' : effKind;
    const canRecHere = currentCls === YOUTH_MIXED ? (youthMixedOk && effKind === 'school') : effCan(currentCls, effKind === 'hymn' ? 'hymn' : effKind === 'school' ? 'school' : null, 'recAtt');
    const mixedActive = currentCls === YOUTH_MIXED && effKind === 'school';
    const kindOfRow = (r: [string, string, string, string?]) => r[3] || 'school';
    const schoolDates = attRows.length
        ? [...new Set(attRows.filter(r => kindOfRow(r) === 'school').map(r => r[0]))].filter(Boolean).sort().slice(-18)
        : (() => { const out: string[] = []; const d = new Date(todayStr + 'T00:00:00'); while (out.length < 18) { d.setDate(d.getDate() - 1); if (d.getDay() === 5) out.unshift(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`); } return out; })();
    const allDates = curAttKind === 'school' ? schoolDates
        : [...new Set(attRows.filter(r => kindOfRow(r) === curAttKind).map(r => r[0]))].filter(Boolean).sort().slice(-18);
    const pastDates = allDates.filter(d => d !== todayStr).slice(-10);
    const isPast = !!viewDate;
    const viewMarks: Record<string, Mark> = {};
    if (!isPast) Object.assign(viewMarks, marks);
    else if (attRows.length) attRows.forEach(r => { if (r[0] === viewDate && kindOfRow(r) === curAttKind) viewMarks[r[1]] = r[2] as Mark; });
    else kids.forEach(k => { const idx = allDates.indexOf(viewDate); if (idx >= 0) viewMarks[k.id] = k.hist[idx - (allDates.length - k.hist.length)] || null; });
    // Full recorded-day lists for the calendar (hist strips stay aligned to their own caps).
    const visCodes = new Set(kids.map(k => k.id));
    const allDatesFull = attRows.length ? [...new Set(attRows.filter(r => r[2] === 'p' && visCodes.has(r[1]) && kindOfRow(r) === curAttKind).map(r => r[0]))].filter(Boolean).sort() : allDates;
    const hymnDatesFull = [...new Set(kids.reduce((acc: string[], k) => acc.concat((hymnAtt[k.id] || []).filter(x => x.status !== 'غائب').map(x => x.d)), []))].filter(Boolean).sort();
    const calDates = effKind === 'hymn' ? hymnDatesFull : allDatesFull;
    // Hymn mode: marks and history come from the shared hymn-attendance store.
    if (effKind === 'hymn' && isPast) { const vd = viewDate; kids.forEach(k => { const rec = (hymnAtt[k.id] || []).find(x => x.d === vd); viewMarks[k.id] = rec ? (rec.status === 'غائب' ? 'a' : 'p') : null; }); }
    // Present-day count per kid (school attendance), used by the best-attendance
    // podium: live rows when connected, the demo history otherwise.
    const periodEnd = statsPeriod === 'custom' ? stTo : '';
    const periodCut = (() => { if (statsPeriod === 'custom') return stFrom; if (statsPeriod === 'all') return ''; const d = new Date(); if (statsPeriod === 'month') d.setDate(1); else if (statsPeriod === '3m') d.setMonth(d.getMonth() - 3); else d.setFullYear(d.getFullYear() - 1); const p2 = (n: number) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`; })();
    const attCountOf = (k: Kid): number => attRows.length
        ? attRows.filter(r => r[1] === k.id && r[2] === 'p' && kindOfRow(r) === 'school' && (!periodCut || String(r[0]) >= periodCut) && (!periodEnd || String(r[0]) <= periodEnd)).length
        : k.hist.filter(h => h === 'p').length;
    const histOf = (k: Kid): Mark[] => effKind === 'hymn'
        ? (hymnAtt[k.id] || []).slice().sort((a, b) => (a.d < b.d ? -1 : 1)).map(x => (x.status === 'غائب' ? 'a' : 'p') as Mark)
        : (attRows.length ? attRows.filter(r => r[1] === k.id && kindOfRow(r) === curAttKind).sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(r => r[2] as Mark) : k.hist);
    const hymnMarkAtt = (k: Kid, ns: string) => {
        if (isPast) return;
        const date = todayStr;
        setHymnAtt(m => { const arr = (m[k.id] || []).filter(x => x.d !== date); const nx = ns ? [...arr, { d: date, lesson: attLesson, status: ns }] : arr; return { ...m, [k.id]: nx }; });
        if (session) { if (ns) runMut('setHymnAtt', { code: k.id, date, group: k.cls || currentCls, present: ns === 'حاضر', lesson: attLesson }); else runMut('setHymnAtt', { code: k.id, date, group: k.cls || currentCls, clear: true }); }
    };
    const presentCount = allInClass.filter(k => viewMarks[k.id] === 'p').length;
    const stepDay = (dir: 1 | -1) => {
        if (!isPast) { if (dir === -1 && pastDates.length) setViewDate(pastDates[pastDates.length - 1]); return; }
        const i = pastDates.indexOf(viewDate);
        if (dir === -1 && i > 0) setViewDate(pastDates[i - 1]);
        if (dir === 1) { if (i < pastDates.length - 1) setViewDate(pastDates[i + 1]); else setViewDate(''); }
    };
    const runStartOf = (k: Kid) => (k.streak > 0 && schoolDates.length >= k.streak ? schoolDates[schoolDates.length - k.streak] : '');
    const isAcked = (k: Kid) => { const rs = runStartOf(k); const a = absenceAcks[k.id]; return rs !== '' && !!a && a.runStart === rs; };
    const ackContact = async (k: Kid) => {
        const rs = runStartOf(k);
        if (!rs || ackBusy) return;
        setAckBusy(true);
        if (session) {
            try {
                const r = await apiCall('ackAbsence', { token: session.token, code: k.id, runStart: rs });
                if (!r.ok) {
                    if (r.error === 'stale_run') { setSyncMsg(t('ackStale', lang)); refresh(true); } else setSyncMsg(t('noPermGen', lang));
                    setTimeout(() => setSyncMsg(null), 4000); setAckBusy(false); return;
                }
            } catch { setLsQueue(enqueue({ type: 'mut', action: 'ackAbsence', payload: { code: k.id, runStart: rs }, user: session.username })); setOffline(true); setSyncMsg(t('queuedMsg', lang)); setTimeout(() => setSyncMsg(null), 4000); }
        }
        setAckBusy(false);
        setAbsenceAcks(prev => ({ ...prev, [k.id]: { runStart: rs, by: session?.username || 'demo', at: new Date().toISOString().slice(0, 16).replace('T', ' ') } }));
        setAckConfirmId(null);
    };
    const streakKids = kids.filter(k => k.streak >= alertThreshold && !isAcked(k));
    const absFromEff = absFrom || `${todayStr.slice(0, 7)}-01`;
    const absToEff = absTo || todayStr;
    const mostAbsent = [...kids].map(k => {
        let a = 0;
        if (attRows.length) attRows.forEach(rw => { if (rw[1] === k.id && rw[2] === 'a' && kindOfRow(rw) === 'school' && rw[0] >= absFromEff && rw[0] <= absToEff) a++; });
        else k.hist.forEach((h, i) => { const d = allDates[i + (allDates.length - k.hist.length)]; if (h === 'a' && d >= absFromEff && d <= absToEff) a++; });
        return { k, a };
    }).filter(x => x.a > 0).sort((x, y) => y.a - x.a);
    const bestShown = bestEver || (() => { const mx = Math.max(...week, 0); const i = week.indexOf(mx); return { label: { ar: weekLabels.ar[i] || '', en: weekLabels.en[i] || '' }, count: mx }; })();
    const PALETTE = ['#E8735A', '#4FBF9A', '#F2C84B', '#9B7EDE', '#F0A35E', '#C98B3F', '#E8A0BF', '#A3C9A8'];
    const nowLine = { ar: 'دلوقتي', en: 'just now' };
    const refresh = (bg: boolean = false) => { if (session) bootstrap(session, bg); };
    // Single-device rule: quietly confirm the session is still the live one (every 90 s and when the app returns to the foreground).
    React.useEffect(() => {
        if (!session || !API_URL) return;
        const tok = session.token;
        const check = () => { apiCall('session', { token: tok, _bg: true }).then(r => { if (r && r.error === 'not_logged_in') { try { sessionStorage.setItem('att_kicked', '1'); } catch {} setSession(null); setLsSession(null); setRole(null); } }).catch(() => {}); };
        const iv = setInterval(check, 90000);
        const vis = () => { if (document.visibilityState === 'visible' && Date.now() - lastSessChk.current > 45000) { lastSessChk.current = Date.now(); check(); } };
        document.addEventListener('visibilitychange', vis);
        return () => { clearInterval(iv); document.removeEventListener('visibilitychange', vis); };
    }, [session?.token]);
    // If the app stays open across midnight, re-bootstrap so "today" moves on;
    // queued offline saves carry their own date and are never moved.
    React.useEffect(() => {
        if (!session) return;
        const check = () => {
            const nowCairo = new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' });
            if (todayIso && nowCairo !== todayIso) refresh(true);
        };
        const iv = setInterval(check, 60000);
        window.addEventListener('focus', check);
        return () => { clearInterval(iv); window.removeEventListener('focus', check); };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [session, todayIso]);
    // Offline mode: flush queued attendance saves as soon as the connection is back.
    React.useEffect(() => {
        if (!session) return;
        let dead = false;
        const ping = async () => {
            try { const r = await fetch(API_URL + '?action=ping&_=' + Date.now()); return r.ok; } catch { return false; }
        };
        const flush = async () => {
            if (!lsQueue.length) {
                if (offline && (await ping()) && !dead) { setOffline(false); refresh(true); }
                return;
            }
            if (!(await ping())) { if (!dead) setOffline(true); return; }
            try {
                // Queue entries belong to the account that queued them. Other accounts' entries stay
                // on the device untouched; they sync when that account signs in online.
                const mine = readQueue().filter((op: any) => op && op.user && op.user === session.username);
                for (const op of mine) {
                    let r: any;
                    if (op.type === 'saveAttendance') r = await apiCall('saveAttendance', { token: session.token, date: op.date, marks: op.marks, kind: op.kind || 'school', opId: op.id });
                    else if (op.type === 'mut' && op.action) r = await apiCall(op.action, { token: session.token, ...(op.payload || {}), opId: op.id });
                    else { if (op.id) setLsQueue(removeOps([op.id])); continue; }
                    if (r && r.ok) { setLsQueue(removeOps(op.id ? [op.id] : [])); continue; }
                    if (r && r.error === 'not_logged_in') { try { sessionStorage.setItem('att_kicked', '1'); } catch {} setSession(null); setLsSession(null); setRole(null); return; }
                    // Server refused it (permission removed, record gone, stale follow-up run): keep a note, never retry forever.
                    addConflict({ user: op.user, type: op.type, action: op.action || op.type, date: op.date || '', error: r && r.error ? String(r.error) : 'rejected' });
                    setLsQueue(removeOps(op.id ? [op.id] : []));
                    setConflictN(readConflicts().length);
                }
                if (dead) return;
                setOffline(false);
                setQueued(false);
                setSyncMsg(t('syncedMsg', lang));
                setTimeout(() => setSyncMsg(null), 5000);
                refresh(true);
            } catch { if (!dead) setOffline(true); }
        };
        const onOnline = () => { flush(); };
        window.addEventListener('online', onOnline);
        // Only poll while there is something to sync or we believe we are offline.
        const needsPolling = offline || lsQueue.length > 0;
        const iv = needsPolling ? setInterval(flush, 30000) : null;
        if (needsPolling) flush();
        return () => { dead = true; window.removeEventListener('online', onOnline); if (iv) clearInterval(iv); };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [session, lsQueue, lang, offline]);
    const userPermList = (u: SrvUser) => (Object.keys(u.perms) as (keyof Perms)[]).filter(k => u.perms[k]);
    const toggleFull = async (u: SrvUser) => {
        const toFull = !u.full;
        if (session) {
            if (uBusy) return;
            setUBusy(u.id + ':full');
            const r = await runMut('setPerms', { target: u.id, perms: toFull ? permKeys : ['viewAtt', 'recAtt'] }, false);
            setUBusy(null);
            if (r) refresh(true);
            return;
        }
        setUsers(us => us.map(x => x.id === u.id ? { ...x, full: toFull } : x));
        setAudit(a => [{
            ar: `المسؤول غيّر صلاحية ${u.name.ar} لـ ${u.full ? 'تحضير بس' : 'صلاحية كاملة'}`,
            en: `Admin set ${u.name.en} to ${u.full ? 'attendance only' : 'full access'}`,
            when: nowLine,
        }, ...a]);
    };
    const toggleBlock = async (u: SrvUser) => {
        if (session) {
            if (uBusy) return;
            setUBusy(u.id + ':block');
            const r = await runMut('setBlocked', { target: u.id, blocked: !u.blocked }, false);
            setUBusy(null);
            if (r) refresh(true);
            return;
        }
        setUsers(us => us.map(x => x.id === u.id ? { ...x, blocked: !x.blocked } : x));
        setAudit(a => [{
            ar: `المسؤول ${u.blocked ? 'فك حظر' : 'حظر'} ${u.name.ar}`,
            en: `Admin ${u.blocked ? 'unblocked' : 'blocked'} ${u.name.en}`,
            when: nowLine,
        }, ...a]);
    };
    const togglePerm = async (u: SrvUser, k: keyof Perms) => {
        const permName = (T as any)['perm_' + k];
        if (session) {
            if (uBusy) return;
            const next = userPermList(u);
            const i = next.indexOf(k);
            if (i >= 0) next.splice(i, 1); else next.push(k);
            setUBusy(u.id + ':' + k);
            const r = await runMut('setPerms', { target: u.id, perms: next }, false);
            setUBusy(null);
            if (r) refresh(true);
            return;
        }
        setUsers(us => us.map(x => x.id === u.id ? { ...x, perms: { ...x.perms, [k]: !x.perms[k] } } : x));
        setAudit(a => [{
            ar: `المسؤول ${u.perms[k] ? 'شال' : 'أضاف'} صلاحية "${permName.ar}" لـ ${u.name.ar}`,
            en: `Admin ${u.perms[k] ? 'removed' : 'granted'} "${permName.en}" for ${u.name.en}`,
            when: nowLine,
        }, ...a]);
    };
    const [nameEnEdits, setNameEnEdits] = useState<Record<string, string>>({});
    const saveUserName = async (u: SrvUser) => {
        const nmAr = cleanName(nameEdits[u.id] !== undefined ? nameEdits[u.id] : u.name.ar);
        const nmEn = cleanName(nameEnEdits[u.id] !== undefined ? nameEnEdits[u.id] : (u.nameEnMissing ? '' : u.name.en));
        if (u.role !== 'parent') { const nk = nameKey(nmAr, nmEn); if (nk) { flashErr(nk); return; } } else if (!nmAr) { flashErr('errNameArMissing'); return; }
        if (session) {
            if (uBusy) return;
            setUBusy(u.id + ':name');
            const r = await runMut('editUser', { target: u.id, name: nmAr, ...(u.role !== 'parent' ? { nameEn: nmEn } : {}) }, false);
            setUBusy(null);
            if (r) refresh(true);
            return;
        }
        setUsers(us => us.map(x => x.id === u.id ? { ...x, name: { ar: nmAr, en: u.role !== 'parent' ? nmEn : nmAr }, nameEnMissing: false } : x));
    };
    const assignClass = async (u: SrvUser, cls: string | null) => {
        if (session) {
            if (uBusy) return;
            setUBusy(u.id + ':cls');
            const r = await runMut('setClass', { target: u.id, cls }, false);
            setUBusy(null);
            if (r) refresh(true);
            return;
        }
        setUsers(us => us.map(x => x.id === u.id ? { ...x, cls } : x));
        setAudit(a => [{
            ar: `المسؤول عيّن ${u.name.ar} على فصل ${cls ? clsOf(cls).name.ar : 'كل الفصول'}`,
            en: `Admin assigned ${u.name.en} to ${cls ? clsOf(cls).name.en : 'all classes'}`,
            when: nowLine,
        }, ...a]);
    };
    const birthdays = [...kids].filter(k => k.bdayIso && (role !== 'servant' || visibleClasses.some((c: any) => c.id === k.cls)) && daysToBirthday(k.bdayIso) <= 7).sort((a, b) => daysToBirthday(a.bdayIso!) - daysToBirthday(b.bdayIso!)).slice(0, 3);
    const monthBdays = [...kids].filter(k => k.bdayIso && (role !== 'servant' || visibleClasses.some((c: any) => c.id === k.cls)) && daysToBirthday(k.bdayIso) <= 30).sort((a, b) => daysToBirthday(a.bdayIso!) - daysToBirthday(b.bdayIso!));
    const bdayAll = [...kids].filter(k => k.bdayIso).sort((a, b) => daysToBirthday(a.bdayIso!) - daysToBirthday(b.bdayIso!)).slice(0, 10);
    const weekTotal = week.reduce((s, v) => s + v, 0);
    const avg = week.length ? Math.round(weekTotal / week.length) : 0;
    const best = week.length ? Math.max(...week) : 0;
    const ar = lang === 'ar';
    const bestLabel = week.length ? (weekLabels[lang][Math.max(week.indexOf(best), 0)] || weekLabels[lang][weekLabels[lang].length - 1] || '') : '';
    const reportBody = <>
        <div className="att-section-t">{ar ? 'تقرير الحضور' : 'Attendance report'}</div>
        {week.length === 0
            ? <div className="att-sub">{ar ? 'لسه مفيش حضور متسجل. التقرير هيظهر بعد أول تسجيل.' : 'No attendance recorded yet. The report appears after the first recording.'}</div>
            : <>
                <div className="att-sub">{ar ? `آخر ${num(week.length, lang)} أيام اتسجل فيها حضور (كل الخدمات مع بعض)` : `Last ${week.length} days attendance was recorded (all services together)`}</div>
                <div className="att-rep-boxes">
                    <div className="att-rep-box"><div className="att-rep-bl">{ar ? 'متوسط الحاضرين في اليوم' : 'Average present per day'}</div><div className="att-rep-v">{num(avg, lang)} <small>{ar ? 'طفل' : 'kids'}</small></div><div className="att-rep-s">{ar ? `من ${num(kids.length, lang)} طفل مسجل` : `of ${kids.length} registered`}</div></div>
                    <div className="att-rep-box"><div className="att-rep-bl">{ar ? 'أكتر يوم حضور' : 'Best day'}</div><div className="att-rep-v">{num(best, lang)} <small>{ar ? 'طفل' : 'kids'}</small></div><div className="att-rep-s"><span dir="ltr" style={{ unicodeBidi: 'isolate' }}>{num(bestLabel, lang)}</span></div></div>
                </div>
                <div className="att-tbl">
                    <div className="att-tbl-h"><span>{ar ? 'اليوم' : 'Day'}</span><span>{ar ? 'حضروا' : 'Present'}</span><span>{ar ? 'غابوا' : 'Absent'}</span></div>
                    {week.map((v, i) => <div className="att-tbl-r" key={i}><span dir="ltr" style={{ unicodeBidi: 'isolate', textAlign: 'start' }}>{num(weekLabels[lang][i] || '', lang)}</span><b style={{ color: 'var(--green)' }}>{num(v, lang)}</b><b style={{ color: 'var(--red)' }}>{num(weekAbs[i] || 0, lang)}</b></div>)}
                </div>
            </>}
        <div className="att-section-t" style={{ fontSize: 14, marginTop: 6 }}>{ar ? 'عدد الأطفال في كل أسرة' : 'Kids in each family'}</div>
        <div className="att-tbl">
            <div className="att-tbl-h" style={{ gridTemplateColumns: '1fr auto' }}><span>{ar ? 'الأسرة' : 'Family'}</span><span>{ar ? 'الأطفال' : 'Kids'}</span></div>
            {clsList.map(c => <div className="att-tbl-r" style={{ gridTemplateColumns: '1fr auto' }} key={c.id}><span style={{ display: 'flex', alignItems: 'center', gap: 8 }}><span className="att-dot" style={{ background: c.color, width: 9, height: 9 }} />{c.name[lang]}</span><b>{num(kids.filter(k => k.cls === c.id).length, lang)}</b></div>)}
        </div>
    </>;

    const mark = (id: string, v: Mark) => { if (isPast) return; marksDirtyRef.current = true; setMarks(m => ({ ...m, [id]: m[id] === v ? null : v })); setSaved(false); setQueued(false); };

    const attendance = <div className="att-shell">
        <div className="att-topbar">
            <div>
                <div className="att-title" style={{ fontSize: 20 }}>{isPast ? t('pastTitle', lang) : t('today', lang)}</div>
                <div className="att-sub">{fmtFull(isPast ? viewDate : todayStr, lang)}</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 3, flexWrap: 'wrap', minWidth: 0 }}>
                    <span style={{ fontWeight: 800, fontSize: 17, color: 'var(--title)', overflowWrap: 'break-word', minWidth: 0 }}>{currentCls === '' ? t('pickFamilyFirst', lang) : <><span className="att-dot" style={{ background: mixedActive ? 'var(--orange)' : clsOf(currentCls).color, width: 11, height: 11, display: 'inline-block', marginInlineEnd: 5 }} />{mixedActive ? t('allYouth', lang) : (lang === 'ar' ? `أسرة ${clsOf(currentCls).name[lang]}` : `${clsOf(currentCls).name[lang]} family`)}</>}</span>
                    {!mixedActive && currentCls !== '' && <span className="att-sub" style={{ overflowWrap: 'break-word', minWidth: 0 }}>{[(((clsOf(currentCls) as any).stage || '') ? ((PICK_STAGES.find(x => x.ar === (clsOf(currentCls) as any).stage) as any)?.[lang] || (clsOf(currentCls) as any).stage) : ''), trData((clsOf(currentCls) as any).sex || '', lang), (((clsOf(currentCls) as any).stage === 'شباب' && Number((clsOf(currentCls) as any).year) > 0) ? (lang === 'ar' ? `دفعة ${num((clsOf(currentCls) as any).year, lang)}` : `Cohort ${(clsOf(currentCls) as any).year}`) : '')].filter(Boolean).join(' · ')}</span>}
                </div>
                {mixedActive && <div className="att-sub" style={{ marginTop: 2, overflowWrap: 'break-word', lineHeight: 1.6 }}>{youthRecFams.map((c: any) => c.name[lang] + (Number(c.year) > 0 ? (lang === 'ar' ? ` (دفعة ${num(c.year, lang)})` : ` (cohort ${c.year})`) : '')).join(' + ')}</div>}
            </div>
            <button type="button" className="att-iconbtn" onClick={() => setQrOpen(true)} aria-label="QR" style={{ color: 'var(--orange)', background: 'var(--surface)', border: '1.5px solid var(--line)' }}>{I.qr}</button>
        </div>
        {schedD && session && role !== 'parent' && <TodayBanner lang={lang} d={schedD} classes={clsList as any} role={role || ''} kind={effKind} kids={kids as any} attRows={attRows as any} onOpen={() => setSchedOpen(0)} />}
        <div>
            <div className="att-sub" style={{ fontWeight: 700, marginBottom: 2 }}>{t('pickKind', lang)}</div>
            <div className="att-chips">
            {svcTypes.filter(s2 => !s2.archived).map(s2 => <button key={s2.id} type="button" className={effKind === s2.id ? 'att-chip on' : 'att-chip'} onClick={() => { setAttKind(s2.id); setViewDate(''); if (s2.id !== 'school' && activeCls === YOUTH_MIXED && youthRecFams.length) setActiveCls(youthRecFams[0].id); { const tm: Record<string, Mark> = {}; kids.forEach(k => { tm[k.id] = null; }); if (s2.id === 'hymn') kids.forEach(k => { const hx = (hymnAtt[k.id] || []).find(x => x.d === todayStr); if (hx) tm[k.id] = hx.status === 'غائب' ? 'a' : 'p'; }); else attRows.forEach(rw => { if (rw[0] === todayStr && kindOfRow(rw) === s2.id) tm[rw[1]] = rw[2] as Mark; }); setMarks(tm); setSaved(false); setQueued(false); } }}>{nm('svc', s2.id, s2.name, lang)}</button>)}
            </div>
        </div>
        {pickerShown && <FamilyPicker classes={attClasses} current={currentCls} onPick={setActiveCls} lang={lang} allStages={role === 'admin'} mixedOn={currentCls === YOUTH_MIXED} extraFor="شباب" extra={effKind === 'school' && youthMixedOk ? <button type="button" className={currentCls === YOUTH_MIXED ? 'att-chip on' : 'att-chip'} onClick={() => setActiveCls(currentCls === YOUTH_MIXED ? (youthRecFams[0]?.id || 'sky') : YOUTH_MIXED)}>{t('allYouth', lang)}</button> : null} />}
        {visibleClasses.length > 0 && visibleClasses.some((c: any) => !c.stage) && (role === 'admin' || attClasses.length === 0) && <div className="att-banner" style={{ color: 'var(--title)' }}>{I.warn}<div style={{ flex: 1 }}>{role === 'admin' ? t('unclassHintAdmin', lang) : t('unclassHintUser', lang)}</div></div>}
        {(pastDates.length > 0 || calDates.length > 0) && <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {attKind === 'school' && pastDates.length > 0 && <button type="button" className="att-iconbtn" onClick={() => stepDay(-1)} disabled={isPast && pastDates.indexOf(viewDate) === 0} style={lang === 'ar' ? {} : { transform: 'scaleX(-1)' }}>{I.back}</button>}
            <div style={{ flex: 1, textAlign: 'center', fontSize: 13, fontWeight: 700, color: 'var(--title)' }}>{fmtFull(isPast ? viewDate : todayStr, lang)}</div>
            {attKind === 'school' && pastDates.length > 0 && <button type="button" className="att-iconbtn" onClick={() => stepDay(1)} disabled={!isPast} style={lang === 'ar' ? { transform: 'scaleX(-1)' } : {}}>{I.back}</button>}
            <button type="button" className={calOpen ? 'att-mini' : 'att-mini att-mini-ghost'} onClick={() => setCalOpen(o => !o)}>{t('calOpen', lang)}</button>
        </div>}
        {calOpen && <div className="att-card">{calDates.length ? <DayCalendar dates={calDates} selected={isPast ? viewDate : todayStr} lang={lang} onPick={d => { setViewDate(d === todayStr ? '' : d); setCalOpen(false); }} /> : <div className="att-sub">{t('calNoDays', lang)}</div>}</div>}
        {isPast && <div className="att-banner" style={{ background: 'color-mix(in srgb, var(--orange) 16%, var(--bg))', color: 'var(--title)' }}>{I.warn}<div style={{ flex: 1 }}>{t('pastDay', lang)}</div><button type="button" className="att-mini att-mini-ghost" onClick={() => setViewDate('')}>{t('backToday', lang)}</button></div>}
        {currentCls !== '' && <div className="att-summary">
            <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontWeight: 800, fontSize: 15, whiteSpace: 'nowrap' }}>{num(presentCount, lang)} {t('presentOf', lang)} {num(allInClass.length, lang)}</div>
            <div style={{ fontSize: 12, opacity: .85 }}>{isPast ? fmtFull(viewDate, lang) : `${t('savingFor', lang)} ${fmtFull(todayStr, lang)}`}</div>
            </div>
        {!isPast && (currentCls === YOUTH_MIXED ? mixedActive : canRecHere) && allInClass.length > 0 && <button type="button" className="att-chip att-markall" data-testid="mark-all" onClick={() => { marksDirtyRef.current = true; setMarks(m => { const n = { ...m }; classKids.forEach(k => { n[k.id] = 'p'; }); return n; }); setSaved(false); setQueued(false); }}>{lang === 'ar' ? '✓ حضّر الكل' : '✓ Mark all present'}</button>}
        </div>}
        {session && role !== 'admin' && visibleClasses.length === 0 && <div className="att-card" style={{ textAlign: 'center', color: 'var(--muted)', fontSize: 13 }}>{t('noClassesForYou', lang)}</div>}
        {<div className="att-search">{I.search}<input value={query} onChange={e => setQuery(e.target.value)} placeholder={t('searchPh', lang)} /></div>}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14, color: 'var(--muted)', padding: '0 4px', flexWrap: 'wrap' }}>
            <span style={{ fontWeight: 700 }}>{t('histLegend', lang)}:</span>
            <span style={{ width: 16, height: 16, borderRadius: 5, background: 'var(--green)', display: 'inline-block' }} />
            <span>{t('histP', lang)}</span>
            <span style={{ width: 16, height: 16, borderRadius: 5, background: '#F6E7E4', border: '1px solid var(--red)', display: 'inline-block' }} />
            <span>{t('histA', lang)}</span>
            <span>({t('histDir', lang)})</span>
        </div>
        {classKids.map(k => {
            const c = clsOf(k.cls);
            const kidRec = currentCls === YOUTH_MIXED ? (mixedActive && effCan(k.cls, 'school', 'recAtt')) : canRecHere;
            return <div className="att-kid" key={k.id}>
                <button type="button" className="att-avatar" style={{ background: c.color }} onClick={() => setSelectedKid(k)}>{k.name[lang][0]}</button>
                <div className="att-kidname">
                    <button type="button" onClick={() => setSelectedKid(k)}>{k.name[lang]}</button><IdTag id={k.id} />
                    <div className="att-kidclass"><span className="att-dot" style={{ background: c.color, width: 7, height: 7 }} />{c.name[lang]}{k.streak >= alertThreshold ? ` · ⚠ ${num(k.streak, lang)}` : ''}</div>
                    <div style={{ display: 'flex', gap: 3, marginTop: 4 }}>{histOf(k).slice(-5).map((h, i) => <span key={i} style={{ width: 12, height: 12, borderRadius: 4, background: h === 'p' ? 'var(--green)' : h === 'a' ? '#F6E7E4' : 'var(--line)', border: h === 'a' ? '1px solid var(--red)' : 'none' }} />)}</div>
                </div>
                <button type="button" disabled={isPast || !kidRec} className={viewMarks[k.id] === 'p' ? 'att-mark att-p-on' : 'att-mark att-p-off'} onClick={() => mark(k.id, 'p')}>{t('present', lang)}{viewMarks[k.id] === 'p' ? ' ✓' : ''}</button>
                <button type="button" disabled={isPast || !kidRec} className={viewMarks[k.id] === 'a' ? 'att-mark att-a-on' : 'att-mark att-a-off'} onClick={() => mark(k.id, 'a')}>{t('absent', lang)}{viewMarks[k.id] === 'a' ? ' ✕' : ''}</button>
            </div>;
        })}
        {classKids.length === 0 && allInClass.length > 0 && <Empty ic={I.search || I.warn} text={t('noSearchResults', lang)} />}
        {saved && currentCls !== '' && <div className="att-saved">{I.check}{t('savedOk', lang)} · {num(presentCount, lang)}/{num(allInClass.length, lang)}</div>}
        {queued && currentCls !== '' && <div className="att-saved" style={{ background: 'var(--orange)' }}>{I.check}{t('queuedMsg', lang)}</div>}
        {!isPast && currentCls !== '' && (currentCls === YOUTH_MIXED ? mixedActive : canRecHere) && <button type="button" className="att-btn att-btn-orange att-attsave" disabled={saveBusy} style={saveBusy ? { opacity: 0.6 } : {}} onClick={() => askConfirm('save', async () => {
            if (session) {
                if (saveBusy) return;
                const m: Record<string, string> = {};
                allInClass.forEach(k => { if (marks[k.id]) m[k.id] = marks[k.id]!; });
                setSaveBusy(true);
                try {
                    let r: any;
                    if (effKind === 'hymn') {
                        // Hymns: one server write per kid (same store as before), all-or-report.
                        r = { ok: true };
                        for (const k of allInClass) {
                            const cur = (hymnAtt[k.id] || []).find(x => x.d === todayIso);
                            const was = cur ? (cur.status === 'غائب' ? 'a' : 'p') : null;
                            const now2 = marks[k.id] || null;
                            if (was === now2) continue;
                            const rr = await apiCall('setHymnAtt', now2 ? { token: session.token, code: k.id, date: todayIso, group: k.cls || currentCls, present: now2 === 'p', lesson: '' } : { token: session.token, code: k.id, date: todayIso, group: k.cls || currentCls, clear: true });
                            if (!rr || !rr.ok) { r = rr || { ok: false }; break; }
                        }
                    } else r = await apiCall('saveAttendance', { token: session.token, date: todayIso, marks: m, kind: currentCls === YOUTH_MIXED ? 'school' : effKind });
                    if (r && r.ok) {
                        setSaved(true); setQueued(false); setOffline(false);
                        refresh(true);
                    } else {
                        flashErr(r && r.error === 'no_permission' ? 'noPermGen' : 'connErr');
                    }
                } catch {
                    setLsQueue(enqueue({ type: 'saveAttendance', date: todayIso, marks: m, kind: currentCls === YOUTH_MIXED ? 'school' : effKind, user: session ? session.username : '' }));
                    setQueued(true); setSaved(false); setOffline(true);
                }
                setSaveBusy(false);
            } else setSaved(true);
        }, lang === 'ar' ? `هتحفظ الحضور: ${num(allInClass.filter(k => marks[k.id] === 'p').length, lang)} حاضر، ${num(allInClass.filter(k => marks[k.id] === 'a').length, lang)} غايب، ${num(allInClass.filter(k => !marks[k.id]).length, lang)} من غير تسجيل. متأكد؟` : `Save attendance: ${allInClass.filter(k => marks[k.id] === 'p').length} present, ${allInClass.filter(k => marks[k.id] === 'a').length} absent, ${allInClass.filter(k => !marks[k.id]).length} not marked?`)}>{saveBusy ? t('saving', lang) : t('save', lang)}</button>}

    </div>;

    const stats = <div className="att-shell">
        <div className="att-topbar"><div className="att-title" style={{ fontSize: 20 }}>{t('stats', lang)}</div>{role === 'admin' && <span className="att-chip" style={{ border: 'none', background: 'var(--chip)' }}>{I.sheet}{t('sheetBadge', lang)}</span>}</div>
        {role !== 'parent' && <FollowUpSection kids={kids} attRows={attRows as any} lang={lang} clsInfo={(id: string) => ({ name: clsOf(id).name, color: clsOf(id).color })} num={(n: number | string) => num(n, lang)} who={session ? (session.name || session.username) : ''} />}
        <div className="att-chips" data-testid="stats-period">{([['month', lang === 'ar' ? 'الشهر ده' : 'This month'], ['3m', lang === 'ar' ? 'آخر ٣ شهور' : 'Last 3 months'], ['year', lang === 'ar' ? 'السنة' : 'This year'], ['all', lang === 'ar' ? 'كل الفترات' : 'All time'], ['custom', lang === 'ar' ? 'فترة مخصصة' : 'Custom range']] as const).map(([v, l]) => <button key={v} type="button" className={statsPeriod === v ? 'att-chip on' : 'att-chip'} data-testid={'stp-' + v} onClick={() => setStatsPeriod(v)}>{l}</button>)}</div>
        {statsPeriod === 'custom' && <div className="att-card" data-testid="stats-custom" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', gap: 10 }}>
                <div className="att-field" style={{ flex: 1 }}><label>{t('periodFrom', lang)}</label><DateInput value={stFrom} max={stTo || todayStr} onChange={e => setStFrom(e.target.value)} /></div>
                <div className="att-field" style={{ flex: 1 }}><label>{t('periodTo', lang)}</label><DateInput value={stTo} min={stFrom || undefined} onChange={e => setStTo(e.target.value)} /></div>
            </div>
            <div className="att-sub">{stFrom || stTo ? (lang === 'ar' ? 'الأرقام تحت على الفترة دي: ' : 'Numbers below use this period: ') + (stFrom ? fmtDmy(stFrom) : '...') + ' - ' + (stTo ? fmtDmy(stTo) : '...') : (lang === 'ar' ? 'اختار تاريخ البداية والنهاية. كل الأيام متاحة.' : 'Pick a start and an end date. Every day is selectable.')}</div>
            {(stFrom || stTo) && <button type="button" className="att-chip" data-testid="stats-custom-clear" onClick={() => { setStFrom(''); setStTo(''); }}>{lang === 'ar' ? 'مسح' : 'Clear'}</button>}
        </div>}
        <div className="att-stats3">
            <div className="att-stat">{week.length > 0 ? <div className="att-stat-v" style={{ color: 'var(--green)' }}>{num(week[week.length - 1], lang)}</div> : <div className="att-stat-v" style={{ color: 'var(--muted)', fontSize: 15, lineHeight: '30px' }}>{ar ? 'لسه مفيش تسجيل' : 'Nothing recorded yet'}</div>}<div className="att-stat-l">{ar ? 'حضروا آخر مرة' : 'Present last time'}</div>{week.length > 0 && <div className="att-stat-s">{week[week.length - 1] <= kids.length ? (ar ? `من ${num(kids.length, lang)} مسجل` : `of ${kids.length} registered`) : (ar ? 'في كل الخدمات' : 'across all services')}</div>}</div>
            <div className="att-stat"><div className="att-stat-v" style={{ color: 'var(--title)' }}>{num(kids.length, lang)}</div><div className="att-stat-l">{t('kidsCount', lang)}</div></div>
            <div className="att-stat"><div className="att-stat-v" style={{ color: 'var(--orange)' }}>{num(streakKids.length, lang)}</div><div className="att-stat-l">{t('alertCount', lang)}</div><div className="att-stat-s">{ar ? 'غابوا مرات ورا بعض' : 'missed in a row'}</div></div>
        </div>
        {schedD && role !== 'parent' && <NotRecStats lang={lang} d={schedD} classes={clsList as any} kids={kids as any} attRows={attRows as any} periodCut={periodCut} periodEnd={periodEnd} scope={role === 'admin' ? null : schedD.mine} />}
        {(() => {
            // Best-attendance podium: top 3 kids by school present-days.
            const pool = (attTopCls === 'all' ? kids : kids.filter(k => k.cls === attTopCls))
                .map(k => ({ k, n: attCountOf(k) }))
                .filter(x => x.n > 0)
                .sort((a, b) => b.n - a.n || a.k.name[lang].localeCompare(b.k.name[lang], 'ar'))
                .slice(0, 3);
            if (!pool.length) return null;
            const pod = [
                { medal: '#F5B921', deep: '#B8860B', lbl: t('compGold', lang), av: 76, ped: 62, crown: true },
                { medal: '#C9D3E0', deep: '#8E99A8', lbl: t('compSilver', lang), av: 58, ped: 42, crown: false },
                { medal: '#E0965A', deep: '#B06A3B', lbl: t('compBronze', lang), av: 58, ped: 32, crown: false },
            ];
            const seq = [1, 0, 2].filter(i => pool[i]);
            return <div className="att-card" style={{ padding: 12 }}>
                <div className="att-section-t" style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--orange)' }}>{I.trophy}{t('attBestTitle', lang)}</div>
                <div style={{ fontSize: 10, color: 'var(--muted)', marginTop: -4, marginBottom: 8 }}>{t('attBestSub', lang)}</div>
                <div style={{ marginBottom: 10 }}><FamChips lang={lang} value={attTopCls} onChange={setAttTopCls} allLabel={t('allClasses', lang)} opts={visibleClasses.map(cc => ({ id: cc.id, name: cc.name[lang], color: cc.color, count: kids.filter(k => k.cls === cc.id).length }))} /></div>
                <div style={{ background: 'linear-gradient(180deg,#24385A 0%,#15263F 70%,#101E33 100%)', borderRadius: 20, padding: '18px 8px 0', display: 'flex', alignItems: 'flex-end', gap: 4, position: 'relative', overflow: 'hidden', boxShadow: '0 6px 18px rgba(16,30,51,.35)' }}>
                    <span style={{ position: 'absolute', top: 8, left: 14, color: 'rgba(255,255,255,.35)', fontSize: 13 }}>✦</span>
                    <span style={{ position: 'absolute', top: 26, right: 18, color: 'rgba(255,255,255,.25)', fontSize: 10 }}>✦</span>
                    <span style={{ position: 'absolute', top: 12, left: '46%', color: 'rgba(245,185,33,.5)', fontSize: 11 }}>✦</span>
                    {seq.map(idx => { const { k, n } = pool[idx]; const m = pod[idx]; return <div key={k.id} onClick={() => setSelectedKid(k)} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end', cursor: 'pointer', minWidth: 0 }}>
                        {m.crown && <svg width="40" height="26" viewBox="0 0 40 26" style={{ marginBottom: -2, filter: 'drop-shadow(0 2px 6px rgba(245,185,33,.8))' }}><path d="M3 22 L7 7 L14 14 L20 3 L26 14 L33 7 L37 22 Z" fill="#F5B921" stroke="#B8860B" strokeWidth="1.5" strokeLinejoin="round" /><rect x="3" y="22" width="34" height="3.5" rx="1.7" fill="#F5B921" stroke="#B8860B" /><circle cx="7" cy="5.5" r="2" fill="#FFE9A8" /><circle cx="20" cy="2" r="2.2" fill="#FFE9A8" /><circle cx="33" cy="5.5" r="2" fill="#FFE9A8" /></svg>}
                        <div className="att-avatar" style={{ width: m.av, height: m.av, fontSize: Math.round(m.av * 0.4), margin: 0, background: clsOf(k.cls).color, border: '3px solid ' + m.medal, boxShadow: '0 0 0 2px rgba(255,255,255,.18), 0 0 16px 2px ' + m.medal + '99' }}>{k.name[lang][0]}</div>
                        <div style={{ width: 26, height: 26, borderRadius: '50%', background: 'linear-gradient(180deg,' + m.medal + ',' + m.deep + ')', color: '#fff', fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, marginTop: -13, border: '2px solid #fff', position: 'relative', zIndex: 1, boxShadow: '0 2px 5px rgba(0,0,0,.35)' }}>{num(idx + 1, lang)}</div>
                        <div style={{ fontWeight: 800, fontSize: 12.5, color: '#fff', marginTop: 4, maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{k.name[lang]}</div>
                        <div style={{ fontSize: 9.5, color: 'rgba(255,255,255,.72)', textAlign: 'center', lineHeight: 1.3, maxWidth: '100%' }}>{kidWho(k, lang)}</div>
                        <div style={{ fontWeight: 800, fontSize: 13.5, color: m.medal }}>{num(n, lang)} <span style={{ fontSize: 10, fontWeight: 600 }}>{t('attDaysUnit', lang)}</span></div>
                        <div style={{ fontSize: 10.5, fontWeight: 700, color: m.medal, opacity: .85 }}>{m.lbl}</div>
                        <div style={{ width: '86%', height: m.ped, marginTop: 6, borderRadius: '10px 10px 0 0', background: 'linear-gradient(180deg,' + m.medal + '59,' + m.medal + '1A)', border: '1px solid ' + m.medal + '66', borderBottom: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <span style={{ fontSize: m.crown ? 26 : 20, fontWeight: 800, color: 'rgba(255,255,255,.9)', textShadow: '0 1px 3px rgba(0,0,0,.4)' }}>{num(idx + 1, lang)}</span>
                        </div>
                    </div>; })}
                </div>
            </div>;
        })()}
        <div className="att-card">
            <div className="att-section-t">{ar ? 'الحاضرين في آخر مرات' : 'Present, last few days'}</div>
            <div className="att-sub" style={{ marginBottom: 6 }}>{ar ? 'كل عمود يوم اتسجل فيه حضور. الرقم فوقه عدد الأطفال الحاضرين، والتاريخ تحته.' : 'Each bar is a day attendance was recorded. The number on top is how many kids were present, the date is below.'}</div>
            {week.length === 0 && <div className="att-sub" style={{ padding: '14px 0', textAlign: 'center' }}>{ar ? 'لسه مفيش حضور متسجل' : 'No attendance recorded yet'}</div>}
            <div className="att-bars" style={week.length === 0 ? { display: 'none' } : undefined}>
                {week.map((v, i) => <div className="att-bar" key={i}>
                    <div className="att-bar-n">{num(v, lang)}</div>
                    <div className="att-bar-col" style={{ height: v * 1.05 }} />
                    <BarDate label={weekLabels[lang][i]} lang={lang} />
                </div>)}
            </div>
        </div>
        <div className="att-card">
            <div className="att-section-t" style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--orange)' }}>{I.warn}{t('bdTitle', lang)}</div>
            {birthdays.map(k => <div className="att-rowline" key={k.id}>
                <div className="att-avatar" style={{ width: 34, height: 34, fontSize: 13, background: clsOf(k.cls).color }}>{k.name[lang][0]}</div>
                <div style={{ flex: 1 }}>{k.name[lang]}</div>
                <div style={{ color: 'var(--muted)', fontSize: 12 }}>{k.birthday[lang]} · {ageLabel(k.bdayIso, cairoTodayIso(), lang, n => num(n, lang))}</div>
            </div>)}
            {birthdays.length === 0 && <div className="att-sub">{t('noBdaysWeek', lang)}</div>}
        </div>
        <div className="att-search">{I.search}<input data-testid="stats-search" value={aq} onChange={e => setAq(e.target.value)} placeholder={t('searchPh', lang)} /></div>
        <div className="att-card">
            <div className="att-section-t" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>{I.gift}{t('bdMonth', lang)}</div>
            {monthBdays.filter(k => matchQ(k.name[lang], k.id, aq)).map(k => <div className="att-rowline" key={k.id}>
                <div className="att-avatar" style={{ width: 34, height: 34, fontSize: 13, background: clsOf(k.cls).color }}>{k.name[lang][0]}</div>
                <div style={{ flex: 1 }}>{k.name[lang]}</div>
                <div style={{ color: 'var(--muted)', fontSize: 12 }}>{k.birthday[lang]} · {ageLabel(k.bdayIso, cairoTodayIso(), lang, n => num(n, lang))}</div>
            </div>)}
            {monthBdays.length === 0 && <div className="att-sub">{t('noBdays30', lang)}</div>}
        </div>
        <div className="att-card">
            <div className="att-section-t" style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--red)' }}>{I.warn}{lang === 'ar' ? `غابوا ${num(alertThreshold, lang)} مرات ورا بعض` : `Missed ${alertThreshold} in a row`}</div>
            {streakKids.filter(k => matchQ(k.name[lang], k.id, aq)).map(k => <div className="att-rowline att-streak-row" key={k.id}>
                <span className="att-dot" style={{ background: clsOf(k.cls).color, width: 9, height: 9, flex: 'none' }} />
                <div className="att-streak-name">{k.name[lang]}</div>
                <div className="att-streak-cls">{clsOf(k.cls).name[lang]}</div>
                <span className="att-streak-br" />
                {k.motherPhone && <button type="button" className="att-mini" style={{ color: 'var(--green)', display: 'inline-flex', alignItems: 'center', gap: 4 }} onClick={() => setWaDraft({ phone: k.motherPhone || '', who: k.motherName || '', text: waDefaultMsg(k, k.motherName || '', alertThreshold, lang) })}>{I.chat}{t('waMother', lang)}</button>}
                <button type="button" className="att-mini att-mini-ack" style={{ color: 'var(--green)' }} onClick={() => setAckConfirmId(k.id)}><span className="att-ack-dot" />{t('ackDone', lang)}</button>
                <button type="button" className="att-linkish att-streak-link" onClick={() => setSelectedKid(k)}>{t('kidPage', lang)}</button>
            </div>)}
            {streakKids.length === 0 && <div className="att-sub">{t('noAlerts', lang)}</div>}
        </div>
        <div className="att-card">
            <div className="att-section-t" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>{I.chart}{t('mostAbsent', lang)}</div>
            <div style={{ fontSize: 10, color: 'var(--muted)', marginTop: -4 }}>{t('mostAbsentSub', lang)}</div>
            <div style={{ display: 'flex', gap: 8, margin: '2px 0 8px' }}>
                <div className="att-field" style={{ flex: 1 }}><label>{t('periodFrom', lang)}</label><DateInput value={absFrom} max={absToEff} onChange={e => setAbsFrom(e.target.value)} /></div>
                <div className="att-field" style={{ flex: 1 }}><label>{t('periodTo', lang)}</label><DateInput value={absTo} min={absFromEff} max={todayStr} onChange={e => setAbsTo(e.target.value)} /></div>
            </div>
            {(aq.trim() ? mostAbsent.filter(x => matchQ(x.k.name[lang], x.k.id, aq)) : mostAbsent.slice(0, 5)).map(x => <div className="att-rowline" key={x.k.id}>
                <span className="att-dot" style={{ background: clsOf(x.k.cls).color, width: 9, height: 9 }} />
                <div style={{ flex: 1 }}>{x.k.name[lang]}</div>
                <span className="att-perm" style={x.a > 3 ? { background: '#F6E7E4', color: 'var(--red)' } : {}}>{num(x.a, lang)} {t('absencesUnit', lang)}</span>
                <button type="button" className="att-linkish" onClick={() => setSelectedKid(x.k)}>{t('kidPage', lang)}</button>
            </div>)}
            {mostAbsent.length === 0 && <div className="att-sub">{t('noAbsences', lang)}</div>}
        </div>
        <div className="att-card">
            <div className="att-best" data-testid="best-day"><span className="att-best-ic">★</span><div className="att-best-tx"><div className="att-best-t">{t('bestEver', lang)}</div><div className="att-best-d"><bdi>{num(bestShown.label[lang], lang)}</bdi></div><div className="att-best-s">{lang === 'ar' ? 'أكتر عدد حاضرين في يوم' : 'Most kids present in a day'}</div></div><div className="att-best-n"><b>{num(bestShown.count, lang)}</b><span>{lang === 'ar' ? 'حاضر' : 'present'}</span></div></div>
        </div>
        <button type="button" className="att-btn att-btn-orange" onClick={() => setReportOpen(!reportOpen)}>{reportOpen ? t('hideReport', lang) : t('report', lang)}</button>
        {reportOpen && <div className="att-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {reportBody}
        </div>}
    </div>;


    const adminTiles: { id: typeof adminView; key: keyof typeof T; icon: React.ReactNode; bg: string }[] = [
        { id: 'users', key: 'tileUsers', icon: TI.users, bg: '#F6EBDD' },
        { id: 'kids', key: 'tileKidsFams', icon: TI.kidsFams, bg: '#FFF3E2' },
        { id: 'assign', key: 'tileAssign', icon: TI.assign, bg: '#F1ECFA' },
        { id: 'compaccess', key: 'tileCompAccess', icon: TI.compaccess, bg: '#FFF3E2' },
        { id: 'svcs', key: 'tileSvcTypes', icon: TI.svcs, bg: '#E8F5EE' },
        { id: 'names', key: 'tileNamesEn', icon: TI.names, bg: '#F6EBDD' },
        { id: 'srvatt', key: 'tileSrvAtt', icon: TI.srvatt, bg: '#E7F3EC' },
        { id: 'follow', key: 'tileFollow', icon: TI.follow, bg: '#FDECEA' },
        { id: 'dcheck', key: 'tileDcheck', icon: TI.dcheck, bg: '#FDECEA' },
        { id: 'events' as typeof adminView, key: 'tileEvents' as keyof typeof T, icon: TI.sched, bg: '#FFF3E2' },
        { id: 'bdays', key: 'tileBdays', icon: TI.bdays, bg: '#F1ECFA' },
        { id: 'broadcast', key: 'tileBroadcast', icon: TI.broadcast, bg: '#F6EBDD' },
        { id: 'points', key: 'tilePoints', icon: TI.points, bg: '#FFF3E2' },
        { id: 'reports', key: 'tileReports', icon: TI.reports, bg: '#E7F3EC' },
        { id: 'perms' as typeof adminView, key: 'tilePerms' as keyof typeof T, icon: TI.users, bg: '#F1ECFA' },
        { id: 'files' as typeof adminView, key: 'tileFiles' as keyof typeof T, icon: TI.sched, bg: '#E7F3EC' },
        ...(schedD ? [{ id: 'sched' as typeof adminView, key: 'tileSched' as keyof typeof T, icon: TI.sched, bg: '#FFF3E2' }] : []),
        { id: 'settings', key: 'tileSettings', icon: TI.settings, bg: '#F6EBDD' },
    ];

    const permKeys: (keyof Perms)[] = ['viewAtt', 'recAtt', 'guardian', 'notes', 'export', 'users', 'siblings', 'msgs', 'coins', 'nurseryFam'];
    // أمين خدمة by rank: every family power, on top of his personal perms.
    // (Contests are open to every ostaz, so no comp grant is inherited.)
    const LEADER_EFF = ['viewAtt', 'recAtt', 'guardian', 'notes', 'coins'];
    // Stage / year / branch labels (stage model: stage → year → ولاد+بنات families).
    const STAGE_NAMES = [
        { ar: 'حضانة', en: 'Nursery' }, { ar: 'ابتدائي', en: 'Primary' }, { ar: 'إعدادي', en: 'Prep' }, { ar: 'ثانوي', en: 'Secondary' }, { ar: 'كلية', en: 'College' }, { ar: 'شباب', en: 'Youth' },
    ];
    const YEAR_WORDS: Record<Lang, string[]> = { ar: ['أولى', 'تانية', 'تالتة', 'رابعة', 'خامسة', 'سادسة'], en: ['1st', '2nd', '3rd', '4th', '5th', '6th'] };
    // Per-stage year choices (his spec 2026-11-24): حضانة = كيجي١/كيجي٢، ابتدائي حتى ٦،
    // إعدادي وثانوي حتى ٣، كلية حتى ٤، شباب = عام بلا سنة.
    const STAGE_YEARS: Record<string, { v: number, ar: string, en: string }[]> = {
        'حضانة': [1, 2].map(v => ({ v, ar: gradeText('حضانة', v, 'ar'), en: gradeText('حضانة', v, 'en') })),
        'ابتدائي': [1, 2, 3, 4, 5, 6].map(v => ({ v, ar: gradeText('ابتدائي', v, 'ar'), en: gradeText('ابتدائي', v, 'en') })),
        'إعدادي': [1, 2, 3].map(v => ({ v, ar: gradeText('إعدادي', v, 'ar'), en: gradeText('إعدادي', v, 'en') })),
        'ثانوي': [1, 2, 3].map(v => ({ v, ar: gradeText('ثانوي', v, 'ar'), en: gradeText('ثانوي', v, 'en') })),
        'كلية': [1, 2, 3, 4].map(v => ({ v, ar: gradeText('كلية', v, 'ar'), en: gradeText('كلية', v, 'en') })),
        'شباب': [{ v: 0, ar: 'عام', en: 'General' }],
    };
    const stageLbl = (s: string) => { const f = STAGE_NAMES.find(x => x.ar === s); return f ? f[lang] : s; };
    const sexLbl = (sx: string) => sx === 'ولاد' ? t('sexBoys', lang) : sx === 'بنات' ? t('sexGirls', lang) : sx;
    const yearLbl = (y: any, st?: string) => { const n = Number(y) || 0; if (!st) return ''; if (st === 'شباب') return n ? (lang === 'ar' ? `دفعة ${num(n, lang)}` : `Cohort ${n}`) : ''; return gradeText(st, n, lang); };
    const famPlace = (c: any) => c && c.stage ? [yearLbl(c.year, c.stage) || stageLbl(c.stage), sexLbl(c.sex)].filter(Boolean).join(' ') : '';
    const kidOrClsName = (code: string) => { const k0 = kids.find(x => x.id === code); if (k0) return k0.name[lang]; const c0: any = clsOf(code); return c0 ? c0.name[lang] : code; };
    const uroleOk = (u: any, v: string) => v === 'all' ? true : v === 'blocked' ? !!u.blocked : v === 'admin' ? u.role === 'admin' : v === 'leader' ? !!u.leader : v === 'parent' ? u.role === 'parent' : (u.role === 'servant' && !u.leader);
    const umatch = (u: any) => uroleOk(u, usersRole) && matchQ(u.name[lang], (u.staffId || '') + ' ' + u.id, usersQ);
    const leaderRoleLbl = (u: { leader?: boolean; leaderSex?: string; leaderStage?: string }) => !u.leader ? '' : ((u.leaderSex === 'بنات' ? t('leaderChipF', lang) : t('leaderChip', lang)) + (u.leaderStage ? ' · ' + stageLbl(u.leaderStage) + ' ' + sexLbl(u.leaderSex || '') : ''));
    // Profile/row rank chip: أمين/أمينة for leaders; أستاذ for an ordinary ostaz of a
    // boys family; تاسوني for a girls family (same ordinary role); else perm level.
    const roleChipLbl = (su: any) => {
        if (su.role === 'parent') return t('roleParent', lang);
        if (su.role === 'admin') return t('admin', lang);
        if (su.leader) return t('leaderChip', lang) + (su.leaderStage ? ' · ' + (su.leaderStage === 'شباب' ? stageLbl(su.leaderStage) : stageLbl(su.leaderStage) + ' ' + sexLbl(su.leaderSex || '')) : '');
        const fams = [...new Set(famTeachers.filter(x => x.teacher === su.id).map(x => x.cls))];
        if (!fams.length) return t('servant', lang);
        const c0: any = clsOf(fams[0]);
        return t('servant', lang) + ' · ' + [famPlace(c0), c0.name ? c0.name[lang] : ''].filter(Boolean).join(' · ') + (fams.length > 1 ? ` +${fams.length - 1}` : '');
    };
    // Three roles, three looks: admin navy, أمين خدمة green, أستاذ orange.
    const roleChipStyle = (su: any): React.CSSProperties => ({});
    const roleChipCls = (su: any) => 'att-perm' + (su.role === 'admin' ? ' role-admin' : su.leader ? ' role-leader' : '');
    // Families offered when assigning a person: boys' families for a male, girls' for a female.
    // The youth leader (أمين شباب) covers both. An unset gender or an unset family gender is never hidden.
    const famsForSex = (list: any[], sex: string | undefined, youthLeader: boolean, keepId?: string | null) => list.filter((c: any) => youthLeader || !genderKey(sex) || !genderKey(c.sex) || genderKey(c.sex) === genderKey(sex) || c.id === keepId);
    const [leaderPick, setLeaderPick] = useState<{ id: string, stage: string, sex: string } | null>(null);

    // Scoped account management: admin manages everyone; a users-perm servant
    // manages his own created accounts (server enforces); an أمين/أمينة manages
    // the ordinary teachers of his stage+branch only.
    // Ordinary teacher with users-permission: parent accounts ONLY — the form
    // never offers servant/admin roles, and the server rejects a tampered one.
    const parentOnlyCreator = !!session && session.role !== 'admin' && !session.leader && !!session.perms['users'];

    // ---- Multi-select + bulk delete (families / users / kids) ----
    React.useEffect(() => { setSelKind(null); setSelIds([]); setCaSel(false); setCaSelT([]); setCaDraft({}); setAsDraft({}); setAsOpen(null); setAsPerm(null); setSvcSel(false); setSvcSelIds([]); }, [adminView]);
    const selToggle = (id: string) => setSelIds(a => a.includes(id) ? a.filter(x => x !== id) : [...a, id]);
    const selStop = () => { setSelKind(null); setSelIds([]); };
    const selChk = (k: 'cls' | 'user' | 'kid', id: string, ok: boolean = true) => selKind === k ? <span aria-hidden="true" style={{ flexShrink: 0, width: 22, height: 22, borderRadius: 7, border: '2px solid ' + (!ok ? 'var(--line)' : selIds.includes(id) ? 'var(--orange)' : 'var(--muted)'), background: selIds.includes(id) ? 'var(--orange)' : 'transparent', color: '#fff', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, fontWeight: 900, opacity: ok ? 1 : .4 }}>{selIds.includes(id) ? '✓' : ''}</span> : null;
    const selBar = (k: 'cls' | 'user' | 'kid', ok: string[]) => selKind !== k
        ? (ok.length > 0 ? <button type="button" className="att-mini att-mini-ghost" style={{ width: '100%', padding: '10px' }} onClick={() => { setSelKind(k); setSelIds([]); }}>{lang === 'ar' ? 'تحديد عدة عناصر للحذف' : 'Select several to delete'}</button> : null)
        : <div className="att-card" style={{ display: 'flex', flexDirection: 'column', gap: 8, border: '1.5px solid var(--orange)' }}>
            <div style={{ fontWeight: 800, fontSize: 14 }}>{lang === 'ar' ? `اتحدد ${num(selIds.length, lang)} من ${num(ok.length, lang)}` : `${selIds.length} of ${ok.length} selected`}</div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button type="button" className="att-mini att-mini-ghost" onClick={() => setSelIds(selIds.length === ok.length ? [] : ok.slice())}>{selIds.length === ok.length && ok.length > 0 ? (lang === 'ar' ? 'إلغاء تحديد الكل' : 'Clear all') : (lang === 'ar' ? `تحديد الكل (${num(ok.length, lang)})` : `Select all (${ok.length})`)}</button>
                <button type="button" className="att-mini att-mini-ghost" onClick={selStop}>{t('cancel', lang)}</button>
            </div>
            <button type="button" className="att-btn" style={{ background: 'var(--red)', color: '#fff', opacity: selIds.length ? 1 : .45 }} disabled={!selIds.length} onClick={() => { setBdelTxt(''); setBulkProg({ done: 0, total: 0, failed: false }); setBdel({ kind: k, ids: selIds.slice() }); }}>{I.trash}{lang === 'ar' ? `حذف المحدد (${num(selIds.length, lang)})` : `Delete selected (${selIds.length})`}</button>
        </div>;
    const bdelRef = React.useRef(false);
    const runBdel = async () => {
        if (!bdel || bdelRef.current || bulkRun) return;
        if (normDigits(bdelTxt) !== String(bdel.ids.length)) return;
        bdelRef.current = true; setBulkRun(true);
        const ids = bdel.ids.slice();
        setBulkProg({ done: 0, total: ids.length, failed: false });
        let done = 0;
        const dropLocal = (id: string) => {
            if (bdel.kind === 'kid') setKids(ks => ks.filter(x => x.id !== id));
            else if (bdel.kind === 'user') setUsers(us => us.filter(x => x.id !== id));
            else { setKids(ks => ks.filter(x => x.cls !== id)); setClsList(cs => { const n = cs.filter(x => x.id !== id); CLASSES_LIVE = n; return n; }); }
        };
        if (session) {
            // One server call for the whole selection; the server answers with what it did and what is left
            // (it stops after about 2.5 minutes, so a very large selection continues in the next call).
            let left = ids.slice();
            while (left.length) {
                const r = await apiCall('bulkDelete', { token: session.token, kind: bdel.kind, ids: left }).catch(() => null);
                const okIds: string[] = r && r.ok && Array.isArray(r.results) ? r.results.filter((x: any) => x.ok).map((x: any) => String(x.id)) : [];
                okIds.forEach(dropLocal); done += okIds.length;
                if (!r || !r.ok || r.failed || !okIds.length) {
                    flashErr(r && r.failed && r.failed.error === 'no_permission' ? 'noPermGen' : r && r.error === 'no_permission' ? 'noPermGen' : 'connErr');
                    setBulkProg({ done, total: ids.length, failed: true }); bdelRef.current = false; setBulkRun(false); bootstrap(session, true); return;
                }
                left = Array.isArray(r.remaining) ? r.remaining.map(String) : [];
                setBulkProg({ done, total: ids.length, failed: false });
            }
        } else {
            for (const id of ids) { dropLocal(id); done++; setBulkProg({ done, total: ids.length, failed: false }); }
        }
        bdelRef.current = false; setBulkRun(false); setBdel(null); setBdelTxt(''); selStop();
        flashMsg(lang === 'ar' ? `اتحذف ${num(done, lang)}` : `${done} deleted`);
    };
    const userBulkOk = (u: any) => canManageU(u) && u.role !== 'admin' && (!session || u.id !== session.username);
    const canManageU = (u: any) => {
        if (!session) return true;
        if (ownerLockedFor(u.id, session.username)) return false;
        if (session.role === 'admin') return true;
        if (u.id === session.username) return false;
        if (session.leader && session.leaderStage && (session.leaderStage === 'شباب' || session.leaderSex) && u.role === 'servant' && !u.leader) {
            const sxOk = (sx: any) => session.leaderStage === 'شباب' || sx === session.leaderSex;
            if (u.cls) { const fc: any = clsOf(u.cls); if (fc && fc.stage === session.leaderStage && sxOk(fc.sex)) return true; }
            return famTeachers.some(x => x.teacher === u.id && (clsOf(x.cls) as any).stage === session.leaderStage && sxOk((clsOf(x.cls) as any).sex));
        }
        return !!session.perms['users'];
    };
    const aqBox = <div className="att-search">{I.search}<input data-testid="admin-search" value={aq} onChange={e => setAq(e.target.value)} placeholder={t('searchFamPh', lang)} /></div>;
    const aqm = (...parts: string[]) => matchQ(parts[0] || '', parts.slice(1).join(' '), aq);
    const nuItems = (): ReqItem[] => {
        const isPar = nuRole === 'parent' || parentOnlyCreator;
        const it: ReqItem[] = [];
        if (!isPar) it.push(['nu.sex', 'النوع (ذكر أو أنثى)', 'Gender (male or female)', !!genderKey(nuSex)]);
        if (!isPar && nuRole === 'servant' && nuLead) it.push(['nu.lstage', 'فئة أمين الخدمة', 'Lead category', !!nuLStage]);
        if (isPar) { it.push(['nu.ar', 'اسم ولي الأمر بالعربي', 'Guardian name in Arabic', !!cleanName(nuName)]); it.push(['nu.kid', 'الطفل', 'Child', !!nuKid]); }
        else it.push(...reqNames('nu', nuName, nuNameEn, 'الاسم بالعربي', 'الاسم بالإنجليزي', 'Arabic name', 'English name'));
        return it;
    };
    const usersScreen = <AdminScreen lang={lang} onBack={() => setAdminView('home')} titleKey="tileUsers" subKey="tapToEdit">
        {session && session.role === 'admin' ? null : <div className="att-sub" style={{ fontSize: 12 }}>{parentOnlyCreator ? t('parentScopeNote', lang) : session && session.leader && !session.perms['users'] ? t('leaderManageNote', lang) : t('ownCreatedNote', lang)}</div>}
        {!session && <button type="button" className="att-btn att-btn-orange" onClick={() => setDemoMsg(t('demoNote', lang))}>{I.plus}{t('addServant', lang)}</button>}
        {session && !parentOnlyCreator && <div className="att-card" data-nu="1" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <button type="button" className="att-btn att-btn-orange" style={{ padding: '10px 14px', fontSize: 14 }} onClick={() => setNuOpen(o => !o)}>{I.plus}{t(parentOnlyCreator ? 'addParent' : 'addServant', lang)}<span style={{ marginInlineStart: 8 }}>{nuOpen ? '▲' : '▼'}</span></button>
            {nuOpen && <>
            {!!session.leader && session.role !== 'admin' && !session.perms['users'] && <div className="att-sub" style={{ margin: 0 }}>{session.leaderStage === 'شباب' ? (lang === 'ar' ? 'أمين الشباب ينشئ حساب أستاذ لكل أسر الشباب (ولاد وبنات)' : 'The youth lead creates teacher accounts for all youth families (boys and girls)') : t('addScopedHint', lang) + ': ' + stageLbl(session.leaderStage || '') + ' ' + sexLbl(session.leaderSex || '')}</div>}
            {!(nuRole === 'parent' || parentOnlyCreator) && <div {...rbF('nu.sex')} style={{ margin: 0 }}><label>{t('sexPerson', lang)}{REQ}</label><div className="att-chips">{(['ذكر', 'أنثى'] as const).map(x => <button key={x} type="button" className={genderKey(nuSex) === genderKey(x) ? 'att-chip on' : 'att-chip'} onClick={() => { setNuSex(x); const cur = famOf(nuCls); if (cur && assignProblem(x, cur)) setNuCls(null); }}>{t(x === 'ذكر' ? 'sexStaffM' : 'sexStaffF', lang)}</button>)}</div></div>}
            <div className="att-field" style={{ margin: 0 }}><label style={{ fontWeight: 800 }}>{lang === 'ar' ? 'اختار الدور الأول' : 'Choose the role first'}</label>
            <div className="att-chips">
                {(session.role === 'admin' || (!parentOnlyCreator && session.perms['users'])) && <button type="button" className={nuPicked && nuRole === 'admin' ? 'att-chip on' : 'att-chip'} onClick={() => { setNuRole('admin'); setNuLead(false); setNuPicked(true); setNuPerms({ ...ALL_PERMS }); }}>{t('admin', lang)}</button>}
                {session.role === 'admin' && <button type="button" className={nuPicked && nuRole === 'servant' && nuLead ? 'att-chip on' : 'att-chip'} onClick={() => { setNuRole('servant'); setNuLead(true); setNuPicked(true); setNuCls(null); setNuPerms({ viewAtt: true, recAtt: true }); }}>{t('leaderChip', lang)}</button>}
                {!parentOnlyCreator && <button type="button" className={nuPicked && nuRole === 'servant' && !nuLead ? 'att-chip on' : 'att-chip'} onClick={() => { setNuRole('servant'); setNuLead(false); setNuPicked(true); setNuPerms({ viewAtt: true, recAtt: true }); }}>{lang === 'ar' ? 'أستاذ (أستاذ عادي)' : 'Teacher'}</button>}
            </div></div>
            {(nuPicked || parentOnlyCreator) && <>
            {reqHint(lang)}
            {nuRole === 'servant' && nuLead && !parentOnlyCreator && <div {...rbF('nu.lstage')} style={{ margin: 0 }}><label>{lang === 'ar' ? 'فئة أمين الخدمة' : 'Lead category'}{REQ}</label>
                <div className="att-chips">{STAGE_NAMES.map(st => <button key={st.ar} type="button" className={nuLStage === st.ar ? 'att-chip on' : 'att-chip'} onClick={() => setNuLStage(st.ar)}>{st[lang]}</button>)}</div>
                {nuLStage && <div className="att-sub" style={{ margin: '6px 0 0' }}>{genderKey(nuSex) ? (genderKey(nuSex) === genderKey('ذكر') ? t('leaderChip', lang) + ' · ' + sexLbl('ولاد') : t('leaderChipF', lang) + ' · ' + sexLbl('بنات')) : (lang === 'ar' ? 'حدد ذكر أو أنثى الأول' : 'Pick male/female first')}</div>}</div>}
            {nuRole === 'servant' && !nuLead && !parentOnlyCreator && <div data-testid="nu-fam-filter" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ fontWeight: 800, fontSize: 12.5, color: 'var(--muted)' }}>{lang === 'ar' ? 'المرحلة' : 'Stage'}</div>
                <div className="att-chips" style={{ flexWrap: 'wrap' }}>
                    <button type="button" className={nuStage === '' ? 'att-chip on' : 'att-chip'} data-testid="nu-stage-all" onClick={() => setNuStage('')}>{lang === 'ar' ? 'كل المراحل' : 'All stages'}</button>
                    {Array.from(new Set(clsList.map((c: any) => String(c.stage || '')).filter(Boolean))).map(st => <button key={st} type="button" className={nuStage === st ? 'att-chip on' : 'att-chip'} data-testid={'nu-stage-' + st} onClick={() => setNuStage(st === nuStage ? '' : st)}>{st}</button>)}
                </div>
                <div style={{ fontWeight: 800, fontSize: 12.5, color: 'var(--muted)' }}>{lang === 'ar' ? 'الأسرة' : 'Family'}</div>
                <div className="att-chips" style={{ flexWrap: 'wrap' }}>
                {famsForSex(!!session.leader && session.role !== 'admin' && !session.perms['users'] ? clsList.filter((c: any) => c.stage === session.leaderStage && (session.leaderStage === 'شباب' || c.sex === session.leaderSex)) : clsList, nuSex, false, nuCls).filter((c: any) => nuStage === '' || String(c.stage || '') === nuStage).map(c => <button key={c.id} type="button" data-testid={'nu-fam-' + c.id} className={nuCls === c.id ? 'att-chip on' : 'att-chip'} style={assignProblem(nuSex, c as any) ? { opacity: .4 } : {}} onClick={() => { if (nuCls === c.id) { setNuCls(null); return; } const pr = assignProblem(nuSex, c as any); if (pr === 'person_sex_required') { flashErr('errStaffSexReq'); return; } if (pr) { flashErr(probKey(pr)); return; } setNuCls(c.id); }}><span className="att-dot" style={{ background: c.color }} />{c.name[lang]}{(c as any).stage ? <span style={{ opacity: .7, fontSize: 11 }}> · {famPlace(c)}</span> : null}</button>)}
                </div>
            </div>}
             <div {...rbF('nu.ar')}><label>{t('nameArLbl', lang)}{REQ}</label><input data-testid="nu-name-ar" dir="rtl" value={nuName} onChange={e => setNuName(e.target.value)} /></div>
             <div {...rbF('nu.en')}><label>{t('nameEnLbl', lang)}{REQ}</label><input data-testid="nu-name-en" dir="ltr" style={{ textAlign: 'left' }} value={nuNameEn} onChange={e => setNuNameEn(e.target.value)} /></div>
            {nuRole !== 'parent' && <div className="att-sub" data-testid="nu-login-hint" style={{ margin: '0 0 4px' }}>{lang === 'ar' ? 'اسم الدخول هو الاسم بالإنجليزي (' + (loginPreview(nuNameEn) || '—') + ') وكلمة السر ١٢٣٤٥٦، وبيغيرها بنفسه أول مرة يدخل.' : 'Login is the English name (' + (loginPreview(nuNameEn) || '—') + '), password 123456; they change it at first sign-in.'}</div>}
            <div className="att-field"><label>{t('dobLbl', lang)}</label><DateInput value={nuDob} max={cairoTodayIso()} onChange={e => setNuDob(e.target.value)} /></div>
            {(nuRole === 'parent' || parentOnlyCreator) && <div {...rbF('nu.kid')}><label>{t('pickKid', lang)}{REQ}</label>
                <select value={nuKid || ''} onChange={e => setNuKid(e.target.value || null)} style={{ width: '100%', padding: '10px 12px', borderRadius: 12, border: '1px solid var(--line)', background: 'var(--card)', fontFamily: 'inherit', fontSize: 14 }}>
                    <option value="">—</option>
                    {kids.filter(k => session.role === 'admin' || famTeachers.some(x => x.teacher === session.username && x.cls === k.cls)).map(k => <option key={k.id} value={k.id}>{k.name[lang]} ({clsOf(k.cls).name[lang]})</option>)}
                </select></div>}
            {nuRole !== 'parent' && !parentOnlyCreator && (session.role === 'admin' || session.perms['users'] || !!session.leader) && <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
                {(session.role === 'admin' ? permKeys : (!!session.leader && !session.perms['users'] ? permKeys.filter(k => LEADER_EFF.indexOf(k) !== -1) : permKeys.filter(k => session.perms[k]))).map(k => <button key={k} type="button" className={nuPerms[k] ? 'att-permt on' : 'att-permt'} onClick={() => setNuPerms(p => ({ ...p, [k]: !p[k] }))}>{(T as any)['perm_' + k][lang]}</button>)}
            </div>}
            <button type="button" data-testid="nu-add-btn" className="att-btn att-btn-orange" disabled={nuBusy} style={nuBusy ? { opacity: 0.6 } : {}} onClick={() => { if (!reqCheck(nuItems(), lang)) return; askConfirm('add', async () => {
                if (nuBusy) return;
                if (!(nuRole === 'parent' || parentOnlyCreator) && !genderKey(nuSex)) { flashErr('errStaffSexReq'); return; }
                const nuDobIso = nuDob || ''; if (!(nuRole === 'parent' || parentOnlyCreator)) { const nk = nameKey(nuName, nuNameEn); if (nk) { flashErr(nk); return; } }
                if (nuRole === 'servant' && nuLead && (!nuLStage)) { flashErr('errStaffSexReq'); return; }
                if (nuRole === 'servant' && !nuLead && !nuCls) { flashErr('errFamReq'); return; }
                if (nuCls && nuRole === 'servant') { const pr = assignProblem(nuSex, famOf(nuCls)); if (pr) { flashErr(probKey(pr) || 'errStaffSexReq'); return; } }
                setNuBusy(true);
                try {
                    const effNuRole = parentOnlyCreator ? 'parent' : nuRole;
                    const r = await apiCall('addUser', { token: session.token, name: cleanName(nuName), ...(effNuRole !== 'parent' ? { nameEn: cleanName(nuNameEn) } : {}), cls: effNuRole === 'servant' ? nuCls : null, leader: effNuRole === 'servant' && !!nuLead, role: effNuRole, sex: effNuRole === 'parent' ? '' : nuSex, dob: nuDobIso, kid: effNuRole === 'parent' ? nuKid : null, perms: Object.keys(nuPerms).filter(k => nuPerms[k]) });
                    if (r && r.ok && effNuRole === 'servant' && nuLead) { const lr = await apiCall('setLeader', { token: session.token, target: r.username, on: true, stage: nuLStage, sex: genderKey(nuSex) === genderKey('ذكر') ? 'ولاد' : 'بنات' }); if (!(lr && lr.ok)) flashErr(srvErrKey(lr)); }
                    if (r && r.ok) { setNuLead(false); setNuLStage(''); setNuLSex(''); setNuPicked(false); setNuDone({ username: r.username, password: r.password || '123456' }); setNuName(''); setNuNameEn('');  setNuSex(''); setNuDob(''); setNuCls(null); setNuKid(null); setNuRole('servant'); setNuPerms({ viewAtt: true, recAtt: true }); refresh(true); }
                    else flashErr(srvErrKey(r));
                } catch { flashErr('connErr'); }
                setNuBusy(false);
            }, nuName.trim() ? (lang === 'ar' ? `هتنشئ حساب «${nuName.trim()}» باسم دخول ${loginPreview(nuNameEn) || '—'}. متأكد؟` : `Create the account '${nuName.trim()}' (login ${loginPreview(nuNameEn) || '—'})?`) : null); }}>{I.plus}{nuBusy ? t('saving', lang) : t('createUser', lang)}</button>
            </>}
            {nuDone && <div className="att-note" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ fontWeight: 800, color: 'var(--green)' }}>{t('createdOk', lang)}</div>
                <div dir="ltr" style={{ textAlign: 'left', fontSize: 14 }}>user: <b>{nuDone.username}</b></div>
                <div dir="ltr" style={{ textAlign: 'left', fontSize: 14 }}>pass: <b>{nuDone.password}</b></div>
                <div style={{ fontSize: 12, opacity: .8 }}>{t('createdNote', lang)}</div>
            </div>}
            </>}
        </div>}
        <div className="att-chips" data-testid="users-filter">{([['all', lang === 'ar' ? 'الكل' : 'All'], ['admin', lang === 'ar' ? 'أدمن' : 'Admin'], ['leader', t('leaderChip', lang)], ['servant', lang === 'ar' ? 'أستاذ' : 'Teacher'], ['parent', t('roleParent', lang)], ['blocked', lang === 'ar' ? 'المحظورين' : 'Blocked']] as const).map(([v, l]) => <button key={v} type="button" className={usersRole === v ? 'att-chip on' : 'att-chip'} onClick={() => setUsersRole(v)}>{l}{v !== 'all' ? ` (${num(users.filter(u => uroleOk(u, v)).length, lang)})` : ''}</button>)}</div>
        <div className="att-search">{I.search}<input value={usersQ} onChange={e => setUsersQ(e.target.value)} placeholder={t('searchStaffPh', lang)} /></div>
        {session && selBar('user', users.filter(u => userBulkOk(u) && umatch(u)).map(u => u.id))}
        {users.filter(u => umatch(u)).map(u => <div className="att-card" key={u.id} style={{ padding: 0, overflow: 'hidden' }}>
            <button type="button" onClick={() => { if (selKind === 'user') { if (userBulkOk(u)) selToggle(u.id); return; } setSelectedUser(u); }}
                style={{ all: 'unset', display: 'flex', alignItems: 'center', gap: 10, padding: '11px 12px', cursor: 'pointer', opacity: u.blocked ? .55 : 1, width: '100%', boxSizing: 'border-box', minWidth: 0 }}>
                {selChk('user', u.id, userBulkOk(u))}<div className="att-avatar" style={{ flexShrink: 0, width: 38, height: 38, fontSize: 14, background: u.blocked ? 'var(--muted)' : (u.cls ? clsOf(u.cls).color : 'var(--navy)') }}>{u.name[lang][0]}</div>
                <div style={{ flex: 1, minWidth: 0, textAlign: 'start', overflowWrap: 'anywhere' }}>
                    <div style={{ fontWeight: 700, fontSize: 14 }}>{u.name[lang]}<IdTag id={u.staffId || u.id} /><span dir="ltr" className="att-sub" style={{ marginInlineStart: 6, fontSize: 11, display: 'inline-block', maxWidth: '100%', overflowWrap: 'anywhere' }}>@{u.id}</span></div>
                    <div style={{ fontSize: 11, color: 'var(--muted)' }}>{u.role === 'parent' ? t('roleParent', lang) + (u.kid && kids.find(k => k.id === u.kid) ? ' · ' + kids.find(k => k.id === u.kid)!.name[lang] : '') : (() => { const eff = (k: string) => u.perms[k as keyof Perms] || (u.leader && LEADER_EFF.indexOf(k) !== -1); const fam = [...new Set(famTeachers.filter(x => x.teacher === u.id).map(x => x.cls))]; const scope = u.leader ? (u.leaderStage ? `${t(u.leaderSex === 'بنات' ? 'leaderScopeF' : 'leaderScope', lang)} ${stageLbl(u.leaderStage)}${u.leaderStage === 'شباب' ? '' : ' ' + sexLbl(u.leaderSex || '')}` : t('allClasses', lang)) : (fam.length ? fam.map(cid => clsOf(cid).name[lang]).join(' + ') : (u.cls ? clsOf(u.cls).name[lang] : t('allClasses', lang))); return `${scope} · ${num(permKeys.filter(eff).length, lang)}/${num(permKeys.length, lang)}`; })()}</div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 3 }}>
                        {u.blocked ? <span className="att-perm" style={{ background: '#F6E7E4', color: 'var(--red)', whiteSpace: 'normal', maxWidth: '100%' }}>{t('blockedTag', lang)}</span>
                            : <span className={roleChipCls(u)} style={{ ...roleChipStyle(u), whiteSpace: 'normal', maxWidth: '100%', overflowWrap: 'anywhere' }}>{roleChipLbl(u)}</span>}
                        {session && session.role === 'admin' && assignIssues.filter(i2 => i2.username === u.id).map(i2 => <span key={i2.kind} className="att-perm" style={{ background: '#FDECEA', color: 'var(--red)', whiteSpace: 'normal', maxWidth: '100%' }}>{t(i2.kind === 'no_assignment' ? 'fixNoAssign' : 'fixClsMismatch', lang)}</span>)}
                    </div>
                </div>
                {selKind !== 'user' && <span className="att-mini att-mini-ghost" style={{ flexShrink: 0 }} onClick={e => { e.stopPropagation(); setExpandedUser(expandedUser === u.id ? null : u.id); setResetTemp(null); }}>{I.pencil}</span>}
            </button>
            {expandedUser === u.id && <div style={{ padding: '0 12px 12px', display: 'flex', flexDirection: 'column', gap: 10, borderTop: '1px solid var(--line)' }}>
                <div className="att-sub" style={{ paddingTop: 10, display: 'flex', alignItems: 'center', gap: 6 }}>{t('emailLbl', lang)}: <span dir="ltr" style={{ fontWeight: 700 }}>{u.email || u.id}</span></div>
                {canManageU(u) && <div {...rbP('un.' + u.id + '.')} style={{ margin: 0 }}>
                    <label>{t('editName', lang)}{REQ}</label>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                            <input data-testid={'staff-name-ar-' + u.id} dir="rtl" aria-label={t('nameArLbl', lang)} placeholder={t('nameArLbl', lang)} value={nameEdits[u.id] !== undefined ? nameEdits[u.id] : u.name.ar} onChange={e => setNameEdits(ne => ({ ...ne, [u.id]: e.target.value }))} />
                            {u.role !== 'parent' && <input data-testid={'staff-name-en-' + u.id} dir="ltr" style={{ textAlign: 'left' }} aria-label={t('nameEnLbl', lang)} placeholder={t('nameEnLbl', lang)} value={nameEnEdits[u.id] !== undefined ? nameEnEdits[u.id] : (u.nameEnMissing ? '' : u.name.en)} onChange={e => setNameEnEdits(ne => ({ ...ne, [u.id]: e.target.value }))} />}
                        </div>
                        <button type="button" className="att-savebtn" disabled={uBusy === u.id + ':name' || !((nameEdits[u.id] !== undefined && cleanName(nameEdits[u.id]) !== cleanName(u.name.ar)) || (u.role !== 'parent' && nameEnEdits[u.id] !== undefined && cleanName(nameEnEdits[u.id]) !== cleanName(u.nameEnMissing ? '' : u.name.en)))} onClick={() => { const a0 = nameEdits[u.id] !== undefined ? nameEdits[u.id] : u.name.ar; const e0 = nameEnEdits[u.id] !== undefined ? nameEnEdits[u.id] : (u.nameEnMissing ? '' : u.name.en); const its: ReqItem[] = u.role === 'parent' ? [['un.' + u.id + '.ar', 'الاسم بالعربي', 'Arabic name', !!cleanName(a0)]] : reqNames('un.' + u.id, a0, e0, 'الاسم بالعربي', 'الاسم بالإنجليزي', 'Arabic name', 'English name'); if (!reqCheck(its, lang)) return; askConfirm('save', () => saveUserName(u), lang === 'ar' ? `هتحفظ اسم «${cleanName(nameEdits[u.id] !== undefined ? nameEdits[u.id] : u.name.ar)}». متأكد؟` : `Save the name '${cleanName(nameEnEdits[u.id] !== undefined ? nameEnEdits[u.id] : u.name.en)}'?`); }}>{t('alertSave', lang)}</button>
                    </div>
                </div>}
                <div className="att-sub" style={{ display: 'flex', gap: 6 }}>{t('ageLbl', lang)}: <b data-testid="staff-age">{ageLabel(u.dob, cairoTodayIso(), lang, n => num(n, lang))}</b>{u.dob ? <span dir="ltr">({fmtDmy(u.dob)})</span> : null}</div>
                {canManageU(u) && <div className="att-field" style={{ margin: 0 }}>
                    {u.role !== 'parent' && <><label>{t('sexPerson', lang)}</label><div className="att-chips">{(['ذكر', 'أنثى'] as const).map(x => { const cur = sexEdits[u.id] !== undefined ? sexEdits[u.id] : (u.sex || ''); return <button key={x} type="button" className={genderKey(cur) === genderKey(x) ? 'att-chip on' : 'att-chip'} onClick={() => setSexEdits(e => ({ ...e, [u.id]: x }))}>{t(x === 'ذكر' ? 'sexStaffM' : 'sexStaffF', lang)}</button>; })}</div></>}
                    <label>{t('dobLbl', lang)}</label>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        <div><DateInput value={dobEdits[u.id] !== undefined ? dobEdits[u.id] : (u.dob || '')} max={cairoTodayIso()} onChange={e => setDobEdits(d => ({ ...d, [u.id]: e.target.value }))} /></div>
                        <button type="button" className="att-savebtn" disabled={uBusy === u.id + ':pf' || !((dobEdits[u.id] !== undefined && dobEdits[u.id] !== (u.dob || '')) || (u.role !== 'parent' && sexEdits[u.id] !== undefined && sexEdits[u.id] !== (u.sex || '')))} onClick={() => askConfirm('save', async () => { const sx = sexEdits[u.id] !== undefined ? sexEdits[u.id] : (u.sex || ''); const db = dobEdits[u.id] !== undefined ? dobEdits[u.id] : (u.dob || ''); if (u.role !== 'parent') { const bound = clsList.filter((c: any) => c.id === u.cls || famTeachers.some(x => x.teacher === u.id && x.cls === c.id)); for (const c of bound) { if (assignProblem(sx, c as any) === 'gender_mismatch') { flashErr('errMismatch'); return; } } } if (session) { if (uBusy) return; setUBusy(u.id + ':pf'); const r = await runMut('editUser', { target: u.id, ...(u.role !== 'parent' && sx !== (u.sex || '') ? { sex: sx } : {}), dob: db }, false); setUBusy(null); if (r) refresh(true); } else setUsers(us => us.map(x => x.id === u.id ? { ...x, sex: sx, dob: db } : x)); }, lang === 'ar' ? `هتحفظ النوع وتاريخ الميلاد لـ«${u.name.ar}». متأكد؟` : `Save gender and date of birth for '${u.name.en}'?`)}>{t('alertSave', lang)}</button>
                    </div>
                </div>}
                {session && String(session.username || '').trim().toLowerCase() === OWNER_USERNAME && String(u.id).trim().toLowerCase() !== OWNER_USERNAME && <div>
                    {!(emEdit && emEdit.id === u.id) ? <button type="button" data-testid={'chg-email-' + u.id} className="att-mini att-mini-ghost" onClick={() => setEmEdit({ id: u.id, val: '', err: null, busy: false })}>{t('chgEmailBtn', lang)}</button>
                    : <div data-testid="chg-email-box" style={{ background: 'var(--chip)', border: '1px solid var(--line)', borderRadius: 12, padding: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
                        <div className="att-field"><label>{t('chgEmailLbl', lang)}</label><input data-testid="chg-email-input" dir="ltr" style={{ textAlign: 'left' }} type="email" inputMode="email" maxLength={120} value={emEdit.val} onChange={e => setEmEdit({ ...emEdit, val: e.target.value, err: null })} /></div>
                        <div style={{ fontSize: 12, color: 'var(--sub)', lineHeight: 1.6 }}>{t('chgEmailWarn', lang)}</div>
                        {emEdit.err && <div data-testid="chg-email-err" style={{ color: 'var(--red)', fontSize: 13, fontWeight: 700 }}>{emEdit.err}</div>}
                        <div style={{ display: 'flex', gap: 8 }}>
                            <button type="button" data-testid="chg-email-save" className="att-mini att-mini-orange" disabled={emEdit.busy} onClick={async () => {
                                const nv = emEdit.val.trim().toLowerCase();
                                if (!nv || nv.length > 120 || !EMAIL_RE.test(nv)) { setEmEdit({ ...emEdit, err: t('errEmailShape', lang) }); return; }
                                if (nv === String(u.id).toLowerCase()) { setEmEdit({ ...emEdit, err: t('chgEmailSame', lang) }); return; }
                                if (nv === OWNER_USERNAME) { setEmEdit({ ...emEdit, err: t('ownerProt', lang) }); return; }
                                if (users.some(x => String(x.id).trim().toLowerCase() === nv)) { setEmEdit({ ...emEdit, err: t('chgEmailTaken', lang) }); return; }
                                setEmEdit({ ...emEdit, busy: true, err: null });
                                const r = await apiCall('changeLoginEmail', { token: session.token, target: u.id, newEmail: nv }).catch(() => null);
                                if (r && r.ok) { setUsers(us => us.map(x => x.id === u.id ? { ...x, id: nv, email: nv } : x)); setEmEdit(null); setSyncMsg(t('chgEmailOk', lang)); setTimeout(() => setSyncMsg(null), 4000); return; }
                                const e = r && r.error;
                                setEmEdit({ ...emEdit, busy: false, err: e === 'email_taken' ? t('chgEmailTaken', lang) : e === 'same_email' ? t('chgEmailSame', lang) : e === 'bad_email' ? t('errEmailShape', lang) : e === 'owner_protected' ? t('ownerProt', lang) : e === 'owner_only' ? t('chgEmailOnly', lang) : t('connErr', lang) });
                            }}>{emEdit.busy ? t('loading', lang) : t('chgEmailSave', lang)}</button>
                            <button type="button" className="att-mini att-mini-ghost" onClick={() => setEmEdit(null)}>{t('cancel', lang)}</button>
                        </div>
                    </div>}
                </div>}
                {resetTemp && resetTemp.id === u.id && <div style={{ background: '#FFF3DF', border: '1px solid var(--orange)', borderRadius: 10, padding: '8px 10px', fontSize: 12 }}>
                    <div style={{ fontWeight: 700, color: 'var(--orange)', marginBottom: 2 }}>{t('resetTempMsg', lang)}</div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
                        <div dir="ltr" data-testid="temp-pw" style={{ fontWeight: 800, fontSize: 15, letterSpacing: 1, textAlign: 'center' }}>{tempShown ? resetTemp.temp : '••••••••••••'}</div>
                        <button type="button" className="att-mini att-mini-ghost" onClick={() => setTempShown(v => !v)}>{tempShown ? t('hideTemp', lang) : t('showTemp', lang)}</button>
                        <button type="button" className="att-mini att-mini-ghost" onClick={() => { setResetTemp(null); setTempShown(false); }}>{t('closeTemp', lang)}</button>
                    </div>
                    <div className="att-sub" style={{ marginTop: 4 }}>{lang === 'ar' ? `اسم الدخول: @${u.id}. الباسورد القديم عمره ما بيظهر، وده بيختفي تلقائي بعد دقيقتين.` : `Login: @${u.id}. The old password is never shown. This hides itself after 2 minutes.`}</div>
                </div>}
                <div>
                    <div className="att-sub" style={{ marginBottom: 6, fontWeight: 700 }}>{t('classAssign', lang)}</div>
                    <div className="att-chips">
                        {famsForSex(session && session.leader && session.role !== 'admin' && !session.perms['users'] ? clsList.filter((c: any) => c.stage === session.leaderStage && (session.leaderStage === 'شباب' || c.sex === session.leaderSex)) : clsList, sexEdits[u.id] !== undefined ? sexEdits[u.id] : u.sex, !!u.leader && u.leaderStage === 'شباب', u.cls).map(c => <button key={c.id} type="button" className={u.cls === c.id ? 'att-chip on' : 'att-chip'} onClick={() => assignClass(u, c.id)}><span className="att-dot" style={{ background: c.color }} />{c.name[lang]}</button>)}
                    </div>
                </div>
                {(!session || session.role === 'admin' || session.perms['users']) && <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
                    {permKeys.map(k => { const inherited = !!u.leader && LEADER_EFF.indexOf(k) !== -1; const on = u.perms[k] || inherited; return <button key={k} type="button" disabled={inherited} title={inherited ? t('leaderInherited', lang) : undefined} className={on ? 'att-permt on' : 'att-permt'} style={inherited ? { opacity: .8, cursor: 'default' } : undefined} onClick={() => togglePerm(u, k)}>{(T as any)['perm_' + k][lang]}</button>; })}
                    {u.role !== 'parent' && session?.role === 'admin' && <button type="button" className={u.leader ? 'att-permt on' : 'att-permt'} title={t('leaderNote', lang)} onClick={async () => {
                        if (u.leader) { if (session) { if (uBusy) return; setUBusy(u.id + ':leader'); const r = await runMut('setLeader', { target: u.id, on: false }, false); setUBusy(null); if (r) refresh(true); return; } setUsers(us => us.map(x => x.id === u.id ? { ...x, leader: false, leaderStage: '', leaderSex: '' } : x)); return; }
                        setLeaderPick(leaderPick && leaderPick.id === u.id ? null : { id: u.id, stage: '', sex: '' });
                    }}>{u.leader ? leaderRoleLbl(u) : t('leaderChip', lang)}</button>}
                </div>}
                {leaderPick && leaderPick.id === u.id && <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <div className="att-sub" style={{ margin: 0 }}>{t('leaderPickHint', lang)}</div>
                    <div className="att-chips">{STAGE_NAMES.map(s => <button key={s.ar} type="button" className={leaderPick.stage === s.ar ? 'att-chip on' : 'att-chip'} onClick={() => setLeaderPick({ ...leaderPick, stage: s.ar })}>{s[lang]}</button>)}</div>
                    <div className="att-chips">
                        <button type="button" className={leaderPick.sex === 'ولاد' ? 'att-chip on' : 'att-chip'} onClick={() => setLeaderPick({ ...leaderPick, sex: 'ولاد' })}>{t('sexBoys', lang)}</button>
                        <button type="button" className={leaderPick.sex === 'بنات' ? 'att-chip on' : 'att-chip'} onClick={() => setLeaderPick({ ...leaderPick, sex: 'بنات' })}>{t('sexGirls', lang)}</button>
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                        <button type="button" className="att-mini att-mini-green" onClick={async () => {
                            if (!reqCheck([['lp.stage', 'فئة أمين الخدمة', 'Lead category', !!leaderPick.stage], ['lp.sex', 'ولاد أو بنات', 'Boys or girls', !!leaderPick.sex]], lang)) return;
                            if (session) { if (uBusy) return; setUBusy(u.id + ':leader'); const r = await runMut('setLeader', { target: u.id, on: true, stage: leaderPick.stage, sex: leaderPick.sex }, false); setUBusy(null); if (r) { setLeaderPick(null); refresh(true); } return; }
                            setUsers(us => us.map(x => x.id === u.id ? { ...x, leader: true, leaderStage: leaderPick.stage, leaderSex: leaderPick.sex } : x)); setLeaderPick(null);
                        }}>{I.check}{t('alertSave', lang)}</button>
                        <button type="button" className="att-mini att-mini-ghost" onClick={() => setLeaderPick(null)}>{t('cancel', lang)}</button>
                    </div>
                </div>}
                {u.leader && <div className="att-sub" style={{ margin: 0 }}>{t(u.leaderSex === 'بنات' ? 'leaderInheritedNoteF' : 'leaderInheritedNote', lang)}</div>}
                {(!session || session.role === 'admin' || session.perms['users'] || canManageU(u)) && !(session && ownerLockedFor(u.id, session.username)) && <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {(!session || session.role === 'admin' || session.perms['users']) && <button type="button" className="att-mini att-mini-ghost" onClick={() => toggleFull(u)}>{u.full ? t('makeAtt', lang) : t('makeFull', lang)}</button>}
                    {(!session || session.role === 'admin' || session.perms['users']) && <button type="button" className="att-mini att-mini-ghost" onClick={() => askConfirm('save', async () => {
                        setTempShown(false);
                        if (session) { const r = await apiCall('resetPassword', { token: session.token, target: u.id }).catch(() => null); if (r && r.ok && r.tempPassword) setResetTemp({ id: u.id, temp: r.tempPassword }); else flashErr(srvErrKey(r)); }
                        else setResetTemp({ id: u.id, temp: 'demo7x2q' });
                    }, lang === 'ar' ? `هتعمل باسورد مؤقت جديد لـ«${u.name.ar}» (@${u.id}). الباسورد القديم هيتلغي ومحدش هيشوفه، والحساب هيتفتح بالجديد بس ويتغير أول دخول. متأكد؟` : `Create a new temporary password for '${u.name.en}' (@${u.id})? The old password stops working and is never shown; it must be changed at first login.`)}>{I.pencil}{t('resetPw', lang)}</button>}
                    {canManageU(u) && !(session && u.id === session.username) && <button type="button" className="att-mini att-mini-red" onClick={() => setConfirmDel({ kind: 'user', id: u.id, name: u.name[lang] })}>{I.trash}{t('delUser', lang)}</button>}
                </div>}
            </div>}
        </div>)}
        {demoMsg && <div className="att-sub" style={{ textAlign: 'center' }}>{demoMsg}</div>}
    </AdminScreen>;

    const srvRoleOf = (u: SrvUser) => (u.role === 'admin' ? 'admin' : (u.role === 'parent' ? 'parent' : (u.leader ? 'leader' : 'teacher')));
    const srvStageOf = (u: SrvUser) => (u.leader ? (u.leaderStage || '') : (() => { const c = (clsList as any[]).find(x => x.id === u.cls); return (c && c.stage) || ''; })());
    const srvShown = users.filter(u => aqm(u.name[lang], u.id, u.staffId || '') && (svRoles.length === 0 || svRoles.includes(srvRoleOf(u))) && (svStages.length === 0 || (!!srvStageOf(u) && svStages.includes(srvStageOf(u)))) && (svFams.length === 0 || (!!u.cls && svFams.includes(u.cls))) && (svGnd === 'all' || genderKey(u.sex) === svGnd));
    const srvChip = (on: boolean) => 'att-chip' + (on ? ' on' : '');
    const srvTgl = (arr: string[], set: (v: string[]) => void, v: string) => () => { set(arr.includes(v) ? arr.filter(x => x !== v) : [...arr, v]); setSrvSaved(false); };
    // r93 — «كل فلتر يخص قبليه» (his voice 2026-11-30): the cards follow the
    // person logged in. Admin/owner sees every card and every person. An
    // أمين خدمة is fixed to the stage+branch he holds (gender is his choice
    // inside it). An أستاذ is fixed to his own family. Fixed cards show as a
    // locked row instead of an openable list.
    const myScope = (() => {
        const me = (users as SrvUser[]).find(u => !!session && u.id === session.username);
        const role = me && me.role ? me.role : 'servant';
        const isAdmin = !me || role === 'admin';
        const isLeader = !!me && role === 'servant' && !!me.leader && !!me.leaderStage;
        const assigned = me ? famTeachers.filter(x => x.teacher === me.id).map(x => x.cls) : [];
        const myFams = Array.from(new Set(assigned.length ? assigned : (me && me.cls ? [me.cls] : [])));
        const cOf = (id: string) => (clsList as any[]).find(x => x.id === id);
        const myStage = isLeader ? String(me!.leaderStage || '') : String((myFams[0] && cOf(myFams[0]) && cOf(myFams[0]).stage) || '');
        const mySex = isLeader ? String(me!.leaderSex || '') : String((myFams[0] && cOf(myFams[0]) && cOf(myFams[0]).sex) || '');
        return { me, isAdmin, isLeader, isTeacher: !isAdmin && !isLeader, myFams, myStage, mySex };
    })();
    const scopeSecs = (secs: FSec[], keys: string[]): FSec[] => {
        if (myScope.isAdmin) return secs;
        const out: FSec[] = [];
        secs.forEach((sec, i) => {
            const k = keys[i];
            if (myScope.isTeacher) {
                if (k === 'fam') out.push({ ...sec, locked: true, allOn: false, sel: myScope.myFams, onAll: () => { }, onToggle: () => { }, opts: sec.opts.filter(o => myScope.myFams.includes(o.id)) });
                return;
            }
            if (k === 'type' || k === 'role') return;
            if (k === 'stage') out.push({ ...sec, locked: true, allOn: !myScope.myStage, sel: myScope.myStage ? [myScope.myStage] : [], onAll: () => { }, onToggle: () => { }, opts: myScope.myStage ? [{ id: myScope.myStage, label: myScope.myStage }] : sec.opts });
            else if (k === 'fam') out.push({ ...sec, opts: sec.opts.filter(o => !myScope.myStage || String(((clsList as any[]).find((c: any) => c.id === o.id) || {}).stage || '') === myScope.myStage) });
            else out.push(sec);
        });
        return out;
    };
    useEffect(() => {
        if (!session) return;
        if (myScope.isTeacher && myScope.myFams.length) {
            setBdFams(myScope.myFams); setFuFams(myScope.myFams); setSvFams(myScope.myFams);
            setBdStages([]); setFuStages([]); setSvStages([]);
        } else if (myScope.isLeader && myScope.myStage) {
            setBdStages([myScope.myStage]); setFuStages([myScope.myStage]); setSvStages([myScope.myStage]);
        }
    }, [session && session.username, myScope.isTeacher, myScope.isLeader, myScope.myStage]);
    const srvAttScreen = <AdminScreen lang={lang} onBack={() => setAdminView('home')} titleKey="tileSrvAtt" subKey="srvAttSub">
        <div className="att-summary"><div style={{ fontWeight: 800, fontSize: 15 }}>{num(users.filter(u => srvMarks[u.id] === 'p').length, lang)} {t('presentOf', lang)} {num(users.length, lang)}</div></div>
        <AttFilter lang={lang} testid="srv-filter" secs={scopeSecs([
            { key: 'role', label: lang === 'ar' ? 'الدور' : 'Role', allLabel: lang === 'ar' ? 'الكل' : 'All', allOn: svRoles.length === 0, onAll: () => { setSvRoles([]); setSrvSaved(false); }, opts: [{ id: 'admin', label: lang === 'ar' ? 'مسؤول' : 'Admin' }, { id: 'leader', label: lang === 'ar' ? 'أمين خدمة' : 'Leader' }, { id: 'teacher', label: lang === 'ar' ? 'أستاذ' : 'Teacher' }], sel: svRoles, onToggle: id => { setSvRoles(v => v.includes(id) ? v.filter(x => x !== id) : [...v, id]); setSrvSaved(false); } },
            gndSec(lang, svGnd, setSvGnd, lang === 'ar' ? 'ذكر' : 'Male', lang === 'ar' ? 'أنثى' : 'Female'),
            { key: 'stage', label: lang === 'ar' ? 'المرحلة' : 'Stage', allLabel: lang === 'ar' ? 'كل المراحل' : 'All stages', allOn: svStages.length === 0, onAll: () => { setSvStages([]); setSvFams([]); setSrvSaved(false); }, opts: Array.from(new Set((clsList as any[]).map(c => String(c.stage || '')).filter(Boolean))).map(st => ({ id: st, label: st })), sel: svStages, onToggle: id => { setSvStages(v => v.includes(id) ? v.filter(x => x !== id) : [...v, id]); setSrvSaved(false); } },
            { key: 'fam', label: lang === 'ar' ? 'الأسرة' : 'Family', allLabel: lang === 'ar' ? 'كل الأسر' : 'All families', allOn: svFams.length === 0, onAll: () => { setSvFams([]); setSrvSaved(false); }, opts: (clsList as any[]).filter(c => svStages.length === 0 || svStages.includes(String(c.stage || ''))).map((c: any) => ({ id: c.id, label: c.name[lang], color: c.color, count: users.filter(u => u.cls === c.id).length })), sel: svFams, onToggle: id => { setSvFams(v => v.includes(id) ? v.filter(x => x !== id) : [...v, id]); setSrvSaved(false); } },
        ], ['role','gnd','stage','fam'])} />
        <div className="att-sub" style={{ margin: 0 }} data-testid="srv-count">{lang === 'ar' ? `${num(srvShown.length, lang)} من ${num(users.length, lang)}` : `${srvShown.length} of ${users.length}`}</div>
        {aqBox}
        {(() => { const vis = srvShown; const setAll = (v: 'p' | 'a' | null) => { setSrvMarks(m => { const n = { ...m }; vis.forEach(u => { n[u.id] = v; }); return n; }); setSrvSaved(false); }; return vis.length > 0 && <div className="att-chips" style={{ gap: 8 }}>
            <button type="button" className="att-chip" onClick={() => setAll('p')}>{lang === 'ar' ? 'حضّر الكل' : 'All present'}</button>
            <button type="button" className="att-chip" onClick={() => setAll('a')}>{lang === 'ar' ? 'غيّب الكل' : 'All absent'}</button>
            <button type="button" className="att-chip" onClick={() => setAll(null)}>{lang === 'ar' ? 'مسح الاختيار' : 'Clear'}</button>
        </div>; })()}
        {srvShown.map(u => <div className="att-kid" key={u.id} style={session && u.id === session.username ? { border: '2px solid var(--orange)' } : undefined}>
            <div className="att-avatar" style={{ width: 40, height: 40, fontSize: 14, background: u.cls ? clsOf(u.cls).color : 'var(--navy)' }}>{u.name[lang][0]}</div>
            <div className="att-kidname">
                <div style={{ fontWeight: 700, fontSize: 14 }}>{u.name[lang]}{session && u.id === session.username ? <span data-testid="srv-me" className="att-perm" style={{ background: 'var(--orange)', color: '#1b1204', fontWeight: 900, marginInlineStart: 6 }}>{lang === 'ar' ? 'أنت · اتحضر تلقائي' : 'You · auto'}</span> : null}</div>
                <div className="att-kidclass">{u.role === 'admin' ? (lang === 'ar' ? 'مسؤول' : 'Admin') : u.role === 'parent' ? (lang === 'ar' ? 'ولي أمر' : 'Parent') : u.leader ? (lang === 'ar' ? 'أمين خدمة' : 'Leader') : (lang === 'ar' ? 'أستاذ' : 'Teacher')}{u.cls ? ' · ' + clsOf(u.cls).name[lang] : ''}</div>
            </div>
            <button type="button" className={srvMarks[u.id] === 'p' ? 'att-mark att-p-on' : 'att-mark att-p-off'} onClick={() => { setSrvMarks(m => ({ ...m, [u.id]: m[u.id] === 'p' ? null : 'p' })); setSrvSaved(false); }}>{t('present', lang)}</button>
            <button type="button" className={srvMarks[u.id] === 'a' ? 'att-mark att-a-on' : 'att-mark att-a-off'} onClick={() => { setSrvMarks(m => ({ ...m, [u.id]: m[u.id] === 'a' ? null : 'a' })); setSrvSaved(false); }}>{t('absent', lang)}</button>
        </div>)}
        {srvShown.length === 0 && <div className="att-card att-sub" style={{ textAlign: 'center' }}>{lang === 'ar' ? 'مفيش حد بالفلاتر دي' : 'Nobody matches these filters'}</div>}
        {srvSaved && <div className="att-saved">{I.check}{t('savedOk', lang)}</div>}
        <button type="button" className="att-btn att-btn-orange" onClick={() => setSrvSaved(true)}>{t('saveSrv', lang)}</button>
    </AdminScreen>;

    const lessonsScreen = <AdminScreen lang={lang} onBack={() => setAdminView('home')} titleKey="tileLessons">
        {aqBox}
        {lessons.filter(l => aqm(l.title[lang], l.cls ? clsOf(l.cls).name[lang] : '')).map(l => <div className="att-card" key={l.id} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{ flex: 1, fontWeight: 800, fontSize: 14.5, color: 'var(--title)' }}>{l.title[lang]}</div>
                <span className={l.done ? 'att-perm full' : 'att-perm'}>{l.done ? t('prepared', lang) : t('notYet', lang)}</span>
            </div>
            <div className="att-sub" style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                {l.cls ? <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><span className="att-dot" style={{ background: clsOf(l.cls).color, width: 8, height: 8 }} />{clsOf(l.cls).name[lang]}</span> : t('allClasses', lang)}
                <span>·</span><span>{l.date[lang]}</span>
            </div>
            <div className="att-note" style={{ padding: '9px 11px' }}><span className="att-note-title">{t('prep', lang)}:</span> <span style={{ fontSize: 13 }}>{l.prep[lang]}</span></div>
            <button type="button" className={l.done ? 'att-btn att-btn-ghost' : 'att-btn att-btn-navy'} style={{ padding: 10, fontSize: 13 }}
                onClick={() => { setLessons(ls => ls.map(x => x.id === l.id ? { ...x, done: !x.done } : x)); setAudit(a => [{ ar: `${l.title.ar}: ${l.done ? 'اتفتح التحضير تاني' : 'اتحضّر'}`, en: `${l.title.en}: marked ${l.done ? 'pending' : 'prepared'}`, when: nowLine }, ...a]); }}>
                {l.done ? t('notYet', lang) : t('prepared', lang)}
            </button>
        </div>)}
        <button type="button" className="att-btn att-btn-orange" onClick={() => setDemoMsg(t('demoNote', lang))}>{I.plus}{t('addLesson', lang)}</button>
        {demoMsg && <div className="att-sub" style={{ textAlign: 'center' }}>{demoMsg}</div>}
    </AdminScreen>;

    const followKids = kids.filter(k => k.streak >= alertThreshold);
    const followStatusOf = (k: Kid): FollowStatus => { const f = followSt[k.id]; const rs = runStartOf(k); return f && rs !== '' && f.runStart === rs && (FOLLOW_STATUS as readonly string[]).indexOf(f.status) !== -1 ? f.status as FollowStatus : 'pending'; };
    const setFollowStatus = async (k: Kid, fs: FollowStatus) => {
        const rs = runStartOf(k);
        if (!rs || followBusy) return;
        setFollowBusy(true);
        if (session) {
            try {
                const r = await apiCall('followSet', { token: session.token, code: k.id, runStart: rs, status: fs });
                if (!r.ok) {
                    if (r.error === 'stale_run') { setSyncMsg(t('ackStale', lang)); refresh(true); } else setSyncMsg(t('noPermGen', lang));
                    setTimeout(() => setSyncMsg(null), 4000); setFollowBusy(false); return;
                }
            } catch { setLsQueue(enqueue({ type: 'mut', action: 'followSet', payload: { code: k.id, runStart: rs, status: fs }, user: session.username })); setOffline(true); setSyncMsg(t('queuedMsg', lang)); setTimeout(() => setSyncMsg(null), 4000); }
        }
        setFollowBusy(false);
        setFollowSt(prev => ({ ...prev, [k.id]: { runStart: rs, status: fs } }));
        setAudit(a => [{ ar: `${k.name.ar}: حالة الافتقاد أصبحت "${(T as any)['st' + fs[0].toUpperCase() + fs.slice(1)].ar}"`, en: `${k.name.en}: follow-up set to ${fs}`, when: nowLine }, ...a]);
    };
    const fuAdd = async (p: { kid: string; kind: string; status: string; date: string; time: string; result: string; note: string }): Promise<boolean> => {
        if (!session) { setFuRows(r => [...r, { id: 'L' + Date.now(), ...(p as any), by: 'demo', byName: '' }]); return true; }
        try { const r = await apiCall('followAdd', { token: session.token, ...p }); if (!r || !r.ok) return false; setFuRows(rs => [...rs, { id: r.id, ...(p as any), by: session.username, byName: session.name }]); return true; } catch { return false; }
    };
    const fuEdit = async (id: string, patch: Record<string, string>): Promise<boolean> => {
        if (session) { try { const r = await apiCall('followEdit', { token: session.token, id, ...patch }); if (!r || !r.ok) return false; } catch { return false; } }
        setFuRows(rs => rs.map(x => x.id === id ? { ...x, ...(patch as any), ...(patch.status === 'done' && x.kind === 'visit' ? { result: '' } : {}) } : x)); return true;
    };
    const fuDel = async (id: string): Promise<boolean> => {
        if (session) { try { const r = await apiCall('followDel', { token: session.token, id }); if (!r || !r.ok) return false; } catch { return false; } }
        setFuRows(rs => rs.filter(x => x.id !== id)); return true;
    };
    const addrSave = async (kid: string, text: string, lat: number | '', lng: number | ''): Promise<boolean> => {
        if (session) { try { const r = await apiCall('addrSet', { token: session.token, kid, text, lat, lng }); if (!r || !r.ok) return false; } catch { return false; } }
        setAddrs(as => [...as.filter(x => x.kid !== kid), { kid, text, lat, lng, status: '', note: '', at: '' }]); return true;
    };
    const addrParent = async (status: string, note: string): Promise<boolean> => {
        if (!session) return false;
        try { const r = await apiCall('addrStatus', { token: session.token, status, note, ...(parentKid && parentKid.code ? { kid: String(parentKid.code) } : {}) }); if (!r || !r.ok) return false; await fuLoad(); return true; } catch { return false; }
    };
    const fuTabV: 'need' | 'all' | 'cal' = fuTab;
    const fuStageOf = (cid?: string | null) => { const c = (clsList as any[]).find(x => x.id === cid); return (c && c.stage) || ''; };
    const fuBase = (fuTabV === 'all' ? kids : followKids);
    const fuList = fuBase.filter(k => aqm(k.name[lang], k.id) && (fuFams.length === 0 || fuFams.includes(k.cls)) && (fuStages.length === 0 || fuStages.includes(fuStageOf(k.cls))) && (fuGnd === 'all' || genderKey(k.sex) === fuGnd));
    const fuLastDone = (kid: string) => fuRows.filter(r => r.kid === kid && r.status === 'done').sort((x, y) => (y.date + y.time).localeCompare(x.date + x.time))[0];
    const fuNextPlan = (kid: string) => fuRows.filter(r => r.kid === kid && r.status === 'planned' && r.date >= todayLocalIso()).sort((x, y) => x.date.localeCompare(y.date))[0];
    const followScreen = (() => { const ar = lang === 'ar'; const tdy = todayLocalIso(); const mStart = tdy.slice(0, 8) + '01';
        const nMonth = fuRows.filter(r => r.status === 'done' && r.date >= mStart && r.date <= tdy).length;
        const nPlan = fuRows.filter(r => r.status === 'planned' && r.date >= tdy).length;
        return <AdminScreen lang={lang} onBack={() => { if (loc.pathname === '/follow') navigate('/'); else setAdminView('home'); }} titleKey="tileFollow" subKey="followSub">
        <div className="att-stats3">
            <div className="att-stat"><div className="att-stat-v" style={{ color: 'var(--red)' }}>{num(followKids.length, lang)}</div><div className="att-stat-l">{ar ? 'محتاجين افتقاد' : 'Need follow-up'}</div></div>
            <div className="att-stat"><div className="att-stat-v" style={{ color: 'var(--green)' }}>{num(nMonth, lang)}</div><div className="att-stat-l">{ar ? 'تمت الشهر ده' : 'Done this month'}</div></div>
            <div className="att-stat"><div className="att-stat-v" style={{ color: 'var(--title)' }}>{num(nPlan, lang)}</div><div className="att-stat-l">{ar ? 'مخططة جاية' : 'Planned'}</div></div>
        </div>
        <div className="att-chips" style={{ gap: 8 }}>
            <button type="button" className={fuTabV === 'need' ? 'att-chip on' : 'att-chip'} onClick={() => setFuTab('need')}>{ar ? 'محتاجين افتقاد' : 'Need follow-up'}</button>
            <button type="button" className={fuTabV === 'all' ? 'att-chip on' : 'att-chip'} onClick={() => setFuTab('all')}>{ar ? 'كل الأطفال' : 'All kids'}</button>
            <button type="button" className={fuTabV === 'cal' ? 'att-chip on' : 'att-chip'} onClick={() => setFuTab('cal')}>{ar ? 'التقويم' : 'Calendar'}</button>
        </div>
        {fuTabV === 'cal' && <div className="att-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div className="att-sub" style={{ margin: 0 }}>{ar ? 'الأيام اللي فيها زيارة أو اتصال متعلّمة. دوس على يوم تشوف مين.' : 'Days with a visit or call are marked. Tap a day to see who.'}</div>
            <MonthCal ym={fuYm} lang={lang} sel={fuDay} marks={fuRows.filter(r => r.status === 'done' || r.status === 'planned').reduce((m: Record<string, number>, r) => { m[r.date] = (m[r.date] || 0) + 1; return m; }, {})}
                onNav={d => { const [y, mo] = fuYm.split('-').map(Number); const dt = new Date(y, mo - 1 + d, 1); setFuYm(dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0')); setFuDay(''); }}
                onPick={iso => setFuDay(fuDay === iso ? '' : iso)} />
            {fuDay && <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                {fuRows.filter(r => r.date === fuDay).length === 0 && <div className="att-sub">{ar ? 'مفيش في اليوم ده' : 'Nothing on this day'}</div>}
                {fuRows.filter(r => r.date === fuDay).map(r => { const k = kids.find(x => x.id === r.kid); return <div key={r.id} className="att-rowline" style={{ gap: 8, flexWrap: 'wrap' }}><b style={{ fontSize: 13 }}>{k ? k.name[lang] : r.kid}</b><span className="att-sub">{(r.kind === 'visit' ? (ar ? 'زيارة' : 'Visit') : (ar ? 'اتصال' : 'Call')) + (r.status === 'planned' ? (ar ? ' (مخططة)' : ' (planned)') : '')}{r.time ? ' ' + num(r.time, lang) : ''}</span></div>; })}
            </div>}
        </div>}
        {fuTabV !== 'cal' && <>
        <div className="att-sub" style={{ margin: 0 }}>{fuTabV === 'need' ? (ar ? `الأطفال اللي غابوا ${num(alertThreshold, lang)} مرات ورا بعض أو أكتر. دوس اتصال أو زيارة وسجّل اللي حصل.` : `Kids who missed ${alertThreshold} or more in a row. Tap Call or Visit and record what happened.`) : (ar ? 'كل الأطفال. دوس اتصال أو زيارة لأي طفل.' : 'All kids. Tap Call or Visit for any kid.')}</div>
        <AttFilter lang={lang} testid="fu-filter" secs={scopeSecs([
            gndSec(lang, fuGnd, setFuGnd),
            { key: 'stage', label: ar ? 'المرحلة' : 'Stage', allLabel: ar ? 'كل المراحل' : 'All stages', allOn: fuStages.length === 0, onAll: () => { setFuStages([]); setFuFams([]); }, opts: Array.from(new Set((clsList as any[]).map(c => String(c.stage || '')).filter(Boolean))).map(st => ({ id: st, label: st })), sel: fuStages, onToggle: id => setFuStages(v => v.includes(id) ? v.filter(x => x !== id) : [...v, id]) },
            { key: 'fam', label: ar ? 'الأسرة' : 'Family', allLabel: ar ? 'كل الأسر' : 'All families', allOn: fuFams.length === 0, onAll: () => setFuFams([]), opts: (clsList as any[]).filter(c => (fuStages.length === 0 || fuStages.includes(String(c.stage || ''))) && fuBase.some(k => k.cls === c.id)).map((c: any) => ({ id: c.id, label: c.name[lang], color: c.color, count: fuBase.filter(k => k.cls === c.id).length })), sel: fuFams, onToggle: id => setFuFams(v => v.includes(id) ? v.filter(x => x !== id) : [...v, id]) },
        ], ['gnd','stage','fam'])} />
        <div className="att-sub" style={{ margin: 0 }} data-testid="fu-count">{ar ? `${num(fuList.length, lang)} من ${num(fuBase.length, lang)}` : `${fuList.length} of ${fuBase.length}`}</div>
        {aqBox}
        {fuList.length === 0 && <div className="att-sub">{fuTabV === 'need' ? (ar ? 'مفيش أطفال محتاجين افتقاد دلوقتي 👍' : 'No kids need a follow-up right now') : t('noAlerts', lang)}</div>}
        {(() => { const ar = lang === 'ar'; const vis = fuList.filter(k => aqm(k.name[lang], k.id)).map(k => k.id);
            if (fuSel === null) return vis.length > 0 && <div className="att-chips"><button type="button" className="att-chip" onClick={() => { setFuSel([]); if (!fuBD) setFuBD(isoAdd(todayLocalIso(), 1)); }}>{ar ? 'تحديد أكتر من طفل' : 'Select several'}</button></div>;
            const date = fuBD || isoAdd(todayLocalIso(), 1);
            return <div className="att-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ fontWeight: 800, fontSize: 14 }}>{ar ? `اتحدد ${num(fuSel.length, lang)} من ${num(vis.length, lang)}` : `${fuSel.length} of ${vis.length} selected`}</div>
                <div className="att-chips" style={{ gap: 8 }}>
                    <button type="button" className="att-chip" onClick={() => setFuSel(fuSel.length === vis.length ? [] : vis)}>{fuSel.length === vis.length && vis.length > 0 ? (ar ? 'إلغاء الكل' : 'Clear all') : (ar ? 'تحديد الكل' : 'Select all')}</button>
                    <button type="button" className="att-chip" onClick={() => setFuSel(null)}>{ar ? 'إلغاء' : 'Cancel'}</button>
                </div>
                <div className="att-chips" style={{ gap: 8 }}>
                    <button type="button" className={fuBK === 'visit' ? 'att-chip on' : 'att-chip'} onClick={() => setFuBK('visit')}>{ar ? 'زيارة' : 'Visit'}</button>
                    <button type="button" className={fuBK === 'call' ? 'att-chip on' : 'att-chip'} onClick={() => setFuBK('call')}>{ar ? 'اتصال' : 'Call'}</button>
                </div>
                <div style={{ minWidth: 0 }}><DateInput value={date} onChange={e => setFuBD(e.target.value)} /></div>
                <button type="button" className="att-btn att-btn-orange" disabled={!fuSel.length || fuBusy} style={{ opacity: fuSel.length ? 1 : .45 }} onClick={async () => {
                    const pick = fuSel.slice(); if (!window.confirm(ar ? `تخطّط ${fuBK === 'visit' ? 'زيارة' : 'اتصال'} لـ ${num(pick.length, lang)} طفل يوم ${date}؟` : `Plan a ${fuBK} for ${pick.length} kids on ${date}?`)) return;
                    setFuBusy(true); let bad = 0;
                    for (const id of pick) { const ok = await fuAdd({ kid: id, kind: fuBK, status: 'planned', date, time: '', result: '', note: '' }); if (!ok) bad++; }
                    setFuBusy(false); setFuSel(null); if (bad) window.alert(ar ? `${num(bad, lang)} ماتحفظوش` : `${bad} not saved`);
                }}>{ar ? 'خطّط للمحددين' : 'Plan for selected'}</button>
            </div>; })()}
        {fuList.map(k => {
            const last = fuLastDone(k.id); const nxt = fuNextPlan(k.id);
            return <div className="att-card att-fu-card" key={k.id} onClick={fuSel !== null ? () => setFuSel(v => (v || []).includes(k.id) ? (v || []).filter(x => x !== k.id) : [...(v || []), k.id]) : undefined} style={{ display: 'flex', flexDirection: 'column', gap: 8, ...(fuSel !== null ? { cursor: 'pointer', outline: fuSel.includes(k.id) ? '2px solid var(--orange)' : 'none' } : {}) }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div className="att-avatar" style={{ background: clsOf(k.cls).color, width: 34, height: 34, fontSize: 14 }}>{k.name[lang][0]}</div>
                    <div className="att-kidname" style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontWeight: 800, fontSize: 14.5 }}>{k.name[lang]}</div>
                        <div className="att-kidclass"><span className="att-dot" style={{ background: clsOf(k.cls).color, width: 7, height: 7 }} />{clsOf(k.cls).name[lang]}{k.streak >= alertThreshold ? (ar ? ` · غايب ${num(k.streak, lang)} مرات ورا بعض` : ` · missed ${k.streak} in a row`) : ''}</div>
                    </div>
                </div>
                <div className={last ? 'att-sub' : 'att-sub att-fu-never'} style={{ margin: 0, ...(last ? { color: 'var(--green)', fontWeight: 700 } : {}) }}>{last ? (ar ? 'آخر تواصل: ' : 'Last contact: ') + (last.kind === 'visit' ? (ar ? 'زيارة ' : 'visit ') : (ar ? 'اتصال ' : 'call ')) + fuWhen(last, lang) : (ar ? 'لسه ماتواصلناش' : 'Not contacted yet')}{nxt ? (ar ? ` · مخطط: ${nxt.kind === 'visit' ? 'زيارة' : 'اتصال'} ${fuWhen(nxt, lang)}` : ` · planned: ${nxt.kind} ${fuWhen(nxt, lang)}`) : ''}</div>
                {fuSel === null && <div className="att-fu-btns" style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <button type="button" className="att-btn att-btn-orange" style={{ flex: '1 1 110px', width: 'auto' }} data-testid="fu-call" onClick={() => { setFuKind('call'); setFuTabInit('log'); setFuKid(k); }}>{ar ? 'اتصال' : 'Call'}</button>
                    <button type="button" className="att-btn att-btn-orange" style={{ flex: '1 1 110px', width: 'auto' }} data-testid="fu-visit" onClick={() => { setFuKind('visit'); setFuTabInit('log'); setFuKid(k); }}>{ar ? 'زيارة' : 'Visit'}</button>
                    <button type="button" className="att-btn att-btn-ghost" style={{ flex: '1 1 110px', width: 'auto' }} data-testid="fu-open" onClick={() => { setFuTabInit('hist'); setFuKid(k); }}>{ar ? 'السجل والعنوان' : 'History & address'}</button>
                </div>}
            </div>;
        })}
        </>}
        {fuKid && <FollowLogSheet key={fuKid.id + fuKind + fuTabInit} kid={fuKid} lang={lang} rows={fuRows} addr={addrs.find(a => a.kid === fuKid.id) || null} canEdit={true} initKind={fuKind} initTab={fuTabInit} onClose={() => setFuKid(null)} onAdd={fuAdd} onEdit={fuEdit} onDel={fuDel} onAddr={addrSave} />}
    </AdminScreen>; })();

    const bdaysScreen = (() => {
        const ar = lang === 'ar';
        type BPerson = { id: string; name: string; kind: string; dob: string; cls?: string | null; stage?: string; sub: string; sex?: string };
        const clsAny = clsList as any[];
        const stageOfC = (cid?: string | null) => { const c = clsAny.find(x => x.id === cid); return (c && c.stage) || ''; };
        const nameOfC = (cid?: string | null) => { const c = clsAny.find(x => x.id === cid); return c ? c.name[lang] : ''; };
        const colOf = (cid?: string | null) => { const c = clsAny.find(x => x.id === cid); return c ? c.color : '#F28C28'; };
        const people: BPerson[] = [];
        // r93: a stored date can arrive as plain ISO ("2016-03-12"), as an ISO
        // date-time ("2016-03-12T00:00:00.000Z") or as text dd/mm/yyyy with
        // Arabic digits. The strict ISO test silently dropped every such row, so
        // a whole-year range came back empty. Normalise instead of filtering out.
        const isoDob = (v: unknown): string => {
            const s = String(v == null ? '' : v).trim().replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
            if (!s) return '';
            const cut = /^\d{4}-\d{2}-\d{2}T/.test(s) ? s.slice(0, 10) : s;
            let y = '', mo = '', d = '';
            let m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(cut);
            if (m) { y = m[1]; mo = m[2]; d = m[3]; }
            else { const m2 = /^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})$/.exec(cut); if (!m2) return ''; y = m2[3]; mo = m2[2]; d = m2[1]; }
            const iso = y.padStart(4, '0') + '-' + mo.padStart(2, '0') + '-' + d.padStart(2, '0');
            const chk = new Date(iso + 'T00:00:00Z');
            return (!isNaN(chk.getTime()) && chk.toISOString().slice(0, 10) === iso) ? iso : '';
        };
        kids.forEach(k => { const bIso = isoDob(k.bdayIso); if (bIso) people.push({ id: k.id, name: k.name[lang], kind: 'kid', dob: bIso, cls: k.cls, stage: stageOfC(k.cls), sub: nameOfC(k.cls) || (ar ? 'طفل' : 'Kid'), sex: k.sex }); });
        (users as SrvUser[]).forEach(u => {
            const dob = isoDob(u.dob);
            if (!dob) return;
            const kind = u.role === 'parent' ? 'parent' : (u.role === 'admin' ? 'admin' : (u.leader ? 'leader' : 'teacher'));
            people.push({ id: u.id, name: u.name[lang], kind, dob, cls: u.cls, stage: u.leader ? (u.leaderStage || '') : stageOfC(u.cls), sex: u.sex, sub: kind === 'parent' ? (ar ? 'ولي أمر' : 'Parent') : kind === 'admin' ? (ar ? 'مسؤول' : 'Admin') : kind === 'leader' ? (ar ? 'أمين خدمة' : 'Family leader') : (ar ? 'أستاذ' : 'Teacher') });
        });
        const TYPES: { k: string; ar: string; en: string }[] = [
            { k: 'kid', ar: 'الأطفال', en: 'Kids' }, { k: 'admin', ar: 'المسؤولين', en: 'Admins' },
            { k: 'leader', ar: 'أمناء الخدمة', en: 'Leaders' }, { k: 'teacher', ar: 'الأساتذة', en: 'Teachers' },
            { k: 'parent', ar: 'أولياء الأمور', en: 'Parents' },
        ];
        const stageList: string[] = Array.from(new Set(clsAny.map(c => String(c.stage || '')).filter(Boolean)));
        const famOpts = clsAny.filter(c => bdStages.length === 0 || bdStages.includes(String(c.stage || '')));
        const typeOk = (p: BPerson) => bdTypes.length === 0 || bdTypes.includes(p.kind);
        const stageOk = (p: BPerson) => bdStages.length === 0 || (!!p.stage && bdStages.includes(p.stage));
        const famOk = (p: BPerson) => bdFams.length === 0 || (!!p.cls && bdFams.includes(p.cls));
        const gndOk = (p: BPerson) => bdGnd === 'all' || genderKey(p.sex) === bdGnd;
        const shown = people.filter(p => typeOk(p) && stageOk(p) && famOk(p) && gndOk(p));
        const inRange: { p: BPerson; iso: string }[] = [];
        // r93: an empty or reversed range used to produce an empty list with no
        // explanation. Fall back to the whole of this year instead.
        const isoOr = (v: string, fb: string) => /^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) ? v : fb;
        const yNow = cairoTodayIso().slice(0, 4);
        const rA = isoOr(bdFrom, yNow + '-01-01'); const rB = isoOr(bdTo, yNow + '-12-31');
        const rLo = rA <= rB ? rA : rB; const rHi = rA <= rB ? rB : rA;
        for (let y = +rLo.slice(0, 4); y <= +rHi.slice(0, 4); y++) shown.forEach(p => { const iso = y + '-' + p.dob.slice(5); if (iso >= rLo && iso <= rHi && aqm(p.name, p.sub)) inRange.push({ p, iso }); });
        inRange.sort((a, b) => a.iso.localeCompare(b.iso) || a.p.name.localeCompare(b.p.name));
        const days: { iso: string; rows: BPerson[] }[] = [];
        inRange.forEach(x => { const last = days[days.length - 1]; if (last && last.iso === x.iso) last.rows.push(x.p); else days.push({ iso: x.iso, rows: [x.p] }); });
        const me = (users as SrvUser[]).find(u => !!session && u.id === session.username);
        const meDob = isoDob(me && me.dob);
        const nextOcc = (dob: string) => { const td = cairoTodayIso(); let iso = td.slice(0, 4) + '-' + dob.slice(5); if (iso < td) iso = (+td.slice(0, 4) + 1) + '-' + dob.slice(5); return iso; };
        const dayLbl = (iso: string) => { const dt = new Date(iso + 'T00:00:00'); const nm = ar ? ['الأحد', 'الاتنين', 'التلات', 'الأربع', 'الخميس', 'الجمعة', 'السبت'][dt.getDay()] : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][dt.getDay()]; return nm + ' ' + num(fmtDmy(iso), lang); };
        const chip = (on: boolean) => 'att-chip' + (on ? ' on' : '');
        const tgl = (arr: string[], set: (v: string[]) => void, v: string) => () => set(arr.includes(v) ? arr.filter(x => x !== v) : [...arr, v]);
        return <AdminScreen lang={lang} onBack={() => setAdminView('home')} titleKey="tileBdays">
            <div className="att-sub">{ar ? 'أعياد ميلاد الأطفال والأساتذة والمسؤولين وأولياء الأمور، مجمّعة باليوم.' : 'Birthdays of kids, teachers, admins and parents, grouped by day.'}</div>
            <div className="att-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div className="att-section-t">{ar ? 'من / إلى' : 'From / to'}</div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <div style={{ flex: '1 1 140px', minWidth: 0 }}><div className="att-sub" style={{ margin: '0 0 2px' }}>{ar ? 'من' : 'From'}</div><DateInput value={bdFrom} max={bdTo} onChange={e => setBdFrom(e.target.value)} /></div>
                <div style={{ flex: '1 1 140px', minWidth: 0 }}><div className="att-sub" style={{ margin: '0 0 2px' }}>{ar ? 'إلى' : 'To'}</div><DateInput value={bdTo} min={bdFrom} onChange={e => setBdTo(e.target.value)} /></div>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" className="att-mini att-mini-ghost" onClick={() => { setBdFrom(isoAdd(cairoTodayIso(), -7)); setBdTo(isoAdd(cairoTodayIso(), 7)); }}>{ar ? 'أسبوع قبل وأسبوع بعد النهارده' : 'A week before and after today'}</button>
            <button type="button" className="att-mini att-mini-ghost" data-testid="bd-whole-year" onClick={() => { const y = cairoTodayIso().slice(0, 4); setBdFrom(y + '-01-01'); setBdTo(y + '-12-31'); }}>{ar ? 'السنة كلها' : 'The whole year'}</button>
            </div>
        </div>
        <AttFilter lang={lang} testid="bd-filter" secs={scopeSecs([
            { key: 'type', label: ar ? 'الفئة' : 'Type', allLabel: ar ? 'الكل' : 'All', allOn: bdTypes.length === 0, onAll: () => setBdTypes([]), opts: TYPES.map(x => ({ id: x.k, label: ar ? x.ar : x.en })), sel: bdTypes, onToggle: id => setBdTypes(v => v.includes(id) ? v.filter(x => x !== id) : [...v, id]) },
            gndSec(lang, bdGnd, setBdGnd),
            { key: 'stage', label: ar ? 'المرحلة' : 'Stage', allLabel: ar ? 'كل المراحل' : 'All stages', allOn: bdStages.length === 0, onAll: () => { setBdStages([]); setBdFams([]); }, opts: stageList.map(st => ({ id: st, label: st })), sel: bdStages, onToggle: id => setBdStages(v => v.includes(id) ? v.filter(x => x !== id) : [...v, id]) },
            { key: 'fam', label: ar ? 'الأسرة' : 'Family', allLabel: ar ? 'كل الأسر' : 'All families', allOn: bdFams.length === 0, onAll: () => setBdFams([]), opts: famOpts.map((c: any) => ({ id: c.id, label: c.name[lang], color: c.color, count: people.filter(p => p.cls === c.id).length })), sel: bdFams, onToggle: id => setBdFams(v => v.includes(id) ? v.filter(x => x !== id) : [...v, id]) },
        ], ['type','gnd','stage','fam'])} />
        <div className="att-sub" style={{ margin: 0 }} data-testid="bd-count">{ar ? `${num(inRange.length, lang)} عيد ميلاد · ${num(days.length, lang)} يوم` : `${inRange.length} birthdays · ${days.length} days`}</div>
            {aqBox}
            {inRange.length === 0 && <div className="att-card att-sub" data-testid="bday-empty" style={{ textAlign: 'center' }}>{ar ? 'مفيش أعياد ميلاد في الفترة دي' : 'No birthdays in this period'}</div>}
            {(() => { const td = cairoTodayIso(); const n = inRange.filter(x => x.iso === td).length; return n > 0 ? <div data-testid="bday-today-banner" style={{ background: 'linear-gradient(135deg,#F28C28,#f5a553)', color: '#1b1204', borderRadius: 16, padding: '12px 14px', fontWeight: 900, fontSize: 14 }}>{ar ? `النهارده عيد ميلاد ${num(n, lang)}، افتكر تهنّيهم` : `${n} birthday${n === 1 ? '' : 's'} today, remember to greet them`}</div> : null; })()}
            {days.map(d => <div key={d.iso} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div className="att-section-t" data-testid="bday-day" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><span>{dayLbl(d.iso)}</span><span style={{ fontWeight: 700, color: 'var(--muted)', fontSize: 12 }}>{ar ? `${num(d.rows.length, lang)} ${d.rows.length === 1 ? 'شخص' : 'أشخاص'}` : `${d.rows.length}`}</span></div>
                {d.rows.map(p => { const td = cairoTodayIso(); const isToday = d.iso === td; const diff = Math.round((new Date(d.iso + 'T00:00:00').getTime() - new Date(td + 'T00:00:00').getTime()) / 86400000); const past = diff < 0; return <div className="att-kid" key={p.id + d.iso} data-testid={isToday ? 'bday-today' : 'bday-row'} style={{ flexWrap: 'wrap', ...(isToday ? { border: '2px solid var(--orange)', background: 'rgba(242,140,40,.16)' } : past ? { opacity: 0.6 } : {}) }}>
                    <div className="att-avatar" style={{ background: colOf(p.cls) }}>{p.name[0]}</div>
                    <div className="att-kidname" style={{ minWidth: 0 }}>
                        <div style={{ fontWeight: 700, fontSize: 14, overflowWrap: 'anywhere' }}>{p.name}</div>
                        <div className="att-kidclass"><span className="att-dot" style={{ background: colOf(p.cls), width: 7, height: 7 }} />{p.sub}{p.stage ? ' · ' + p.stage : ''} · {ar ? (past || isToday ? 'كمّل ' : 'هيكمل ') : (past || isToday ? 'turned ' : 'turns ')}{num(ageOn(p.dob, d.iso) ?? '', lang)}</div>
                    </div>
                    <span className={isToday ? 'att-perm full' : 'att-perm'} style={isToday ? { background: 'var(--orange)', color: '#1b1204', fontWeight: 900 } : undefined}>{isToday ? (ar ? 'النهارده · هنّيه' : 'Today · greet') : past ? (ar ? `فات من ${num(-diff, lang)} ${-diff === 1 ? 'يوم' : 'أيام'}` : `${-diff}d ago`) : `${t('daysLeft', lang)} ${num(diff, lang)}`}</span>
                </div>; })}
            </div>)}
        </AdminScreen>;
    })();

    const broadcastScreen = <AdminScreen lang={lang} onBack={() => setAdminView('home')} titleKey="tileBroadcast">
        <div>
            <div className="att-sub" style={{ marginBottom: 6, fontWeight: 700 }}>{t('bcTo', lang)}</div>
            <div className="att-chips">
                <button type="button" className={bcCls === null ? 'att-chip on' : 'att-chip'} onClick={() => setBcCls(null)}>{t('bcAll', lang)}</button>
                {clsList.map(c => <button key={c.id} type="button" className={bcCls === c.id ? 'att-chip on' : 'att-chip'} onClick={() => setBcCls(c.id)}><span className="att-dot" style={{ background: c.color }} />{c.name[lang]}</button>)}
            </div>
        </div>
        <textarea {...rbC('bc.text', 'att-textarea')} rows={4} placeholder={t('bcPh', lang)} value={bcText} onChange={e => { setBcText(e.target.value); setBcSent(false); }} />
        <div className="att-sub">{t('bcNote', lang)}</div>
        {bcSent && <div className="att-saved">{I.check}{t('bcDone', lang)} · {bcCls ? clsOf(bcCls).name[lang] : t('bcAll', lang)}</div>}
        <button type="button" className="att-btn att-btn-orange" disabled={bcBusy} style={bcBusy ? { opacity: 0.6 } : {}} onClick={async () => {
            if (bcBusy) return;
            if (!reqCheck([['bc.text', 'نص الرسالة', 'Message text', !!bcText.trim()]], lang)) return;
            setBcBusy(true);
            if (session) {
                const r = await runMut('broadcast', { cls: bcCls, text: bcText }, false);
                if (r) { setBcSent(true); refresh(true); }
            } else {
                setBcSent(true);
                setAudit(a => [{ ar: `المسؤول جهّز رسالة لأهالي ${bcCls ? clsOf(bcCls).name.ar : 'كل الفصول'}`, en: `Admin prepared a message for ${bcCls ? clsOf(bcCls).name.en : 'all classes'} parents`, when: nowLine }, ...a]);
            }
            setBcBusy(false);
        }}>{I.mega}{bcBusy ? t('saving', lang) : t('bcSend', lang)}</button>
    </AdminScreen>;

    const topByPoints = [...kids].sort((a, b) => points[b.id] - points[a.id]).slice(0, 10);
    const pointsScreen = <AdminScreen lang={lang} onBack={() => setAdminView('home')} titleKey="tilePoints" subKey="pointsSub">
        {aqBox}
        {(() => { const list = (aq.trim() ? [...kids].sort((a, b) => points[b.id] - points[a.id]).filter(k => aqm(k.name[lang], k.id)).slice(0, 50) : topByPoints); const ar = lang === 'ar';
            if (ptsSel === null) return <div className="att-chips"><button type="button" className="att-chip" onClick={() => setPtsSel([])}>{ar ? 'تحديد أكتر من طفل' : 'Select several'}</button></div>;
            const ids = list.map(k => k.id);
            return <div className="att-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ fontWeight: 800, fontSize: 14 }}>{ar ? `اتحدد ${num(ptsSel.length, lang)} من ${num(ids.length, lang)}` : `${ptsSel.length} of ${ids.length} selected`}</div>
                <div className="att-chips" style={{ gap: 8 }}>
                    <button type="button" className="att-chip" onClick={() => setPtsSel(ptsSel.length === ids.length ? [] : ids)}>{ptsSel.length === ids.length ? (ar ? 'إلغاء الكل' : 'Clear all') : (ar ? 'تحديد الكل' : 'Select all')}</button>
                    <button type="button" className="att-chip" onClick={() => setPtsSel(null)}>{ar ? 'إلغاء' : 'Cancel'}</button>
                </div>
                <button type="button" className="att-btn att-btn-orange" disabled={!ptsSel.length || !!ptsBusy} style={{ opacity: ptsSel.length ? 1 : .45 }} onClick={async () => {
                    const pick = ptsSel.slice(); if (!window.confirm(ar ? `تدّي ٥ نقط لـ ${num(pick.length, lang)} طفل؟` : `Give 5 points to ${pick.length} kids?`)) return;
                    setPtsBusy('bulk');
                    for (const id of pick) { setPoints(p => ({ ...p, [id]: p[id] + 5 })); if (session) await runMut('addPoints', { code: id, delta: 5 }); }
                    setPtsBusy(null); setPtsSel(null);
                }}>{ar ? 'إدّي ٥ نقط للمحددين' : 'Give 5 points to selected'}</button>
            </div>; })()}
        {(aq.trim() ? [...kids].sort((a, b) => points[b.id] - points[a.id]).filter(k => aqm(k.name[lang], k.id)).slice(0, 50) : topByPoints).map((k, i) => <div className="att-kid" key={k.id} onClick={ptsSel !== null ? () => setPtsSel(v => (v || []).includes(k.id) ? (v || []).filter(x => x !== k.id) : [...(v || []), k.id]) : undefined} style={ptsSel !== null ? { cursor: 'pointer', outline: (ptsSel || []).includes(k.id) ? '2px solid var(--orange)' : 'none', background: (ptsSel || []).includes(k.id) ? 'var(--soft, #FFF3E3)' : undefined } : undefined}>
            <div style={{ width: 24, textAlign: 'center', fontWeight: 800, color: i < 3 ? 'var(--orange)' : 'var(--muted)', fontSize: 15 }}>{num(i + 1, lang)}</div>
            <div className="att-avatar" style={{ width: 38, height: 38, fontSize: 14, background: clsOf(k.cls).color }}>{k.name[lang][0]}</div>
            <div className="att-kidname">
                <div style={{ fontWeight: 700, fontSize: 14 }}>{k.name[lang]}</div>
                <div className="att-kidclass" style={{ whiteSpace: 'normal' }}>{kidWho(k, lang)}</div>
            </div>
            <strong style={{ color: 'var(--title)', fontSize: 14 }}>{num(points[k.id], lang)} {t('ptsUnit', lang)}</strong>
            <button type="button" className="att-mini att-mini-green" disabled={!!ptsBusy || ptsSel !== null} onClick={async () => {
                if (ptsBusy) return;
                setPtsBusy(k.id);
                setPoints(p => ({ ...p, [k.id]: p[k.id] + 5 }));
                if (session) await runMut('addPoints', { code: k.id, delta: 5 });
                setPtsBusy(null);
            }}>{t('award', lang)}</button>
        </div>)}
    </AdminScreen>;

    const reportPanel = <div className="att-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {reportBody}
    </div>;

    const doExport = async (kind: 'excel' | 'pdf') => {
        let kidsL: { code: string; name: string; cls: string }[] = [];
        let attL: { d: string; code: string; status: string }[] = [];
        if (session) {
            try { const r = await apiCall('exportReport', { token: session.token }); if (!r.ok) { setSyncMsg(t('noPerms', lang)); return; } kidsL = r.kids; attL = r.att; } catch (e) { setSyncMsg(t('connErr', lang)); return; }
        } else {
            // Demo preview: same report from the fake local data.
            kidsL = kids.map(k => ({ code: k.id, name: k.name[lang], cls: k.cls ? clsOf(k.cls).name[lang] : '-' }));
            kids.forEach(k => (k.hist || []).forEach((h, i) => { if (h) attL.push({ d: allDates[i + (allDates.length - (k.hist || []).length)] || '', code: k.id, status: h === 'p' ? 'حاضر' : 'غائب' }); }));
        }
        attL = attL.filter(x => x.d >= (repFrom || '0000') && x.d <= (repTo || '9999'));
        const { csv, html } = buildReport(kidsL, attL, lang, t, `${fmtNumDate(repFrom)} - ${fmtNumDate(repTo)}`);
        if (kind === 'excel') {
            const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
            const aEl = document.createElement('a'); aEl.href = url; aEl.download = 'attendance-report.csv'; aEl.click();
            setTimeout(() => URL.revokeObjectURL(url), 5000);
        } else {
            const url = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
            window.open(url, '_blank');
            setTimeout(() => URL.revokeObjectURL(url), 60000);
        }
    };
    const retNames: Record<string, string> = lang === 'ar' ? { att: 'حضور مدارس الأحد', hymnAtt: 'حضور الألحان', notes: 'ملاحظات اليوم', comments: 'تعليقات الأطفال' } : { att: 'Sunday school attendance', hymnAtt: 'Hymns attendance', notes: 'Day notes', comments: 'Kid comments' };
    // Dates arrive from the sheet in several shapes (ISO, ISO+time, dd/mm/yyyy,
    // Arabic digits). ageFrom/dobToIso only accept a bare ISO date, so a real
    // birthday stored as ISO+time used to look "missing" — this checks the shape
    // itself instead of the age.
    const dobOk = (v: unknown): boolean => {
        const t = String(v == null ? '' : v).trim().replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
        const cut = /^\d{4}-\d{2}-\d{2}T/.test(t) ? t.slice(0, 10) : t;
        let y = 0, mo = 0, d = 0;
        const m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(cut);
        if (m) { y = +m[1]; mo = +m[2]; d = +m[3]; }
        else { const m2 = /^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})$/.exec(cut); if (!m2) return false; d = +m2[1]; mo = +m2[2]; y = +m2[3]; }
        const chk = new Date(Date.UTC(y, mo - 1, d));
        return chk.getUTCFullYear() === y && chk.getUTCMonth() === mo - 1 && chk.getUTCDate() === d;
    };
    const gapFams = (clsList as any[]).filter(c => !famComplete(c));
    const gapKids = kids.filter(k => !genderKey(k.sex));
    const gapStaff = (users as SrvUser[]).filter(u => u.role !== 'parent' && !genderKey(u.sex));
    const gapMixed = (clsList as any[]).filter(c => genderKey(c.sex) && kids.some(k => k.cls === c.id && genderKey(k.sex) && genderKey(k.sex) !== genderKey(c.sex)));
    const gapDob = (users as SrvUser[]).filter(u => !dobOk(u.dob)).length + kids.filter(k => !dobOk(k.bdayIso)).length;
    const gapNameEn = [...kids.filter(k => k.nameEnMissing), ...(users as SrvUser[]).filter(u => u.nameEnMissing)];
    // r94 — data alerts with saved decisions. The look follows his approved
    // mock (2026-11-30): a bell card per oddity with its reason chips, and a
    // tap-through record sheet that puts the two records side by side with
    // keep / report / delete. A decision is stored on the server so the same
    // case is never shown again.
    type DRec = { code: string; name: string; color: string; rows: [string, string][]; dup?: boolean };
    type DAlert = { key: string; kind: string; code: string; title: string; why: string; who: string; cls: string | null; canRemove: boolean; tone: 'dup' | 'miss' | 'fam' | 'usr'; tags: string[]; recs: DRec[] };
    // Dates arrive from the sheet in several shapes (ISO, ISO+time, dd/mm/yyyy,
    // Arabic digits). ageFrom/dobToIso only accept a bare ISO date, so a real
    // birthday stored as ISO+time used to look "missing" — this checks the shape
    // itself instead of the age.
    const inAlertScope = (cls: string | null) => {
        if (myScope.isAdmin) return true;
        if (!cls) return false;
        if (myScope.isTeacher) return myScope.myFams.includes(cls);
        return !!myScope.myStage && String(((clsList as any[]).find((c: any) => c.id === cls) || {}).stage || '') === myScope.myStage;
    };
    const canRemoveRec = !!session && (session.role === 'admin' || !!session.perms.users);
    const AL = (a: string, b: string) => (lang === 'ar' ? a : b);
    const famNameOf = (id: string | null) => (id ? String(((clsOf(id) as any).name || {})[lang] || '') : '');
    const dobTxt = (v: unknown) => { const t = String(v == null ? '' : v).trim(); return t ? (/^\d{4}-\d{2}-\d{2}/.test(t) ? t.slice(0, 10) : t) : AL('مش متسجل', 'not set'); };
    const kidRec = (k: Kid, dup?: boolean): DRec => ({
        code: k.id, name: k.name[lang], dup, color: String((clsOf(k.cls) as any).color || '#F28C28'),
        rows: [[AL('الكود', 'Code'), k.id], [AL('الاسم', 'Name'), k.name[lang]], [AL('الأسرة', 'Family'), famNameOf(k.cls) || '—'], [AL('الميلاد', 'Born'), dobTxt(k.bdayIso)], [AL('النوع', 'Sex'), k.sex || AL('مش متسجل', 'not set')]],
    });
    const dataAlerts: DAlert[] = (() => {
        if (!session || session.role === 'parent') return [];
        const out: DAlert[] = [];
        const push = (a: DAlert) => { if (!alertDec[a.key]) out.push(a); };
        const byName: Record<string, Kid[]> = {};
        kids.forEach(k => { const n = String(k.name.ar || '').trim(); if (!n) return; (byName[n] = byName[n] || []).push(k); });
        Object.keys(byName).forEach(n => {
            const g = byName[n];
            if (g.length < 2) return;
            const ids = g.map(x => x.id).join(AL('، ', ', '));
            push({
                key: 'dup:' + g.map(x => x.id).sort().join('+'), kind: 'kid', code: '', cls: g[0].cls, who: n, tone: 'dup',
                canRemove: canRemoveRec && g.every(x => inAlertScope(x.cls)),
                title: AL('بيانات محتاجة مراجعة', 'Record needs review'),
                why: AL(`«${n}» مسجل ${num(g.length, lang)} مرات في نفس الأسرة (${famNameOf(g[0].cls)}) وبنفس تاريخ الميلاد. الكودين: ${ids}. راجعهم وقرر.`, `"${n}" is registered ${g.length} times in the same family (${famNameOf(g[0].cls)}) with the same date of birth. Codes: ${ids}. Compare them and decide.`),
                tags: [AL('اسم مكرر', 'Duplicate name'), AL('الأطفال · ', 'Kids · ') + famNameOf(g[0].cls)],
                recs: g.map(x => kidRec(x)),
            });
        });
        kids.forEach(k => { if (!genderKey(k.sex)) push({ key: 'kidnogender:' + k.id, kind: 'kid', code: k.id, cls: k.cls, who: k.name[lang], canRemove: false, tone: 'miss',
            title: AL('نوع الطفل مش متسجل', 'Kid gender missing'),
            why: AL('من غير ولد/بنت، فمش بيظهر في فلتر النوع ولا في حساب أولاد/بنات الأسرة.', 'No boy/girl value, so the kid is missing from the gender filter and the family boys/girls split.'),
            tags: [AL('بيانات ناقصة', 'Missing data'), AL('الأطفال · ', 'Kids · ') + famNameOf(k.cls)], recs: [kidRec(k)] }); });
        kids.forEach(k => { if (!dobOk(k.bdayIso)) push({ key: 'kidnobday:' + k.id, kind: 'kid', code: k.id, cls: k.cls, who: k.name[lang], canRemove: false, tone: 'miss',
            title: AL('تاريخ الميلاد مش متسجل', 'Date of birth missing'),
            why: AL('من غير تاريخ ميلاد، فالعمر وتنبيهات أعياد الميلاد مش هيظهروا.', 'Without a date of birth the age and the birthday alerts cannot show.'),
            tags: [AL('بيانات ناقصة', 'Missing data'), AL('الأطفال · ', 'Kids · ') + famNameOf(k.cls)], recs: [kidRec(k)] }); });
        kids.forEach(k => { if (!k.motherPhone && !k.phone) push({ key: 'kidnophone:' + k.id, kind: 'kid', code: k.id, cls: k.cls, who: k.name[lang], canRemove: false, tone: 'miss',
            title: AL('رقم ولي الأمر مش متسجل', 'Guardian phone missing'),
            why: AL('من غير رقم، فالافتقاد والرسائل مش هيوصلوا لولي الأمر.', 'Without a phone the follow-up and the messages cannot reach the guardian.'),
            tags: [AL('بيانات ناقصة', 'Missing data'), AL('الأطفال · ', 'Kids · ') + famNameOf(k.cls)], recs: [kidRec(k)] }); });
        (clsList as any[]).forEach(c => {
            const famRec = (dup?: boolean): DRec => ({
                code: String(c.id), name: String((c.name || {})[lang] || ''), dup, color: String(c.color || '#3DBE8B'),
                rows: [[AL('الكود', 'Code'), String(c.id)], [AL('الاسم', 'Name'), String((c.name || {})[lang] || '')], [AL('المرحلة', 'Stage'), String(c.stage || '—')], [AL('السنة', 'Year'), String(c.year || '—')],
                    [AL('النوع', 'Sex'), String(c.sex || AL('مش متسجل', 'not set'))],
                    [AL('أطفال', 'Kids'), String(kids.filter(k => k.cls === c.id).length)]],
            });
            const hasT = famTeachers.some(x => x.cls === c.id);
            if (!hasT) push({ key: 'famnoteacher:' + c.id, kind: 'fam', code: String(c.id), cls: String(c.id), who: String((c.name || {})[lang] || ''), canRemove: false, tone: 'fam',
                title: AL('أسرة من غير أستاذ', 'Family without a teacher'),
                why: AL('مفيش أستاذ متكلف على الأسرة، فمحدش مسؤول عن متابعتها.', 'No teacher is assigned to this family, so nobody owns its follow-up.'),
                tags: [AL('بيانات ناقصة', 'Missing data'), AL('الأسر', 'Families')], recs: [famRec()] });
            const bad = kids.filter(k => k.cls === c.id && genderKey(k.sex) && genderKey(c.sex) && genderKey(k.sex) !== genderKey(c.sex));
            if (bad.length) push({ key: 'fammixed:' + c.id, kind: 'fam', code: String(c.id), cls: String(c.id), who: String((c.name || {})[lang] || ''), canRemove: false, tone: 'dup',
                title: AL('طفل نوعه مخالف للأسرة', 'Kid gender does not match the family'),
                why: AL(`${bad.map(k => k.name[lang]).join('، ')} نوعه مخالف لنوع الأسرة.`, `${bad.map(k => k.name[lang]).join(', ')} does not match the family boys/girls setting.`),
                tags: [AL('محتاج مراجعة', 'Needs review'), AL('الأسر', 'Families')], recs: [famRec(), ...bad.map(k => kidRec(k, true))] });
        });
        const tCount: Record<string, string[]> = {};
        famTeachers.forEach(x => { (tCount[x.teacher] = tCount[x.teacher] || []).push(x.cls); });
        (users as SrvUser[]).forEach(u => {
            const uRec = (): DRec => ({ code: String(u.id), name: u.name[lang], color: '#7E6BC9',
                rows: [[AL('الكود', 'Code'), String(u.id)], [AL('الاسم', 'Name'), u.name[lang]], [AL('الدور', 'Role'), String(u.role || '—')], [AL('الميلاد', 'Born'), dobTxt(u.dob)], [AL('الأسرة', 'Family'), famNameOf(u.cls) || '—']] });
            if (u.role !== 'parent' && !genderKey(u.sex)) push({ key: 'staffnogender:' + u.id, kind: 'user', code: u.id, cls: null, who: u.name[lang], canRemove: false, tone: 'usr',
                title: AL('نوع الحساب مش متسجل', 'Staff gender missing'),
                why: AL('حساب من غير ولد/بنت، فمش هيظهر في فلتر النوع.', 'Account has no boy/girl value, so it is missing from the gender filter.'),
                tags: [AL('بيانات ناقصة', 'Missing data'), AL('الأساتذة', 'Staff')], recs: [uRec()] });
            const fams = tCount[u.id] || [];
            if (fams.length > 1) push({ key: 'teachermulti:' + u.id, kind: 'user', code: u.id, cls: null, who: u.name[lang], canRemove: false, tone: 'usr',
                title: AL('أستاذ على أكتر من أسرة', 'Teacher on more than one family'),
                why: AL(`متكلف على ${num(fams.length, lang)} أسر. راجع التكليف لو المفروض أسرة واحدة.`, `Assigned to ${fams.length} families. Check the assignment if it should be one.`),
                tags: [AL('محتاج مراجعة', 'Needs review'), AL('الأساتذة', 'Staff')], recs: [uRec()] });
        });
        return out.filter(a => a.kind === 'user' ? myScope.isAdmin : inAlertScope(a.cls));
    })();
    const decideAlert = async (a: DAlert, dec: 'keep' | 'remove' | 'report', delCode?: string) => {
        if (!session || alertBusy) return;
        const tag = a.key + ':' + dec + ':' + (delCode || '');
        setAlertBusy(tag);
        try {
            const del = dec === 'remove' ? (delCode || a.code) : '';
            if (del) {
                const d = await apiCall('deleteKid', { token: session.token, code: del }).catch(() => null);
                if (!d || !d.ok) { flashErr(t('noPerms', lang)); return; }
            }
            const r = await apiCall('alertDecide', { token: session.token, key: a.key, kind: a.kind, decision: dec, code: del || a.code || '', note: a.title }).catch(() => null);
            if (!r || !r.ok) { flashErr(t('connErr', lang)); return; }
            setAlertDec(m => ({ ...m, [a.key]: dec }));
            setAlertOpenKey('');
            if (alertFromBell) { setAlertFromBell(false); setNotifOpen(true); }
            if (dec === 'remove') refresh(true);
        } finally { setAlertBusy(''); }
    };
    const alertTone: Record<string, { ico: string; color: string }> = { dup: { ico: '!', color: 'var(--orange)' }, miss: { ico: '؟', color: '#7E6BC9' }, fam: { ico: '؟', color: '#3DBE8B' }, usr: { ico: '؟', color: '#7E6BC9' } };
    const chipStyle = (warn?: boolean): React.CSSProperties => ({ fontSize: 11, padding: '3px 9px', borderRadius: 999, whiteSpace: 'nowrap', background: warn ? 'rgba(224,90,90,.12)' : 'var(--surface)', border: '1px solid ' + (warn ? 'rgba(224,90,90,.4)' : 'var(--line)'), color: warn ? 'var(--red)' : 'var(--muted)' });
    const alertCard = (a: DAlert) => {
        const tn = alertTone[a.tone] || alertTone.miss;
        return <div key={a.key} data-testid={'alertcard-' + a.key} role="button" tabIndex={0} className="att-card al-card"
            onClick={() => { setAlertFromBell(true); setNotifOpen(false); setAlertOpenKey(a.key); }}
            onKeyDown={e => { if (e.key === 'Enter') { setAlertFromBell(true); setNotifOpen(false); setAlertOpenKey(a.key); } }}
            style={{ display: 'flex', gap: 10, alignItems: 'flex-start', borderInlineStart: '3px solid ' + tn.color, cursor: 'pointer', marginBottom: 8 }}>
            <div style={{ width: 38, height: 38, borderRadius: 12, background: tn.color, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 19, fontWeight: 800, flex: '0 0 auto' }}>{tn.ico}</div>
            <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 800, fontSize: 14 }}>{a.title}</div>
                <div className="att-sub" style={{ fontSize: 12.5, lineHeight: 1.65, marginTop: 3 }}>{a.why}</div>
                <div style={{ display: 'flex', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
                    <span className="al-chip al-warn" style={chipStyle(true)}>{a.tags[0]}</span>
                    {a.tags.slice(1).map(tg => <span key={tg} className="al-chip" style={chipStyle()}>{tg}</span>)}
                    <span className="al-chip" style={chipStyle()}>{AL('دوسة تفتح السجل', 'Tap to open the record')}</span>
                </div>
            </div>
            <span className="att-sub" style={{ alignSelf: 'center' }}>{I.back}</span>
        </div>;
    };
    const alertsSheet = <Sheet onClose={() => setAlertSheet(false)}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
            <div className="att-title" style={{ fontSize: 18, flex: 1 }}>{t('alertsTitle', lang)}</div>
            <button type="button" data-testid="alerts-close" aria-label={AL('إغلاق', 'Close')} onClick={() => setAlertSheet(false)} style={{ flex: '0 0 auto', width: 44, height: 44, borderRadius: 14, border: '1px solid var(--line)', background: 'var(--surface)', color: 'var(--navy)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', fontSize: 24, lineHeight: 1, fontFamily: 'inherit' }}>×</button>
        </div>
        <div className="att-sub" style={{ fontSize: 12, marginBottom: 10, lineHeight: 1.7 }}>{AL('تنبيهات بتتولد لوحدها من البيانات — مفيش حاجة بتتعدل من غير قرارك.', 'Alerts come from the data itself — nothing changes without your decision.')}</div>
        {dataAlerts.length === 0 && <div className="att-sub" data-testid="alerts-empty">{AL('مفيش تنبيهات مفتوحة.', 'No open alerts.')}</div>}
        {dataAlerts.map(a => alertCard(a))}
    </Sheet>;
    const openAlert = dataAlerts.find(a => a.key === alertOpenKey) || null;
    const closeAlertDetail = () => { setAlertOpenKey(''); if (alertFromBell) { setAlertFromBell(false); setNotifOpen(true); } };
    const alertDetail = openAlert ? <Sheet onClose={closeAlertDetail}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
            <div className="att-title" style={{ fontSize: 17, flex: 1 }}>{openAlert.title}</div>
            <button type="button" data-testid="alertdetail-close" aria-label={AL('إغلاق', 'Close')} onClick={closeAlertDetail} style={{ flex: '0 0 auto', width: 44, height: 44, borderRadius: 14, border: '1px solid var(--line)', background: 'var(--surface)', color: 'var(--navy)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', fontSize: 24, lineHeight: 1, fontFamily: 'inherit' }}>×</button>
        </div>
        <div className="att-banner" style={{ marginBottom: 10 }}>{I.warn}<div style={{ flex: 1, fontSize: 12.5, lineHeight: 1.7 }}>{openAlert.why}</div></div>
        {openAlert.recs.length === 1 && (() => { const r = openAlert.recs[0]; const rest = r.rows.filter(([, v2]) => v2 !== r.name && v2 !== r.code);
            return <div className="att-card al-rec al-one" data-testid="alert-single" style={{ padding: 12, borderColor: r.dup ? 'var(--orange)' : undefined }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, paddingBottom: 10, marginBottom: 10, borderBottom: '1px solid var(--line)' }}>
                    <div className="att-avatar" style={{ width: 42, height: 42, fontSize: 18, background: r.color, flex: '0 0 auto' }}>{r.name ? r.name.slice(0, 1) : '?'}</div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontWeight: 800, fontSize: 16, lineHeight: 1.4 }}>{r.name}</div>
                        {r.code && <span className="al-code" style={{ display: 'inline-block', marginTop: 2, fontSize: 12, fontWeight: 700, padding: '2px 9px', borderRadius: 999, border: '1px solid var(--line)' }}>{r.code}</span>}
                    </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '10px 12px' }}>
                    {rest.map(([k2, v2]) => <div key={k2} className="al-cell" style={{ padding: '8px 10px', borderRadius: 12 }}>
                        <div className="att-sub" style={{ fontSize: 11 }}>{k2}</div>
                        <div style={{ fontWeight: 700, fontSize: 14, lineHeight: 1.5 }}>{v2}</div>
                    </div>)}
                </div>
                {openAlert.canRemove && openAlert.kind === 'kid' && r.code && <button type="button" data-testid={'alert-remove-' + r.code} className="att-mini att-mini-red" style={{ marginTop: 10, width: '100%', padding: '10px', fontSize: 13 }} disabled={!!alertBusy} onClick={() => decideAlert(openAlert, 'remove', r.code)}>{AL('احذف ده', 'Delete this')}</button>}
            </div>; })()}
        {openAlert.recs.length !== 1 && <div style={{ display: 'flex', gap: 8, alignItems: 'stretch' }}>
            {openAlert.recs.map(r => <div key={r.code} className="att-card al-rec" style={{ flex: 1, padding: 10, borderColor: r.dup ? 'var(--orange)' : undefined }}>
                <div className="att-avatar" style={{ width: 30, height: 30, fontSize: 13, background: r.color, marginBottom: 6 }}>{r.name ? r.name.slice(0, 1) : '?'}</div>
                {r.rows.map(([k2, v2]) => <div key={k2}>
                    <div className="att-sub" style={{ fontSize: 10.5, marginTop: 5 }}>{k2}</div>
                    <div style={{ fontWeight: 700, fontSize: 12.5, lineHeight: 1.5 }}>{v2}</div>
                </div>)}
                {openAlert.canRemove && openAlert.kind === 'kid' && r.code && <button type="button" data-testid={'alert-remove-' + r.code} className="att-mini att-mini-red" style={{ marginTop: 8, width: '100%', padding: '9px 10px', fontSize: 12.5 }} disabled={!!alertBusy} onClick={() => decideAlert(openAlert, 'remove', r.code)}>{AL('احذف ده', 'Delete this')}</button>}
            </div>)}
        </div>}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 12 }}>
            <button type="button" className="att-btn att-btn-ghost" data-testid="alert-keep" disabled={!!alertBusy} onClick={() => decideAlert(openAlert, 'keep')}>{AL('سيبه زي ما هو', 'Keep as is')}</button>
            <button type="button" className="att-btn att-btn-ghost" data-testid="alert-report" disabled={!!alertBusy} onClick={() => decideAlert(openAlert, 'report')}>{AL('بلّغ المسؤول', 'Report to admin')}</button>
            {!openAlert.canRemove && <div data-testid="alert-locked" className="att-sub" style={{ textAlign: 'center', fontSize: 12, padding: 10, border: '1px dashed var(--line)', borderRadius: 14 }}>{AL('الحذف للمسؤول فقط', 'Delete is admin only')}</div>}
        </div>
        <div className="att-sub" style={{ fontSize: 11.5, marginTop: 8, lineHeight: 1.6 }}>{AL('القرار بيتحفظ ومش هيتعرض التنبيه تاني.', 'The decision is saved and this alert will not show again.')}</div>
    </Sheet> : null;
    const alertsCard = <div className="att-card" data-testid="data-alerts" style={{ display: 'flex', flexDirection: 'column', gap: 8, borderColor: 'var(--orange)' }}>
        <div className="att-section-t" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>{I.warn}{lang === 'ar' ? `تنبيهات البيانات (${num(dataAlerts.length, lang)})` : `Data alerts (${dataAlerts.length})`}</div>
        <div className="att-sub" style={{ fontSize: 12 }}>{AL('كل تنبيه بيقول سببه. دوس عليه تشوف السجل وتقرر مرة واحدة: سيبه، أو بلّغ المسؤول، أو امسحه (لو عندك صلاحية).', 'Each alert says why. Tap it to see the record and decide once: keep it, report it, or delete it (if you have the right).')}</div>
        {dataAlerts.length === 0 && <div className="att-sub" data-testid="alerts-empty">{AL('مفيش تنبيهات مفتوحة.', 'No open alerts.')}</div>}
        {dataAlerts.map(a => <button key={a.key} type="button" data-testid={'alert-' + a.key} onClick={() => { setAlertFromBell(false); setAlertOpenKey(a.key); }}
            style={{ width: '100%', background: 'none', border: 'none', borderTop: '1px solid var(--line)', padding: '8px 0 0', textAlign: 'start', cursor: 'pointer', fontFamily: 'inherit', color: 'inherit', display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 700, fontSize: 14 }}>{a.title}</div>
                <div className="att-sub">{a.who}{a.code ? ' · ' + a.code : ''}</div>
            </div>
            <span className="att-sub">{I.back}</span>
        </button>)}
    </div>;
    const gapsCard = <div className="att-card" data-testid="gaps-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div className="att-section-t">{t('gapsTitle', lang)}</div>
        <div className="att-sub">{lang === 'ar' ? 'مفيش حاجة بتتعدل أو تتخمن هنا. كمّل كل نقص يدويًا من شاشة الأسر أو الأطفال أو الحسابات.' : 'Nothing is changed or guessed here. Fill each gap by hand from Families, Kids or Accounts.'}</div>
        <div style={{ fontSize: 13 }}><b>{lang === 'ar' ? 'أسر ناقصة (مرحلة/سنة/ولاد-بنات)' : 'Incomplete families (stage/year/boys-girls)'}: {num(gapFams.length, lang)}</b>{gapFams.map(c => <div key={c.id} className="att-sub">• {c.name[lang]}: {[!c.stage && (lang === 'ar' ? 'المرحلة' : 'stage'), !(c.stage === 'شباب' || Number(c.year) > 0) && (lang === 'ar' ? 'السنة' : 'year'), !genderKey(c.sex) && (lang === 'ar' ? 'ولاد/بنات' : 'boys/girls')].filter(Boolean).join(' + ')}</div>)}</div>
        <div style={{ fontSize: 13 }}><b>{lang === 'ar' ? 'أطفال من غير نوع' : 'Kids without gender'}: {num(gapKids.length, lang)}</b>{gapKids.slice(0, 20).map(k => <div key={k.id} className="att-sub">• {k.name[lang]} <IdTag id={k.id} /></div>)}</div>
        <div style={{ fontSize: 13 }}><b>{lang === 'ar' ? 'أساتذة/أدمن من غير نوع' : 'Staff/admins without gender'}: {num(gapStaff.length, lang)}</b>{gapStaff.map(u => <div key={u.id} className="att-sub">• {u.name[lang]}</div>)}</div>
        <div style={{ fontSize: 13 }}><b>{lang === 'ar' ? 'أسر فيها طفل نوعه مخالف' : 'Families with a mismatching kid'}: {num(gapMixed.length, lang)}</b>{gapMixed.map(c => <div key={c.id} className="att-sub">• {c.name[lang]}</div>)}</div>
        <div style={{ fontSize: 13 }} data-testid="gap-name-en"><b>{lang === 'ar' ? 'أسماء من غير اسم إنجليزي' : 'Records without an English name'}: {num(gapNameEn.length, lang)}</b>{gapNameEn.slice(0, 20).map((x: any) => <div key={x.id} className="att-sub">• {x.name.ar} <IdTag id={x.id} /></div>)}</div>
        <div style={{ fontSize: 13 }}><b>{lang === 'ar' ? 'ناس من غير تاريخ ميلاد (العمر غير محدد)' : 'People without date of birth (age not set)'}: {num(gapDob, lang)}</b></div>
    </div>;
    const retentionCard = <div className="att-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div className="att-section-t">{lang === 'ar' ? 'الاحتفاظ بسجلات الحضور (سنة)' : 'Attendance record retention (1 year)'}</div>
        <div className="att-sub">{lang === 'ar' ? 'المقترح: سجلات الحضور وتعليقاتها وملاحظاتها اللي أقدم من سنة بس. الأطفال والأسر والحسابات والمسابقات والكوينز وسجل العمليات ما بتتلمسش.' : 'Proposed: attendance records and their comments/notes older than one year only. Kids, families, accounts, competitions, coins and the audit log are never touched.'}</div>
        <div className="att-banner">{I.warn}<div style={{ flex: 1 }}>{lang === 'ar' ? 'المسح التلقائي (مرة كل يوم) متوقف لحد الموافقة النهائية. ده فحص بس، مفيش حاجة بتتمسح، وأي سجل هيتمسح هيتحفظ الأول 30 يوم في تبويب أرشيف مؤقت للاسترجاع، وبعدها بيتمسح هو كمان.' : 'Automatic daily cleanup is off until final approval. This is a check only. Anything removed is first kept for 30 days in a temporary archive tab for recovery, then purged too.'}</div></div>
        <button type="button" className="att-btn att-btn-ghost" disabled={retBusy || !session} onClick={async () => { if (!session || retBusy) return; setRetBusy(true); const r = await apiCall('retentionPreview', { token: session.token }).catch(() => null); setRetBusy(false); setRetPrev(r && r.ok ? { cutoff: r.cutoff, enabled: !!r.enabled, tabs: r.tabs || [] } : 'err'); }}>{retBusy ? (lang === 'ar' ? 'بيفحص...' : 'Checking...') : (lang === 'ar' ? 'افحص إيه الأقدم من سنة (من غير حذف)' : 'Check what is older than a year (no deletion)')}</button>
        {retPrev === 'err' && <div className="att-sub" style={{ color: 'var(--red)' }}>{lang === 'ar' ? 'مقدرتش أفحص دلوقتي.' : 'Could not check right now.'}</div>}
        {retPrev && retPrev !== 'err' && <div>
            <div className="att-sub" style={{ marginBottom: 4 }}>{lang === 'ar' ? `أقدم من ${fmtFull(retPrev.cutoff, lang)} ` : `Older than ${fmtFull(retPrev.cutoff, lang)}`}</div>
            {retPrev.tabs.map(x => <div key={x.key} className="att-rowline"><div style={{ flex: 1 }}>{retNames[x.key] || x.key}</div><b>{num(x.old, lang)}</b><span className="att-sub">{lang === 'ar' ? ` من ${num(x.total, lang)}` : ` of ${x.total}`}</span></div>)}
        </div>}
    </div>;
    const filesCall = (a: string, p?: Record<string, unknown>) => apiCall(a, { token: session ? session.token : '', ...((a === 'fileList' || a === 'fileDays') ? { _bg: true } : {}), ...(p || {}) });
    const permsScreen = <AdminScreen lang={lang} onBack={() => setAdminView('home')} titleKey="tilePerms" subKey="permsSub"><PermView lang={lang} /></AdminScreen>;
    const filesScreen = <AdminScreen lang={lang} onBack={() => setAdminView('home')} titleKey="tileFiles" subKey="filesSub">
        <FilesAdmin lang={lang} call={filesCall} />
    </AdminScreen>;
    const schedScreen = <AdminScreen lang={lang} onBack={() => setAdminView('home')} titleKey="tileSched" subKey="schedSub">
        {schedD && <SchedPanel renderDate={(v: string, on: (x: string) => void, min?: string) => <DateInput value={v} min={min} onChange={e => on(e.target.value)} />} lang={lang} d={schedD} setD={setSchedD} classes={clsList as any} svcTypes={svcTypes} call={(a, p) => apiCall(a, { token: session ? session.token : '', ...(p || {}) })} role={role || ''} leader={!!(session && session.leader)} kids={kids as any} attRows={attRows as any} />}
    </AdminScreen>;
    const settingsScreen = <AdminScreen lang={lang} onBack={() => setAdminView('home')} titleKey="tileSettings">
        {session && session.role !== 'parent' && alertsCard}
        {session && session.role === 'admin' && gapsCard}
        {retentionCard}
        <div className="att-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div className="att-section-t">{t('alertSetT', lang)}</div>
            <div className="att-sub">{t('alertSetSub', lang)}</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <button type="button" className="att-mini" style={{ minWidth: 36, minHeight: 36, fontSize: 16 }} onClick={() => { alertDirtyRef.current = true; setAlertDraft(d => Math.max(2, d - 1)); }}>−</button>
                <div style={{ fontWeight: 800, fontSize: 20, minWidth: 32, textAlign: 'center' }}>{num(alertDraft, lang)}</div>
                <button type="button" className="att-mini" style={{ minWidth: 36, minHeight: 36, fontSize: 16 }} onClick={() => { alertDirtyRef.current = true; setAlertDraft(d => Math.min(10, d + 1)); }}>+</button>
                <button type="button" className="att-btn att-btn-orange" style={{ padding: '8px 18px', fontSize: 13 }} onClick={() => askConfirm('save', async () => {
                    setAlertThreshold(alertDraft); alertDirtyRef.current = false;
                    if (session) { try { const r = await apiCall('setAlertThreshold', { token: session.token, value: alertDraft }); setSyncMsg(r.ok ? t('kidSaved', lang) : t('noPerms', lang)); } catch { setSyncMsg(t('connErr', lang)); } } else setSyncMsg(t('kidSaved', lang)); setTimeout(() => setSyncMsg(null), 4000);
                }, lang === 'ar' ? `هتغيّر حد التنبيه إلى ${num(Number(alertDraft), lang)} غيابات ورا بعض. متأكد؟` : `Set the alert threshold to ${alertDraft} absences in a row?`)}>{t('alertSave', lang)}</button>
            </div>
        </div>
        <div className="att-card" style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '13px 14px' }}>
            <div style={{ flex: 1, fontWeight: 700, fontSize: 14 }}>{t('offlineMode', lang)}</div>
            <span style={{ color: 'var(--green)', display: 'inline-flex' }}>{I.check}</span>
        </div>
        <div className="att-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div className="att-section-t">{t('exportReportsT', lang)}</div>
            <div className="att-sub">{t('exportNote', lang)}</div>
            <div style={{ display: 'flex', gap: 8 }}>
                <button type="button" className="att-btn att-btn-navy" style={{ flex: 1, padding: 11, fontSize: 13 }} onClick={() => doExport('excel')}>{t('exportExcel', lang)}</button>
                <button type="button" className="att-btn att-btn-navy" style={{ flex: 1, padding: 11, fontSize: 13 }} onClick={() => doExport('pdf')}>{t('exportPdf', lang)}</button>
            </div>
        </div>
        {exportView && reportPanel}
    </AdminScreen>;

    const CLASS_ATT: Record<string, number> = classAtt || { sky: 92, mint: 78, yellow: 85, purple: 70 };
    const repMonthStart = todayLocalIso().slice(0, 7) + '-01';
    const repPrev = (() => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - 1); const y = d.getFullYear(), m = d.getMonth() + 1; const last = new Date(y, m, 0).getDate(); return { from: `${y}-${String(m).padStart(2, '0')}-01`, to: `${y}-${String(m).padStart(2, '0')}-${String(last).padStart(2, '0')}` }; })();
    const repRowsAll: { d: string; code: string; st: string }[] = attRows.length
        ? attRows.map(r => ({ d: r[0], code: r[1], st: r[2] }))
        : kids.flatMap(k => (k.hist || []).map((h, i) => ({ d: allDates[i + (allDates.length - (k.hist || []).length)] || '', code: k.id, st: h || '' }))).filter(x => x.d && x.st);
    const repRows = repRowsAll.filter(x => x.d >= (repFrom || '0000') && x.d <= (repTo || '9999'));
    const repByDate: Record<string, { p: number; a: number }> = {};
    repRows.forEach(x => { const o = (repByDate[x.d] = repByDate[x.d] || { p: 0, a: 0 }); if (x.st === 'p') o.p++; else o.a++; });
    const repDates = Object.keys(repByDate).sort();
    const repP = repRows.filter(x => x.st === 'p').length;
    const repA = repRows.length - repP;
    const repMax = Math.max(1, ...repDates.map(d => repByDate[d].p));
    const reportsScreen = <AdminScreen lang={lang} onBack={() => setAdminView('home')} titleKey="tileReports">
        <div className="att-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div className="att-section-t" style={{ marginBottom: 0 }}>{t('repPeriodT', lang)}</div>
            <div className="att-chips">
                <button type="button" className={repFrom === repMonthStart && repTo === todayLocalIso() ? 'att-chip on' : 'att-chip'} onClick={() => { setRepFrom(repMonthStart); setRepTo(todayLocalIso()); }}>{t('repThisMonth', lang)}</button>
                <button type="button" className={repFrom === repPrev.from && repTo === repPrev.to ? 'att-chip on' : 'att-chip'} onClick={() => { setRepFrom(repPrev.from); setRepTo(repPrev.to); }}>{t('repLastMonth', lang)}</button>
            </div>
            <div className="att-daterow">
                <div className="att-field" style={{ flex: 1 }}><label>{t('periodFrom', lang)}</label><DateInput value={repFrom} max={repTo || undefined} onChange={e => setRepFrom(e.target.value)} /></div>
                <div className="att-field" style={{ flex: 1 }}><label>{t('periodTo', lang)}</label><DateInput value={repTo} min={repFrom || undefined} onChange={e => setRepTo(e.target.value)} /></div>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
                <button type="button" className="att-btn att-btn-navy" style={{ flex: 1, padding: 11, fontSize: 13 }} onClick={() => doExport('excel')}>{t('exportExcel', lang)}</button>
                <button type="button" className="att-btn att-btn-navy" style={{ flex: 1, padding: 11, fontSize: 13 }} onClick={() => doExport('pdf')}>{t('exportPdf', lang)}</button>
            </div>
        </div>
        <div className="att-card">
            <div className="att-section-t">{t('repSummary', lang)}</div>
            <div className="att-stats3" style={{ marginBottom: 10 }}>
                <div className="att-stat"><div className="att-stat-v" style={{ color: 'var(--title)' }}>{num(repDates.length, lang)}</div><div className="att-stat-l">{t('repDays', lang)}</div></div>
                <div className="att-stat"><div className="att-stat-v" style={{ color: 'var(--green)' }}>{num(repP, lang)}</div><div className="att-stat-l">{t('repPresentTotal', lang)}</div></div>
                <div className="att-stat"><div className="att-stat-v" style={{ color: 'var(--red)' }}>{num(repA, lang)}</div><div className="att-stat-l">{t('repAbsentTotal', lang)}</div></div>
            </div>
            {repDates.length === 0 && <div className="att-sub">{t('repNoData', lang)}</div>}
            {repDates.length > 0 && <div className="att-bars" style={{ height: 'auto', minHeight: 150 }}>
                {repDates.slice(-8).map(d => <div className="att-bar" key={d}>
                    <div className="att-bar-n">{num(repByDate[d].p, lang)}</div>
                    <div className="att-bar-col" style={{ height: Math.max(4, Math.round(repByDate[d].p / repMax * 80)) }} />
                    <BarDate label={fmtNumDate(d)} lang={lang} />
                </div>)}
            </div>}
        </div>
        <div className="att-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div className="att-section-t">{t('perClass', lang)}</div>
            {clsList.map(c => { const cv = CLASS_ATT[c.id]; const has = typeof cv === 'number' && isFinite(cv); return <div key={c.id} style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                <span className="att-dot" style={{ background: c.color, width: 9, height: 9, flexShrink: 0 }} />
                <div style={{ width: 84, flexShrink: 0, fontSize: 12.5, fontWeight: 700, overflowWrap: 'anywhere', lineHeight: 1.3 }}>{c.name[lang]}</div>
                <div style={{ flex: 1, minWidth: 20, height: 12, borderRadius: 6, background: 'var(--chip)', overflow: 'hidden' }}><div style={{ width: (has ? Math.max(0, Math.min(100, cv)) : 0) + '%', height: '100%', background: c.color, borderRadius: 6 }} /></div>
                <strong style={{ fontSize: 12.5, color: 'var(--title)', width: 44, flexShrink: 0, textAlign: 'end' }}>{has ? num(cv, lang) + (lang === 'en' ? '%' : '٪') : '—'}</strong>
            </div>; })}
        </div>
        <div className="att-card" style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <div className="att-section-t">{t('topKids', lang)}</div>
            {topByPoints.slice(0, 5).map((k, i) => <div className="att-rowline" key={k.id}>
                <div style={{ width: 20, fontWeight: 800, color: i < 3 ? 'var(--orange)' : 'var(--muted)', fontSize: 13 }}>{num(i + 1, lang)}</div>
                <div style={{ flex: 1, fontSize: 13.5 }}>{k.name[lang]}</div>
                <strong style={{ fontSize: 13 }}>{num(points[k.id], lang)} {t('ptsUnit', lang)}</strong>
            </div>)}
        </div>
        {reportPanel}
    </AdminScreen>;

    const toggleHymn = async (kidId: string, hymnId: string) => {
        const cur = hymnProg[kidId] || [];
        const done = !cur.includes(hymnId);
        setHymnProg(p => ({ ...p, [kidId]: done ? [...cur, hymnId] : cur.filter(x => x !== hymnId) }));
        if (session) await runMut('setHymnDone', { code: kidId, hymn: hymnId, done });
    };
    const doSaveKid = async (k: Kid) => {
                        setSaveAskId(null);
                        { const nk = nameKey(kidDraft.name, kidDraft.nameEn); if (nk) { flashErr(nk); return; } }
                        { const gk = nameKey(kidDraft.guardianName, kidDraft.guardianNameEn || ''); if (gk) { flashErr(gk); return; } }
                        if (session) {
                            const moved = kidDraft.cls !== k.cls, regender = genderKey(kidDraft.sex) !== genderKey(k.sex);
                            if ((moved || regender) && kidDraft.cls) { const pr = assignProblem(kidDraft.sex, famOf(kidDraft.cls)); if (pr) { flashErr(probKey(pr) || 'errKidSexReq'); return; } }
                            const em2 = String(kidDraft.guardianEmail || '').trim().toLowerCase();
                            if (em2 && !/^[a-zA-Z0-9][a-zA-Z0-9._+-]*@gmail\.com$/i.test(em2)) { flashErr('errBadEmail'); return; }
                            const emChanged = em2 !== String(k.guardianEmail || '').toLowerCase();
                            const r = await apiCall('editKid', { token: session.token, code: k.id, name: cleanName(kidDraft.name), nameEn: cleanName(kidDraft.nameEn), motherDob: kidDraft.motherDob || '', cls: kidDraft.cls, ...(regender ? { sex: kidDraft.sex } : {}), birthday: kidDraft.birthday, guardianName: kidDraft.guardianName, guardianPhone: kidDraft.guardianPhone, guardianNameEn: cleanName(kidDraft.guardianNameEn || ''), ...(emChanged ? { guardianEmail: em2 } : {}), motherName: kidDraft.guardianName, motherPhone: kidDraft.guardianPhone, kidPhone: kidDraft.kidPhone, ...(kidEmailAsk && kidEmailAsk.ctx === 'edit' ? { confirmLink: true } : {}) }).catch(() => null);
                            if (r && r.error === 'email_exists') { setKidEmailAsk({ owner: r.owner || null, email: em2, ctx: 'edit', kidId: k.id }); return; }
                            if (!r || !r.ok) { flashErr(srvErrKey(r)); return; }
                            setKidEmailAsk(null);
                        }
                        setKids(ks => ks.map(x => x.id === k.id ? { ...x, sex: kidDraft.sex, name: { ar: cleanName(kidDraft.name), en: cleanName(kidDraft.nameEn) }, nameEnMissing: false, motherDob: kidDraft.motherDob || '', cls: kidDraft.cls, bdayIso: kidDraft.birthday, guardian: { ar: kidDraft.guardianName, en: kidDraft.guardianName }, guardianNameEn: cleanName(kidDraft.guardianNameEn || ''), guardianEmail: String(kidDraft.guardianEmail || '').trim().toLowerCase(), phone: kidDraft.guardianPhone, motherName: kidDraft.guardianName, motherPhone: kidDraft.guardianPhone, kidPhone: kidDraft.kidPhone } : x));
                        setEditKidId(null); setSaveAskId(null);
                    }
    const flashMsg = (m: string) => { setSyncMsg(m); setTimeout(() => setSyncMsg(null), 4000); };
    const doDelete = async () => {
        if (!confirmDel || delBusy) return;
        const d = confirmDel;
        if (d.kind === 'cls' && d.tTeachers && d.tTeachers.length && !d.tMove) return;
        if (d.kind === 'user' && session && d.id === session.username) { setConfirmDel(null); flashErr('noPermGen'); return; }
        setDelBusy(true);
        // Server-confirmed deletes only: a rejected or failed call keeps the
        // local row and surfaces an error instead of pretending it went away.
        const confirmed = async (action: string, payload: Record<string, unknown>) => {
            if (!session) return true;
            const r = await apiCall(action, payload).catch(() => null);
            if (!r || !r.ok) { flashErr(r && r.error === 'no_permission' ? 'noPermGen' : 'connErr'); return false; }
            return true;
        };
        if (d.kind === 'kid') {
            if (!(await confirmed('deleteKid', { token: session ? session.token : '', code: d.id }))) { setDelBusy(false); return; }
            setKids(ks => ks.filter(x => x.id !== d.id));
        } else if (d.kind === 'user') {
            if (!(await confirmed('deleteUser', { token: session ? session.token : '', target: d.id }))) { setDelBusy(false); return; }
            setUsers(us => us.filter(x => x.id !== d.id));
        } else if (d.kind === 'hymn') {
            if (!(await confirmed('deleteHymn', { token: session ? session.token : '', id: d.id }))) { setDelBusy(false); return; }
            setHymns(hs => hs.filter(x => x.id !== d.id));
        } else if (d.kind === 'comp') {
            if (!(await confirmed('compDelete', { token: session ? session.token : '', id: d.id }))) { setDelBusy(false); return; }
            setComps(cs => cs.filter(x => x.id !== d.id));
            if (openComp === d.id) setOpenComp(null);
        } else if (d.kind === 'question') {
            if (!(await confirmed('questionDelete', { token: session ? session.token : '', id: d.id }))) { setDelBusy(false); return; }
            setQuestions(qs => qs.filter(x => x.id !== d.id));
        } else if (d.kind === 'qcat') {
            const mode = (d.count || 0) > 0 ? (d.mode === 'with' ? 'with_questions' : 'move') : '';
            if (session) {
                const r = await apiCall('qcatDelete', { token: session.token, name: d.id, mode, moveTo: d.moveTo || '' }).catch(() => null);
                if (!r || !r.ok) { flashErr(r && r.error === 'cat_has_questions' ? 'qCatHasQ' : 'connErr'); setDelBusy(false); return; }
            }
            if (mode === 'move' && d.moveTo) setQuestions(qs => qs.map(q => q.cat === d.id ? { ...q, cat: d.moveTo! } : q));
            if (mode === 'with_questions') setQuestions(qs => qs.filter(q => q.cat !== d.id));
            setQcats(cs => cs.filter(x => x !== d.id));
            if (bankCat === d.id) setBankCat('الكل');
        } else if (d.kind === 'svc') {
            const r = await apiCall('deleteServiceType', { token: session ? session.token : '', id: d.id }).catch(() => null);
            if (!r || !r.ok) { setSvcErr(t('delErr', lang)); setConfirmDel(null); setDelBusy(false); return; }
            if (r.archived) setSvcTypes(ts2 => ts2.map(x => x.id === d.id ? { ...x, archived: true } : x));
            else setSvcTypes(ts2 => ts2.filter(x => x.id !== d.id));
        } else {
            if (session) {
                const r = await apiCall('deleteClass', { token: session.token, id: d.id, withKids: true, ...(d.tMove ? { moveTo: d.tMove } : {}) }).catch(() => null);
                if (r && r.error === 'move_teachers_required') { setConfirmDel({ ...d, tTeachers: r.teachers || [], tMove: d.tMove || '' }); setDelBusy(false); return; }
                if (!r || !r.ok) { setFamErr(t('delErr', lang) + (lang === 'ar' ? ' — ممكن يكون جزء من الأطفال اتحذف، بحدّث القايمة.' : ' - some kids may already be deleted, refreshing the list.')); setConfirmDel(null); setDelBusy(false); bootstrap(session, true); return; }
            }
            setKids(ks => ks.filter(x => x.cls !== d.id));
            setClsList(cs => { const n = cs.filter(x => x.id !== d.id); CLASSES_LIVE = n; return n; });
        }
        setDelBusy(false);
        setConfirmDel(null);
    };

    // ---- Competitions: list → contest (board / joined / question bank) ----
    // Main's board is round-scoped: the server snapshots displayed totals at
    // each restart (baselines) and ships the current round's score as
    // mainRound; the kid's overall points stay untouched.
    const kidPts = (kidId: string) => mainRoundPts[kidId] !== undefined ? mainRoundPts[kidId] : (points[kidId] || 0);
    const mainIsFam = ((comps.find(x => x.id === 'main') || {}).type) === 'family';
    // Main competition in family mode: a family's score is the sum of its kids' scores.
    const ptsOf = (cid: string, kidId: string): number => cid === 'main' ? (mainIsFam ? kids.filter(k => k.cls === kidId).reduce((a, k) => a + kidPts(k.id), 0) : kidPts(kidId)) : ((compPts[cid] || {})[kidId] || 0);
    const bumpComp = async (cid: string, kidId: string, delta: number) => {
        if (ptsBusy) return;
        setPtsBusy(cid + '|' + kidId + '|' + delta);
        if (cid === 'main') {
            setPoints(pp => ({ ...pp, [kidId]: (pp[kidId] || 0) + delta }));
            setMainRoundPts(pp => ({ ...pp, [kidId]: (pp[kidId] || 0) + delta }));
            if (session) await runMut('addPoints', { code: kidId, delta });
        } else {
            setCompPts(m => ({ ...m, [cid]: { ...(m[cid] || {}), [kidId]: ((m[cid] || {})[kidId] || 0) + delta } }));
            if (session) await runMut('compPoints', { comp: cid, code: kidId, delta });
        }
        setPtsBusy(null);
    };
    const curComp = comps.find(c => c.id === openComp) || null;
    // Family contests: the kids of a team that this user is allowed to see.
    const famMembers = (famId: string) => kids.filter(k => k.cls === famId).map(k => k.name[lang]).join(lang === 'ar' ? '، ' : ', ');
    const compKids = (c: Comp) => {
        // Family contests: participants are FAMILIES (his «مسابقه يا اما افراد
        // يا اما الاسره»), rendered as pseudo entries keyed by family id.
        if (c.type === 'family') {
            return clsList.filter(f => c.subs.includes(f.id) && (role === 'admin' || compVisibleClasses.some((v: any) => v.id === f.id)))
                .map(f => ({ id: f.id, cls: f.id, streak: 0, note: false, name: f.name, guardian: { ar: '', en: '' }, birthday: { ar: '', en: '' }, hist: [] }))
                .sort((a, b) => ptsOf(c.id, b.id) - ptsOf(c.id, a.id));
        }
        const autoAll = c.id === 'main' && c.subs.length === 0;
        const pool = autoAll ? kids : kids.filter(k => c.subs.includes(k.id));
        // A subscribed or point-holding code whose child profile is gone must
        // still appear — silently dropping it would hide real contest records.
        const known = new Set(pool.map(k => k.id));
        const stray = (autoAll || role !== 'admin') ? [] : Array.from(new Set([...c.subs, ...Object.keys(compPts[c.id] || {})]))
            .filter(code => !known.has(code))
            .map(code => ({ id: code, cls: 'none', streak: 0, note: false, name: { ar: code, en: code }, guardian: { ar: '', en: '' }, birthday: { ar: '', en: '' }, hist: [] }));
        return [...pool, ...stray].sort((a, b) => ptsOf(c.id, b.id) - ptsOf(c.id, a.id));
    };
    const addComp = async () => {
        const nm = newComp.name.trim(); if (!nm) return;
        if (session) {
            // Use the server-issued id only: a locally invented id would
            // silently break later edits, subscriptions and questions.
            const r = await runMut('compAdd', { name: nm, owner: newComp.owner.trim(), type: newComp.type, timer: newComp.timer }, false);
            if (!r || !r.id) return;
            setComps(cs => [...cs, { id: r.id, name: nm, owner: newComp.owner.trim(), subs: [], type: newComp.type, timer: newComp.timer }]);
        } else {
            const id = 'm' + Date.now().toString(36);
            setComps(cs => [...cs, { id, name: nm, owner: newComp.owner.trim(), subs: [], type: newComp.type, timer: newComp.timer }]);
        }
        setNewComp({ name: '', owner: '', type: 'individual', timer: false }); setCompAddOpen(false);
    };
    const saveCompEdit = async () => {
        if (!curComp) return;
        const nm = compDraft.trim(); if (!nm) return;
        if (session) {
            const r = curComp.id === 'main'
                ? await runMut('setCompName', { name: nm })
                : await runMut('compEdit', { id: curComp.id, name: nm, owner: compOwnerDraft.trim(), type: compTypeDraft, timer: compTimerDraft });
            if (!r) return;
        }
        const modeChanged = curComp.id === 'main' && (curComp.type || 'individual') !== compTypeDraft;
        if (modeChanged && session) {
            // Mode switch: participants of the old mode (kids vs families) no longer apply, so clear them.
            const r2 = await runMut('compEdit', { id: 'main', type: compTypeDraft }, false);
            if (!r2) return;
            for (const sid of curComp.subs) await runMut('compUnsubscribe', { id: 'main', code: sid }, false);
        }
        if (curComp.id === 'main') setCompName(nm);
        setComps(cs => cs.map(c => c.id === curComp.id ? { ...c, name: nm, owner: compOwnerDraft.trim(), subs: modeChanged ? [] : c.subs, type: curComp.id === 'main' ? compTypeDraft : compTypeDraft, timer: true } : c));
        setCompEdit(false);
    };
    const toggleSub = async (c: Comp, kidId: string, on: boolean) => {
        setComps(cs => cs.map(x => x.id === c.id ? { ...x, subs: on ? [...x.subs, kidId] : x.subs.filter(s2 => s2 !== kidId) } : x));
        if (session) await runMut(on ? 'compSubscribe' : 'compUnsubscribe', { id: c.id, code: kidId });
    };
    const qcatApplyRename = (oldN: string, name: string) => {
        setQcats(cs => cs.map(x => x === oldN ? name : x));
        setQuestions(qs => qs.map(q => q.cat === oldN ? { ...q, cat: name } : q));
        if (bankCat === oldN) setBankCat(name);
        setQcatEditName(null);
    };
    const qcatAdd = async () => {
        const name = qcatNew.trim(); if (!name || qcatBusy) return;
        if (qcats.includes(name)) { flashErr('qCatDup'); return; }
        if (!session) { setQcats(cs => [...cs, name]); setQcatNew(''); return; }
        setQcatBusy(true);
        try {
            const r = await apiCall('qcatAdd', { token: session.token, name });
            if (r && r.ok) { setQcats(cs => [...cs, name]); setQcatNew(''); }
            else flashErr(r && r.error === 'dup_cat' ? 'qCatDup' : (r && String(r.error || '').indexOf('no_perm') === 0) ? 'noPermGen' : 'connErr');
        } catch { flashErr('connErr'); }
        setQcatBusy(false);
    };
    const qcatRename = async (oldN: string) => {
        const name = qcatDraft.trim();
        if (!name || name === oldN) { setQcatEditName(null); return; }
        if (qcats.includes(name)) { flashErr('qCatDup'); return; }
        if (!session) { qcatApplyRename(oldN, name); return; }
        setQcatBusy(true);
        try {
            const r = await apiCall('qcatEdit', { token: session.token, old: oldN, name });
            if (r && r.ok) qcatApplyRename(oldN, name);
            else flashErr(r && r.error === 'dup_cat' ? 'qCatDup' : (r && String(r.error || '').indexOf('no_perm') === 0) ? 'noPermGen' : 'connErr');
        } catch { flashErr('connErr'); }
        setQcatBusy(false);
    };
    const saveQuestion = async () => {
        if (!qForm || !qForm.q.trim()) return;
        // The system picks where the correct answer sits: shuffle the
        // choices, then record where the marked one landed.
        const pairs = qForm.choices.map((text, ci) => ({ text, correct: ci === qForm.answer }));
        for (let i = pairs.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const tmp = pairs[i]; pairs[i] = pairs[j]; pairs[j] = tmp; }
        const choices = pairs.map(x => x.text);
        const answer = pairs.findIndex(x => x.correct);
        // Numbers are system-assigned: a new question gets a random one,
        // an edited question keeps the number it already had.
        const round = qForm.id ? (qForm.round || 1) : 1 + Math.floor(Math.random() * 99);
        const pts = Math.max(1, Math.min(1000, qForm.pts || 5));
        const diff = Math.max(1, Math.min(3, qForm.diff || 1));
        const qid = qForm.id, qcat = qForm.cat, qtext = qForm.q.trim();
        if (qid) {
            if (session) { const r = await runMut('questionEdit', { id: qid, cat: qcat, q: qtext, choices, answer, round, pts, diff }); if (!r) return; }
            setQuestions(qs => qs.map(x => x.id === qid ? { ...x, cat: qcat, q: qtext, choices, answer, round, pts, diff } : x));
        } else if (session) {
            const r = await runMut('questionAdd', { cat: qcat, q: qtext, choices, answer, round, pts, diff });
            if (!r) return;
            setQuestions(qs => [...qs, { id: r.id || 'q' + Date.now().toString(36), cat: qcat, q: qtext, choices, answer, round, pts, diff }]);
        } else {
            const id = 'q' + Date.now().toString(36);
            setQuestions(qs => [...qs, { id, cat: qcat, q: qtext, choices, answer, round, pts, diff }]);
        }
        setQForm(null);
    };


    const openPlay = (cid: string) => { setOpenComp(cid); setCompTab('play'); setQuizCat(''); setQuizDiff(0); setQuizQueue([]); setQuizCur(null); setQuizShown(0); setQuizTotal(0); setQuizRevealed(false); setQuizFailed(false); };
    const compListScreen = <div className="att-shell">
        <div>
            <div className="att-title" style={{ fontSize: 20, display: 'flex', alignItems: 'center', gap: 8 }}><span style={{ color: 'var(--orange)', display: 'inline-flex' }}>{I.trophy}</span>{t('compsT', lang)}</div>
            <div className="att-sub">{t('compsSub', lang)}</div>
        </div>
        {comps.filter(c => c.id === 'main').map(c => { const dispName = c.id === 'main' ? nm('comp', 'main', compName, lang) : nm('comp', c.id, c.name, lang); const nSubs = c.id === 'main' && c.subs.length === 0 ? kids.length : role === 'admin' ? c.subs.length : c.type === 'family' ? c.subs.filter(x => compVisibleClasses.some((v: any) => v.id === x)).length : c.subs.filter(x => kids.some(k => k.id === x)).length; return (
            <div className="att-kid" key={c.id} style={{ cursor: 'pointer' }} onClick={() => openPlay(c.id)}>
                <span style={{ color: 'var(--orange)', display: 'inline-flex' }}>{I.trophy}</span>
                <div className="att-kidname">
                    <div style={{ fontWeight: 700, fontSize: 13.5 }}>{dispName}</div>
                    <div className="att-kidclass">{(c.type === 'family' ? (lang === 'ar' ? 'أسر' : 'Families') : (lang === 'ar' ? 'أفراد' : 'Individuals')) + ' · '}{c.owner ? `${t('compOwnerLbl', lang)}: ${pn(c.owner, lang)} · ` : ''}{c.id === 'main' && c.subs.length === 0 ? t('compAllAuto', lang) : `${num(nSubs, lang)} ${t('compSubsN', lang)}`}</div>
                </div>
                {role === 'admin' && c.id !== 'main' && <button type="button" className="att-mini att-mini-red" onClick={e => { e.stopPropagation(); setConfirmDel({ kind: 'comp', id: c.id, name: dispName }); }}>{I.trash}</button>}
            </div>
        ); })}
        <div className="att-sub">{lang === 'ar' ? 'مسابقة واحدة بس، بتايمر ٢٠ ثانية لكل سؤال. المسابقات القديمة محفوظة ومش ظاهرة لحد الموافقة.' : 'One competition only, 20 s per question. Old competitions are kept but hidden until approved.'}</div>
    </div>;

    const compDetailScreen = curComp ? (() => {
        const c = curComp;
        const dispName = c.id === 'main' ? nm('comp', 'main', compName, lang) : nm('comp', c.id, c.name, lang);
        const sorted = compKids(c);
        const filtered = compCls === 'all' ? sorted : sorted.filter(k => k.cls === compCls);
        // competition ranking: tied scores share a rank (1,1,3). Everyone with rank <= 3 is on the podium.
        const rkOf = (k: any) => 1 + filtered.filter(o => ptsOf(c.id, o.id) > ptsOf(c.id, k.id)).length;
        const top = filtered.filter(k => rkOf(k) <= 3).slice(0, 6);
        const rest = filtered.filter(k => !top.includes(k));
        const isMainAuto = c.id === 'main' && c.subs.length === 0 && c.type !== 'family';
        const bankQs = questions.filter(q => bankCat === 'الكل' || q.cat === bankCat).slice().sort((a, b) => (a.round || 0) - (b.round || 0));
        const profileIds = new Set(kids.map(x => x.id));
        return <div className="att-shell">
            <div>
                <button type="button" className="att-mini att-mini-ghost" onClick={() => setOpenComp(null)}>‹ {t('compBack', lang)}</button>
                <div className="att-title" style={{ fontSize: 20, display: 'flex', alignItems: 'center', gap: 8, marginTop: 4 }}>
                    {dispName}
                    {role === 'admin' && <button type="button" className="att-mini att-mini-ghost" onClick={() => { setCompDraft(dispName); setCompOwnerDraft(c.owner); setCompTypeDraft(c.type || 'individual'); setCompTimerDraft(!!c.timer); setCompEdit(v => !v); }}>{I.pencil}</button>}
                </div>
                <div className="att-sub">{c.owner ? `${t('compOwnerLbl', lang)}: ${pn(c.owner, lang)} · ` : ''}{t('compSub', lang)}</div>
            </div>
            {/* Rounds (التشغيلة): «بدء من جديد» opens a fresh independent round; old rounds stay preserved and browsable, and only the admin/owner can delete one — from here, with an explicit second tap (his «متأكد من كدا ولا لا»). The active round can never be deleted. */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                {ROUNDS_SERVER && <span className="att-perm" style={{ background: 'var(--cream)' }}>{t('roundLbl', lang)}{num(c.run || 1, lang)}</span>}
                <span className="att-perm" data-testid="comp-type" style={{ background: 'var(--cream)' }}>{lang === 'ar' ? 'نوع المسابقة: ' : 'Contest type: '}{c.type === 'family' ? (lang === 'ar' ? 'أسر ضد بعض' : 'Families against each other') : (lang === 'ar' ? 'أفراد ضد بعض' : 'Individuals against each other')}</span>
                {c.type !== 'family' && <span className="att-sub" style={{ fontSize: 12 }}>{lang === 'ar' ? 'اللاعبين ممكن يكونوا من نفس الأسرة أو من أسر مختلفة' : 'Players can be from the same family or different families'}</span>}
                {ROUNDS_SERVER && session && (session.role === 'admin' || c.owner === session.username || c.owner === session.name) && <>
                    {!restartArm && <button type="button" className="att-mini att-mini-ghost" onClick={() => { setRestartArm(true); setRoundsInfo(null); setRoundExp(null); setRoundRes(null); }}>{t('compRestartBtn', lang)}</button>}
                    {restartArm && <button type="button" className="att-mini att-mini-red" style={{ whiteSpace: 'normal', lineHeight: 1.5, maxWidth: '100%' }} onClick={async () => {
                        setRestartArm(false);
                        const r = await apiCall('compRestart', { token: session.token, id: c.id });
                        if (r && r.ok) { setQuizCur(null); setQuizQueue([]); setQuizDiff(0); setQuizShown(0); setQuizTotal(0); setQuizRevealed(false); setQuizFailed(false); setQuizServed({}); setQuizAwards({}); setRoundsInfo(null); setRoundExp(null); setRoundRes(null); refresh(true); }
                        else flashErr('connErr');
                    }}>{t('compRestartArm', lang)}</button>}
                    <button type="button" className="att-mini att-mini-ghost" onClick={async () => {
                        setRestartArm(false);
                        if (roundsInfo) { setRoundsInfo(null); setRoundExp(null); setRoundRes(null); return; }
                        const r = await apiCall('compRoundList', { token: session.token, id: c.id });
                        if (r && r.ok) { setRoundsInfo({ current: r.current, rounds: r.rounds }); setRoundExp(null); setRoundRes(null); }
                    }}>{t('roundsHistBtn', lang)}</button>
                </>}
            </div>
            {roundsInfo && roundsInfo.rounds.filter(r0 => r0 !== roundsInfo.current).length > 0 && <div className="att-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {roundsInfo.rounds.filter(r0 => r0 !== roundsInfo.current).sort((a, b) => b - a).map(r0 => <div key={r0}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <button type="button" className="att-chip" onClick={async () => {
                            if (roundExp === r0) { setRoundExp(null); return; }
                            const rr = await apiCall('compRoundResults', { token: session!.token, id: c.id, run: r0 });
                            if (rr && rr.ok) { setRoundRes({ scores: rr.scores, answered: rr.answered, used: rr.used }); setRoundExp(r0); setDelRoundArm(null); }
                        }}>{t('roundLbl', lang)}{num(r0, lang)}</button>
                        {delRoundArm !== r0 && <button type="button" className="att-mini att-mini-ghost" style={{ color: 'var(--red)' }} onClick={() => setDelRoundArm(r0)}>{I.trash}{t('delRoundBtn', lang)}</button>}
                        {delRoundArm === r0 && <button type="button" className="att-mini att-mini-red" style={{ whiteSpace: 'normal', lineHeight: 1.5, maxWidth: '100%' }} onClick={async () => {
                            setDelRoundArm(null);
                            const dr = await apiCall('compRunDelete', { token: session!.token, id: c.id, run: r0 });
                            if (dr && dr.ok) { setRoundExp(null); setRoundRes(null); const r2 = await apiCall('compRoundList', { token: session!.token, id: c.id }); if (r2 && r2.ok) setRoundsInfo({ current: r2.current, rounds: r2.rounds }); refresh(true); }
                            else flashErr('connErr');
                        }}>{t('delRoundArmLbl', lang)}</button>}
                    </div>
                    {roundExp === r0 && roundRes && <div style={{ marginTop: 6, display: 'flex', flexDirection: 'column', gap: 4 }}>
                        <div className="att-sub">{num(roundRes.used, lang)} {t('quizUsedCnt', lang)} · {num(roundRes.answered, lang)} {t('quizAnsCnt', lang)}</div>
                        {roundRes.scores.length === 0 && <div className="att-sub">—</div>}
                        {roundRes.scores.map((s2, i2) => <div key={s2.code} style={{ display: 'flex', gap: 8, fontSize: 13 }}><b>{num(i2 + 1, lang)}.</b><span style={{ flex: 1 }}>{kidOrClsName(s2.code)}</span><b>{num(s2.pts, lang)}</b></div>)}
                    </div>}
                </div>)}
            </div>}
            {compEdit && role === 'admin' && <div className="att-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div {...rbF('cm.name')} style={{ margin: 0 }}><label>{t('compNamePh', lang)}{REQ}</label><input value={compDraft} onChange={e => setCompDraft(e.target.value)} /></div>
                {c.id !== 'main' && <div className="att-field" style={{ margin: 0 }}><label>{t('compOwnerPh', lang)}</label><input value={compOwnerDraft} onChange={e => setCompOwnerDraft(e.target.value)} /></div>}
                {<div className="att-field" style={{ margin: 0 }}><label>{t('compTypeLbl', lang)}</label>
                    <div className="att-chips">
                        <button type="button" className={compTypeDraft === 'individual' ? 'att-chip on' : 'att-chip'} onClick={() => setCompTypeDraft('individual')}>{t('compTypeInd', lang)}</button>
                        <button type="button" className={compTypeDraft === 'family' ? 'att-chip on' : 'att-chip'} onClick={() => setCompTypeDraft('family')}>{t('compTypeFam', lang)}</button>
                    </div>
                </div>}
                <div className="att-sub">{t('compTimerOpt', lang)} ({lang === 'ar' ? 'ثابت' : 'fixed'})</div>
                <button type="button" className="att-mini" onClick={() => { if (!reqCheck([['cm.name', 'اسم المسابقة', 'Competition name', !!compDraft.trim()]], lang)) return; askConfirm('save', saveCompEdit, compDraft.trim() ? (lang === 'ar' ? `هتغيّر اسم المسابقة إلى «${compDraft.trim()}». متأكد؟` : `Rename the competition to '${compDraft.trim()}'?`) : null); }}>{t('kidSaved', lang)}</button>
            </div>}
            <div className="att-tabs" role="tablist">
                {([['play', lang === 'ar' ? 'اللعب' : 'Play'], ['board', t('compBoard', lang)], ['subs', t('compSubsTab', lang)], ['bank', lang === 'ar' ? 'الأسئلة' : 'Questions']] as [string, string][]).map(([k2, lb]) => <button key={k2} type="button" role="tab" aria-selected={compTab === k2} className={compTab === k2 ? 'att-tab on' : 'att-tab'} onClick={() => {
                    setCompTab(k2 as any); setSubDraft(null); setSubSaveErr('');
                    if (k2 === 'play') { setQuizDiff(0); setQuizQueue([]); setQuizCur(null); setQuizShown(0); setQuizTotal(0); setQuizRevealed(false); setQuizFailed(false); setQuizSaveErr(''); }
                }}>{lb}</button>)}
            </div>
            {compTab === 'board' && <>
                {(() => {
                    const n = filtered.length; const best = n ? Math.max(...filtered.map(k => ptsOf(c.id, k.id))) : 0;
                    const wins = best > 0 ? filtered.filter(k => ptsOf(c.id, k.id) === best) : [];
                    const mode = c.type === 'family' ? (lang === 'ar' ? 'أسرة' : 'family') : (lang === 'ar' ? 'فرد' : 'individual');
                    return <div className="att-card" data-testid="winner-card" style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                        <div className="att-sub">{lang === 'ar' ? 'نظام المسابقة' : 'Mode'}: <b>{c.type === 'family' ? (lang === 'ar' ? 'أسر' : 'Families') : (lang === 'ar' ? 'أفراد' : 'Individuals')}</b> · {lang === 'ar' ? 'المشاركين' : 'Participants'}: <b>{num(n, lang)}</b> · {lang === 'ar' ? 'تايمر ٢٠ ثانية' : '20 s timer'}</div>
                        {role === 'admin' && n < 2 && !(c.type !== 'family' && c.subs.length === 0) && <div className="att-banner">{I.warn}<div style={{ flex: 1 }}>{lang === 'ar' ? 'لازم اتنين مشاركين على الأقل عشان المسابقة تبدأ.' : 'At least 2 participants are needed.'}</div></div>}
                        {wins.length === 0 ? <div className="att-sub">{lang === 'ar' ? 'لسه مفيش فائز (مفيش نقاط).' : 'No winner yet (no points).'}</div>
                            : wins.length === 1 ? <div style={{ fontWeight: 800, color: 'var(--orange)' }}>{lang === 'ar' ? `الفائز (${mode}): ` : `Winner (${mode}): `}{wins[0].name[lang]}{c.type !== 'family' ? ' (' + wins[0].id + ')' : ''} · {num(best, lang)} {t('ptsUnit', lang)}</div>
                            : <div style={{ fontWeight: 800, color: 'var(--orange)' }}>{lang === 'ar' ? `تعادل بين: ` : `Tie between: `}{wins.map(k => k.name[lang] + (c.type !== 'family' ? ' (' + k.id + ')' : '')).join(lang === 'ar' ? '، ' : ', ')} · {num(best, lang)} {t('ptsUnit', lang)}</div>}
                    </div>;
                })()}
                <div className="att-chips" style={{ flexWrap: 'wrap' }}>
                    <button type="button" className={compCls === 'all' ? 'att-chip on' : 'att-chip'} onClick={() => setCompCls('all')}>{t('allClasses', lang)}</button>
                    {(role === 'admin' ? clsList : compVisibleClasses).filter(famComplete as any).map(cc => <button key={cc.id} type="button" className={compCls === cc.id ? 'att-chip on' : 'att-chip'} onClick={() => setCompCls(cc.id)}><span className="att-dot" style={{ background: cc.color }} />{cc.name[lang]}</button>)}
                </div>
                {role !== 'admin' && compKids(c).length === 0 && <div className="att-banner">{I.warn}<div style={{ flex: 1 }}>{lang === 'ar' ? (c.type === 'family' ? (session && !session.leader && visibleClasses.length > 0 ? 'أسرتك مش مشتركة في المسابقة دي. اشتركها بنفسك من «المشتركين».' : 'أسرتك مش مشتركة في المسابقة دي. الأدمن أو أمين الخدمة يضيفها من «المشتركين».') : (session && !session.leader && visibleClasses.length > 0 ? 'مفيش أطفال من أسرتك مشتركين في المسابقة دي. اشتركهم بنفسك من «المشتركين».' : 'مفيش أطفال من أسرتك مشتركين في المسابقة دي. الأدمن أو أمين الخدمة يضيفهم من «المشتركين».')) : (session && !session.leader && visibleClasses.length > 0 ? 'Your family is not in this contest yet. Add it yourself under Participants.' : 'Your family is not in this contest yet. The admin or your service lead adds it under Participants.')}</div></div>}
                {top.length > 0 && (() => {
                    const pod = [
                        { medal: '#F5B921', deep: '#B8860B', lbl: t('compGold', lang), av: 76, ped: 62, crown: true },
                        { medal: '#C9D3E0', deep: '#8E99A8', lbl: t('compSilver', lang), av: 58, ped: 42, crown: false },
                        { medal: '#E0965A', deep: '#B06A3B', lbl: t('compBronze', lang), av: 58, ped: 32, crown: false },
                    ];
                    const hasTie = top.some(k => rkOf(k) !== top.indexOf(k) + 1);
                    const seq = (hasTie ? top.map((_, i) => i) : [1, 0, 2]).filter(i => top[i]);
                    return <div style={{ background: 'linear-gradient(180deg,#24385A 0%,#15263F 70%,#101E33 100%)', borderRadius: 20, padding: '18px 8px 0', display: 'flex', alignItems: 'flex-end', gap: 4, position: 'relative', overflow: 'hidden', boxShadow: '0 6px 18px rgba(16,30,51,.35)' }}>
                        <span style={{ position: 'absolute', top: 8, left: 14, color: 'rgba(255,255,255,.35)', fontSize: 13 }}>✦</span>
                        <span style={{ position: 'absolute', top: 26, right: 18, color: 'rgba(255,255,255,.25)', fontSize: 10 }}>✦</span>
                        <span style={{ position: 'absolute', top: 12, left: '46%', color: 'rgba(245,185,33,.5)', fontSize: 11 }}>✦</span>
                        {seq.map(idx => { const k = top[idx]; const rk = rkOf(k); const m = pod[Math.min(rk, 3) - 1]; return <div key={k.id} data-testid={'pod-' + rk} onClick={() => setCompKidDetail(k.id)} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end', cursor: 'pointer', minWidth: 0 }}>
                            {m.crown && <svg width="40" height="26" viewBox="0 0 40 26" style={{ marginBottom: -2, filter: 'drop-shadow(0 2px 6px rgba(245,185,33,.8))' }}><path d="M3 22 L7 7 L14 14 L20 3 L26 14 L33 7 L37 22 Z" fill="#F5B921" stroke="#B8860B" strokeWidth="1.5" strokeLinejoin="round" /><rect x="3" y="22" width="34" height="3.5" rx="1.7" fill="#F5B921" stroke="#B8860B" /><circle cx="7" cy="5.5" r="2" fill="#FFE9A8" /><circle cx="20" cy="2" r="2.2" fill="#FFE9A8" /><circle cx="33" cy="5.5" r="2" fill="#FFE9A8" /></svg>}
                            <div className="att-avatar" style={{ width: m.av, height: m.av, fontSize: Math.round(m.av * 0.4), margin: 0, background: clsOf(k.cls).color, border: '3px solid ' + m.medal, boxShadow: '0 0 0 2px rgba(255,255,255,.18), 0 0 16px 2px ' + m.medal + '99' }}>{k.name[lang][0]}</div>
                            <div style={{ width: 26, height: 26, borderRadius: '50%', background: 'linear-gradient(180deg,' + m.medal + ',' + m.deep + ')', color: '#fff', fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, marginTop: -13, border: '2px solid #fff', position: 'relative', zIndex: 1, boxShadow: '0 2px 5px rgba(0,0,0,.35)' }}>{num(rk, lang)}</div>
                            <div style={{ fontWeight: 800, fontSize: 12.5, color: '#fff', marginTop: 4, maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{k.name[lang]} <span style={{ fontWeight: 600, fontSize: 10, opacity: .75 }}>{c.type !== 'family' ? '· ' + k.id : ''}</span></div>
                        <div style={{ fontSize: 9.5, color: 'rgba(255,255,255,.72)', textAlign: 'center', lineHeight: 1.3, maxWidth: '100%' }}>{kidWho(k, lang)}</div>
                            <div style={{ fontWeight: 800, fontSize: 13.5, color: m.medal }}>{num(ptsOf(c.id, k.id), lang)} <span style={{ fontSize: 10, fontWeight: 600 }}>{t('ptsUnit', lang)}</span></div>
                            <div style={{ fontSize: 10.5, fontWeight: 700, color: m.medal, opacity: .85 }}>{m.lbl}</div>
                            {c.type !== 'family' && !profileIds.has(k.id) && <div style={{ fontSize: 10.5, color: '#FF8A80', fontWeight: 700 }}>{t('compMissingKid', lang)}</div>}
                            <div style={{ width: '86%', height: m.ped, marginTop: 6, borderRadius: '10px 10px 0 0', background: 'linear-gradient(180deg,' + m.medal + '59,' + m.medal + '1A)', border: '1px solid ' + m.medal + '66', borderBottom: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                <span style={{ fontSize: m.crown ? 26 : 20, fontWeight: 800, color: 'rgba(255,255,255,.9)', textShadow: '0 1px 3px rgba(0,0,0,.4)' }}>{num(rk, lang)}</span>
                            </div>
                        </div>; })}
                    </div>;
                })()}
                {rest.map((k, i) => <div className="att-kid" key={k.id} onClick={() => setCompKidDetail(k.id)} style={{ cursor: 'pointer' }}>
                    <div style={{ width: 26, textAlign: 'center', fontWeight: 800, color: 'var(--muted)', fontSize: 13 }}>{num(rkOf(k), lang)}</div>
                    <div className="att-avatar" style={{ width: 36, height: 36, fontSize: 13, background: clsOf(k.cls).color }}>{k.name[lang][0]}</div>
                    <div className="att-kidname">
                        <div style={{ fontWeight: 700, fontSize: 13.5 }}>{k.name[lang]}</div>
                        <div className="att-kidclass" style={{ whiteSpace: 'normal' }}><span className="att-dot" style={{ background: clsOf(k.cls).color, width: 7, height: 7 }} />{kidWho(k, lang)}</div>
                        {c.type === 'family' && famMembers(k.id) && <div className="att-kidclass" style={{ whiteSpace: 'normal' }}>{famMembers(k.id)}</div>}
                        {c.type !== 'family' && !profileIds.has(k.id) && <div className="att-kidclass" style={{ color: 'var(--red)' }}>{t('compMissingKid', lang)}</div>}
                    </div>
                    <div style={{ fontWeight: 800, color: 'var(--navy)', fontSize: 14 }}>{num(ptsOf(c.id, k.id), lang)}</div>
                </div>)}
                {compKidDetail && c.type !== 'family' && (() => {
                    const dk = compKids(c).find(x => x.id === compKidDetail);
                    if (!dk) return null;
                    // The answers ledger keys are contest|number|questionId|kid:
                    // every recorded correct answer for this child, by number.
                    const answered = Object.keys(quizAwards).map(key => key.split('|'))
                        .filter(p => p.length === 4 && p[0] === c.id && p[3] === dk.id)
                        .map(p => ({ rnd: Number(p[1]), qid: p[2] }))
                        .sort((a, b) => a.rnd - b.rnd);
                    return <Sheet onClose={() => setCompKidDetail(null)}>
                        <div className="att-title" style={{ fontSize: 18 }}>{dk.name[lang]}</div>
                        <div className="att-sub">{num(ptsOf(c.id, dk.id), lang)} {t('ptsUnit', lang)} · {num(answered.length, lang)} {t('compAnsN', lang)}</div>
                        {answered.length === 0 && <div className="att-sub">{t('compAnsNone', lang)}</div>}
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 320, overflowY: 'auto' }}>
                            {answered.map(a => { const q = questions.find(x => x.id === a.qid); return <div key={a.qid} className="att-card" style={{ padding: 10, display: 'flex', flexDirection: 'column', gap: 4 }}>
                                <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                                    {q && <span className="att-perm">{qCatLbl(q.cat, lang)}</span>}
                                    <span className="att-perm" style={{ background: 'var(--cream)' }}>{t('qRound', lang)} {num(a.rnd, lang)}</span>
                                    <span className="att-perm" style={{ background: '#E7F4EE', color: 'var(--green)' }}>+{num(q ? (q.pts || 5) : 5, lang)} {t('ptsUnit', lang)}</span>
                                </div>
                                <div style={{ fontWeight: 700, fontSize: 13.5 }}>{q ? q.q : a.qid}</div>
                            </div>; })}
                        </div>
                        <button type="button" className="att-btn att-btn-navy" onClick={() => setCompKidDetail(null)}>{t('back', lang)}</button>
                    </Sheet>;
                })()}
            </>}
            {compTab === 'subs' && <div className="att-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {isMainAuto ? <div className="att-sub">{t('compAllAuto', lang)}</div> : <>
                    {(role === 'admin' || !!(session && session.leader) || (!!session && visibleClasses.length > 0)) && (() => {
                        // His Nov 27 rule (updated 7 PM): an ordinary ostaz may now add HIS OWN
                        // assigned family/families (visibleClasses = his assignments only) to a contest
                        // himself; the server re-checks. The admin manages participants across the
                        // service; an أمين خدمة manages them too, but only families
                        // inside his stage+branch (visibleClasses already equals his
                        // scope; the server re-checks every subscribe call).
                        const scopeFams: any[] = role === 'admin' ? clsList : visibleClasses;
                        const cand: { id: string; name: string; sub: string }[] = c.type === 'family'
                            ? scopeFams.filter(f => famComplete(f as any)).map(f => ({ id: f.id, name: f.name[lang], sub: '' }))
                            : kids.filter(k => scopeFams.some(f => f.id === k.cls) && famComplete(famOf(k.cls))).map(k => ({ id: k.id, name: k.name[lang], sub: famOf(k.cls).name[lang] }));
                        const cur = subDraft ?? c.subs;
                        const toggleId = (id: string) => { setSubSaveErr(''); setSubDraft(cur.includes(id) ? cur.filter(x => x !== id) : [...cur, id]); };
                        const adds = cur.filter(x => !c.subs.includes(x)); const dels = c.subs.filter(x => !cur.includes(x));
                        const nChg = adds.length + dels.length;
                        const saveSubs = async () => {
                            if (!nChg) return;
                            if (!session) { setComps(cs => cs.map(x => x.id === c.id ? { ...x, subs: cur } : x)); setSubDraft(null); return; }
                            netBump(1, true); let failed = false;
                            try {
                                for (const id of dels) { const r = await apiCall('compUnsubscribe', { token: session.token, id: c.id, code: id, _bg: true }); if (!r || !r.ok) { failed = true; break; } setComps(cs => cs.map(x => x.id === c.id ? { ...x, subs: x.subs.filter(z => z !== id) } : x)); }
                                if (!failed) for (const id of adds) { const r = await apiCall('compSubscribe', { token: session.token, id: c.id, code: id, _bg: true }); if (!r || !r.ok) { failed = true; break; } setComps(cs => cs.map(x => x.id === c.id ? { ...x, subs: x.subs.includes(id) ? x.subs : [...x.subs, id] } : x)); }
                            } catch { failed = true; }
                            netBump(-1, true);
                            if (failed) { setSubSaveErr(lang === 'ar' ? 'مش قادر يحفظ. اختياراتك لسه موجودة، جرّب تاني.' : 'Could not save. Your selection is kept, try again.'); refresh(true); }
                            else { setSubDraft(null); setSubSaveErr(''); }
                        };
                        return <div data-testid="scope" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                            <div className="att-sub" style={{ fontWeight: 700 }}>{lang === 'ar' ? 'اختار المشتركين، وبعدين دوس حفظ مرة واحدة.' : 'Choose participants, then save once.'}</div>
                            {c.type !== 'family' && <div className="att-chips" style={{ flexWrap: 'wrap' }}>
                                {scopeFams.filter(famComplete as any).map(f => { const fk = kids.filter(k => k.cls === f.id); const on = fk.length > 0 && fk.every(k => cur.includes(k.id)); return <button key={f.id} type="button" className={on ? 'att-chip on' : 'att-chip'} onClick={() => { setSubSaveErr(''); setSubDraft(on ? cur.filter(x => !fk.some(k => k.id === x)) : Array.from(new Set([...cur, ...fk.map(k => k.id)]))); }}>{f.name[lang]}</button>; })}
                            </div>}
                            {cand.length > 8 && <div className="att-search">{I.search}<input value={pickQ} onChange={e => setPickQ(e.target.value)} placeholder={lang === 'ar' ? 'دوّر بالاسم' : 'Search by name'} /></div>}
                            <div className="att-pickgrid">
                                {cand.filter(x => !pickQ.trim() || (x.name + ' ' + x.sub).toLowerCase().includes(pickQ.trim().toLowerCase())).map(x => { const on = cur.includes(x.id); return <button key={x.id} type="button" className={on ? 'att-pick on' : 'att-pick'} aria-pressed={on} onClick={() => toggleId(x.id)}>
                                    <span className="att-pick-box">{on ? '✓' : ''}</span><span className="att-pick-txt"><span className="att-pick-name">{x.name}</span>{x.sub ? <span className="att-pick-sub">{x.sub}</span> : null}</span>
                                </button>; })}
                            </div>
                            {subSaveErr && <div className="att-banner" style={{ background: 'var(--a-off-bg)', borderColor: 'var(--red)' }}><div style={{ flex: 1, fontWeight: 700 }}>{subSaveErr}</div></div>}
                            <div className="att-savebar">
                                <div className="att-savecount"><b>{num(cur.length, lang)}</b> {lang === 'ar' ? (c.type === 'family' ? 'أسرة محددة' : 'مشترك محدد') : 'selected'}</div>
                                <button type="button" className="att-btn att-btn-orange" disabled={!nChg} style={{ opacity: nChg ? 1 : 0.45, flex: '0 0 auto', width: 'auto', padding: '10px 22px' }} onClick={() => askConfirm('save', saveSubs, !nChg ? null : (lang === 'ar' ? `هتضيف ${num(adds.length, lang)} وتشيل ${num(dels.length, lang)} ${c.type === 'family' ? 'أسرة' : 'مشترك'} في المسابقة. متأكد؟` : `Add ${adds.length} and remove ${dels.length} in this contest. Sure?`))}>{lang === 'ar' ? (nChg ? 'حفظ' : 'مفيش تغييرات') : (nChg ? 'Save' : 'No changes')}</button>
                            </div>
                        </div>;
                    })()}
                    <div className="att-sub" style={{ fontWeight: 700 }}>{lang === 'ar' ? 'النقاط' : 'Points'}</div>
                    {c.subs.length === 0 && <div className="att-sub">{t('compNoSubs', lang)}</div>}
                    {compKids(c).map(k => <div key={k.id} className="att-rowline">
                        <div className="att-avatar" style={{ width: 30, height: 30, fontSize: 12, background: clsOf(k.cls).color }}>{k.name[lang][0]}</div>
                        <div style={{ flex: 1, fontSize: 13, fontWeight: 600 }}>{k.name[lang]}{c.type === 'family' && famMembers(k.id) ? <div className="att-sub" style={{ fontWeight: 500, fontSize: 11.5 }}>{famMembers(k.id)}</div> : null}</div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                            {!(c.id === 'main' && c.type === 'family') && <button type="button" className="att-mini att-mini-ghost" onClick={() => bumpComp(c.id, k.id, -5)}>-٥</button>}
                            <strong style={{ fontSize: 13, minWidth: 26, textAlign: 'center' }}>{num(ptsOf(c.id, k.id), lang)}</strong>
                            {!(c.id === 'main' && c.type === 'family') && <button type="button" className="att-mini att-mini-ghost" onClick={() => bumpComp(c.id, k.id, 5)}>+٥</button>}
                        </div>
                    </div>)}
                </>}
            </div>}
            {compTab === 'bank' && <>
                {!session && <div className="att-banner">{I.warn}<div style={{ flex: 1 }}>{t('qDemoBadge', lang)}</div></div>}
                <div className="att-chips" style={{ flexWrap: 'wrap' }}>
                    <button type="button" className={bankCat === 'الكل' ? 'att-chip on' : 'att-chip'} onClick={() => setBankCat('الكل')}>{lang === 'ar' ? 'الكل' : 'All'}</button>
                    {qcats.map(qc => <button key={qc} type="button" className={bankCat === qc ? 'att-chip on' : 'att-chip'} onClick={() => setBankCat(qc)}>{qc}</button>)}
                </div>
                {role === 'admin' && <button type="button" className="att-mini att-mini-ghost" onClick={() => { setQcatMgmt(true); setQcatNew(''); setQcatEditName(null); }}>{I.pencil}{t('qCatsManage', lang)}</button>}
                {bankQs.length === 0 && <div className="att-sub">{t('qEmpty', lang)}</div>}
                {bankQs.map(q => <div className="att-card" key={q.id} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span className="att-perm">{qCatLbl(q.cat, lang)}</span>
                        <span className="att-perm" style={{ background: 'var(--cream)' }}>{t('qRound', lang)} {num(q.round || 0, lang)}</span>
                        <span className="att-perm" style={{ background: 'var(--cream)' }}>{num(q.pts || 5, lang)} {t('ptsUnit', lang)}</span>
                        <span className="att-perm" style={{ background: 'var(--cream)', color: ['var(--green)', 'var(--orange)', 'var(--red)'][(q.diff || 1) - 1], fontWeight: 800 }}>{[t('diffEasy', lang), t('diffMed', lang), t('diffHard', lang)][(q.diff || 1) - 1]}</span>
                        <span style={{ flex: 1 }} />
                        {role === 'admin' && <button type="button" className="att-mini att-mini-ghost" onClick={() => setQForm({ id: q.id, cat: q.cat, q: q.q, choices: [...q.choices], answer: q.answer, round: q.round || 1, pts: q.pts || 5, diff: q.diff || 1 })}>{I.pencil}</button>}
                        {role === 'admin' && <button type="button" className="att-mini att-mini-red" onClick={() => setConfirmDel({ kind: 'question', id: q.id, name: q.q })}>{I.trash}</button>}
                    </div>
                    <div style={{ fontWeight: 700, fontSize: 13.5, lineHeight: 1.7 }}>{q.q}</div>
                    {q.choices.map((ch, ci) => ch && <div key={ci} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5, padding: '5px 10px', borderRadius: 9, background: ci === q.answer ? '#E7F4EE' : 'var(--cream)', border: '1px solid ' + (ci === q.answer ? 'var(--green)' : 'var(--line)'), color: ci === q.answer ? 'var(--green)' : 'var(--title)', fontWeight: ci === q.answer ? 800 : 600 }}>
                        {ci === q.answer && <span style={{ display: 'inline-flex' }}>{I.check}</span>}{ch}
                    </div>)}
                </div>)}
                {role === 'admin' && !qForm && <button type="button" className="att-btn att-btn-orange" onClick={() => setQForm({ id: null, cat: qcats[0] || 'عامة', q: '', choices: ['', '', '', ''], answer: 0, round: 1, pts: 5, diff: 1 })}>{I.plus}{t('qAdd', lang)}</button>}
                {role === 'admin' && qForm && <div className="att-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <div className="att-field" style={{ margin: 0 }}><label>{t('qCatField', lang)}</label><select value={qForm.cat} onChange={e => setQForm({ ...qForm, cat: e.target.value })} style={{ minHeight: 44, fontSize: 14, padding: '0 12px', borderRadius: 12, border: '1px solid var(--line)', background: '#fff', width: '100%' }}>{qcats.map(qc => <option key={qc} value={qc}>{qc}</option>)}{qForm.cat && !qcats.includes(qForm.cat) && <option value={qForm.cat}>{qForm.cat}</option>}</select></div>
                    <div {...rbF('q.q')} style={{ margin: 0 }}><label>{t('qPh', lang)}{REQ}</label><input value={qForm.q} onChange={e => setQForm({ ...qForm, q: e.target.value })} /></div>
                    {qForm.choices.map((ch, ci) => <div className="att-field" key={ci} style={{ margin: 0 }}><label>{t('qChoicePh', lang)} {num(ci + 1, lang)}</label>
                        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                            <input style={{ flex: 1, minWidth: 0 }} value={ch} onChange={e => { const nc = [...qForm.choices]; nc[ci] = e.target.value; setQForm({ ...qForm, choices: nc }); }} />
                            <button type="button" aria-label={t('qAnswer', lang)} title={t('qAnswer', lang)} onClick={() => setQForm({ ...qForm, answer: ci })} style={{ width: 42, height: 42, borderRadius: '50%', flexShrink: 0, cursor: 'pointer', border: '2px solid ' + (qForm.answer === ci ? 'var(--green)' : 'var(--line)'), background: qForm.answer === ci ? '#E7F4EE' : '#fff', color: qForm.answer === ci ? 'var(--green)' : 'var(--muted)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{I.check}</button>
                        </div>
                    </div>)}
                    <div className="att-sub" style={{ fontSize: 12, display: 'flex', alignItems: 'center', gap: 6 }}><span style={{ color: 'var(--green)', display: 'inline-flex', flexShrink: 0 }}>{I.check}</span>{t('qShuffleHint', lang)}</div>
                    <div className="att-field" style={{ margin: 0 }}><label>{t('qPtsField', lang)}</label><input inputMode="numeric" value={num(qForm.pts, lang)} onChange={e => { const v = e.target.value.replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/\D/g, ''); setQForm({ ...qForm, pts: Math.max(1, Math.min(1000, parseInt(v || '5', 10) || 5)) }); }} /></div>
                    <div className="att-field" style={{ margin: 0 }}><label>{t('qDiffField', lang)}</label>
                        <div style={{ display: 'flex', gap: 6 }}>{[1, 2, 3].map(dd => <button key={dd} type="button" className={qForm.diff === dd ? 'att-chip on' : 'att-chip'} onClick={() => setQForm({ ...qForm, diff: dd, pts: [2, 6, 10][dd - 1] })}>{[t('diffEasy', lang), t('diffMed', lang), t('diffHard', lang)][dd - 1]}</button>)}</div>
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                        <button type="button" className="att-btn att-btn-orange" onClick={() => { if (!reqCheck([['q.q', 'نص السؤال', 'Question text', !!qForm.q.trim()]], lang)) return; askConfirm('save', saveQuestion, qForm && qForm.q.trim() ? (lang === 'ar' ? `هتحفظ السؤال: «${qForm.q.trim()}». متأكد؟` : `Save the question: '${qForm.q.trim()}'?`) : null); }}>{t('kidSaved', lang)}</button>
                        <button type="button" className="att-btn att-btn-ghost" onClick={() => setQForm(null)}>{t('cancel', lang)}</button>
                    </div>
                </div>}
                {qcatMgmt && <Sheet onClose={() => setQcatMgmt(false)}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                        <div className="att-title" style={{ fontSize: 18 }}>{t('qCatsManage', lang)}</div>
                        <div style={{ display: 'flex', gap: 8 }}>
                            <div {...rbF('qc.name')} style={{ flex: 1, margin: 0 }}><input placeholder={t('qCatAddPh', lang)} value={qcatNew} onChange={e => setQcatNew(e.target.value)} /></div>
                            <button type="button" className="att-btn att-btn-orange" style={{ width: 'auto', padding: '0 16px' }} disabled={qcatBusy} onClick={() => { if (!reqCheck([['qc.name', 'اسم التصنيف', 'Category name', !!qcatNew.trim()]], lang)) return; askConfirm('add', qcatAdd, qcatNew.trim() ? (lang === 'ar' ? `هتضيف تصنيف الأسئلة «${qcatNew.trim()}». متأكد؟` : `Add the question category '${qcatNew.trim()}'?`) : null); }}>+ {t('coinsAddB', lang)}</button>
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 340, overflowY: 'auto' }}>
                            {qcats.map(qc => {
                                const n = questions.filter(q => q.cat === qc).length;
                                return <div key={qc} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 10px', borderRadius: 12, border: '1px solid var(--line)', background: 'var(--card)' }}>
                                    {qcatEditName === qc ? <>
                                        <div className="att-field" style={{ flex: 1, margin: 0 }}><input value={qcatDraft} onChange={e => setQcatDraft(e.target.value)} /></div>
                                        <button type="button" className="att-mini" disabled={qcatBusy} onClick={() => qcatRename(qc)}>{I.check}</button>
                                        <button type="button" className="att-mini att-mini-ghost" onClick={() => setQcatEditName(null)}>✕</button>
                                    </> : <>
                                        <span style={{ flex: 1, fontWeight: 700, fontSize: 13.5 }}>{qc}</span>
                                        {n > 0 && <span className="att-perm" style={{ background: 'var(--cream)' }}>{num(n, lang)} {t('qCatQsN', lang)}</span>}
                                        <button type="button" className="att-mini att-mini-ghost" onClick={() => { setQcatEditName(qc); setQcatDraft(qc); }}>{I.pencil}</button>
                                        <button type="button" className="att-mini att-mini-red" onClick={() => setConfirmDel({ kind: 'qcat', id: qc, name: qc, count: n, mode: n > 0 ? 'move' : '', moveTo: '' })}>{I.trash}</button>
                                    </>}
                                </div>;
                            })}
                        </div>
                        <button type="button" className="att-btn att-btn-navy" onClick={() => setQcatMgmt(false)}>{t('back', lang)}</button>
                    </div>
                </Sheet>}
            </>}
            {compTab === 'play' && (() => {
                const compId = c.id;
                const compRun0 = (comps.find(x => x.id === compId) || {}).run || 1;
                const servedKey = (qid: string) => compId + '|' + compRun0 + '|' + qid;
                // The SERVER atomically claims each question before it is
                // shown: the client sends its shuffled candidates, the backend
                // under one lock picks and marks the first unclaimed one, so
                // two concurrent sessions can never display the same question.
                // Claims live in a sheet ledger that survives reloads and
                // re-entry: no repeats in the same contest, ever.
                const claimFrom = async (queue: Question[], bg: boolean = false): Promise<Question | null> => {
                    if (!session) {
                        const nq = queue.find(x => !quizServed[servedKey(x.id)]) || null;
                        if (nq) setQuizServed(m => m[servedKey(nq.id)] ? m : { ...m, [servedKey(nq.id)]: '1' });
                        return nq;
                    }
                    try {
                        const r = await apiCall('quizClaim', { token: session.token, comp: compId, qids: queue.map(x => x.id), _bg: true });
                        if (r && r.ok && r.qid) {
                            const nq = queue.find(x => String(x.id) === String(r.qid)) || null;
                            if (nq) setQuizServed(m => m[servedKey(nq.id)] ? m : { ...m, [servedKey(nq.id)]: '1' });
                            return nq;
                        }
                    } catch (e) { /* fall through to exhausted */ }
                    return null;
                };
                const poolAll = questions.filter(q => q.cat === quizCat && (!q.comp || q.comp === compId));
                const diffCounts = [1, 2, 3].map(d => ({ d, total: poolAll.filter(q => (q.diff || 1) === d).length, left: poolAll.filter(q => (q.diff || 1) === d && !quizServed[servedKey(q.id)]).length }));
                const pickDiff = async (d: number) => {
                    if (quizBusy) return;
                    // Random order within the chosen category+level, replacing
                    // the old ascending question-number order.
                    const pool = poolAll.filter(q => (q.diff || 1) === d && !quizServed[servedKey(q.id)]).slice();
                    for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const tmp = pool[i]; pool[i] = pool[j]; pool[j] = tmp; }
                    setQuizBusy(true);
                    const first = await claimFrom(pool);
                    setQuizBusy(false);
                    setQuizDiff(d);
                    setQuizQueue(first ? pool.filter(x => x.id !== first.id) : []);
                    setQuizCur(first);
                    setQuizShown(first ? 1 : 0);
                    setQuizTotal(pool.length);
                    setQuizRevealed(false);
                    setQuizFailed(false);
                };
                const goNext = async () => {
                    if (quizBusy) return;
                    setQuizBusy(true);
                    const pf = quizPrefRef.current; quizPrefRef.current = null;
                    let nq = (pf && quizCur && pf.key === compId + '|' + compRun0 + '|' + quizCur.id) ? await pf.p : null;
                    if (!nq) nq = await claimFrom(quizQueue);
                    setQuizBusy(false);
                    if (nq) { setQuizQueue(q0 => q0.filter(x => x.id !== nq.id)); setQuizCur(nq); setQuizShown(n0 => n0 + 1); setQuizRevealed(false); setQuizFailed(false); }
                    else setQuizCur(null);
                };
                const q = quizCur;
                const diffLbls = [t('diffEasy', lang), t('diffMed', lang), t('diffHard', lang)];
                const diffCols = ['var(--green)', 'var(--orange)', 'var(--red)'];
                const playCats = qcats.filter(qc => questions.some(x => x.cat === qc && (!x.comp || x.comp === compId)));
                const stepNo = !quizCat ? 1 : (!quizDiff ? 2 : (!q ? 2 : (!quizRevealed ? 3 : 4)));
                const guideAr = stepNo === 1 ? 'اختار الفئة اللي عايز تسأل منها' : stepNo === 2 ? (quizCat && quizDiff && !q ? 'الأسئلة دي خلصت، اختار مستوى تاني' : 'اختار المستوى: سهل أو متوسط أو صعب') : stepNo === 3 ? ('اقرا السؤال للأطفال بصوت عالي' + (c.timer ? '، وفيه ١٥ ثانية. بعدها دوس «أظهر الإجابة»' : '، وبعد ما يجاوبوا دوس «أظهر الإجابة»')) : (quizFailed ? 'الوقت خلص. دوس «السؤال اللي بعده»' : 'دوس على اسم اللي جاوب صح (ممكن أكتر من واحد)، وبعدين «السؤال اللي بعده»');
                const guideEn = stepNo === 1 ? 'Pick a category to ask from' : stepNo === 2 ? 'Pick a level: easy, medium or hard' : stepNo === 3 ? 'Read the question aloud, then tap Reveal the answer' : 'Tap who answered right, then Next question';
                const noQsAtAll = playCats.length === 0;
                return <>
                    <div className="att-card" style={{ display: 'flex', flexDirection: 'column', gap: 8, borderColor: 'var(--orange)' }}>
                        <div style={{ display: 'flex', gap: 6, alignItems: 'flex-start' }}>{(lang === 'ar' ? ['الفئة', 'المستوى', 'السؤال', 'مين جاوب'] : ['Category', 'Level', 'Question', 'Who answered']).map((lb, n0) => <div key={n0} style={{ flex: 1, textAlign: 'center' }}><div style={{ height: 6, borderRadius: 4, background: n0 + 1 <= stepNo ? 'var(--orange)' : 'var(--line)' }} /><div style={{ fontSize: 11, fontWeight: n0 + 1 === stepNo ? 800 : 600, color: n0 + 1 === stepNo ? 'var(--title)' : 'var(--muted)', marginTop: 4 }}>{num(n0 + 1, lang)} {lb}</div></div>)}</div>
                        {noQsAtAll
                            ? <div style={{ fontWeight: 800, fontSize: 14.5, lineHeight: 1.7 }}>{lang === 'ar' ? (role === 'admin' ? 'لسه مفيش أسئلة. ضيف أسئلة من «بنك الأسئلة».' : 'لسه مفيش أسئلة. اطلب من المسؤول يضيفها.') : 'No questions yet. Ask the admin to add some.'}</div>
                            : <><div style={{ fontSize: 12, fontWeight: 700, color: 'var(--muted)' }}>{lang === 'ar' ? `الخطوة ${num(stepNo, lang)} من ٤` : `Step ${stepNo} of 4`}</div>
                            <div style={{ fontWeight: 800, fontSize: 15, lineHeight: 1.7 }}>{lang === 'ar' ? guideAr : guideEn}</div></>}
                    </div>
                    <div>
                        <div className="att-mini" style={{ marginBottom: 4 }}>{t('quizPickRound', lang)}</div>
                        <div className="att-chips" style={{ flexWrap: 'wrap' }}>{playCats.map(qc => <button key={qc} type="button" className={quizCat === qc ? 'att-chip on' : 'att-chip'} onClick={() => { setQuizCat(qc); setQuizDiff(0); setQuizQueue([]); setQuizCur(null); setQuizShown(0); setQuizTotal(0); setQuizRevealed(false); setQuizFailed(false); }}>{qc}</button>)}</div>
                    </div>
                    {quizCat && !quizDiff && <div>
                        <div className="att-mini" style={{ marginBottom: 4 }}>{t('quizPickDiff', lang)}</div>
                        <div className="att-chips" style={{ flexWrap: 'wrap' }}>{diffCounts.map(dc => <button key={dc.d} type="button" disabled={dc.left === 0} className="att-chip" style={{ borderColor: diffCols[dc.d - 1], color: diffCols[dc.d - 1], fontWeight: 800, opacity: dc.left === 0 ? 0.4 : 1 }} onClick={() => pickDiff(dc.d)}>{diffLbls[dc.d - 1]}</button>)}</div>
                        {diffCounts.every(dc => dc.total === 0) && <div className="att-sub">{t('quizNoQs', lang)}</div>}
                        {quizBusy && <div className="att-sub" style={{ fontWeight: 700, marginTop: 6 }}>{lang === 'ar' ? 'جاري تحميل السؤال…' : 'Loading the question…'}</div>}
                    </div>}
                    {quizCat && quizDiff > 0 && !q && <div className="att-card"><div className="att-sub">{t('quizExhausted', lang)}</div>
                        <button type="button" className="att-mini" style={{ marginTop: 8 }} onClick={() => { setQuizDiff(0); setQuizQueue([]); setQuizCur(null); setQuizShown(0); setQuizTotal(0); }}>{t('quizPickOther', lang)}</button>
                    </div>}
                    {q && <div className="att-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        {c.timer && quizLeft !== null && !quizRevealed && (() => {
                            // Game-show countdown (his «ساعه بيتحرك لحد ميخلص وارقام بتقل»):
                            // a ring that drains as the center numeral counts 15 down
                            // to 0, navy -> orange -> red, pulsing in the last 5s.
                            const frac = Math.max(0, Math.min(1, quizLeft / QUIZ_SECS));
                            const col = quizLeft <= 5 ? 'var(--red)' : quizLeft <= 10 ? 'var(--orange)' : 'var(--navy)';
                            const R = 26, CIRC = 2 * Math.PI * R;
                            return <div style={{ display: 'flex', justifyContent: 'center', margin: '2px 0 4px' }}>
                                <div style={{ position: 'relative', width: 68, height: 68, animation: quizLeft <= 5 ? 'attPulse 1s ease-in-out infinite' : 'none' }}>
                                    <svg width="68" height="68" viewBox="0 0 64 64" style={{ transform: 'rotate(-90deg)', display: 'block' }}>
                                        <circle cx="32" cy="32" r={R} fill="none" stroke="var(--line)" strokeWidth="6" />
                                        <circle cx="32" cy="32" r={R} fill="none" stroke={col} strokeWidth="6" strokeLinecap="round" strokeDasharray={CIRC} strokeDashoffset={CIRC * (1 - frac)} style={{ transition: 'stroke-dashoffset 0.25s linear, stroke 0.3s' }} />
                                    </svg>
                                    <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: col, lineHeight: 1 }}>
                                        <div style={{ fontSize: 24, fontWeight: 900, fontVariantNumeric: 'tabular-nums', transition: 'color 0.3s' }}>{num(quizLeft, lang)}</div>
                                        <div style={{ fontSize: 10, fontWeight: 800, opacity: .75, marginTop: 2 }}>{lang === 'ar' ? 'ثانية' : 'sec'}</div>
                                    </div>
                                </div>
                            </div>;
                        })()}
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                            <span className="att-perm">{qCatLbl(q.cat, lang)}</span>
                            <span className="att-perm" style={{ background: 'var(--cream)' }}>{t('qRound', lang)} {num(q.round || 0, lang)}</span>
                            <span className="att-perm" style={{ background: 'var(--cream)' }}>{num(q.pts || 5, lang)} {t('ptsUnit', lang)}</span>
                            <span className="att-perm" style={{ background: 'var(--cream)', color: diffCols[(q.diff || 1) - 1], fontWeight: 800 }}>{diffLbls[(q.diff || 1) - 1]}</span>
                            <span className="att-perm" style={{ background: 'var(--cream)' }}>{num(quizShown, lang)}/{num(quizTotal, lang)}</span>
                        </div>
                        <div style={{ fontWeight: 800, fontSize: 17, lineHeight: 1.7 }}>{q.q}</div>
                        {q.choices.map((ch, ci) => ch && <div key={ci} style={{ padding: '10px 12px', borderRadius: 12, fontSize: 14, fontWeight: quizRevealed && ci === q.answer ? 800 : 600, background: quizRevealed ? (ci === q.answer ? 'var(--p-off-bg)' : 'var(--cream)') : 'var(--surface)', border: '1.5px solid ' + (quizRevealed && ci === q.answer ? 'var(--green)' : 'var(--line)'), color: quizRevealed && ci === q.answer ? 'var(--green)' : 'var(--title)', display: 'flex', alignItems: 'center', gap: 8 }}>
                            <span className="att-perm" style={{ minWidth: 26, textAlign: 'center' }}>{num(ci + 1, lang)}</span>{ch}
                        </div>)}
                        {!quizRevealed && <button type="button" className="att-btn att-btn-orange" onClick={() => {
                            setQuizRevealed(true);
                            if (session && q && quizQueue.length) quizPrefRef.current = { key: compId + '|' + compRun0 + '|' + q.id, p: claimFrom(quizQueue, true) };
                            // Local only: the server has no reveal handler, so the old
                            // quizReveal call was a wasted blocking round trip per question.
                        }}>{t('quizReveal', lang)}</button>}
                        {quizFailed && <>
                            <div className="att-banner" style={{ background: 'var(--a-off-bg)', borderColor: 'var(--red)' }}>{I.warn}<div style={{ flex: 1, fontWeight: 700 }}>{t('quizTimeUp', lang)}</div></div>
                            <button type="button" className="att-btn att-btn-ghost" disabled={quizBusy} style={quizBusy ? { opacity: 0.5 } : {}} onClick={goNext}>{t('quizNext', lang)}</button>
                        </>}
                        {quizRevealed && !quizFailed && <>
                            <div className="att-banner" style={{ background: 'var(--p-off-bg)', borderColor: 'var(--green)', color: 'var(--green)' }}><div style={{ flex: 1, fontWeight: 800 }}>{lang === 'ar' ? 'الإجابة الصح: ' : 'Correct answer: '}{q.choices[q.answer]}</div></div>
                            <div className="att-sub" style={{ fontWeight: 700 }}>{t('quizWhoCorrect', lang)}</div>
                            {(() => {
                                const qKey = c.id + '|' + compRun0 + '|' + (q.round || 0) + '|' + q.id;
                                const pendIds = Object.keys(quizPend).filter(k0 => k0.indexOf(qKey + '|') === 0).map(k0 => quizPend[k0]);
                                const saveAnswers = async (pending: string[]) => {
                                    if (quizBusy) return;
                                    setQuizSaveErr(''); setQuizBusy(true); netBump(1, true);
                                    let fail = '';
                                    const doneIds: string[] = [];
                                    try {
                                        for (const kid of pending) {
                                            if (session) {
                                                const r = await apiCall('quizAnswer', { token: session.token, comp: c.id, round: q.round || 0, qid: q.id, code: kid, _bg: true });
                                                if (r && r.ok) { /* saved */ }
                                                else if (r && r.error === 'already_answered') { /* already saved earlier */ }
                                                else { fail = r && r.error ? String(r.error) : 'conn'; if (r && (r.error === 'time_up' || r.error === 'not_revealed')) setQuizFailed(true); break; }
                                            }
                                            doneIds.push(kid);
                                        }
                                    } catch { fail = fail || 'conn'; }
                                    // Whatever DID save is marked and scored; the rest stays selected.
                                    if (doneIds.length) {
                                        setQuizAwards(m => { const n = { ...m }; doneIds.forEach(id => { n[qKey + '|' + id] = '1'; }); return n; });
                                        setQuizPend(m => { const n = { ...m }; doneIds.forEach(id => { delete n[qKey + '|' + id]; }); return n; });
                                        const add = (q.pts || 5);
                                        if (c.id === 'main') setPoints(pp => { const n = { ...pp }; doneIds.forEach(id => { n[id] = (n[id] || 0) + add; }); return n; });
                                        else setCompPts(m => { const cm = { ...(m[c.id] || {}) }; doneIds.forEach(id => { cm[id] = (cm[id] || 0) + add; }); return { ...m, [c.id]: cm }; });
                                    }
                                    if (fail) {
                                        netBump(-1, true); setQuizBusy(false);
                                        setQuizSaveErr(fail === 'time_up' ? (lang === 'ar' ? 'الوقت خلص قبل الحفظ.' : 'Time was up before saving.') : (lang === 'ar' ? 'مش قادر يحفظ. اختياراتك لسه موجودة، جرّب تاني.' : 'Could not save. Your selection is kept, try again.'));
                                        refresh(true);
                                        return;
                                    }
                                    setQuizBusy(false);
                                    try { await goNext(); } finally { netBump(-1, true); }
                                };
                                const qPts = (q && q.pts) || 5;
                                const msgSave = lang === 'ar' ? `هتتسجل الإجابة الصح لـ ${num(pendIds.length, lang)} (+${num(qPts, lang)} نقطة لكل واحد) وتروح للسؤال اللي بعده. متأكد؟` : `Save the right answer for ${pendIds.length} (+${qPts} pts each) and go to the next question. Sure?`;
                                const msgSkip = lang === 'ar' ? 'محدش جاوب السؤال ده؟ هيتقفل ومش هيرجع تاني. متأكد؟' : 'Nobody answered? This question will be closed and will not come back. Sure?';
                                return <>
                                    {compKids(c).length === 0 && <div className="att-sub" style={{ fontWeight: 700 }}>{lang === 'ar' ? 'مفيش مشتركين من أسرتك هنا.' : 'No participants from your family here.'}</div>}
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                                        {compKids(c).map(k => { const aKey = qKey + '|' + k.id; const won = !!quizAwards[aKey]; const sel = !!quizPend[aKey]; return <button key={k.id} type="button" disabled={won || quizBusy} className={won ? 'att-pick saved' : sel ? 'att-pick on' : 'att-pick'} onClick={() => { setQuizSaveErr(''); setQuizPend(m => { const n = { ...m }; if (n[aKey]) delete n[aKey]; else n[aKey] = k.id; return n; }); }}>
                                            <span className="att-pick-box">{won || sel ? '✓' : ''}</span>
                                            <span style={{ flex: 1, textAlign: 'start' }}>{k.name[lang]}</span>
                                            <span className="att-pick-tag">{won ? (lang === 'ar' ? 'اتحفظ' : 'saved') : sel ? (lang === 'ar' ? 'اتحدد' : 'selected') : ''}</span>
                                        </button>; })}
                                    </div>
                                    {pendIds.length > 0 && <div className="att-sub" style={{ fontWeight: 700 }}>{lang === 'ar' ? `اتحدد ${num(pendIds.length, lang)}، لسه ما اتحفظوش` : `${pendIds.length} selected, not saved yet`}</div>}
                                    {quizSaveErr && <div className="att-banner" style={{ background: 'var(--a-off-bg)', borderColor: 'var(--red)' }}><div style={{ flex: 1, fontWeight: 700 }}>{quizSaveErr}</div></div>}
                                    <button type="button" className="att-btn att-btn-orange" disabled={quizBusy} style={quizBusy ? { opacity: 0.5 } : {}} onClick={() => askConfirm('save', () => saveAnswers(pendIds), pendIds.length ? msgSave : msgSkip)}>{pendIds.length ? (lang === 'ar' ? `حفظ (${num(pendIds.length, lang)}) والسؤال اللي بعده` : `Save (${pendIds.length}) and next question`) : (lang === 'ar' ? 'السؤال اللي بعده' : 'Next question')}</button>
                                    {pendIds.length > 0 && <button type="button" className="att-btn att-btn-ghost" disabled={quizBusy} onClick={() => askConfirm('save', () => { setQuizPend(m => { const n = { ...m }; Object.keys(n).forEach(k0 => { if (k0.indexOf(qKey + '|') === 0) delete n[k0]; }); return n; }); goNext(); }, msgSkip)}>{lang === 'ar' ? 'محدش جاوب' : 'Nobody answered'}</button>}
                                    {pendIds.length === 0 && <button type="button" className="att-btn att-btn-ghost" disabled={quizBusy} onClick={() => askConfirm('save', goNext, msgSkip)}>{lang === 'ar' ? 'محدش جاوب' : 'Nobody answered'}</button>}
                                </>;
                            })()}
                        </>}
                    </div>}
                </>;
            })()}
        </div>;
    })() : null;

    const compScreen = <Contests2 lang={lang} session={session ? { token: session.token, role: session.role } : null} canManage={role === 'admin'} kids={kids.map(k => ({ id: k.id, cls: k.cls, name: k.name, sex: (k as any).sex }))} classes={clsList.map(c => ({ id: c.id, name: c.name, color: c.color, stage: (c as any).stage, sex: (c as any).sex }))} api={apiCall} num={num} ask={(fn, msg) => askConfirm('save', fn, msg)} askDel={(fn, msg) => askConfirm('del', fn, msg)} icons={{ trophy: I.trophy, warn: I.warn, trash: I.trash, pencil: I.pencil }} questions={questions as any} qcats={qcats} setQuestions={setQuestions as any} setQcats={setQcats} />;

    // ---- Hymns tracking ----
    const hymnsKids = (role === 'admin' ? kids.filter(k => hymnCls === 'all' || k.cls === hymnCls) : kids.filter(k => k.cls === servantCls))
        .filter(k => { const g = hymnGroupOf(k.cls); if (!g || !g.kids.length) return true; return role === 'admin' ? true : g.kids.includes(k.id); });
    // ---- Day log: date-driven record of lessons, responsible, attendance, notes ----
    const dayLogDates = [...new Set([...attRows.filter(r => r[2] === 'p' && visCodes.has(r[1])).map(r => r[0]), ...hymnDatesFull])].sort();
    const dlEmpty: string[] = [];
    const dlScope = clsList.filter(c => role === 'admin' || c.id === servantCls || famTeachers.some(x => x.cls === c.id && x.teacher === myUsername)).map(c => ({ id: c.id, name: c.name, color: c.color, stage: (c as any).stage || '', sex: (c as any).sex || '' }));
    const dlStageOpts = PICK_STAGES.filter(x => dlScope.some(c => c.stage === x.ar)).map(x => ({ ar: x.ar, label: (x as any)[lang] as string }));
    const dlPoolC = dlScope.filter(c => (!dlFilter.stages.length || dlFilter.stages.indexOf(c.stage) !== -1) && (!dlFilter.sex || c.sex === dlFilter.sex));
    const dlShown = clsList.filter(c => (dlFilter.fams.length ? dlFilter.fams.indexOf(c.id) !== -1 : true) && dlPoolC.some(x => x.id === c.id));
    const dlAllMode = !dlFilter.fams.length && !dlFilter.stages.length && !dlFilter.sex;
    const dayLogScreen = <div className="att-shell">
        <div>
            <div className="att-title" style={{ fontSize: 20, display: 'flex', alignItems: 'center', gap: 8 }}><span style={{ color: 'var(--orange)', display: 'inline-flex' }}>{I.sheet}</span>{T.tabs.daylog[lang]}</div>
            <div className="att-sub">{t('dayLogSub', lang)}</div>
        </div>
        <div className="att-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <button type="button" className={dlCalOpen ? 'att-mini' : 'att-mini att-mini-ghost'} onClick={() => setDlCalOpen(o => !o)}>{t('calOpen', lang)}</button>
                <div className="att-sub">{fmtFull(dayLogDate, lang)}</div>
            </div>
            {dlCalOpen && (dayLogDates.length ? <DayCalendar dates={dayLogDates} selected={dayLogDate} lang={lang} onPick={d => { setDayLogDate(d); setDlCalOpen(false); }} /> : <div className="att-sub">{t('calNoDays', lang)}</div>)}
        </div>
        <DayCompose lang={lang} call={filesCall} date={dayLogDate} scope={dlScope as any} stageOpts={dlStageOpts} filter={dlFilter} setFilter={setDlFilter} kids={kids as any}
            canNote={(cid, k) => effCan(cid, k, 'notes')} addNote={async (cid, k, txt) => { const r = await runMut('addDayNote', { date: dayLogDate, cls: cid, kind: k, vis: true, txt }, false); return !!r; }}
            confirm={(m, run) => askConfirm('add', async () => { run(); }, m)} onSaved={() => { reloadDayLog(); setDlFilesTick(x => x + 1); }} />
        {dlShown.map(c => {
            const dayMarks: [string, string, string][] = (session && dlData)
                ? ((dlData.att || []).filter((a: any) => a.cls === c.id).map((a: any) => [a.code, a.status, a.by] as [string, string, string]))
                : (c.id === 'sky' ? [['k1', 'حاضر', 'مريم سامي'], ['k2', 'حاضر', 'مريم سامي'], ['k3', 'غائب', 'مريم سامي'], ['k4', 'حاضر', 'مريم سامي']] : c.id === 'mint' ? [['k7', 'حاضر', 'كيرلس عماد'], ['k8', 'غائب', 'كيرلس عماد']] : []) as [string, string, string][];
            const lesson = (session && dlData)
                ? (dlData.lessons || []).filter((l: any) => l.ref === c.id && l.kind === 'مدارس').map((l: any) => l.lesson).join('، ')
                : (c.id === 'sky' ? 'درس الصلاة' : c.id === 'mint' ? 'درس الميلاد' : '');
            const dlNotes = (session && dlData) ? (dlData.notes || []).filter((n: any) => n.cls === c.id) : [] as any[];
            const dlCmts = (session && dlData) ? (dlData.comments || []).filter((x: any) => x.cls === c.id) : [] as any[];
            const dlF = dlForms[c.id] || { kind: 'school' as const, vis: true, txt: '' };
            const setDlF = (patch: Partial<{ kind: 'school' | 'hymn'; vis: boolean; txt: string }>) => setDlForms(m => ({ ...m, [c.id]: { ...(m[c.id] || { kind: 'school' as const, vis: true, txt: '' }), ...patch } }));
            const canNote = effCan(c.id, dlF.kind, 'notes');
            const g = hymnGroupOf(c.id);
            if (!dayMarks.length && !dlNotes.length && !dlCmts.length && dlAllMode && !dlShowEmpty) { dlEmpty.push(c.id); return null; }
            if (!dayMarks.length && !dlNotes.length && !dlCmts.length && dlAllMode && dlShowEmpty) dlEmpty.push(c.id);
            return <div className="att-card" key={c.id} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span className="att-dot" style={{ background: c.color }} />
                    <div style={{ flex: 1, fontWeight: 800, fontSize: 14 }}>{c.name[lang]}</div>
                </div>
                {lesson && dayMarks.length > 0 && <div className="att-sub">{t('lessonLbl', lang)}: {lesson} · {t('respLbl', lang)}: {dayMarks[0][2]}</div>}
                {!dayMarks.length && <div className="att-sub">{t('noDayData', lang)}</div>}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {dayMarks.map(([code, st, by]) => { const kid = kids.find(k => k.id === code); if (!kid) return null; return (
                        <div key={code}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                <div className="att-avatar" style={{ width: 30, height: 30, fontSize: 12, background: c.color, flexShrink: 0 }}>{kid.name[lang][0]}</div>
                                <div style={{ flex: 1, minWidth: 0 }}>
                                    <div style={{ fontWeight: 700, fontSize: 13, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{kid.name[lang]}</div>
                                    <div style={{ fontSize: 10, color: 'var(--muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{t('recByLbl', lang)}: {String(by).split(' · ')[0]}</div>
                                </div>
                                {canNote && <button type="button" className="att-mini att-mini-ghost" style={{ flexShrink: 0 }} onClick={() => { setCmtFor(cmtFor === code ? null : code); setCmtTxt(''); }}>{t('cmtAdd', lang)}</button>}
                                <span className={st === 'حاضر' ? 'att-perm full' : 'att-perm'} style={{ flexShrink: 0 }}>{st === 'حاضر' ? t('hymnPresent', lang) : t('hymnAbsent', lang)}</span>
                            </div>
                            {cmtFor === code && <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
                                <input value={cmtTxt} onChange={e => setCmtTxt(e.target.value)} placeholder={t('cmtPh', lang)} style={{ flex: 1, minHeight: 38, fontSize: 13, padding: '0 10px', borderRadius: 10, border: '1px solid var(--line)', background: '#fff' }} />
                                <button type="button" className="att-mini" onClick={async () => {
                                    if (!cmtTxt.trim()) return;
                                    if (session) { const r = await runMut('kidCommentAdd', { date: dayLogDate, code, kind: dlF.kind, txt: cmtTxt.trim() }, false); if (!r) return; reloadDayLog(); }
                                    setCmtFor(null); setCmtTxt('');
                                }}>{I.plus}</button>
                            </div>}
                        </div> ); })}
                </div>
                {g && g.teacher && <div>
                    <div className="att-sub" style={{ marginBottom: 4 }}>{t('hymnAttLbl', lang)} · {t('respLbl', lang)}: {pn(g.teacherName, lang)}</div>
                    {kids.filter(k => k.cls === c.id && (hymnAtt[k.id] || []).some(x => x.d === dayLogDate)).map(k => { const rec = (hymnAtt[k.id] || []).find(x => x.d === dayLogDate)!; return (
                        <div key={k.id} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '2px 0' }}>
                            <div style={{ flex: 1, fontWeight: 700, fontSize: 13 }}>{k.name[lang]}</div>
                            <span className={rec.status === 'حاضر' ? 'att-perm full' : 'att-perm'}>{rec.status === 'حاضر' ? t('hymnPresent', lang) : t('hymnAbsent', lang)}</span>
                            {rec.lesson && <span className="att-mini" style={{ color: 'var(--muted)' }}>{nm('lesson', rec.lesson, rec.lesson, lang)}</span>}
                        </div> ); })}
                </div>}
                {dlCmts.length > 0 && <div>
                    <div className="att-sub" style={{ marginBottom: 4 }}>{t('commentsLbl', lang)}</div>
                    {dlCmts.map((x: any, i: number) => <div key={i} className="att-rowline" style={{ alignItems: 'flex-start' }}>
                        <span style={{ color: 'var(--orange)', display: 'inline-flex' }}>{I.person}</span>
                        <div style={{ flex: 1, fontSize: 13 }}><b>{lang === 'en' ? ((kids.find((k0: any) => k0.name.ar === x.name) || { name: { en: x.name } } as any).name.en) : x.name}</b>: {x.txt}<div className="att-sub">{x.kind === 'hymn' ? t('attKindHymn', lang) : t('attKindSchool', lang)} · {pn(x.by, lang)}</div></div>
                    </div>)}
                </div>}
                <div>
                    <div className="att-sub" style={{ marginBottom: 4 }}>{t('notesLbl', lang)}</div>
                    {dlNotes.map((n: any) => <div key={n.row} className="att-rowline" style={{ alignItems: 'flex-start' }}>
                        <span className="att-perm">{n.kind === 'hymn' ? t('attKindHymn', lang) : n.kind === 'school' ? t('attKindSchool', lang) : t('generalLbl', lang)}</span>
                        <div style={{ flex: 1, fontSize: 13 }}>{n.txt}<div className="att-sub">{pn(n.by, lang)}</div></div>
                        <button type="button" className={n.vis ? 'att-permt on' : 'att-permt'} onClick={() => askConfirm('save', async () => { const r = await runMut('dayNoteVis', { row: n.row, on: !n.vis }, false); if (r) reloadDayLog(); }, lang === 'ar' ? (n.vis ? `هتخفي الملاحظة «${String(n.txt).slice(0, 60)}» عن الأهل. متأكد؟` : `هتظهّر الملاحظة «${String(n.txt).slice(0, 60)}» للأهل. متأكد؟`) : (n.vis ? `Hide the note '${String(n.txt).slice(0, 60)}' from parents?` : `Show the note '${String(n.txt).slice(0, 60)}' to parents?`))}>{t('noteVisLbl', lang)}</button>
                    </div>)}
                </div>
            </div>;
        })}
        {dlEmpty.length > 0 && <button type="button" className="att-card" data-testid="dl-empty" onClick={() => setDlShowEmpty(v => !v)} style={{ textAlign: 'center', cursor: 'pointer', border: 'none', fontWeight: 700, color: 'var(--title)' }}>{lang === 'ar' ? `${num(dlEmpty.length, lang)} أسر من غير تسجيل اليوم` : `${dlEmpty.length} families with no records`} <span style={{ color: 'var(--orange)' }}>· {dlShowEmpty ? (lang === 'ar' ? 'إخفاء' : 'Hide') : (lang === 'ar' ? 'إظهار' : 'Show')}</span></button>}
        {session && session.role !== 'parent' && <FilesStaff key={dlFilesTick} lang={lang} call={filesCall} date={dayLogDate} kids={kids as any} classes={clsList as any} admin={role === 'admin'} onPickDate={setDayLogDate} />}
    </div>;

    // ---- Admin: manage kids ----
    const adminKidsFiltered = kids.filter(k => (kidsFilter === 'all' ? true : kidsFilter === 'none' ? !k.cls : k.cls === kidsFilter) && matchQ(k.name[lang], k.id, kidsQ)).slice().sort((a: any, b: any) => kidsSort === 'cls' ? String(a.cls || '').localeCompare(String(b.cls || '')) || a.name[lang].localeCompare(b.name[lang], lang) : kidsSort === 'age' ? String(b.birthday || '').localeCompare(String(a.birthday || '')) : a.name[lang].localeCompare(b.name[lang], lang));
    const normDigits = (x: string) => x.replace(/[\u0660-\u0669]/g, d => String(d.charCodeAt(0) - 0x0660)).replace(/\s/g, '');
    const bulkRef = React.useRef(false);
    const doBulkDelete = async () => {
        if (bulkRef.current || bulkRun) return;
        const targets = adminKidsFiltered.slice();
        if (targets.length === 0 || normDigits(bulkTxt) !== String(targets.length)) return;
        bulkRef.current = true;
        setBulkRun(true);
        setBulkProg({ done: 0, total: targets.length, failed: false });
        let done = 0;
        for (const k of targets) {
            if (session) {
                const r = await apiCall('deleteKid', { token: session.token, code: k.id }).catch(() => null);
                if (!r || !r.ok) { flashErr(r && r.error === 'no_permission' ? 'noPermGen' : 'connErr'); setBulkProg({ done, total: targets.length, failed: true }); bulkRef.current = false; setBulkRun(false); return; }
            }
            setKids(ks => ks.filter(x => x.id !== k.id));
            done++;
            setBulkProg({ done, total: targets.length, failed: false });
        }
        bulkRef.current = false; setBulkRun(false); setBulkOpen(false); setBulkTxt('');
        flashMsg(lang === 'ar' ? `اتحذف ${num(done, lang)} طفل` : `${done} kids deleted`);
    };
    const bulkScopeName = kidsFilter === 'all' ? (lang === 'ar' ? 'كل الأطفال' : 'All kids') : kidsFilter === 'none' ? UNASSIGNED.name[lang] : ((clsList.find(c => c.id === kidsFilter) || { name: { ar: '', en: '' } }).name[lang]);
    // Children and families live in one place, with a switch between the two.
    const kfSwitch = (active: 'kids' | 'families') => <div data-testid="kf-switch" style={{ display: 'flex', gap: 6, background: 'var(--chip)', border: '1px solid var(--line)', borderRadius: 14, padding: 4 }}>
        {([['kids', lang === 'ar' ? 'الأطفال' : 'Children'], ['families', lang === 'ar' ? 'الأسر' : 'Families']] as const).map(([k, l]) =>
            <button key={k} type="button" onClick={() => setAdminView(k as any)} style={{ flex: 1, padding: '9px 10px', borderRadius: 11, border: 0, cursor: 'pointer', fontFamily: 'inherit', fontSize: 14, fontWeight: 800, background: active === k ? 'var(--card)' : 'transparent', color: active === k ? 'var(--title)' : 'var(--sub)', boxShadow: active === k ? '0 1px 4px rgba(0,0,0,.22)' : 'none' }}>{l}</button>)}
    </div>;
    // Add-kid submit (2026-11-30 batch): guardian phone is optional (an empty
    // phone asks once before saving); an already-registered email opens the
    // same-guardian card instead of failing, and «لا» comes back with a free
    // generated suggestion. An empty email is generated server-side.
    const doAddKid = async (confirmLink: boolean) => {
        if (!session || kidBusy) return;
        setKidBusy(true);
        try {
            const em = kidForm.motherEmail.trim().toLowerCase();
            const r = await apiCall('addKid', { token: session.token, name: cleanName(kidForm.name), nameEn: cleanName(kidForm.nameEn), motherDob: kidForm.motherDob, cls: kidForm.cls, sex: kidForm.sex, birthday: kidForm.birthday, guardianNameAr: kidForm.motherName, guardianNameEn: cleanName(kidForm.motherNameEn), guardianEmail: em, guardianPhone: kidForm.motherPhone, kidPhone: kidForm.kidPhone, ...((confirmLink || kidGuardPick) ? { confirmLink: true } : {}) });
            if (r && r.ok) {
                setKidEmailAsk(null);
                setKidGuardPick(null); setKidPickOpen(false); setKidPickQ('');
                setKidDone(r.parentAccount || null);
                setKidForm({ sex: '', name: '', nameEn: '', cls: 'sky', birthday: '', guardianName: '', guardianPhone: '', motherName: '', motherNameEn: '', motherDob: '', motherEmail: '', motherPhone: '', kidPhone: '', momName: '', momNameEn: '' });
                refresh(true);
            } else if (r && r.error === 'email_exists') {
                setKidEmailAsk({ owner: r.owner || null, email: em, ctx: 'add' });
            } else flashErr(srvErrKey(r));
        } catch { flashErr('connErr'); }
        setKidBusy(false);
    };
    const submitKidForm = () => {
        if (!reqCheck([...reqNames('kid', kidForm.name, kidForm.nameEn, 'اسم الطفل بالعربي', 'اسم الطفل بالإنجليزي', "Child's Arabic name", "Child's English name"), ['kid.sex', 'النوع (ولد أو بنت)', 'Gender (boy or girl)', !!genderKey(kidForm.sex)], ['kid.cls', 'أسرة الطفل', "Child's family", !!kidForm.cls], ...reqNames('kid.m', kidForm.motherName, kidForm.motherNameEn, 'اسم ولي الأمر بالعربي', 'اسم ولي الأمر بالإنجليزي', "Guardian's Arabic name", "Guardian's English name")], lang)) return;
        { const nk = nameKey(kidForm.name, kidForm.nameEn); if (nk) { flashErr(nk); return; } }
        { const mk = nameKey(kidForm.motherName, kidForm.motherNameEn); if (mk) { flashErr(mk); return; } }
        if (!genderKey(kidForm.sex)) { flashErr('errKidSexReq'); return; }
        { const pr = assignProblem(kidForm.sex, famOf(kidForm.cls)); if (pr) { flashErr(probKey(pr) || 'errKidSexReq'); return; } }
        const em = kidForm.motherEmail.trim();
        if (em && !/^[a-zA-Z0-9][a-zA-Z0-9._+-]*@gmail\.com$/i.test(em)) { flashErr('errBadEmail'); return; }
        // Guardian phone is the family key (his 2026-12-01 model): a known phone with a
        // different email must be an explicit choice, never a silent merge or duplicate.
        if (!kidGuardPick) { const phN0 = (v: string) => { let d = String(v || '').replace(/\D/g, ''); if (d.length >= 12 && d.indexOf('20') === 0) d = d.slice(2); if (d.length === 11 && d.indexOf('0') === 0) d = d.slice(1); return d; };
            const phN = phN0(kidForm.motherPhone);
            if (phN.length >= 10) { const g0 = guardianAccts.find(g => { const d = phN0(g.phone); return d.length >= 10 && d === phN && g.email !== em.toLowerCase(); });
                if (g0) { setPhoneClash({ acct: g0, email: em.toLowerCase() }); return; } } }
        const baseMsg = lang === 'ar' ? `هتضيف الطفل «${kidForm.name.trim() || kidForm.nameEn.trim()}» في أسرة ${clsOf(kidForm.cls).name[lang]}. متأكد؟` : `Add the kid '${kidForm.nameEn.trim() || kidForm.name.trim()}' to the family ${clsOf(kidForm.cls).name[lang]}?`;
        const noPhone = !String(kidForm.motherPhone || '').replace(/\D/g, '');
        askConfirm('add', () => doAddKid(false), noPhone ? baseMsg + ' ' + t('phoneEmptyWarn', lang) : baseMsg);
    };
    // Guardian model (his 2026-12-01 redesign): siblings = kids on the same guardian
    // account. The account is keyed by the guardian phone; the email is only the login.
    // No link/unlink vocabulary anywhere: a kid joins an account from the add form or by
    // being moved from the kid page. Parents never see other children.
    const guardianAccts: GuardAcct[] = React.useMemo(() => {
        const m = new Map<string, GuardAcct>();
        kids.forEach(k => {
            const em = (k.guardianEmail || '').trim().toLowerCase();
            if (!em) return;
            const g = m.get(em) || { email: em, nameAr: k.guardian?.ar || k.motherName || '', nameEn: k.guardianNameEn || '', phone: k.phone || k.motherPhone || '', kids: [] };
            if (!g.phone && (k.phone || k.motherPhone)) g.phone = String(k.phone || k.motherPhone || '');
            g.kids.push({ id: k.id, name: k.name[lang] });
            m.set(em, g);
        });
        return [...m.values()];
    }, [kids, lang]);
    const moveKidGuardian = (kid: Kid, email: string, onDone?: () => void) => {
        if ((!session && API_URL) || moveBusy) return;
        askConfirm('save', async () => {
            setMoveBusy(true);
            if (!API_URL) {
                // Preview only: local move, no server.
                const g = guardianAccts.find(x => x.email === email);
                setKids(ks => ks.map(x => x.id === kid.id ? { ...x, guardianEmail: email, guardian: g ? { ar: g.nameAr, en: g.nameEn } : x.guardian, guardianNameEn: g ? g.nameEn : x.guardianNameEn, phone: g ? g.phone : x.phone, siblings: (g ? g.kids.filter(k2 => k2.id !== kid.id).map(k2 => ({ code: k2.id, name: k2.name })) : []) } : x).map(x => g && g.kids.some(k2 => k2.id === x.id) ? { ...x, siblings: [...(x.siblings || []).filter(s2 => s2.code !== kid.id), { code: kid.id, name: kid.name[lang] }] } : x));
                setMoveBusy(false);
                setSelectedKid(null);
                flashMsg(t('moveGuardianDone', lang));
                if (onDone) onDone();
                return;
            }
            const otherKid = kids.find(x => x.id !== kid.id && (x.guardianEmail || '').trim().toLowerCase() === email);
            if (!otherKid) { setMoveBusy(false); flashErr(t('connErr', lang)); return; }
            const r = await apiCall('linkSibling', { token: session!.token, code: otherKid.id, target: kid.id, confirmGuardian: true }).catch(() => null);
            setMoveBusy(false);
            if (r && r.ok) { flashMsg(t('moveGuardianDone', lang)); refresh(true); if (onDone) onDone(); }
            else flashErr(srvErrKey(r));
        }, t('moveGuardianAsk', lang));
    };
    const greqCall = async (action: string, p: Record<string, unknown>) => { if (!API_URL || !session) return null; const res = await apiCall(action, { token: session.token, ...p }).catch(() => null); greqSyncRef.current(); return res; };
    const resolveReq = (id: string, op: 'close' | 'again') => { setGuardReqs(rs => rs.map(y => y.id === id ? (op === 'close' ? { ...y, done: true } : { ...y, status: undefined, propKid: undefined }) : y)); if (API_URL && session) greqCall('greqResolve', { id, op }); };
    const detachReq = async (r: any) => {
        if (!API_URL || !session) { setGuardReqs(rs => rs.map(x => x.id === r.id ? { ...x, done: true } : x)); return; }
        const res = await apiCall('unlinkSibling', { token: session.token, code: r.kidCode }).catch(() => null);
        if (!(res && res.ok)) { flashErr(srvErrKey(res)); return; }
        await greqCall('greqResolve', { id: r.id, op: 'close' }); refresh(true);
    };
    const propInfo = (r: any) => {
        if (r.prop) { const c: any = clsOf(r.prop.cls); return { name: String(lang === 'ar' ? r.prop.name : (r.prop.nameEn || r.prop.name)), by: parseInt(String(r.prop.birthday || '').slice(0, 4), 10), stage: String(r.prop.stage || ''), year: Number(r.prop.year || 0), fam: String(r.prop.clsName || ''), color: c.color }; }
        const k = kids.find(x => x.id === r.propKid); if (!k) return null; const ci: any = clsOf(k.cls);
        return { name: k.name[lang], by: k.bdayIso ? parseInt(String(k.bdayIso).slice(0, 4), 10) : NaN, stage: String(ci.stage || ''), year: Number(ci.year || 0), fam: famNameOf(k.cls), color: ci.color };
    };
    const proposeKid = (rid: string, kid: Kid) => {
        askConfirm('save', async () => { setGuardReqs(rs => rs.map(y => y.id === rid ? { ...y, status: 'waiting', propKid: kid.id } : y)); flashMsg(t('reqWaitingFlash', lang)); if (API_URL && session) { const res = await greqCall('greqPropose', { id: rid, kid: kid.id }); if (!(res && res.ok)) flashErr(srvErrKey(res)); } }, t('reqProposeAsk', lang));
    };
    const answerProposal = async (rid: string, yes: boolean) => {
        const r = guardReqs.find(y => y.id === rid); if (!r) return;
        if (API_URL && session) {
            const res = await apiCall('greqAnswer', { token: session.token, id: rid, yes }).catch(() => null);
            if (!(res && res.ok)) { flashErr(srvErrKey(res)); greqSyncRef.current(); return; }
            greqSyncRef.current(); if (yes) refresh(true); flashMsg(t(yes ? 'confYesDone' : 'confNoDone', lang)); return;
        }
        if (!yes) { setGuardReqs(rs => rs.map(y => y.id === rid ? { ...y, status: 'declined' } : y)); flashMsg(t('confNoDone', lang)); return; }
        const kid = kids.find(x => x.id === r.propKid); if (!kid) return;
        const email = String(r.parent || '').toLowerCase();
        const g = guardianAccts.find(x => x.email === email);
        setKids(ks => ks.map(x => x.id === kid.id ? { ...x, guardianEmail: email, guardian: g ? { ar: g.nameAr, en: g.nameEn } : x.guardian, guardianNameEn: g ? g.nameEn : x.guardianNameEn, phone: g ? g.phone : x.phone } : x));
        setGuardReqs(rs => rs.map(y => y.id === rid ? { ...y, status: 'accepted' } : y)); flashMsg(t('confYesDone', lang));
    };
    const adminKidsScreen = <AdminScreen lang={lang} onBack={() => setAdminView('home')} titleKey="tileKidsFams" subKey="kidsSub">
        {kfSwitch('kids')}
        {session && <div className="att-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <button type="button" className="att-btn att-btn-orange" style={{ padding: '10px 14px', fontSize: 14 }} onClick={() => setKidAddOpen(o => !o)}>{I.plus}{t('addKidTitle', lang)}<span style={{ marginInlineStart: 8 }}>{kidAddOpen ? '▲' : '▼'}</span></button>
            {kidAddOpen && <>
            {reqHint(lang)}
            <div className="att-sibbox" data-testid="kid-guard-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ fontWeight: 800, fontSize: 14 }}>{t('guardWhoQ', lang)}</div>
                {kidGuardPick ? <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <span className="att-chip on" data-testid="kid-guard-picked" style={{ whiteSpace: 'normal' }}>{lang === 'ar' ? 'ولي الأمر: ' : 'Guardian: '}{kidGuardPick.nameAr || kidGuardPick.nameEn}{kidGuardPick.phone ? ' · ' + kidGuardPick.phone : ''}</span>
                    <button type="button" className="att-mini att-mini-ghost" data-testid="kid-guard-clear" onClick={() => setKidGuardPick(null)}>{t('guardPickedClear', lang)}</button>
                </div> : <>
                    <div className="att-sub" style={{ margin: 0 }}>{t('guardWhoHint', lang)}</div>
                    <button type="button" className="att-mini att-mini-or" data-testid="kid-guard-open" onClick={() => setKidPickOpen(o => !o)}>{t('guardPickBtn', lang)}</button>
                    {kidPickOpen && <div className="att-field" style={{ margin: 0 }}><input data-testid="kid-guard-search" placeholder={t('guardSearchPh', lang)} value={kidPickQ} onChange={e => setKidPickQ(e.target.value)} /></div>}
                    {kidPickOpen && kidPickQ.trim() && (() => { const q2 = kidPickQ.trim().toLowerCase(); const rs = guardianAccts.filter(g => g.nameAr.indexOf(kidPickQ.trim()) !== -1 || g.nameEn.toLowerCase().indexOf(q2) !== -1 || g.email.indexOf(q2) !== -1 || g.phone.indexOf(kidPickQ.trim()) !== -1).slice(0, 6); return <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                        {rs.length === 0 && <div className="att-sub" style={{ margin: 0 }}>{t('sibNoMatch', lang)}</div>}
                        {rs.map(g => <div key={g.email} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <div style={{ flex: 1, minWidth: 0, fontSize: 13.5 }}>{g.nameAr || g.nameEn}<div style={{ color: 'var(--muted)', fontSize: 12 }}>{g.kids.map(x => x.name).join(lang === 'ar' ? '، ' : ', ')}{g.phone ? ' · ' + g.phone : ''}</div></div>
                            <button type="button" className="att-mini att-mini-or" data-testid={'kid-guard-pick-' + g.email} onClick={() => { setKidGuardPick(g); setKidPickOpen(false); setKidPickQ(''); setKidForm({ ...kidForm, motherName: g.nameAr, motherNameEn: g.nameEn, motherPhone: g.phone, motherEmail: g.email }); }}>{t('guardUse', lang)}</button>
                        </div>)}
                    </div>; })()}
                </>}
            </div>
            <div {...rbF('kid.ar')}><label>{t('nameArLbl', lang)}{REQ}</label><input data-testid="kid-name-ar" dir="rtl" value={kidForm.name} onChange={e => setKidForm({ ...kidForm, name: e.target.value })} /></div>
            <div {...rbF('kid.en')}><label>{t('nameEnLbl', lang)}{REQ}</label><input data-testid="kid-name-en" dir="ltr" style={{ textAlign: 'left' }} value={kidForm.nameEn} onChange={e => setKidForm({ ...kidForm, nameEn: e.target.value })} /></div>
            <div {...rbF('kid.sex')} style={{ margin: 0 }}><label>{t('sexPerson', lang)}{REQ}</label><div className="att-chips">{(['ولد', 'بنت'] as const).map(x => <button key={x} type="button" className={genderKey(kidForm.sex) === genderKey(x) ? 'att-chip on' : 'att-chip'} onClick={() => setKidForm({ ...kidForm, sex: x, cls: (() => { const cur = famOf(kidForm.cls); return cur && assignProblem(x, cur) === '' ? kidForm.cls : ''; })() })}>{t(x === 'ولد' ? 'sexKidBoy' : 'sexKidGirl', lang)}</button>)}</div></div>
            <div {...rbC('kid.cls', 'att-chips')} style={{ flexWrap: 'wrap', overflowX: 'visible' }}>{clsList.map(c => { const bad = assignProblem(kidForm.sex, c as any); return <button key={c.id} type="button" className={kidForm.cls === c.id ? 'att-chip on' : 'att-chip'} style={bad ? { opacity: .4 } : {}} onClick={() => { if (bad === 'class_incomplete' || bad === 'gender_mismatch') { flashErr(probKey(bad)); return; } setKidForm({ ...kidForm, cls: c.id }); }}><span className="att-dot" style={{ background: c.color }} />{c.name[lang]}</button>; })}</div>
            {!kidForm.cls && <div className="att-mini" style={{ color: '#C0392B' }}>{lang === 'ar' ? 'اختار أسرة للطفل (إلزامي)' : 'Pick a family (required)'}</div>}
            <div className="att-field"><label>{t('bdayPh', lang)}</label><DateInput value={kidForm.birthday} max={cairoTodayIso()} onChange={e => setKidForm({ ...kidForm, birthday: e.target.value })} /></div>
            <div {...rbF('kid.m.ar')}><label>{t('guardianNmArReq', lang)}{REQ}</label><input value={kidForm.motherName} onChange={e => setKidForm({ ...kidForm, motherName: e.target.value })} /></div>
            <div {...rbF('kid.m.en')}><label>{t('guardianNmEnReq', lang)}{REQ}</label><input dir="ltr" style={{ textAlign: 'left' }} value={kidForm.motherNameEn} onChange={e => setKidForm({ ...kidForm, motherNameEn: e.target.value })} /></div>
            <div className="att-field"><label>{t('guardianEmailLbl', lang)}</label><input dir="ltr" style={{ textAlign: 'left' }} placeholder="marina.maged@gmail.com" value={kidForm.motherEmail} onChange={e => setKidForm({ ...kidForm, motherEmail: e.target.value })} />
            <div className="att-sub" data-testid="kid-login-hint" style={{ margin: '4px 0 0' }}>{lang === 'ar' ? (kidForm.motherEmail.trim() ? <>دخول ولي الأمر بالإيميل: <span dir="ltr">{kidForm.motherEmail.trim().toLowerCase()}</span></> : (loginPreview(kidForm.motherNameEn) ? <>لو سيبت الإيميل فاضي هيتعمل لوحده: <span dir="ltr">{loginPreview(kidForm.motherNameEn).replace(/\s+/g, '.') + '@gmail.com'}</span>، ولو محجوز هتتضاف أرقام قبل @</> : 'لو سيبت الإيميل فاضي هيتعمل لوحده من اسم ولي الأمر بالإنجليزي')) : (kidForm.motherEmail.trim() ? 'Guardian login: ' + kidForm.motherEmail.trim().toLowerCase() : 'Left empty, an email is generated from the guardian English name; digits are added if taken.')}{lang === 'ar' ? ' كلمة السر ١٢٣٤٥٦ وبيغيرها بنفسه أول مرة يدخل.' : ' Password 123456, changed at first sign-in.'}</div></div>
            {kidEmailAsk && kidEmailAsk.ctx === 'add' && <div className="att-note" data-testid="email-ask" style={{ display: 'flex', flexDirection: 'column', gap: 8, border: '1.5px solid #E0A23B' }}>
                <div style={{ fontWeight: 800 }}>{t('emailAskT', lang)}: <span dir="ltr">{kidEmailAsk.email}</span></div>
                {kidEmailAsk.owner && <>
                    <div style={{ fontSize: 14 }}><b>{kidEmailAsk.owner.name}</b>{kidEmailAsk.owner.phone ? <span dir="ltr"> · {kidEmailAsk.owner.phone}</span> : null}</div>
                    <div style={{ fontSize: 13, color: 'var(--muted)' }}>{t('emailAskKids', lang)}: {(kidEmailAsk.owner.kids || []).map((x: any) => x.name).join('، ') || '-'}</div>
                </>}
                <div style={{ fontSize: 14 }}>{t('emailAskQ', lang)}</div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <button type="button" data-testid="email-ask-yes" className="att-btn att-btn-orange" style={{ width: 'auto', padding: '9px 14px', fontSize: 13.5 }} disabled={kidBusy} onClick={() => doAddKid(true)}>{t('emailAskYes', lang)}</button>
                    <button type="button" data-testid="email-ask-no" className="att-mini att-mini-ghost" onClick={async () => {
                        let sug = '';
                        try { const r2 = await apiCall('guardianEmailCheck', { token: session.token, email: '', nameEn: cleanName(kidForm.motherNameEn) }); if (r2 && r2.ok && r2.suggest) sug = r2.suggest; } catch {}
                        setKidEmailAsk(null);
                        if (sug) setKidForm({ ...kidForm, motherEmail: sug });
                        flashMsg(t('emailSuggest', lang) + (sug ? `: ${sug}` : ''));
                    }}>{t('emailAskNo', lang)}</button>
                </div>
            </div>}
            <div {...rbF('kid.phone')}><label>{t('guardianPhoneOpt', lang)}</label><PhoneField lang={lang} value={kidForm.motherPhone} onChange={v => setKidForm({ ...kidForm, motherPhone: v })} /></div>
            <div className="att-field"><label>{lang === 'ar' ? 'تاريخ ميلاد ولي الأمر (اختياري)' : 'Guardian birth date (optional)'}</label><DateInput value={kidForm.motherDob} max={cairoTodayIso()} onChange={e => setKidForm({ ...kidForm, motherDob: e.target.value })} />{kidForm.motherDob ? <div className="att-sub" data-testid="guardian-age-new">{t('ageLbl', lang)}: {ageLabel(kidForm.motherDob, cairoTodayIso(), lang, n => num(n, lang))}</div> : null}</div>
            <div className="att-field"><label>{t('kidPh', lang)}</label><PhoneField lang={lang} value={kidForm.kidPhone} onChange={v => setKidForm({ ...kidForm, kidPhone: v })} /></div>
            <button type="button" data-testid="kid-add-btn" className="att-btn att-btn-orange" disabled={kidBusy} style={kidBusy ? { opacity: 0.6 } : {}} onClick={submitKidForm}>{I.plus}{kidBusy ? t('saving', lang) : t('addKidTitle', lang)}</button>
            {kidDone && <div className="att-note" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ fontWeight: 800, color: 'var(--green)' }}>{kidDone.linked ? t('emailLinkedNote', lang) : t('parentAutoNote', lang)}</div>
                <div dir="ltr" style={{ textAlign: 'left', fontSize: 14 }}>{lang === 'ar' ? 'الإيميل' : 'email'}: <b>{kidDone.username}</b></div>
                {!kidDone.linked && <div dir="ltr" style={{ textAlign: 'left', fontSize: 14 }}>pass: <b>{kidDone.password}</b></div>}
                {!kidDone.linked && <div style={{ fontSize: 12, opacity: .8 }}>{t('createdNote', lang)}</div>}
            </div>}
            </>}
        </div>}
        <FamChips lang={lang} value={kidsFilter} onChange={setKidsFilter} allLabel={`${t('allKids', lang)} (${num(kids.length, lang)})`} opts={[...clsList.map(c => ({ id: c.id, name: c.name[lang], color: c.color, count: kids.filter(k => k.cls === c.id).length })), ...(hasUnassigned ? [{ id: 'none', name: UNASSIGNED.name[lang], color: UNASSIGNED.color, count: kids.filter(k => !k.cls).length }] : [])]} />
        <div className="att-sortrow"><span className="att-sub" style={{ margin: 0 }}>{lang === 'ar' ? 'ترتيب' : 'Sort'}</span>
            {([['name', lang === 'ar' ? 'الاسم' : 'Name'], ['age', lang === 'ar' ? 'الأصغر سنًا' : 'Youngest'], ['cls', lang === 'ar' ? 'الأسرة' : 'Family']] as const).filter(([v]) => v !== 'cls' || kidsFilter === 'all').map(([v, l]) => <button key={v} type="button" className={kidsSort === v ? 'att-chip on' : 'att-chip'} onClick={() => setKidsSort(v)}>{l}</button>)}
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'stretch', position: 'relative' }}>
            <div className="att-search" style={{ flex: 1 }}>{I.search}<input value={kidsQ} onChange={e => setKidsQ(e.target.value)} placeholder={t('searchPh', lang)} /></div>
            {role === 'admin' && <button type="button" className="att-iconbtn" data-testid="kids-more" style={{ width: 46, height: 'auto', fontSize: 22, fontWeight: 800 }} aria-label={lang === 'ar' ? 'المزيد' : 'More'} onClick={() => setKidsMenu(v => !v)}>⋯</button>}
            {kidsMenu && <div className="att-popmenu" onClick={e => e.stopPropagation()}>
                <button type="button" className="att-popitem red" disabled={selKind === 'kid' || adminKidsFiltered.length === 0} onClick={() => { setKidsMenu(false); setBulkTxt(''); setBulkProg({ done: 0, total: 0, failed: false }); setBulkOpen(true); }}>{I.trash}{lang === 'ar' ? `حذف كل الأطفال المعروضين (${num(adminKidsFiltered.length, lang)})` : `Delete all listed kids (${adminKidsFiltered.length})`}</button>
                <div className="att-sub" style={{ margin: '4px 6px 2px', fontSize: 12 }}>{lang === 'ar' ? 'هيطلب منك تكتب العدد للتأكيد.' : 'You will be asked to type the count to confirm.'}</div>
            </div>}
        </div>
        {role === 'admin' && !!session && selBar('kid', adminKidsFiltered.map(k => k.id))}
        {bulkOpen && <Sheet onClose={() => { if (!bulkRun) setBulkOpen(false); }}>
            <div className="att-title" style={{ fontSize: 16 }}>{lang === 'ar' ? 'حذف جماعي للأطفال' : 'Bulk delete kids'}</div>
            <div className="att-card" style={{ margin: 0, display: 'flex', flexDirection: 'column', gap: 4, border: '2px solid var(--red)' }}>
                <div className="att-sub">{lang === 'ar' ? 'النطاق اللي هيتحذف' : 'Scope to be deleted'}</div>
                <div style={{ fontWeight: 800, fontSize: 16, color: 'var(--title)' }}>{bulkScopeName}{kidsQ.trim() ? (lang === 'ar' ? ` · بحث: «${kidsQ.trim()}»` : ` · search: '${kidsQ.trim()}'`) : ''}</div>
                <div style={{ fontWeight: 800, fontSize: 22, color: 'var(--red)' }}>{lang === 'ar' ? `${num(adminKidsFiltered.length, lang)} طفل` : `${adminKidsFiltered.length} kids`}</div>
                <div className="att-sub">{adminKidsFiltered.slice(0, 5).map(k => k.name[lang]).join('، ')}{adminKidsFiltered.length > 5 ? (lang === 'ar' ? ` و${num(adminKidsFiltered.length - 5, lang)} آخرين` : ` and ${adminKidsFiltered.length - 5} more`) : ''}</div>
            </div>
            <div className="att-banner" style={{ background: 'color-mix(in srgb, var(--red) 16%, var(--bg))', borderColor: 'var(--red)', color: 'var(--title)' }}>{I.warn}<div style={{ flex: 1 }}>{lang === 'ar'
                ? <>الحذف نهائي ومفيش رجوع. لكل طفل بيتمسح: سجل حضوره، ومتابعة الألحان، ونقاطه في المسابقات، وبيتشال من المسابقات المشترك فيها. سجل الكوينز بيفضل محفوظ كسجل مراجعة. حسابات أولياء الأمور المربوطة بيه بتتوقف (مش بتتمسح). الحذف بيتم طفل ورا طفل وممكن ياخد وقت.</>
                : <>Deletion is final. For each kid: attendance rows, hymn progress and competition points are removed, and the kid is taken out of competitions. The coins ledger stays as an audit trail. Linked guardian accounts are suspended (not deleted). Kids are deleted one by one and it can take a while.</>}</div></div>
            <div className="att-field" style={{ margin: 0 }}><label>{lang === 'ar' ? `اكتب العدد ${num(adminKidsFiltered.length, lang)} للتأكيد` : `Type ${adminKidsFiltered.length} to confirm`}</label><input inputMode="numeric" dir="ltr" style={{ textAlign: 'left' }} disabled={bulkRun} value={bulkTxt} onChange={e => setBulkTxt(e.target.value)} /></div>
            {bulkRun && <div className="att-sub" style={{ textAlign: 'center' }}>{lang === 'ar' ? `جاري الحذف ${num(bulkProg.done, lang)} من ${num(bulkProg.total, lang)}...` : `Deleting ${bulkProg.done} of ${bulkProg.total}...`}</div>}
            {bulkProg.failed && <div className="att-sub" style={{ textAlign: 'center', color: 'var(--red)' }}>{lang === 'ar' ? `وقف بعد ${num(bulkProg.done, lang)} طفل بسبب خطأ. الباقي ما اتحذفش.` : `Stopped after ${bulkProg.done} kids because of an error. The rest were not deleted.`}</div>}
            <div style={{ display: 'flex', gap: 8 }}>
                <button type="button" className="att-btn" style={{ background: 'var(--red)', color: '#fff', opacity: normDigits(bulkTxt) === String(adminKidsFiltered.length) ? 1 : .45 }} disabled={bulkRun || normDigits(bulkTxt) !== String(adminKidsFiltered.length)} onClick={doBulkDelete}>{bulkRun ? <span className="att-spinner" /> : I.trash}{bulkRun ? t('sending', lang) : (lang === 'ar' ? 'احذف الكل' : 'Delete all')}</button>
                <button type="button" className="att-btn att-btn-navy" disabled={bulkRun} onClick={() => setBulkOpen(false)}>{t('cancel', lang)}</button>
            </div>
        </Sheet>}
        {adminKidsFiltered.map(k => <div className="att-card" key={k.id} style={{ padding: 0, overflow: 'hidden' }}>
            <button type="button" onClick={() => { if (selKind === 'kid') { selToggle(k.id); return; } setSelectedKid(k); }}
                style={{ all: 'unset', display: 'flex', alignItems: 'center', gap: 10, padding: '11px 12px', cursor: 'pointer' }}>
                {selChk('kid', k.id)}<div className="att-avatar" style={{ width: 38, height: 38, fontSize: 14, background: clsOf(k.cls).color }}>{k.name[lang][0]}</div>
                <div style={{ flex: 1, minWidth: 0, textAlign: 'start' }}>
                    <div style={{ fontWeight: 700, fontSize: 14 }}>{k.name[lang]}<IdTag id={k.id} /></div>
                    <div style={{ fontSize: 11, color: 'var(--muted)' }}>{clsOf(k.cls).name[lang]} · {genderKey(k.sex) ? t(genderKey(k.sex) === 'm' ? 'sexKidBoy' : 'sexKidGirl', lang) : (lang === 'ar' ? 'النوع غير محدد' : 'Gender not set')} · {t('ageLbl', lang)}: {ageLabel(k.bdayIso, cairoTodayIso(), lang, n => num(n, lang))}</div>
                </div>
                {selKind !== 'kid' && <span className="att-mini att-mini-ghost" onClick={e => { e.stopPropagation(); setEditKidId(editKidId === k.id ? null : k.id); setKidDraft({ sex: k.sex || '', name: k.name.ar, nameEn: k.nameEnMissing ? '' : k.name.en, motherDob: k.motherDob || '', cls: k.cls, birthday: k.bdayIso || '', guardianName: k.guardian?.[lang] || '', guardianNameEn: k.guardianNameEn || '', guardianEmail: k.guardianEmail || '', guardianPhone: k.phone || '', motherName: k.motherName || '', motherPhone: k.motherPhone || '', kidPhone: k.kidPhone || '' }); }}>{I.pencil}</span>}
            </button>
            {editKidId === k.id && kidDraft && <div style={{ padding: '0 12px 12px', display: 'flex', flexDirection: 'column', gap: 10, borderTop: '1px solid var(--line)' }}>
                <div {...rbF('ke.ar')} style={{ paddingTop: 10 }}><label>{t('nameArLbl', lang)}{REQ}</label><input data-testid="kid-edit-name-ar" dir="rtl" value={kidDraft.name} onChange={e => setKidDraft({ ...kidDraft, name: e.target.value })} /></div>
                <div {...rbF('ke.en')}><label>{t('nameEnLbl', lang)}{REQ}</label><input data-testid="kid-edit-name-en" dir="ltr" style={{ textAlign: 'left' }} value={kidDraft.nameEn} onChange={e => setKidDraft({ ...kidDraft, nameEn: e.target.value })} /></div>
                <div className="att-chips" style={{ flexWrap: 'wrap', overflowX: 'visible' }}>{clsList.map(c => { const bad = c.id === k.cls ? '' : assignProblem(kidDraft.sex, c as any); return <button key={c.id} type="button" className={kidDraft.cls === c.id ? 'att-chip on' : 'att-chip'} style={bad ? { opacity: .4 } : {}} onClick={() => { if (bad === 'class_incomplete' || bad === 'gender_mismatch') { flashErr(probKey(bad)); return; } if (bad === 'person_sex_required') { flashErr('errKidSexReq'); return; } setKidDraft({ ...kidDraft, cls: c.id }); }}><span className="att-dot" style={{ background: c.color }} />{c.name[lang]}</button>; })}{!kidDraft.cls && <button type="button" className="att-chip on"><span className="att-dot" style={{ background: UNASSIGNED.color }} />{UNASSIGNED.name[lang]}</button>}</div>
                <div className="att-field" style={{ margin: 0 }}><label>{t('sexPerson', lang)}</label><div className="att-chips">{(['ولد', 'بنت'] as const).map(x => <button key={x} type="button" className={genderKey(kidDraft.sex) === genderKey(x) ? 'att-chip on' : 'att-chip'} onClick={() => setKidDraft({ ...kidDraft, sex: x })}>{t(x === 'ولد' ? 'sexKidBoy' : 'sexKidGirl', lang)}</button>)}</div></div>
                {!kidDraft.cls && <div className="att-mini">{lang === 'ar' ? 'اختار أسرة عشان تنقله ليها' : 'Pick a family to move him into'}</div>}
                <div className="att-field"><label>{t('bdayPh', lang)}</label><DateInput value={kidDraft.birthday} max={cairoTodayIso()} onChange={e => setKidDraft({ ...kidDraft, birthday: e.target.value })} /></div>
                <div className="att-field"><label>{t('guardianNmArReq', lang)}</label><input value={kidDraft.guardianName} onChange={e => setKidDraft({ ...kidDraft, guardianName: e.target.value })} /></div>
                <div className="att-field"><label>{t('guardianEnLbl', lang)}</label><input dir="ltr" style={{ textAlign: 'left' }} value={kidDraft.guardianNameEn || ''} onChange={e => setKidDraft({ ...kidDraft, guardianNameEn: e.target.value })} /></div>
                <div className="att-field"><label>{t('guardianEmailLbl', lang)}</label><input data-testid="kid-edit-email" dir="ltr" style={{ textAlign: 'left' }} value={kidDraft.guardianEmail || ''} onChange={e => setKidDraft({ ...kidDraft, guardianEmail: e.target.value })} />
                {kidEmailAsk && kidEmailAsk.ctx === 'edit' && kidEmailAsk.kidId === k.id && <div className="att-note" data-testid="email-ask-edit" style={{ display: 'flex', flexDirection: 'column', gap: 8, border: '1.5px solid #E0A23B', marginTop: 6 }}>
                    <div style={{ fontWeight: 800 }}>{t('emailAskT', lang)}: <span dir="ltr">{kidEmailAsk.email}</span></div>
                    {kidEmailAsk.owner && <>
                        <div style={{ fontSize: 14 }}><b>{kidEmailAsk.owner.name}</b>{kidEmailAsk.owner.phone ? <span dir="ltr"> · {kidEmailAsk.owner.phone}</span> : null}</div>
                        <div style={{ fontSize: 13, color: 'var(--muted)' }}>{t('emailAskKids', lang)}: {(kidEmailAsk.owner.kids || []).map((x: any) => x.name).join('، ') || '-'}</div>
                    </>}
                    <div style={{ fontSize: 14 }}>{t('emailAskQ', lang)}</div>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                        <button type="button" data-testid="email-ask-edit-yes" className="att-btn att-btn-orange" style={{ width: 'auto', padding: '9px 14px', fontSize: 13.5 }} onClick={() => doSaveKid(k)}>{t('emailAskYes', lang)}</button>
                        <button type="button" data-testid="email-ask-edit-no" className="att-mini att-mini-ghost" onClick={async () => {
                            if (!session) return;
                            let sug = '';
                            try { const r2 = await apiCall('guardianEmailCheck', { token: session.token, email: '', nameEn: cleanName(kidDraft.guardianNameEn || '') }); if (r2 && r2.ok && r2.suggest) sug = r2.suggest; } catch {}
                            setKidEmailAsk(null);
                            if (sug) setKidDraft({ ...kidDraft, guardianEmail: sug });
                            flashMsg(t('emailSuggest', lang) + (sug ? `: ${sug}` : ''));
                        }}>{t('emailAskNo', lang)}</button>
                    </div>
                </div>}</div>
                {session && role !== 'parent' && (k.siblings || []).length > 0 && <div className="att-sibbox" data-testid="sib-edit-box" style={{ display: 'flex', flexDirection: 'column', gap: 8, color: 'var(--title)' }}>
                    <div style={{ fontWeight: 800, fontSize: 13.5 }}>{t('kidSiblings', lang)}</div>
                    {(k.siblings || []).map(s2 => <div key={s2.code} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ flex: 1, minWidth: 0, fontSize: 13.5 }}>{s2.name}</span>
                        <button type="button" data-testid={'sib-edit-open-' + s2.code} className="att-mini att-mini-ghost" onClick={() => { const k2 = kids.find(x => x.id === s2.code); if (!k2) return; setEditKidId(k2.id); setKidDraft({ sex: k2.sex || '', name: k2.name.ar, nameEn: k2.nameEnMissing ? '' : k2.name.en, motherDob: k2.motherDob || '', cls: k2.cls, birthday: k2.bdayIso || '', guardianName: k2.guardian?.[lang] || '', guardianNameEn: k2.guardianNameEn || '', guardianEmail: k2.guardianEmail || '', guardianPhone: k2.phone || '', motherName: k2.motherName || '', motherPhone: k2.motherPhone || '', kidPhone: k2.kidPhone || '' }); }}>{I.pencil}</button>
                    </div>)}
                    <div className="att-sub" style={{ margin: 0 }}>{lang === 'ar' ? 'نقل الطفل لولي أمر تاني بيتم من صفحة الطفل.' : 'Moving the kid to another guardian happens from the kid page.'}</div>
                </div>}
                <div className="att-field"><label>{t('guardianPhoneOpt', lang)}</label><PhoneField lang={lang} value={kidDraft.guardianPhone} onChange={v => setKidDraft({ ...kidDraft, guardianPhone: v })} /></div>
                <div className="att-field"><label>{lang === 'ar' ? 'تاريخ ميلاد ولي الأمر (اختياري)' : 'Guardian birth date (optional)'}</label><DateInput value={kidDraft.motherDob || ''} max={cairoTodayIso()} onChange={e => setKidDraft({ ...kidDraft, motherDob: e.target.value })} />{kidDraft.motherDob ? <div className="att-sub" data-testid="mother-age-edit">{t('ageLbl', lang)}: {ageLabel(kidDraft.motherDob, cairoTodayIso(), lang, n => num(n, lang))}</div> : null}</div>
                <div className="att-field"><label>{t('kidPh', lang)}</label><PhoneField lang={lang} value={kidDraft.kidPhone} onChange={v => setKidDraft({ ...kidDraft, kidPhone: v })} /></div>
                <AddrEditor kid={k} lang={lang} addr={addrs.find(a => a.kid === k.id) || null} canEdit={true} onAddr={addrSave} />
                <div style={{ display: 'flex', gap: 8 }}>
                    <button type="button" className="att-mini" onClick={() => { if (kidDraft && !reqCheck(reqNames('ke', kidDraft.name, kidDraft.nameEn, 'اسم الطفل بالعربي', 'اسم الطفل بالإنجليزي', "Child's Arabic name", "Child's English name"), lang)) return; setSaveAskId(k.id); }}>{t('saveChanges', lang)}</button>
                    <button type="button" className="att-mini att-mini-ghost" onClick={() => { setEditKidId(null); setKidDraft(null); flashMsg(t('noChangesSaved', lang)); }}>{t('cancel', lang)}</button>
                    <button type="button" className="att-mini att-mini-red" onClick={() => setConfirmDel({ kind: 'kid', id: k.id, name: k.name[lang] })}>{I.trash}{t('delKid', lang)}</button>
                </div>
                <div className="att-coinrow">
                    <span className="att-coin-disc" style={{ width: 34, height: 34, borderRadius: '50%', background: 'linear-gradient(135deg,#F6A93B,#E07F10)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', flexShrink: 0 }}>{I.coin}</span>
                    <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
                        <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--muted)' }}>{t('coinsBalanceLbl', lang)}</span>
                        <span style={{ fontSize: 18, fontWeight: 800, color: 'var(--title)', lineHeight: 1.1 }}>{num(k.coins || 0, lang)} <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--muted)' }}>{t('coinsLbl', lang)}</span></span>
                    </div>
                    <button type="button" className="att-btn att-btn-orange" style={{ padding: '10px 14px', fontSize: 13.5, width: 'auto', flex: '0 0 auto', whiteSpace: 'nowrap' }} onClick={() => setSelectedKid(k)}>{t('coinsManageB', lang)}</button>
                </div>
            </div>}
        </div>)}
        {adminKidsFiltered.length === 0 && <Empty ic={I.search || I.warn} text={t('noSearchResults', lang)} />}
    </AdminScreen>;

    // ---- Parent view (read-only, own child only) ----
    const pv: any = role === 'parent' ? (session ? (parentKid ? {
        code: parentKid.code, name: (lang === 'en' && parentKid.nameEn) ? parentKid.nameEn : parentKid.name, cls: parentKid.cls,
        birthday: parentKid.birthday ? fmtDay(String(parentKid.birthday), lang) : '',
        points: parentKid.points || 0, rank: parentKid.rank || 0,
        hist: parentKid.hist || [], hymnsDone: parentKid.hymnsDone || [], coins: parentKid.coins || 0,
        teachers: (parentKid.teachers || []).map((x: any) => ({ ...x, name: pn(x.name, lang) })), contests: (parentKid.contests || []).map((c: any) => ({ ...c, top3: (c.top3 || []).map((w: any) => ({ ...w, name: (lang === 'en' && w.nameEn) ? w.nameEn : w.name })) })), leaders: (parentKid.leaders || []).map((x: any) => ({ ...x, name: pn(x.name, lang) })), evals: (parentKid.evals || []).map((x: any) => ({ ...x, by: pn(x.by, lang) })),
    } : null) : (kids[0] ? {
        code: kids[0].id, name: kids[0].name[lang], cls: kids[0].cls,
        birthday: kids[0].birthday[lang], points: points[kids[0].id] || 0, rank: 3,
        hist: kids[0].hist, hymnsDone: hymnProg[kids[0].id] || [], coins: kids[0].coins || 0,
        teachers: [{ name: 'أ. تجريبي', kind: 'school' }, { name: 'أ. ألحان', kind: 'hymn' }], leaders: [{ name: 'أمين تجريبي', sex: 'ولاد' }],
        contests: [{ id: 'main', name: 'مسابقة الخدمة', pts: points[kids[0].id] || 0, top3: [{ name: kids[0].name[lang], pts: points[kids[0].id] || 0 }, { name: 'طفل و', pts: 18 }, { name: 'طفل ز', pts: 12 }] }],
        evals: [{ d: allDates[allDates.length - 1], kind: 'school', level: 'ممتاز', note: 'شارك وردّ في الدرس', by: 'أ. تجريبي' }, { d: allDates[Math.max(0, allDates.length - 3)], kind: 'hymns', level: 'كويس', note: '', by: 'أ. ألحان' }],
    } : null)) : null;
    const tlDates = role === 'parent' && parentDates.length ? parentDates : allDates;
    const parDayHasContent = !!(parDayData && !(parDayData.status === 'none' && !(parDayData.hymns || []).length && !(parDayData.lessons || []).length && !(parDayData.coins || []).length && !(parDayData.comments || []).length && !(parDayData.dayNotes || []).length && !(parDayData.evals || []).length && !(parDayData.statuses && Object.keys(parDayData.statuses).some(k2 => k2 !== 'school'))));
    const histOff = tlDates.length - (pv ? (pv.hist as Mark[]).length : 0);
    const occList = session && parentOcc.length ? parentOcc : tlDates.filter((_, i) => i - histOff >= 0 && (pv.hist as Mark[])[i - histOff] != null);
    // Status source: the kid-scoped present/absent date lists (correct for any
    // date, even outside the last-18 hist window); every date in occList has a
    // real record for THIS child, so 'a' here is a recorded absence, never an
    // unrecorded meeting.
    const pvStOf = (d: string): Mark | null => { if (session) { if (parentOcc.includes(d)) return parentPresentOcc.includes(d) ? 'p' : 'a'; const hi = tlDates.indexOf(d) - histOff; return hi >= 0 && pv ? (pv.hist as Mark[])[hi] : null; } const hi = tlDates.indexOf(d) - histOff; return hi >= 0 && pv ? (pv.hist as Mark[])[hi] : null; };
    const parRangeBad = parRangeOn && !!parFrom && !!parTo && parFrom > parTo;
    const parShown = (parRangeBad ? [] : parRangeOn ? occList.filter(d => (!parFrom || d >= parFrom) && (!parTo || d <= parTo)) : occList.slice(-5)).slice().reverse();
    const parShownP = parShown.filter(d => pvStOf(d) === 'p').length;
    const parCustomPresent = Object.keys(parOccByType).filter(k2 => k2 !== 'school' && k2 !== 'hymn').reduce((acc: string[], k2) => acc.concat((parOccByType[k2] && parOccByType[k2].present) || []), [] as string[]);
    const parCalDates = [...new Set([...parentPresentOcc, ...parentHymnOcc, ...parCustomPresent, ...parCmtDates, ...(session && parentEvents.length ? parentEvents.filter(e => e.t === 'hymnatt' && e.txt.indexOf('حضر') === 0).map(e => e.d) : []), ...(occList as string[]), ...parentOcc])].filter(Boolean).sort();
    const openParDay = async (d: string) => {
        setParDay(d);
        setParEvDate(d);
        const req = ++parDayReq.current;
        if (session) {
            // Ignore stale responses: a slower earlier date must never
            // overwrite the detail of the date picked after it.
            try { const r = await apiCall('kidDay', { token: session.token, date: d, ...(pv && pv.code ? { kid: String(pv.code) } : {}) }); if (req !== parDayReq.current) return; if (r.ok) { setParDayData(r); return; } } catch (e) {}
            if (req === parDayReq.current) setParDayData(null);
            return;
        }
        // Demo day detail (fake data for preview only).
        const hi = tlDates.indexOf(d) - histOff;
        const st = hi >= 0 ? (pv.hist as Mark[])[hi] : null;
        setParDayData({
            date: d, status: st === 'p' ? 'p' : st === 'a' ? 'a' : 'none', by: 'أ. تجريبي',
            lessons: st ? [{ kind: 'مدارس', lesson: 'درس الصلاة' }] : [],
            hymns: st ? [{ group: clsOf(pv.cls).name[lang], lesson: 'أبينا إبراهيم', status: 'حاضر', resp: 'أ. تجريبي' }] : [],
            coins: st ? [{ pts: 5, reason: 'إجابة في الدرس' }] : [],
            evals: st ? [{ kind: 'school', level: 'ممتاز', note: 'شارك وردّ في الدرس', by: 'أ. تجريبي' }] : [],
        });
    };
    const parEvAuto = React.useRef(false);
    useEffect(() => { if (role === 'parent' && pv && !parEvAuto.current) { parEvAuto.current = true; openParDay(todayStr); } }, [role, pv, todayStr]);
    const openParHymnDay = async (d: string) => {
        setParHymnDate(d);
        const req = ++parHymnReq.current;
        if (session) {
            try { const r = await apiCall('kidDay', { token: session.token, date: d }); if (req !== parHymnReq.current) return; if (r.ok) { setParHymnDayData({ date: d, rows: r.hymns || [] }); return; } } catch (e) {}
            if (req === parHymnReq.current) setParHymnDayData(null);
            return;
        }
        const hi = tlDates.indexOf(d) - histOff;
        const st = hi >= 0 ? (pv.hist as Mark[])[hi] : null;
        setParHymnDayData({ date: d, rows: st ? [{ group: clsOf(pv.cls).name[lang], lesson: 'أبينا إبراهيم', status: 'حاضر', resp: 'أ. ألحان' }] : [] });
    };
    const parHymnAuto = React.useRef(false);
    useEffect(() => { if (role === 'parent' && pv && !parHymnAuto.current) { parHymnAuto.current = true; openParHymnDay(todayStr); } }, [role, pv, todayStr]);
    const parentView = pv ? <div className="att-shell">
        <div>
            <div className="att-title" style={{ fontSize: 20 }}>{t('parentTitle', lang)}</div>
            <div className="att-sub">{t('parentOnly', lang)}</div>
        </div>
        {session && role === 'parent' && <FilesParent lang={lang} call={filesCall} kidName={pv.name} />}
        {role === 'parent' && guardReqs.filter(r => r.kind === 'missing' && r.status && !r.done && (!API_URL || String(r.parent || '').toLowerCase() === String((session as any)?.guardianEmail || session?.username || '').toLowerCase())).map(r => { const pi = propInfo(r); if (!pi) return null; const by = pi.by; return <div key={r.id} data-testid={'conf-card-' + r.id} className="att-sibbox" style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 12 }}>
            <div style={{ fontWeight: 800, fontSize: 15 }}>{t('confCardT', lang)}</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><span className="att-dot" style={{ background: pi.color }} /><div style={{ fontSize: 14 }}><b>{pi.name}</b>
                <div style={{ color: 'var(--muted)', fontSize: 12.5 }}>{lang === 'ar' ? 'السن' : 'Age'}: {isNaN(by) ? '—' : num(new Date().getFullYear() - by, lang)} · {lang === 'ar' ? 'المرحلة' : 'Stage'}: {pi.stage || '—'}{pi.year && pi.stage !== 'حضانة' ? ' ' + num(pi.year, lang) : pi.stage === 'حضانة' ? ' ١' : ''}</div>
                <div style={{ color: 'var(--muted)', fontSize: 12.5 }}>{t('reqFamL', lang)}: {pi.fam || '—'}</div></div></div>
            {r.status === 'waiting' ? <div style={{ display: 'flex', gap: 8 }}>
                <button type="button" data-testid={'conf-yes-' + r.id} className="att-btn att-btn-orange" style={{ flex: 1, width: 'auto' }} onClick={() => answerProposal(r.id, true)}>{t('confYes', lang)}</button>
                <button type="button" data-testid={'conf-no-' + r.id} className="att-btn att-btn-ghost" style={{ flex: 1, width: 'auto' }} onClick={() => answerProposal(r.id, false)}>{t('confNo', lang)}</button>
            </div> : <div data-testid={'conf-result-' + r.id} className="att-sub" style={{ margin: 0, fontWeight: 700, color: r.status === 'accepted' ? '#6fd6a4' : 'var(--title)' }}>{r.status === 'accepted' ? '✓ ' + t('confYesDone', lang) : t('confNoDone', lang)}</div>}
        </div>; })}
        {role === 'parent' && <div className="att-sibbox" data-testid="parent-flag-card" style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 12 }}>
            <button type="button" data-testid="parent-notmine" className="att-mini att-mini-or" onClick={() => setNotMineAsk(true)}>{t('notMyKid', lang)}</button>
            <button type="button" data-testid="parent-missing" className="att-mini att-mini-ghost" onClick={() => { setMissingOpen(true); setMissingName(''); setMissingAge(''); setMissingFam(''); setMissingSent(false); }}>{t('myKidMissing', lang)}</button>
        </div>}
        {session && role === 'parent' && parentMyKids.filter(mk0 => hiddenKids.indexOf(mk0.code) === -1).length > 1 && <div className="att-card" data-testid="mykids-switch" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div className="att-sub" style={{ margin: 0 }}>{t('switchKidLbl', lang)}</div>
            <div className="att-chips" style={{ flexWrap: 'wrap' }}>{parentMyKids.filter(mk0 => hiddenKids.indexOf(mk0.code) === -1).map(mk2 => <button key={mk2.code} type="button" data-testid={'mykids-' + mk2.code} className={pv && String(pv.code) === mk2.code ? 'att-chip on' : 'att-chip'} onClick={() => { if (!pv || String(pv.code) === mk2.code || !session) return; bootstrap(session, false, mk2.code); }}>{mk2.name}</button>)}</div>
        </div>}
        {session && role === 'parent' && <ParentEvents lang={lang} call={(a2, p2) => apiCall(a2, { token: session.token, ...(p2 || {}) })} />}
        <div className="att-card" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div className="att-avatar" style={{ width: 54, height: 54, fontSize: 20, background: pv.cls ? clsOf(pv.cls).color : 'var(--navy)' }}>{String(pv.name || ' ')[0]}</div>
            <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 800, fontSize: 16 }}>{pv.name}</div>
                <div className="att-sub">{pv.cls ? clsOf(pv.cls).name[lang] : ''}{pv.birthday ? ` · ${pv.birthday}` : ''}{(pv.coins || 0) > 0 ? ` · ${num(pv.coins, lang)} ${t('coinsLbl', lang)}` : ''}</div>
            </div>
        </div>
        <ParentAddress lang={lang} addr={addrs.find(x => !!pv && x.kid === String(pv.code)) || addrs[0] || null} onSet={addrParent} />
        <div style={{ display: 'flex', gap: 10 }}>
            <div className="att-card" style={{ flex: 1, textAlign: 'center' }}>
                <div style={{ color: 'var(--orange)', display: 'flex', justifyContent: 'center' }}>{I.trophy}</div>
                <div style={{ fontWeight: 800, fontSize: 22, color: 'var(--navy)' }}>{num(pv.points, lang)}</div>
                <div className="att-sub">{t('parentPoints', lang)}</div>
            </div>
            <div className="att-card" style={{ flex: 1, textAlign: 'center' }}>
                <div style={{ fontWeight: 800, fontSize: 22, color: 'var(--navy)' }}>#{num(pv.rank, lang)}</div>
                <div className="att-sub">{t('parentRank', lang)}</div>
            </div>
        </div>
        <div className="att-card">
            <div className="att-section-t">{t('parStaffT', lang)}</div>
            <div className="att-rowline"><span className="att-dot" style={{ background: pv.cls ? clsOf(pv.cls).color : 'var(--navy)', width: 9, height: 9 }} /><div style={{ flex: 1 }}>{pv.cls ? clsOf(pv.cls).name[lang] : '-'}</div></div>
            {(pv.teachers as any[]).length === 0 && <div className="att-sub" style={{ marginTop: 4 }}>{t('parNoStaff', lang)}</div>}
            {(pv.teachers as any[]).map((tc: any, i: number) => <div className="att-rowline" key={i}><span style={{ color: 'var(--navy)', display: 'inline-flex' }}>{I.person}</span><div style={{ flex: 1, fontSize: 13 }}>{tc.name}</div><span className="att-perm">{tc.kind === 'hymn' ? t('attKindHymn', lang) : t('attKindSchool', lang)}</span></div>)}
            {((pv.leaders as any[]) || []).map((ld: any, i: number) => <div className="att-rowline" key={'ld' + i}><span style={{ color: 'var(--orange)', display: 'inline-flex' }}>{I.person}</span><div style={{ flex: 1, fontSize: 13 }}>{ld.name}</div><span className="att-perm full">{ld.sex === 'بنات' ? t('leaderChipF', lang) : t('leaderChip', lang)}</span></div>)}
        </div>
        <div className="att-card">
            <div className="att-section-t">{t('parEvalT', lang)}</div>
            {(((pv.evals as any[]) || []).length === 0) && <div className="att-sub" style={{ marginTop: 4 }}>{t('parNoEval', lang)}</div>}
            {((pv.evals as any[]) || []).slice(0, 5).map((ev: any, i: number) => <div className="att-rowline" key={i} style={i ? { borderTop: '1px solid var(--line)', paddingTop: 7 } : {}}><span style={{ width: 10, height: 10, borderRadius: 3, background: evalLevelColor(ev.level), flexShrink: 0, display: 'inline-block' }} /><div style={{ flex: 1, minWidth: 0 }}><div style={{ fontSize: 13, fontWeight: 700 }}>{lang === 'ar' ? ev.level : evalLevelEn(ev.level)}<span style={{ fontWeight: 500, color: 'var(--muted)' }}> · {ev.kind === 'hymns' ? t('attKindHymn', lang) : t('attKindSchool', lang)}</span></div>{ev.note ? <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 2 }}>{ev.note}</div> : null}</div><span style={{ fontSize: 11, color: 'var(--muted)', flexShrink: 0 }}>{fmtDay(ev.d, lang)}</span></div>)}
        </div>
        <div className="att-card">
            <div className="att-section-t">{t('parContestsT', lang)}</div>
            {(pv.contests as any[]).length === 0 && <div className="att-sub" style={{ marginTop: 4 }}>{t('parNoContests', lang)}</div>}
            {(pv.contests as any[]).map((ct: any, i: number) => <div key={i} style={{ borderTop: i ? '1px solid var(--line)' : undefined, paddingTop: i ? 8 : 0, marginTop: i ? 8 : 0 }}>
                <div className="att-rowline"><span style={{ color: 'var(--orange)', display: 'inline-flex' }}>{I.trophy}</span><div style={{ flex: 1, fontWeight: 700, fontSize: 13 }}>{ct.name}</div><strong>{num(ct.pts, lang)} {t('parPtsUnit', lang)}</strong></div>
                <div className="att-sub" style={{ marginTop: 4, marginBottom: 2 }}>{t('parTop3', lang)}</div>
                {(ct.top3 as any[]).length > 0 && (() => {
                    const pod = [
                        { medal: '#F5B921', deep: '#B8860B', av: 64, ped: 48, crown: true },
                        { medal: '#C9D3E0', deep: '#8E99A8', av: 50, ped: 34, crown: false },
                        { medal: '#E0965A', deep: '#B06A3B', av: 50, ped: 26, crown: false },
                    ];
                    const w3 = (ct.top3 as any[]).slice(0, 3);
                    const seq = [1, 0, 2].filter(i => w3[i]);
                    return <div style={{ background: 'linear-gradient(180deg,#24385A 0%,#15263F 70%,#101E33 100%)', borderRadius: 18, padding: '14px 6px 0', display: 'flex', alignItems: 'flex-end', gap: 4, marginTop: 6, position: 'relative', overflow: 'hidden', boxShadow: '0 6px 18px rgba(16,30,51,.3)' }}>
                        <span style={{ position: 'absolute', top: 8, left: 14, color: 'rgba(255,255,255,.35)', fontSize: 12 }}>✦</span>
                        <span style={{ position: 'absolute', top: 22, right: 16, color: 'rgba(255,255,255,.25)', fontSize: 9 }}>✦</span>
                        {seq.map(idx => { const w = w3[idx]; const m = pod[idx]; const isOwn = w.name === pv.name; return <div key={idx} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end', minWidth: 0 }}>
                            {m.crown && <svg width="32" height="21" viewBox="0 0 40 26" style={{ marginBottom: -2, filter: 'drop-shadow(0 2px 6px rgba(245,185,33,.8))' }}><path d="M3 22 L7 7 L14 14 L20 3 L26 14 L33 7 L37 22 Z" fill="#F5B921" stroke="#B8860B" strokeWidth="1.5" strokeLinejoin="round" /><rect x="3" y="22" width="34" height="3.5" rx="1.7" fill="#F5B921" stroke="#B8860B" /><circle cx="7" cy="5.5" r="2" fill="#FFE9A8" /><circle cx="20" cy="2" r="2.2" fill="#FFE9A8" /><circle cx="33" cy="5.5" r="2" fill="#FFE9A8" /></svg>}
                            <div className="att-avatar" style={{ width: m.av, height: m.av, fontSize: Math.round(m.av * 0.4), margin: 0, background: isOwn && pv.cls ? clsOf(pv.cls).color : '#93A1B5', border: '3px solid ' + m.medal, boxShadow: '0 0 0 2px rgba(255,255,255,.18), 0 0 14px 2px ' + m.medal + '99' }}>{String(w.name || ' ')[0]}</div>
                            <div style={{ width: 22, height: 22, borderRadius: '50%', background: 'linear-gradient(180deg,' + m.medal + ',' + m.deep + ')', color: '#fff', fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, marginTop: -11, border: '2px solid #fff', position: 'relative', zIndex: 1 }}>{num(idx + 1, lang)}</div>
                            <div style={{ fontWeight: 800, fontSize: 11.5, color: '#fff', marginTop: 3, maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{w.name}{isOwn ? ` · ${t('parYourKid', lang)}` : ''}</div>
                            <div style={{ fontWeight: 800, fontSize: 12.5, color: m.medal }}>{num(w.pts, lang)} <span style={{ fontSize: 9.5, fontWeight: 600 }}>{t('parPtsUnit', lang)}</span></div>
                            <div style={{ width: '86%', height: m.ped, marginTop: 5, borderRadius: '9px 9px 0 0', background: 'linear-gradient(180deg,' + m.medal + '59,' + m.medal + '1A)', border: '1px solid ' + m.medal + '66', borderBottom: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                <span style={{ fontSize: m.crown ? 22 : 17, fontWeight: 800, color: 'rgba(255,255,255,.9)', textShadow: '0 1px 3px rgba(0,0,0,.4)' }}>{num(idx + 1, lang)}</span>
                            </div>
                        </div>; })}
                    </div>;
                })()}
            </div>)}
        </div>
        {(() => { const d0 = new Date(); const ym = `${d0.getFullYear()}-${String(d0.getMonth() + 1).padStart(2, '0')}`; const md = occList.filter(d => String(d).startsWith(ym)); const got = md.filter(d => pvStOf(d) === 'p').length; return <div className="att-card" data-testid="par-month" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 44, height: 44, borderRadius: 14, background: 'var(--green)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22, fontWeight: 800 }}>✓</div>
            <div style={{ flex: 1 }}><div className="att-sub" style={{ margin: 0 }}>{lang === 'ar' ? 'حضور الشهر ده' : 'This month'}</div>
                <b style={{ fontSize: 20, color: 'var(--title)' }}>{md.length ? (lang === 'ar' ? `${num(got, lang)} من ${num(md.length, lang)}` : `${got} of ${md.length}`) : (lang === 'ar' ? 'لسه مفيش خدمة الشهر ده' : 'No services yet this month')}</b></div>
        </div>; })()}
        <div className="att-card">
            <div className="att-section-t">{t('parentAtt', lang)}{parRangeOn ? '' : ` · ${t('parLast5', lang)}`}</div>
            <div className="att-sub" style={{ fontSize: 11, marginTop: -4, marginBottom: 4 }}>{t('parAttScope', lang)}</div>
            <div style={{ display: 'flex', gap: 4, alignItems: 'center', margin: '2px 0 4px' }}>{occList.slice(-5).reverse().map(d => { const st = pvStOf(d); return <span key={d} title={fmtDayW(d, lang)} style={{ width: 22, height: 22, borderRadius: 7, background: st === 'p' ? 'var(--green)' : 'var(--red)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: 11, fontWeight: 800 }}>{st === 'p' ? '✓' : '✕'}</span>; })}<span style={{ fontSize: 10, color: 'var(--muted)', marginInlineStart: 4 }}>{t('parStripHint', lang)}</span></div>
            <div style={{ height: 6 }} />
            <div className="pv-range">
                <div className="att-field" style={{ margin: 0, flex: 1 }}><label>{t('parFromT', lang)}</label><DateInput value={parFrom} onChange={e => setParFrom(e.target.value)} /></div>
                <div className="att-field" style={{ margin: 0, flex: 1 }}><label>{t('parToT', lang)}</label><DateInput value={parTo} onChange={e => setParTo(e.target.value)} /></div>
                <button type="button" className="att-mini pv-go" onClick={() => setParRangeOn(true)}>{t('parApplyT', lang)}</button>
                {parRangeOn && <button type="button" className="att-mini att-mini-ghost pv-go2" onClick={() => setParRangeOn(false)}>{t('parLast5', lang)}</button>}
            </div>
            {parRangeBad && <div className="att-sub" style={{ color: 'var(--red)', fontWeight: 700 }}>{t('parRangeBad', lang)}</div>}
            {!parRangeBad && parShown.length === 0 && <div className="att-sub">{t('parNoInRange', lang)}</div>}
            {parShown.map(d => { const st = pvStOf(d); return <button key={d} type="button" className={'att-rowline pv-day' + (parDay === d ? ' on' : '') + (st === 'p' ? ' ok' : ' no')} onClick={() => openParDay(d)}>
                <span style={{ width: 26, height: 26, borderRadius: 8, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 800, background: st === 'p' ? 'var(--green)' : 'var(--red)', color: '#fff', flexShrink: 0 }}>{st === 'p' ? '✓' : '✕'}</span>
                <div style={{ flex: 1, textAlign: 'start', fontSize: 13, fontWeight: 700 }}>{fmtDayW(d, lang)}</div>
                <span className="att-perm pv-pill">{st === 'p' ? t('present', lang) : t('absent', lang)}</span>
            </button>; })}
            {!parRangeBad && <div className="att-sub" style={{ marginTop: 8 }}>{num(parShownP, lang)} {t('presentOf', lang)} {num(parShown.length, lang)}</div>}
            <div style={{ marginTop: 10 }}>
                <button type="button" className={parCalOpen ? 'att-mini' : 'att-mini att-mini-ghost'} onClick={() => setParCalOpen(o => !o)}>{t('parPickDay', lang)}</button>
                {parCalOpen && <div style={{ marginTop: 8 }}>{parCalDates.length ? <DayCalendar dates={parCalDates} selected={parDay} lang={lang} onPick={d => { setParCalOpen(false); openParDay(d); }} /> : <div className="att-sub">{t('calNoDays', lang)}</div>}</div>}
            </div>
        </div>
        <div className="att-card">
            <div className="att-section-t">{t('parentTimeline', lang)}</div>
            <div className="att-sub" style={{ fontSize: 11, marginTop: -4, marginBottom: 4 }}>{t('parEvHint', lang)}</div>
            <div style={{ display: 'flex', gap: 6, alignItems: 'flex-end', marginBottom: 4 }}>
                <div className="att-field" style={{ margin: 0, flex: 1 }}><label>{t('parEvDay', lang)}</label><DayInput lang={lang} value={parEvDate} dates={parCalDates} onPick={v => { setParEvDate(v); openParDay(v); }} /></div>
                {parEvDate && parEvDate !== todayStr && <button type="button" className="att-mini att-mini-ghost" style={{ flexShrink: 0, padding: '10px 12px' }} onClick={() => openParDay(todayStr)}>{t('parTodayChip', lang)}</button>}
            </div>
            {parDay && parDay === parEvDate && !parDayData && <div className="att-sub">...</div>}
            {parDay && parDay === parEvDate && parDayData && !parDayHasContent && <div className="att-sub" style={{ marginTop: 4 }}>{t('parNoEventsDay', lang)}</div>}
            {parDay && parDay === parEvDate && parDayData && parDayHasContent && <div style={{ marginTop: 8, borderTop: '1px solid var(--line)', paddingTop: 8 }}>
                <div style={{ fontWeight: 800, fontSize: 13.5, marginBottom: 4 }}>{t('parDayDetail', lang)} · {fmtDay(parDayData.date || parDay, lang)}</div>
                {parDayData.status !== 'none' && <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 6 }}>
                    <span style={{ width: 30, height: 30, borderRadius: 9, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: 800, background: parDayData.status === 'p' ? 'var(--green)' : 'var(--red)', color: '#fff', flexShrink: 0 }}>{parDayData.status === 'p' ? '✓' : '✕'}</span>
                    <div style={{ fontWeight: 800 }}>{(svcTypes.find(s2 => s2.id === 'school') || { name: t('attKindSchool', lang) }).name === 'مدارس أحد' ? t('attKindSchool', lang) : trData((svcTypes.find(s2 => s2.id === 'school') as any).name, lang)}: {parDayData.status === 'p' ? t('present', lang) : t('absent', lang)}</div>
                </div>}
                {svcTypes.filter(s2 => s2.id !== 'school' && s2.id !== 'hymn' && parDayData.statuses && parDayData.statuses[s2.id]).map(s2 => { const st2 = parDayData.statuses[s2.id]; return <div key={s2.id} style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 6 }}>
                    <span style={{ width: 30, height: 30, borderRadius: 9, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: 800, background: st2.status === 'p' ? 'var(--green)' : 'var(--red)', color: '#fff', flexShrink: 0 }}>{st2.status === 'p' ? '✓' : '✕'}</span>
                    <div style={{ fontWeight: 800 }}>{nm('svc', s2.id, s2.name, lang)}: {st2.status === 'p' ? t('present', lang) : t('absent', lang)}</div>
                </div>; })}
                {(parDayData.lessons || []).map((l: any, i: number) => <div key={'l' + i} className="att-rowline"><span style={{ color: 'var(--navy)', display: 'inline-flex' }}>{I.sheet}</span><div style={{ flex: 1, fontSize: 13 }}>{l.kind === 'ألحان' ? `${t('evHymnAtt', lang)} — ${t('lessonLbl', lang)}: ${l.lesson}` : `${t('evLesson', lang)}: ${l.lesson}`}</div></div>)}
                {(parDayData.hymns || []).map((h: any, i: number) => <div key={'h' + i} className="att-rowline"><span style={{ color: 'var(--orange)', display: 'inline-flex' }}>{I.church}</span><div style={{ flex: 1, fontSize: 13 }}>{h.status === 'غائب' ? t('evHymnAbsent', lang) : t('evHymnAtt', lang)}{h.lesson ? ` — ${nm('lesson', h.lesson, h.lesson, lang)}` : ''}{h.resp ? ` · ${pn(h.resp, lang)}` : ''}</div></div>)}
                {(parDayData.coins || []).length > 0 && <div className="att-rowline"><span style={{ color: 'var(--orange)', display: 'inline-flex' }}>{I.coin}</span><div style={{ flex: 1, fontSize: 13 }}>{t('recCoins', lang)}: {(parDayData.coins as any[]).map((cn: any) => (cn.pts > 0 ? '+' : '') + num(cn.pts, lang) + (cn.reason ? ` (${cn.reason})` : '')).join('، ')}</div></div>}
                {(parDayData.evals || []).map((ev: any, i: number) => <div key={'ev' + i} className="att-rowline" style={{ alignItems: 'flex-start' }}><span style={{ width: 10, height: 10, borderRadius: 3, background: evalLevelColor(ev.level), flexShrink: 0, display: 'inline-block', marginTop: 4 }} /><div style={{ flex: 1, fontSize: 13 }}><b>{lang === 'ar' ? ev.level : evalLevelEn(ev.level)}</b>{ev.note ? ` — ${ev.note}` : ''}<div className="att-sub">{t('parEvEvalLbl', lang)} · {ev.kind === 'hymn' || ev.kind === 'hymns' ? t('attKindHymn', lang) : t('attKindSchool', lang)}{ev.by ? ' · ' + pn(ev.by, lang) : ''}</div></div></div>)}
                {(parDayData.comments || []).map((cm: any, i: number) => <div key={'cm' + i} className="att-rowline" style={{ alignItems: 'flex-start' }}><span style={{ color: 'var(--orange)', display: 'inline-flex' }}>{I.person}</span><div style={{ flex: 1, fontSize: 13 }}>{cm.txt}<div className="att-sub">{cm.kind === 'hymn' ? t('attKindHymn', lang) : t('attKindSchool', lang)}{cm.by ? ' · ' + pn(cm.by, lang) : ''}</div></div></div>)}
                {(parDayData.dayNotes || []).map((dn: any, i: number) => <div key={'dn' + i} className="att-rowline" style={{ alignItems: 'flex-start' }}><span style={{ color: 'var(--navy)', display: 'inline-flex' }}>{I.sheet}</span><div style={{ flex: 1, fontSize: 13 }}>{dn.txt}<div className="att-sub">{dn.kind === 'hymn' ? t('attKindHymn', lang) : t('attKindSchool', lang)}{dn.by ? ' · ' + pn(dn.by, lang) : ''}</div></div></div>)}
            </div>}
        </div>
        <div className="att-card">
            <div className="att-section-t">{t('parentHymns', lang)}</div>
            {hymns.length > 0 && (() => { const doneN = hymns.filter(h => (pv.hymnsDone as string[]).includes(h.id)).length; const pct = Math.round(doneN / hymns.length * 100); return <div style={{ margin: '2px 0 10px' }}>
                <div className="att-sub" style={{ fontSize: 11 }}>{t('parHymnProg', lang)} {num(doneN, lang)} {t('parHymnOf', lang)} {num(hymns.length, lang)}</div>
                <div style={{ height: 8, borderRadius: 6, background: 'var(--cream)', overflow: 'hidden', marginTop: 4 }}><div style={{ width: pct + '%', height: '100%', borderRadius: 6, background: 'linear-gradient(90deg, var(--orange), #F5B921)', transition: 'width .3s' }} /></div>
            </div>; })()}
            <div className="att-sub" style={{ fontSize: 11, marginBottom: 4 }}>{t('parEvHint', lang)}</div>
            <div style={{ display: 'flex', gap: 6, alignItems: 'flex-end', marginBottom: 4 }}>
                <div className="att-field" style={{ margin: 0, flex: 1 }}><label>{t('parEvDay', lang)}</label><DayInput lang={lang} value={parHymnDate} dates={[...new Set([...parentHymnOcc, ...(session ? parentEvents.filter(e => e.t === 'hymnatt').map(e => e.d) : [])])].filter(Boolean).sort() as string[]} onPick={v => openParHymnDay(v)} /></div>
                {parHymnDate && parHymnDate !== todayStr && <button type="button" className="att-mini att-mini-ghost" style={{ flexShrink: 0, padding: '10px 12px' }} onClick={() => openParHymnDay(todayStr)}>{t('parTodayChip', lang)}</button>}
            </div>
            {parHymnDate && (!parHymnDayData || parHymnDayData.date !== parHymnDate) && <div className="att-sub">...</div>}
            {parHymnDayData && parHymnDayData.date === parHymnDate && parHymnDayData.rows.length === 0 && <div className="att-sub" style={{ marginTop: 4 }}>{t('parHymnNoDay', lang)}</div>}
            {parHymnDayData && parHymnDayData.date === parHymnDate && parHymnDayData.rows.length > 0 && <div style={{ marginTop: 8, borderTop: '1px solid var(--line)', paddingTop: 8 }}>
                {parHymnDayData.rows.map((h, i) => <div key={i} className="att-rowline" style={{ alignItems: 'flex-start' }}>
                    <span style={{ width: 26, height: 26, borderRadius: 8, background: h.status === 'غائب' ? 'var(--red)' : 'var(--green)', color: '#fff', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 800, flexShrink: 0 }}>{h.status === 'غائب' ? '✕' : '✓'}</span>
                    <div style={{ flex: 1, fontSize: 13 }}>
                        <b>{h.status === 'غائب' ? t('evHymnAbsent', lang) : t('evHymnAtt', lang)}</b>{h.lesson ? ` — ${nm('lesson', h.lesson, h.lesson, lang)}` : ''}
                        <div className="att-sub">{[h.group, pn(h.resp, lang)].filter(Boolean).join(' · ')}</div>
                    </div>
                </div>)}
            </div>}
            <div style={{ marginTop: 10, borderTop: '1px solid var(--line)', paddingTop: 6 }}>
                {hymns.map(h => { const done = (pv.hymnsDone as string[]).includes(h.id); return <div key={h.id} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '7px 0', borderBottom: '1px solid var(--line)' }}>
                    <span style={{ color: 'var(--orange)', display: 'inline-flex' }}>{I.music}</span>
                    <div style={{ flex: 1, fontSize: 13.5, fontWeight: 600 }}>{nm('hymn', h.id, h.name, lang)}</div>
                    {done ? <span className="att-perm full">{t('hymnDone', lang)}</span> : <span className="att-perm">{t('notYet', lang)}</span>}
                </div>; })}
                {hymns.length === 0 && <div className="att-sub" style={{ marginTop: 6 }}>{t('noHymns', lang)}</div>}
            </div>
        </div>
    </div> : <div className="att-shell"><div className="att-sub" style={{ textAlign: 'center', padding: 30 }}>...</div></div>;

    // ---- Admin: manage families (classes) ----
    const famItems = (f: any, pre: string): ReqItem[] => [[pre + '.name', 'اسم الأسرة', 'Family name', !!String(f && f.name || '').trim()], [pre + '.stage', 'المرحلة', 'Stage', !!(f && f.stage)], ...(f && f.stage && f.stage !== 'شباب' ? [[pre + '.year', 'السنة', 'Year', !!Number(f.year)] as ReqItem] : []), [pre + '.sex', 'ولاد أو بنات', 'Boys or girls', !!(f && f.sex)]];
    const famIncomplete = (f: any) => !f || !f.stage || !f.sex || (f.stage !== 'شباب' && !Number(f.year));
    const famNeed = lang === 'ar' ? 'لازم تختار المرحلة والسنة وولاد/بنات قبل الحفظ' : 'Choose stage, year and boys/girls before saving';
    const saveFam = async () => {
        if (!famDraft || !famDraft.name.trim() || !famEdit || famIncomplete(famDraft)) return;
        if (clsList.some(x => x.id !== famEdit && String(x.name.ar || '').trim() === famDraft.name.trim())) { setFamErr(t('errNameTaken', lang)); return; }
        setFamErr(null);
        if (session) { const r = await runMut('editClass', { id: famEdit, name: famDraft.name.trim(), color: famDraft.color, stage: famDraft.stage || '', year: famDraft.year || 0, sex: famDraft.sex || '' }); if (!r) return; }
        setClsList(cs => { const n = cs.map(x => x.id === famEdit ? { ...x, name: { ar: famDraft.name.trim(), en: famDraft.name.trim() }, color: famDraft.color, stage: famDraft.stage || '', year: famDraft.year || 0, sex: famDraft.sex || '' } : x); CLASSES_LIVE = n; return n; });
        setFamEdit(null);
    };
    const addFam = async () => {
        const nm = famForm.name.trim(); if (!nm || famIncomplete(famForm)) return;
        if (clsList.some(x => String(x.name.ar || '').trim() === nm)) { setFamErr(t('errNameTaken', lang)); return; }
        if (famNewTimes.current.l.length && famNewTimes.current.err) { setFamErr(famNewTimes.current.err); return; }
        setFamErr(null);
        if (session) {
            const r = await runMut('addClass', { name: nm, color: famForm.color, stage: (famForm as any).stage || '', year: (famForm as any).year || 0, sex: (famForm as any).sex || '' }, false);
            if (!r) return;
            if (famNewTimes.current.l.length && schedD) { try { const sr: any = await apiCall('schedSet', { token: session.token, cls: r.id, items: famNewTimes.current.l.map((x: any) => ({ svc: x.svc, day: x.day, from: x.from, to: x.to })) }); if (sr && sr.ok && sr.fam) setSchedD({ ...schedD, fam: sr.fam }); else setFamErr(lang === 'ar' ? 'الأسرة اتضافت، بس المواعيد مااتحفظتش. عدّلها من تعديل الأسرة.' : 'Family added, but times were not saved. Set them from the family edit card.'); } catch { setFamErr(lang === 'ar' ? 'الأسرة اتضافت، بس المواعيد مااتحفظتش.' : 'Family added, but times were not saved.'); } famNewTimes.current = { l: [], err: null }; setFamTimesKey(k => k + 1); }
            setClsList(cs => { const n = [...cs, { id: r.id, name: { ar: nm, en: nm }, color: r.color, stage: (famForm as any).stage || '', year: (famForm as any).year || 0, sex: (famForm as any).sex || '' }]; CLASSES_LIVE = n; return n; });
        } else {
            const id = 'c' + Date.now();
            setClsList(cs => { const n = [...cs, { id, name: { ar: nm, en: nm }, color: famForm.color || PALETTE[cs.length % PALETTE.length], stage: (famForm as any).stage || '', year: (famForm as any).year || 0, sex: (famForm as any).sex || '' }]; CLASSES_LIVE = n; return n; });
        }
        setFamForm({ name: '', color: '' });
    };
    const nurseryOnly = !!session && role !== 'admin';
    const familiesScreen = <AdminScreen lang={lang} onBack={() => setAdminView('home')} titleKey="tileKidsFams" subKey={nurseryOnly ? 'famSubNur' : 'famSub'}>
        {kfSwitch('families')}
        {famErr && <div className="att-banner">{I.warn}<div style={{ flex: 1 }}>{famErr}</div></div>}
        {session && <div className="att-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <button type="button" className="att-btn att-btn-orange" style={{ padding: '10px 14px', fontSize: 14 }} onClick={() => { if (nurseryOnly) setFamForm((f: any) => ({ ...f, stage: 'حضانة', year: 1 })); setFamAddOpen(o => !o); }}>{I.plus}{t('addFam', lang)}<span style={{ marginInlineStart: 8 }}>{famAddOpen ? '▲' : '▼'}</span></button>
            {famAddOpen && <>
            {reqHint(lang)}<div {...rbF('fa.name')}><label>{t('famNamePh', lang)}{REQ}</label><input value={famForm.name} onChange={e => setFamForm({ ...famForm, name: e.target.value })} /></div>
            <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap' }}>
                {PALETTE.map(col => <button key={col} type="button" onClick={() => setFamForm({ ...famForm, color: col })}
                    style={{ width: 30, height: 30, borderRadius: 10, background: col, border: famForm.color === col ? '3px solid var(--navy)' : '1px solid var(--line)', cursor: 'pointer' }} />)}
            </div>
            {!nurseryOnly && <div {...rbF('fa.stage')}><label>{t('stageLbl', lang)}{REQ}</label>
                <div className="att-chips">{STAGE_NAMES.map(s => <button key={s.ar} type="button" className={(famForm as any).stage === s.ar ? 'att-chip on' : 'att-chip'} onClick={() => setFamForm({ ...famForm, stage: (famForm as any).stage === s.ar ? '' : s.ar, year: s.ar === 'شباب' ? 0 : s.ar === 'حضانة' ? 1 : '' } as any)}>{s[lang]}</button>)}</div>
            </div>}
            {!!(famForm as any).stage && (famForm as any).stage !== 'شباب' && (famForm as any).stage !== 'حضانة' && <div {...rbF('fa.year')}><label>{t('yearLbl', lang)}{REQ}</label>
                <div className="att-chips">{(STAGE_YEARS[(famForm as any).stage] || []).map(o => <button key={o.v} type="button" className={Number((famForm as any).year) === o.v ? 'att-chip on' : 'att-chip'} onClick={() => setFamForm({ ...famForm, year: o.v } as any)}>{o[lang]}</button>)}</div>
            </div>}
            {!!(famForm as any).stage && (famForm as any).stage === 'شباب' && <div className="att-field"><label>{t('cohortLbl', lang)}</label>
                <input inputMode="numeric" placeholder="2020" value={Number((famForm as any).year) || ''} onChange={e => setFamForm({ ...famForm, year: Number(e.target.value.replace(/\D/g, '').slice(0, 4)) || 0 } as any)} />
            </div>}
            {!!(famForm as any).stage && <div {...rbF('fa.sex')}><label>{t('sexLbl2', lang)}{REQ}</label>
                <div className="att-chips">
                    <button type="button" className={(famForm as any).sex === 'ولاد' ? 'att-chip on' : 'att-chip'} onClick={() => setFamForm({ ...famForm, sex: 'ولاد' } as any)}>{t('sexBoys', lang)}</button>
                    <button type="button" className={(famForm as any).sex === 'بنات' ? 'att-chip on' : 'att-chip'} onClick={() => setFamForm({ ...famForm, sex: 'بنات' } as any)}>{t('sexGirls', lang)}</button>
                </div>
            </div>}
            {schedD && <div style={{ borderTop: '1px solid var(--line)', paddingTop: 10, display: 'flex', flexDirection: 'column', gap: 8 }}><b style={{ fontSize: 15 }}>{lang === 'ar' ? 'مواعيد الخدمة' : 'Service times'}</b><div className="att-sub" style={{ margin: 0 }}>{lang === 'ar' ? 'اختياري. يوم واحد لكل خدمة.' : 'Optional. One day per service.'}</div>
                <FamTimes key={'new' + famTimesKey} lang={lang} cls={{ id: '' } as any} items={[]} svcTypes={svcTypes} call={(a2, p2) => apiCall(a2, { token: session ? session.token : '', ...(p2 || {}) })} onSaved={() => {}} canEdit={true} onChange={(l, e) => { famNewTimes.current = { l, err: e }; }} /></div>}
            <button type="button" className="att-btn att-btn-orange" onClick={() => { if (!reqCheck(famItems(famForm, 'fa'), lang)) return; askConfirm('add', addFam, famForm.name.trim() && famIncomplete(famForm) ? (setFamErr(famNeed), null) : famForm.name.trim() ? (lang === 'ar' ? `هتضيف الأسرة «${famForm.name.trim()}». متأكد؟` : `Add the family '${famForm.name.trim()}'?`) : null); }}>{I.plus}{t('addFam', lang)}</button>
            </>}
        </div>}
        {aqBox}
        {!nurseryOnly && selBar('cls', clsList.filter(c => aqm(c.name[lang], c.name.ar + ' ' + c.name.en)).map(c => c.id))}
        {clsList.filter(c => (!nurseryOnly || (c as any).stage === 'حضانة') && aqm(c.name[lang], c.name.ar + ' ' + c.name.en)).map(c => <div className="att-card" key={c.id} style={{ padding: 0, overflow: 'hidden' }}>
            <button type="button" onClick={() => { if (nurseryOnly) return; if (selKind === 'cls') { selToggle(c.id); return; } setFamErr(null); setFamEdit(famEdit === c.id ? null : c.id); setFamDraft({ name: c.name[lang], color: c.color, stage: (c as any).stage || '', year: (c as any).year || 0, sex: (c as any).sex || '' }); }}
                style={{ all: 'unset', display: 'flex', alignItems: 'center', gap: 10, padding: '11px 12px', cursor: 'pointer' }}>
                {selChk('cls', c.id)}<span className="att-dot" style={{ background: c.color, width: 16, height: 16 }} />
                <div style={{ flex: 1, minWidth: 0, textAlign: 'start' }}>
                    <div style={{ fontWeight: 700, fontSize: 14 }}>{c.name[lang]}</div>
                    <div style={{ fontSize: 11, color: 'var(--muted)' }}>{num(kids.filter(k => k.cls === c.id).length, lang)} {t('kidsCount2', lang)}{(c as any).stage ? ' · ' + famPlace(c) : ''}{famIncomplete(c) ? <span style={{ color: 'var(--red)', fontWeight: 800 }}>{lang === 'ar' ? ' · لازم تحدد المرحلة والسنة' : ' · needs stage and year'}</span> : null}</div>
                </div>
                {!nurseryOnly && selKind !== 'cls' && <span className="att-mini att-mini-ghost">{I.pencil}</span>}
            </button>
            {famEdit === c.id && famDraft && <div style={{ padding: '0 12px 12px', display: 'flex', flexDirection: 'column', gap: 10, borderTop: '1px solid var(--line)' }}>
                {(() => { const fk = kids.filter(k => k.cls === c.id).slice().sort((x, y) => x.name[lang].localeCompare(y.name[lang], lang)); return <div data-testid="fam-kids" style={{ paddingTop: 10, display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <div style={{ fontSize: 12, fontWeight: 800, color: 'var(--muted)' }}>{lang === 'ar' ? 'أطفال الأسرة' : 'Kids in this family'} ({num(fk.length, lang)})</div>
                    {fk.length === 0 ? <div className="att-sub">{lang === 'ar' ? 'مفيش أطفال في الأسرة دي' : 'No kids in this family'}</div> : <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>{fk.map(k => <span key={k.id} style={{ border: '1px solid var(--line)', background: 'var(--bg)', borderRadius: 999, padding: '6px 12px', fontSize: 12.5, fontWeight: 700, overflowWrap: 'anywhere' }}>{k.name[lang]}</span>)}</div>}
                </div>; })()}
                <div {...rbF('fe.name')} style={{ paddingTop: 10 }}><label>{t('famNamePh', lang)}{REQ}</label><input value={famDraft.name} onChange={e => setFamDraft({ ...famDraft, name: e.target.value })} /></div>
                <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap' }}>
                    {PALETTE.map(col => <button key={col} type="button" onClick={() => setFamDraft({ ...famDraft, color: col })}
                        style={{ width: 30, height: 30, borderRadius: 10, background: col, border: famDraft.color === col ? '3px solid var(--navy)' : '1px solid var(--line)', cursor: 'pointer' }} />)}
                </div>
                <div {...rbF('fe.stage')}><label>{t('stageLbl', lang)}{REQ}</label>
                    <div className="att-chips">{STAGE_NAMES.map(s => <button key={s.ar} type="button" className={famDraft.stage === s.ar ? 'att-chip on' : 'att-chip'} onClick={() => setFamDraft({ ...famDraft, stage: famDraft.stage === s.ar ? '' : s.ar, year: s.ar === 'شباب' ? 0 : s.ar === 'حضانة' ? 1 : famDraft.year })}>{s[lang]}</button>)}</div>
                </div>
                {!!famDraft.stage && famDraft.stage !== 'شباب' && famDraft.stage !== 'حضانة' && <div {...rbF('fe.year')}><label>{t('yearLbl', lang)}{REQ}</label>
                    <div className="att-chips">{(STAGE_YEARS[famDraft.stage] || []).map(o => <button key={o.v} type="button" className={Number(famDraft.year) === o.v ? 'att-chip on' : 'att-chip'} onClick={() => setFamDraft({ ...famDraft, year: o.v })}>{o[lang]}</button>)}</div>
                </div>}
                {!!famDraft.stage && famDraft.stage === 'شباب' && <div className="att-field"><label>{t('cohortLbl', lang)}</label>
                    <input inputMode="numeric" placeholder="2020" value={Number(famDraft.year) || ''} onChange={e => setFamDraft({ ...famDraft, year: Number(e.target.value.replace(/\D/g, '').slice(0, 4)) || 0 })} />
                </div>}
                {!!famDraft.stage && <div {...rbF('fe.sex')}><label>{t('sexLbl2', lang)}{REQ}</label>
                    <div className="att-chips">
                        <button type="button" className={famDraft.sex === 'ولاد' ? 'att-chip on' : 'att-chip'} onClick={() => setFamDraft({ ...famDraft, sex: 'ولاد' })}>{t('sexBoys', lang)}</button>
                        <button type="button" className={famDraft.sex === 'بنات' ? 'att-chip on' : 'att-chip'} onClick={() => setFamDraft({ ...famDraft, sex: 'بنات' })}>{t('sexGirls', lang)}</button>
                    </div>
                </div>}
                {schedD && <div style={{ borderTop: '1px solid var(--line)', paddingTop: 10, display: 'flex', flexDirection: 'column', gap: 8 }}><b style={{ fontSize: 15 }}>{lang === 'ar' ? 'مواعيد الخدمة' : 'Service times'}</b><div className="att-sub" style={{ margin: 0 }}>{lang === 'ar' ? 'يوم واحد لكل خدمة. التذكيرات بتتحسب من هنا.' : 'One day per service. Reminders are worked out from here.'}</div>
                    <FamTimes key={c.id + ':' + JSON.stringify(schedD.fam[c.id] || [])} lang={lang} cls={c as any} items={schedD.fam[c.id] || []} svcTypes={svcTypes} call={(a2, p2) => apiCall(a2, { token: session ? session.token : '', ...(p2 || {}) })} onSaved={fam => setSchedD({ ...schedD, fam })} canEdit={true} /></div>}
                <div style={{ display: 'flex', gap: 8 }}>
                    <button type="button" className="att-mini" onClick={() => { if (!reqCheck(famItems(famDraft, 'fe'), lang)) return; askConfirm('save', saveFam, famDraft && famDraft.name.trim() && famIncomplete(famDraft) ? (setFamErr(famNeed), null) : famDraft && famDraft.name.trim() ? (lang === 'ar' ? `هتحفظ تعديلات الأسرة «${famDraft.name.trim()}». متأكد؟` : `Save changes to the family '${famDraft.name.trim()}'?`) : null); }}>{t('saveChanges', lang)}</button>
                    <button type="button" className="att-mini att-mini-red" onClick={() => setConfirmDel({ kind: 'cls', id: c.id, name: c.name[lang], count: kids.filter(k => k.cls === c.id).length, withKids: true })}>{I.trash}{t('delFam', lang)}</button>
                </div>
            </div>}
        </div>)}
    </AdminScreen>;

    const dcheckScreen = <AdminScreen lang={lang} onBack={() => setAdminView('home')} titleKey="tileDcheck" subKey="dcheckSub">
        {guardReqs.filter(r => !r.done).length > 0 && <div className="att-sibbox" data-testid="guard-reqs" style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 12 }}>
            <div style={{ fontWeight: 800, fontSize: 14 }}>{t('guardReqsT', lang)} ({num(guardReqs.filter(r => !r.done).length, lang)})</div>
            {guardReqs.filter(r => !r.done).map(r => <div key={r.id} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ fontSize: 13.5 }}>{r.kind === 'notmine' ? <>{t('reqKindNotMine', lang)}: <b>{(kids.find(k0 => k0.id === r.kidCode)?.name[lang]) || r.kidName}</b></> : t('reqKindMissing', lang)}{r.parent ? <span style={{ color: 'var(--muted)', fontSize: 12 }}> · {r.parent}</span> : null}</div>
                {r.kind === 'notmine' ? <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <button type="button" data-testid={'req-detach-' + r.id} className="att-mini att-mini-red" onClick={() => detachReq(r)}>{t('reqDetachBtn', lang)}</button>
                    <button type="button" data-testid={'req-keep-' + r.id} className="att-mini att-mini-ghost" onClick={() => { if (r.kidCode) setHiddenKids(hs => hs.filter(id => id !== r.kidCode)); resolveReq(r.id, 'close'); }}>{t('reqKeepBtn', lang)}</button>
                </div> : <>
                    <div data-testid={'req-details-' + r.id} className="att-sub" style={{ margin: 0, padding: '8px 10px', borderRadius: 10, background: 'var(--surface)', color: 'var(--title)', whiteSpace: 'pre-wrap' }}>{r.kidName}</div>
                    {r.status === 'waiting' ? <div data-testid={'req-waiting-' + r.id} className="att-sub" style={{ margin: 0, color: 'var(--title)', fontWeight: 700 }}>{t('reqWaitingT', lang)}{(() => { const pk = propInfo(r); return pk ? <div style={{ fontWeight: 500, color: 'var(--muted)', fontSize: 12.5, marginTop: 2 }}>{pk.name} · {pk.fam}</div> : null; })()}</div>
                    : r.status === 'accepted' ? <><div data-testid={'req-accepted-' + r.id} className="att-sub" style={{ margin: 0, color: '#6fd6a4', fontWeight: 700 }}>✓ {t('reqAcceptedT', lang)}</div><button type="button" data-testid={'req-close-' + r.id} className="att-mini att-mini-ghost" onClick={() => resolveReq(r.id, 'close')}>{t('reqClose', lang)}</button></>
                    : r.status === 'declined' ? <><div data-testid={'req-declined-' + r.id} className="att-sub" style={{ margin: 0, color: '#f0a08a', fontWeight: 700 }}>{t('reqDeclinedT', lang)}</div><div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}><button type="button" data-testid={'req-again-' + r.id} className="att-mini att-mini-or" onClick={() => resolveReq(r.id, 'again')}>{t('reqSearchAgain', lang)}</button><button type="button" data-testid={'req-close-' + r.id} className="att-mini att-mini-ghost" onClick={() => resolveReq(r.id, 'close')}>{t('reqClose', lang)}</button></div></>
                    : (() => {
                        const mine = String(r.parent || '').toLowerCase();
                        const pool: KidLike[] = kids.filter(x => (x.guardianEmail || '').toLowerCase() !== mine).map(x => { const ci: any = clsOf(x.cls); return { id: x.id, nameAr: x.name.ar, nameEn: x.name.en, bdayIso: x.bdayIso, stage: String(ci.stage || ''), year: Number(ci.year || 0), fam: famNameOf(x.cls) }; });
                        const nowY = new Date().getFullYear();
                        const q2 = (reqAttachQ[r.id] || '').trim();
                        const autoM = matchKids(r.kidName, pool, nowY, { max: 5 });
                        const manM = q2 ? matchKids(q2, pool, nowY, { max: 6, min: 0.6, nameOnly: true }) : [];
                        const row = (m: Match) => { const x = kids.find(k => k.id === m.id); if (!x) return null; const ci: any = clsOf(x.cls); const st = String(ci.stage || '—') + (ci.year && ci.stage !== 'حضانة' ? ' ' + num(ci.year, lang) : ci.stage === 'حضانة' ? ' ١' : '');
                            const mk = (s: string) => s === 'ok' ? ' ✓' : s === 'near' ? ' ~' : '';
                            return <div key={m.id} data-testid={'req-match-' + r.id + '-' + m.id} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                <span className="att-dot" style={{ background: ci.color }} />
                                <div style={{ flex: 1, minWidth: 0, fontSize: 13.5 }}><b>{x.name[lang]}</b> <span style={{ color: 'var(--muted)', fontSize: 11.5 }}>{t('reqMatchPct', lang)} {num(m.pct, lang)}٪</span>
                                    <div style={{ color: 'var(--muted)', fontSize: 12 }}>{lang === 'ar' ? 'السن' : 'Age'}: {isNaN(m.age) ? '—' : num(m.age, lang)}{mk(m.ageState)} · {lang === 'ar' ? 'المرحلة' : 'Stage'}: {st}{mk(m.stageState)}</div>
                                    <div style={{ color: 'var(--muted)', fontSize: 12 }}>{t('reqFamL', lang)}: {famNameOf(x.cls) || '—'}{mk(m.famState)}</div></div>
                                <button type="button" className="att-mini att-mini-or" data-testid={'req-attach-' + r.id + '-' + x.id} onClick={() => proposeKid(r.id, x)}>{t('reqAttachBtn', lang)}</button>
                            </div>; };
                        return <>
                            <div className="att-sub" style={{ margin: 0, fontWeight: 700 }}>{t('reqMatchesT', lang)}</div>
                            {autoM.length === 0 && <div className="att-sub" style={{ margin: 0 }}>{t('reqNoMatchAuto', lang)}</div>}
                            {autoM.map(row)}
                            <div className="att-field" style={{ margin: 0 }}><input data-testid={'req-attach-q-' + r.id} placeholder={t('reqAttachPh', lang)} value={reqAttachQ[r.id] || ''} onChange={e => setReqAttachQ({ ...reqAttachQ, [r.id]: e.target.value })} /></div>
                            {q2 && manM.length === 0 && <div className="att-sub" style={{ margin: 0 }}>{t('reqNoMatchAuto', lang)}</div>}
                            {manM.map(row)}
                        </>;
                    })()}
                </>}
            </div>)}
        </div>}
        <DataCheckPanel kids={kids} attRows={attRows as any} lang={lang} clsInfo={(id: string) => ({ name: clsOf(id).name, color: clsOf(id).color })} num={(n: number | string) => num(n, lang)} who={session ? (session.name || session.username) : ''}
            onOpenKids={() => setAdminView('kids')} onOpenDay={(d: string) => { setAttKind('school'); setViewDate(d); setAdminView('home'); navigate('/'); }} part="checks" />
    </AdminScreen>;
    const eventsScreen = <AdminScreen lang={lang} onBack={() => setAdminView('home')} titleKey="tileEvents" subKey="eventsSub">
        {session && schedD ? <EventsPage lang={lang} call={(a2, p2) => apiCall(a2, { token: session.token, ...(p2 || {}) })} role={role || ''} mine={schedD.mine} classes={clsList as any} kids={kids as any} fam={schedD.fam} svcTypes={svcTypes} stages={STAGE_NAMES as any} today={schedD.today} exc={schedD.exc as any} renderDate={(v: string, on: (x: string) => void) => <DateInput value={v} onChange={e => on(e.target.value)} />} />
            : <div className="att-sub" style={{ textAlign: 'center', padding: 14 }}>...</div>}
    </AdminScreen>;
    const adminHome = <div className="att-shell">
        <div>
            <div className="att-title" style={{ fontSize: 20 }}>{t('adminPanel', lang)}</div>
            <div className="att-sub">{t('adminSub', lang)}</div>
        </div>
        {(() => {
            const shown = adminTiles.filter(tile => role === 'admin' || ((tile.id === 'users' || tile.id === 'assign' || tile.id === 'compaccess') && (!!session?.leader || !!session?.perms?.['users'] || !session)) || (tile.id === 'families' && !!session?.perms?.['nurseryFam']) || (tile.id === 'events' && !!session?.leader));
            const groups: { k: string; ar: string; en: string; ids: string[] }[] = [
                { k: 'p', ar: 'الأطفال والأسر', en: 'Kids and families', ids: ['kids', 'families', 'assign', 'bdays'] },
                { k: 's', ar: 'الخدمة', en: 'Service', ids: ['svcs', 'follow', 'dcheck', 'events', 'srvatt', 'points'] },
                { k: 'a', ar: 'الحسابات', en: 'Accounts', ids: ['users', 'compaccess', 'perms'] },
                { k: 'y', ar: 'النظام', en: 'System', ids: ['reports', 'broadcast', 'names', 'settings'] },
            ];
            const rest = shown.filter(x => !groups.some(g => g.ids.includes(x.id as string)));
            const gs = (rest.length ? [...groups, { k: 'o', ar: 'أخرى', en: 'Other', ids: rest.map(x => x.id as string) }] : groups).filter(g => shown.some(x => g.ids.includes(x.id as string)));
            const q = admQ.trim().toLowerCase();
            const match = (x: typeof shown[number]) => !q || (T[x.key] as any).ar.toLowerCase().includes(q) || (T[x.key] as any).en.toLowerCase().includes(q);
            const go = (id: any) => setAdminView(id);
            const search = <div className="adm-search"><span className="adm-search-ic">{I.search}</span><input data-testid="adm-search" value={admQ} onChange={e => setAdmQ(e.target.value)} placeholder={lang === 'ar' ? 'دوّر في الإعدادات...' : 'Search...'} />{admQ && <button type="button" className="adm-search-x" onClick={() => setAdmQ('')}>×</button>}</div>;
            const tileBtn = (tile: typeof shown[number], big?: boolean) => <button key={tile.id} type="button" className={big ? 'att-tile att-tile-btn adm-big' : 'att-tile att-tile-btn'} onClick={() => go(tile.id)}>
                <div className="att-tile-ic" style={{ background: tile.bg }}>{tile.icon}</div>
                <div className="att-tile-t">{t(tile.key, lang)}</div>
            </button>;
            const chips = [{ k: 'all', ar: 'الكل', en: 'All', n: shown.length }, ...gs.map(g => ({ k: g.k, ar: g.ar, en: g.en, n: shown.filter(x => g.ids.includes(x.id as string)).length }))];
            const gi = (x: typeof shown[number]) => { const n = gs.findIndex(g => g.ids.includes(x.id as string)); return n < 0 ? 99 : n; };
            const list = shown.filter(x => match(x) && (admChip === 'all' || (gs.find(g => g.k === admChip) || { ids: [] as string[] }).ids.includes(x.id as string))).sort((x, y) => gi(x) - gi(y));
            return <>
                {search}
                <div className="att-chips adm-chips" data-testid="adm-chips">{chips.map(c => <button key={c.k} type="button" className={admChip === c.k ? 'att-chip on' : 'att-chip'} onClick={() => setAdmChip(c.k)}>{lang === 'ar' ? c.ar : c.en} ({num(c.n, lang)})</button>)}</div>
                <div className="att-tiles att-tiles-9 adm-grid">{list.map(x => tileBtn(x, true))}</div>
                {!list.length && <div className="att-sub" style={{ textAlign: 'center', padding: 14 }}>{t('noSearchResults', lang)}</div>}
            </>;
        })()}
        {/* «شيل سجل عمليات عند ادمن ملهوش لازمه»: the operations log is no
            longer shown in the admin UI. The backend auditLog writes stay
            untouched in the sheet for review — display only was removed. */}
    </div>;

    // ---- Admin: manage service types ----
    const svcShown = svcTypes.filter(s2 => aqm(s2.name));
    const svcBulk = async (mode: 'archive' | 'restore') => {
        const ids = svcSelIds.filter(id => { const x = svcTypes.find(y => y.id === id); return !!x && (mode === 'archive' ? !x.archived : !!x.archived); });
        if (!ids.length || svcBusy) return;
        const ar = lang === 'ar';
        if (!window.confirm(mode === 'archive' ? (ar ? `هتحذف/تؤرشف ${num(ids.length, lang)} نوع خدمة (اللي ليه سجلات بيتأرشف وسجلاته تفضل). متأكد؟` : `Delete/archive ${ids.length} service types (types with records are archived and the records stay)? Sure?`) : (ar ? `هترجّع ${num(ids.length, lang)} نوع خدمة. متأكد؟` : `Restore ${ids.length} service types? Sure?`))) return;
        setSvcBusy(true); setSvcErr('');
        let failed = 0;
        for (const id of ids) {
            if (session) {
                const r = mode === 'archive' ? await apiCall('deleteServiceType', { token: session.token, id }).catch(() => null) : await apiCall('editServiceType', { token: session.token, id, archived: false }).catch(() => null);
                if (!r || !r.ok) { failed++; continue; }
                if (mode === 'archive') { if (r.archived) setSvcTypes(ts2 => ts2.map(x => x.id === id ? { ...x, archived: true } : x)); else setSvcTypes(ts2 => ts2.filter(x => x.id !== id)); }
                else setSvcTypes(ts2 => ts2.map(x => x.id === id ? { ...x, archived: false } : x));
            } else if (mode === 'archive') setSvcTypes(ts2 => ts2.filter(x => x.id !== id));
            else setSvcTypes(ts2 => ts2.map(x => x.id === id ? { ...x, archived: false } : x));
        }
        setSvcBusy(false);
        if (failed) setSvcErr(t('delErr', lang) + ` (${num(failed, lang)})`); else { setSvcSel(false); setSvcSelIds([]); }
    };
    const svcTypesScreen = <AdminScreen lang={lang} onBack={() => setAdminView('home')} titleKey="tileSvcTypes" subKey="svcSub">
        {svcErr && <div className="att-banner">{I.warn}<div style={{ flex: 1 }}>{svcErr}</div></div>}
        <div className="att-card" style={{ display: 'flex', flexDirection: 'column', gap: 10, border: '1.5px dashed var(--line)' }}>
            <button type="button" className="att-btn att-btn-orange" style={{ padding: '10px 14px', fontSize: 14 }} onClick={() => setSvcAddOpen(o => !o)}>{I.plus}{t('addSvcBtn', lang)}<span style={{ marginInlineStart: 8 }}>{svcAddOpen ? '▲' : '▼'}</span></button>
            {svcAddOpen && <>
            {reqHint(lang)}
            <div {...rbF('sv.name')} style={{ margin: 0 }}><label>{t('svcNamePh', lang)}{REQ}</label><input value={svcForm} onChange={e => setSvcForm(e.target.value)} /></div>
            <button type="button" className="att-btn att-btn-orange" onClick={() => { if (!reqCheck([['sv.name', 'اسم نوع الخدمة', 'Service type name', !!svcForm.trim()]], lang)) return; askConfirm('add', async () => {
                const nm = svcForm.trim(); if (!nm) return;
                if (session) { const r = await runMut('addServiceType', { name: nm }, false); if (!r) return; setSvcTypes(ts2 => [...ts2, { id: r.id, name: nm }]); }
                setSvcForm('');
            }, svcForm.trim() ? (lang === 'ar' ? `هتضيف نوع الخدمة «${svcForm.trim()}». متأكد؟` : `Add the service type '${svcForm.trim()}'?`) : null); }}>{I.plus} {t('addSvcBtn', lang)}</button>
            </>}
        </div>
        {aqBox}
        {!svcSel
            ? (svcShown.length > 1 ? <button type="button" className="att-mini att-mini-ghost" style={{ width: '100%', padding: '10px' }} onClick={() => { setSvcSel(true); setSvcSelIds([]); }}>{lang === 'ar' ? 'تحديد عدة أنواع' : 'Select several types'}</button> : null)
            : <div className="att-card" style={{ display: 'flex', flexDirection: 'column', gap: 8, border: '1.5px solid var(--orange)' }}>
                <div style={{ fontWeight: 800, fontSize: 14 }}>{lang === 'ar' ? `اتحدد ${num(svcSelIds.length, lang)} من ${num(svcShown.length, lang)}` : `${svcSelIds.length} of ${svcShown.length} selected`}</div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <button type="button" className="att-mini att-mini-ghost" onClick={() => setSvcSelIds(svcSelIds.length === svcShown.length ? [] : svcShown.map(x => x.id))}>{svcSelIds.length === svcShown.length && svcShown.length > 0 ? (lang === 'ar' ? 'إلغاء تحديد الكل' : 'Clear all') : (lang === 'ar' ? `تحديد الكل (${num(svcShown.length, lang)})` : `Select all (${svcShown.length})`)}</button>
                    <button type="button" className="att-mini att-mini-ghost" onClick={() => { setSvcSel(false); setSvcSelIds([]); }}>{t('cancel', lang)}</button>
                </div>
                <button type="button" className="att-btn" style={{ background: 'var(--red)', color: '#fff', opacity: svcSelIds.some(id => svcTypes.find(y => y.id === id && !y.archived)) && !svcBusy ? 1 : .45 }} disabled={svcBusy || !svcSelIds.some(id => svcTypes.find(y => y.id === id && !y.archived))} onClick={() => svcBulk('archive')}>{I.trash}{lang === 'ar' ? `حذف / أرشفة المحدد` : 'Delete / archive selected'}</button>
                <button type="button" className="att-btn att-btn-orange" style={{ opacity: svcSelIds.some(id => svcTypes.find(y => y.id === id && y.archived)) && !svcBusy ? 1 : .45 }} disabled={svcBusy || !svcSelIds.some(id => svcTypes.find(y => y.id === id && y.archived))} onClick={() => svcBulk('restore')}>{lang === 'ar' ? 'استرجاع المحدد' : 'Restore selected'}</button>
            </div>}
        {svcShown.map(s2 => {
            const recCount = s2.id === 'hymn'
                ? Object.keys(hymnAtt).reduce((n, kid2) => n + (hymnAtt[kid2] || []).length, 0)
                : attRows.filter(r => (r[3] || 'school') === s2.id).length;
            const editing = svcEdit === s2.id;
            const sPicked = svcSelIds.includes(s2.id);
            return <div className="att-card" key={s2.id} style={{ display: 'flex', flexDirection: 'column', gap: 8, opacity: s2.archived ? 0.65 : 1, ...(svcSel && sPicked ? { border: '1.5px solid var(--orange)' } : {}) }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, ...(svcSel ? { cursor: 'pointer' } : {}) }} {...(svcSel ? { onClick: () => setSvcSelIds(a2 => a2.includes(s2.id) ? a2.filter(x => x !== s2.id) : [...a2, s2.id]) } : {})}>
                    {svcSel && <span aria-hidden="true" style={{ flexShrink: 0, width: 22, height: 22, borderRadius: 7, border: '2px solid ' + (sPicked ? 'var(--orange)' : 'var(--muted)'), background: sPicked ? 'var(--orange)' : 'transparent', color: '#fff', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, fontWeight: 900 }}>{sPicked ? '✓' : ''}</span>}
                    <span className="att-tile-ic" style={{ background: s2.id === 'hymn' ? '#F1ECFA' : '#E8F5EE', color: s2.id === 'hymn' ? 'var(--orange)' : 'var(--green)', width: 38, height: 38, flexShrink: 0 }}>{s2.id === 'hymn' ? I.music : I.church}</span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontWeight: 800, fontSize: 15 }}>{nm('svc', s2.id, s2.name, lang)}{s2.archived ? ` · ${t('svcArchivedB', lang)}` : ''}</div>
                        <div className="att-sub">{num(recCount, lang)} {t('svcRecordsN', lang)}</div>
                    </div>
                    {!editing && !svcSel && <button type="button" className="att-mini att-mini-ghost" onClick={() => { setSvcEdit(s2.id); setSvcDraft(s2.name); }}>{I.pencil}</button>}
                    {!editing && !svcSel && (s2.archived
                        ? <button type="button" className="att-mini" onClick={async () => { if (session) { const r = await runMut('editServiceType', { id: s2.id, archived: false }); if (!r) return; } setSvcTypes(ts2 => ts2.map(x => x.id === s2.id ? { ...x, archived: false } : x)); }}>{t('svcRestoreB', lang)}</button>
                        : <button type="button" className="att-mini att-mini-ghost" style={{ color: 'var(--red)' }} onClick={() => setConfirmDel({ kind: 'svc', id: s2.id, name: s2.name, count: recCount })}>{I.trash}</button>)}
                </div>
                {editing && <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <div {...rbF('sv.edit.' + s2.id)} style={{ margin: 0, flex: 1 }}><input value={svcDraft} onChange={e => setSvcDraft(e.target.value)} /></div>
                    <button type="button" className="att-mini" style={{ background: 'var(--green)', color: '#fff' }} onClick={async () => { const nm = svcDraft.trim(); if (!reqCheck([['sv.edit.' + s2.id, 'اسم نوع الخدمة', 'Service type name', !!nm]], lang)) return; if (session) { const r = await runMut('editServiceType', { id: s2.id, name: nm }); if (!r) return; } setSvcTypes(ts2 => ts2.map(x => x.id === s2.id ? { ...x, name: nm } : x)); setSvcEdit(null); }}>{I.check}</button>
                    <button type="button" className="att-mini att-mini-ghost" onClick={() => setSvcEdit(null)}>{I.back}</button>
                </div>}
            </div>;
        })}
    </AdminScreen>;

    const saveNameEn = async (kind: string, key: string, en: string): Promise<boolean> => {
        if (session) { const r = await runMut('nameEnSet', { kind, key, en }, false); if (!r) return false; }
        NAMES_EN = { ...NAMES_EN, [kind + ':' + key]: en };
        if (kind === 'class') { const upd = (cs: any[]) => cs.map(c => c.id === key ? { ...c, name: { ...c.name, en: nm('class', key, c.name.ar, 'en') } } : c); setClsList(upd as any); CLASSES_LIVE = upd(CLASSES_LIVE as any) as any; }
        setNamesV(n => n + 1);
        return true;
    };
    const nmDraft = (kind: string, key: string, en: string, old: string) => { const d = nmDrafts.current; if (en.trim() === old.trim()) delete d[kind + ':' + key]; else d[kind + ':' + key] = { kind, key, en: en.trim(), old }; setNmTick(x => x + 1); };
    const nmCount = Object.keys(nmDrafts.current).length;
    const nmSaveAll = async () => { setNmBusy(true); for (const d of (Object.values(nmDrafts.current) as { kind: string; key: string; en: string; old: string }[])) { if (await saveNameEn(d.kind, d.key, d.en)) delete nmDrafts.current[d.kind + ':' + d.key]; } setNmBusy(false); setNmTick(x => x + 1); };
    const namesScreen = <AdminScreen lang={lang} onBack={() => setAdminView('home')} titleKey="tileNamesEn" subKey="namesEnSub">
        {aqBox}
        <div className="att-card"><div className="att-title" style={{ fontSize: 15, marginBottom: 6 }}>{t('namesFam', lang)}</div>
            {clsList.filter((c: any) => aqm(c.name.ar, c.name.en)).map((c: any) => <NameEnRow key={c.id} ar={c.name.ar} value={NAMES_EN['class:' + c.id] || ''} lang={lang} onDraft={en => nmDraft('class', c.id, en, NAMES_EN['class:' + c.id] || '')} />)}</div>
        <div className="att-card"><div className="att-title" style={{ fontSize: 15, marginBottom: 6 }}>{t('namesSvc', lang)}</div>
            {svcTypes.filter(s2 => !s2.archived && aqm(s2.name)).map(s2 => <NameEnRow key={s2.id} ar={s2.name} value={NAMES_EN['svc:' + s2.id] || ''} lang={lang} onDraft={en => nmDraft('svc', s2.id, en, NAMES_EN['svc:' + s2.id] || '')} />)}</div>
        <div className="att-card"><div className="att-title" style={{ fontSize: 15, marginBottom: 6 }}>{t('namesComp', lang)}</div>
            {aqm(compName) && <NameEnRow key="main" ar={compName} value={NAMES_EN['comp:main'] || ''} lang={lang} onDraft={en => nmDraft('comp', 'main', en, NAMES_EN['comp:main'] || '')} />}
            {comps.filter(c => c.id !== 'main' && aqm(c.name)).map(c => <NameEnRow key={c.id} ar={c.name} value={NAMES_EN['comp:' + c.id] || ''} lang={lang} onDraft={en => nmDraft('comp', c.id, en, NAMES_EN['comp:' + c.id] || '')} />)}</div>
        {hymns.length > 0 && <div className="att-card"><div className="att-title" style={{ fontSize: 15, marginBottom: 6 }}>{lang === 'ar' ? 'الألحان' : 'Hymns'}</div>
            {hymns.filter(h => aqm(h.name)).map(h => <NameEnRow key={h.id} ar={h.name} value={NAMES_EN['hymn:' + h.id] || ''} lang={lang} onDraft={en => nmDraft('hymn', h.id, en, NAMES_EN['hymn:' + h.id] || '')} />)}</div>}
        {hymnLessons.length > 0 && <div className="att-card"><div className="att-title" style={{ fontSize: 15, marginBottom: 6 }}>{t('namesLesson', lang)}</div>
            {hymnLessons.filter(l => aqm(l)).map(l => <NameEnRow key={l} ar={l} value={NAMES_EN['lesson:' + l] || ''} lang={lang} onDraft={en => nmDraft('lesson', l, en, NAMES_EN['lesson:' + l] || '')} />)}</div>}
        <div style={{ position: 'sticky', bottom: 8, zIndex: 5 }}><button type="button" className="att-btn att-btn-orange" disabled={!nmCount || nmBusy} style={{ width: '100%', opacity: nmCount ? 1 : .55 }} onClick={nmSaveAll}>{nmBusy ? t('saving', lang) : (lang === 'ar' ? (nmCount ? `حفظ (${num(nmCount, lang)})` : 'حفظ') : (nmCount ? `Save (${nmCount})` : 'Save'))}</button></div>
    </AdminScreen>;

    // ---- Admin: family teacher assignments (one teacher per family per meeting type) ----
    // v51: draft-and-Save like competition access. Chips change a local draft; one «حفظ» sends every change.
    const asKey = (c: string, k: string, tc: string) => c + '\u0001' + k + '\u0001' + tc;
    const asServer = (c: string, k: string, tc: string) => famTeachers.find(x => x.cls === c && x.kind === k && x.teacher === tc);
    const asState = (c: string, k: string, tc: string): { on: boolean; perms: string } => { const d = asDraft[asKey(c, k, tc)]; if (d) return d; const sv = asServer(c, k, tc); return { on: !!sv, perms: sv ? (sv.perms || 'all') : 'all' }; };
    const asSet = (c: string, k: string, tc: string, on: boolean, perms: string) => setAsDraft(d => { const n = { ...d }; const sv = asServer(c, k, tc); const key = asKey(c, k, tc); const same = on === !!sv && (!on || perms === (sv ? (sv.perms || 'all') : 'all')); if (same) delete n[key]; else n[key] = { on, perms }; return n; });
    const asCount = Object.keys(asDraft).length;
    const asSave = async () => {
        if (!asCount || asSaving) return; setAsSaving(true);
        const left: Record<string, { on: boolean; perms: string }> = {}; let bad = 0;
        for (const key of Object.keys(asDraft)) {
            const [c, k, tc] = key.split('\u0001'); const d = asDraft[key];
            if (session) { const r = await runMut('famTeacherSet', d.on ? { cls: c, kind: k, teacher: tc, perms: d.perms === 'all' ? 'all' : d.perms.split(',') } : { cls: c, kind: k, teacher: tc, remove: true }, false); if (!r) { left[key] = d; bad++; continue; } }
            setFamTeachers(ft => { const rest = ft.filter(x => !(x.cls === c && x.kind === k && x.teacher === tc)); return d.on ? [...rest, { cls: c, kind: k, teacher: tc, perms: d.perms }] : rest; });
        }
        setAsDraft(left); setAsSaving(false); if (bad) window.alert(lang === 'ar' ? `${num(bad, lang)} تغيير ماتحفظش، جرب تاني` : `${bad} change(s) were not saved, try again`);
    };
    React.useEffect(() => { if (!asCount) return; const h = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ''; }; window.addEventListener('beforeunload', h); return () => window.removeEventListener('beforeunload', h); }, [asCount]);
    const assignScreen = (() => {
        const ar = lang === 'ar';
        const teachers = users.filter(u => u.role === 'servant' && !u.blocked);
        const famPermKeys: (keyof Perms)[] = ['viewAtt', 'recAtt', 'guardian', 'notes', 'coins'];
        const multiOk = !session || session.role === 'admin' || !!session.leader;
        const list = clsList.filter(c => aqm(c.name[lang], c.name.ar + ' ' + c.name.en, famTeachers.filter(x => x.cls === c.id).map(x => { const u = users.find(z => z.id === x.teacher); return (u ? u.name.ar + ' ' + u.name.en : '') + ' ' + x.teacher; }).join(' ')));
        return <AdminScreen lang={lang} onBack={() => { if (asCount && !window.confirm(ar ? 'فيه تغييرات لسه ما اتحفظتش. تخرج من غير حفظ؟' : 'You have unsaved changes. Leave without saving?')) return; setAdminView('home'); }} titleKey="tileAssign" subKey="assignSub">
            {aqBox}
            {list.map(c => {
                const dirtyFam = Object.keys(asDraft).some(k => k.startsWith(c.id + '\u0001'));
                return <div className="att-card" key={c.id} style={{ display: 'flex', flexDirection: 'column', gap: 4, padding: '10px 12px', ...(dirtyFam ? { border: '1.5px solid var(--orange)' } : {}) }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span className="att-dot" style={{ background: c.color, width: 15, height: 15 }} />
                        <div style={{ fontWeight: 800, fontSize: 14.5, flex: 1, minWidth: 0 }}>{c.name[lang]}{dirtyFam && <span style={{ marginInlineStart: 6, fontSize: 11, fontWeight: 800, color: 'var(--orange)' }}>{ar ? '● غير محفوظ' : '● unsaved'}</span>}</div>
                        <div style={{ fontSize: 11, color: 'var(--muted)' }}>{num(kids.filter(k => k.cls === c.id).length, lang)} {t('kidsCount2', lang)}</div>
                    </div>
                    {(['school', 'hymn'] as const).map(kind => {
                        const sk = c.id + '|' + kind;
                        const names = (id: string) => { const u = users.find(x => x.id === id); return u ? u.name[lang] : id; };
                        const serverIds = famTeachers.filter(x => x.cls === c.id && x.kind === kind).map(x => x.teacher);
                        const draftIds = Object.keys(asDraft).filter(k => k.startsWith(c.id + '\u0001' + kind + '\u0001')).map(k => k.split('\u0001')[2]);
                        const ids = Array.from(new Set([...serverIds, ...draftIds]));
                        const open = asOpen === sk; const pk = asPerm === sk;
                        const q = asQ.trim().toLowerCase();
                        const pickList = teachers.filter(u => !q || (u.name.ar + ' ' + u.name.en + ' ' + u.id).toLowerCase().includes(q));
                        return <div key={kind} style={{ display: 'flex', flexDirection: 'column', gap: 4, paddingTop: 4, borderTop: '1px solid var(--line)' }}>
                            <div className="att-sub" style={{ fontWeight: 800, margin: 0 }}>{kind === 'school' ? t('attKindSchool', lang) : t('attKindHymn', lang)}</div>
                            <div className="att-chips" style={{ flexWrap: 'wrap', gap: 6 }}>
                                {ids.length === 0 && <span className="att-sub" style={{ margin: 0 }}>{ar ? 'لسه مفيش أستاذ' : 'No teacher yet'}</span>}
                                {ids.map(tc => { const st = asState(c.id, kind, tc); const dirty = asKey(c.id, kind, tc) in asDraft; return <button key={tc} type="button" className={dirty ? (st.on ? 'att-chip pend-on' : 'att-chip pend-off') : (st.on ? 'att-chip on' : 'att-chip')} onClick={() => asSet(c.id, kind, tc, !st.on, st.perms)}>{names(tc)}{st.on && st.perms !== 'all' ? ' ·' : ''}</button>; })}
                            </div>
                            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                                <button type="button" className="att-mini att-mini-ghost" onClick={() => { setAsOpen(open ? null : sk); setAsQ(''); setAsPerm(null); }}>{open ? (ar ? 'إخفاء القائمة' : 'Hide list') : (ar ? '+ إضافة / تغيير أساتذة' : '+ Add / change teachers')}</button>
                                {ids.some(tc => asState(c.id, kind, tc).on) && <button type="button" className="att-mini att-mini-ghost" onClick={() => { setAsPerm(pk ? null : sk); setAsOpen(null); }}>{pk ? (ar ? 'إخفاء الصلاحيات' : 'Hide powers') : (ar ? 'الصلاحيات' : 'Powers')}</button>}
                            </div>
                            {open && <div style={{ display: 'flex', flexDirection: 'column', gap: 8, border: '1px solid var(--line)', borderRadius: 12, padding: 10 }}>
                                <div className="att-search">{I.search}<input value={asQ} onChange={e => setAsQ(e.target.value)} placeholder={ar ? 'دوّر على أستاذ…' : 'Find a teacher…'} /></div>
                                <div className="att-chips" style={{ flexWrap: 'wrap', gap: 10, maxHeight: 260, overflowY: 'auto' }}>
                                    {pickList.map(u => { const st = asState(c.id, kind, u.id); const otherFam = !u.leader && famTeachers.some(x => x.teacher === u.id && x.cls !== c.id); const leaderOut = !!u.leader && !!u.leaderStage && !!u.leaderSex && !(u.leaderStage === (c as any).stage && (u.leaderStage === 'شباب' || u.leaderSex === (c as any).sex)); const blocked = !st.on && (leaderOut || (otherFam && !multiOk)); const dirty = asKey(c.id, kind, u.id) in asDraft;
                                        return <button key={u.id} type="button" disabled={blocked} style={blocked ? { opacity: .4 } : undefined} className={dirty ? (st.on ? 'att-chip pend-on' : 'att-chip pend-off') : (st.on ? 'att-chip on' : 'att-chip')} onClick={() => asSet(c.id, kind, u.id, !st.on, st.perms)}>{u.name[lang]}{otherFam && multiOk && !st.on ? ' · ' + famTeachers.filter(x => x.teacher === u.id && x.cls !== c.id).map(x => clsOf(x.cls).name[lang]).join(' + ') : ''}{leaderOut && !st.on ? ' · ' + t('leaderScopeBusy', lang) : ''}</button>; })}
                                </div>
                            </div>}
                            {pk && <div style={{ display: 'flex', flexDirection: 'column', gap: 10, border: '1px solid var(--line)', borderRadius: 12, padding: 10 }}>
                                {ids.filter(tc => asState(c.id, kind, tc).on).map(tc => { const st = asState(c.id, kind, tc); const isAll = st.perms === 'all'; const pset = isAll ? [] : st.perms.split(',');
                                    return <div key={tc} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                                        <b style={{ fontSize: 13 }}>{names(tc)}</b>
                                        <div className="att-chips" style={{ flexWrap: 'wrap', gap: 8 }}>
                                            <button type="button" className={isAll ? 'att-chip on' : 'att-chip'} onClick={() => asSet(c.id, kind, tc, true, 'all')}>{t('permAll', lang)}</button>
                                            {famPermKeys.map(p => { const on = !isAll && pset.indexOf(p) !== -1; return <button key={p} type="button" className={on ? 'att-chip on' : 'att-chip'} onClick={() => { const base = isAll ? [] : pset.slice(); const next = on ? base.filter(x => x !== p) : [...base, p]; if (!next.length) return; asSet(c.id, kind, tc, true, next.join(',')); }}>{t(('perm_' + p) as any, lang)}</button>; })}
                                        </div>
                                    </div>; })}
                            </div>}
                        </div>;
                    })}
                </div>;
            })}
            {asCount > 0 && <div className="att-savebar">
                <div className="att-savecount"><b>{num(asCount, lang)}</b> {ar ? 'تغيير غير محفوظ' : 'unsaved changes'}</div>
                <div style={{ display: 'flex', gap: 8, flex: '0 0 auto' }}>
                    <button type="button" className="att-mini att-mini-ghost" disabled={asSaving} onClick={() => setAsDraft({})}>{ar ? 'تجاهل' : 'Discard'}</button>
                    <button type="button" className="att-btn att-btn-orange" disabled={asSaving} style={{ opacity: asSaving ? 0.6 : 1, flex: '0 0 auto', width: 'auto', padding: '10px 22px' }} onClick={asSave}>{asSaving ? (ar ? 'جاري الحفظ…' : 'Saving…') : (ar ? 'حفظ' : 'Save')}</button>
                </div>
            </div>}
        </AdminScreen>;
    })();

    // ---- Admin: competition access (per-teacher extra families he can SEE in
    // the competition). Admin grants any family; an أمين خدمة only families
    // inside his stage+branch — the server re-checks every compAccessSet call.
    // v50: chips change a local draft only (nothing is sent per tap). «حفظ» sends every change in ONE compAccessBulk call;
    // «تجاهل» drops the draft. A failed save keeps the draft so he can retry.
    const caKey = (t: string, c: string) => t + '\u0001' + c;
    const caOn = (t: string, c: string) => { const k = caKey(t, c); return k in caDraft ? caDraft[k] : compAccess.some(x => x.teacher === t && x.cls === c); };
    const caApply = (pairs: { teacher: string; cls: string; grant: boolean }[]) => {
        if (!pairs.length) return;
        setCaDraft(d => { const n = { ...d }; pairs.forEach(p => { const k = caKey(p.teacher, p.cls); const server = compAccess.some(x => x.teacher === p.teacher && x.cls === p.cls); if (p.grant === server) delete n[k]; else n[k] = p.grant; }); return n; });
    };
    const caCount = Object.keys(caDraft).length;
    const caSave = async () => {
        if (!caCount || caSaving) return;
        const items = Object.keys(caDraft).map(k => { const [teacher, cls] = k.split('\u0001'); return { teacher, cls, grant: caDraft[k] }; });
        setCaSaving(true);
        try {
            const r = await runMut('compAccessBulk', { items });
            if (r) { setCompAccess(ca => { let n = ca.slice(); items.forEach(p => { n = n.filter(x => !(x.teacher === p.teacher && x.cls === p.cls)); if (p.grant) n.push({ teacher: p.teacher, cls: p.cls }); }); return n; }); setCaDraft({}); }
        } finally { setCaSaving(false); }
    };
    React.useEffect(() => {
        if (!caCount) return;
        const h = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ''; };
        window.addEventListener('beforeunload', h); return () => window.removeEventListener('beforeunload', h);
    }, [caCount]);
    const compAccessScreen = (() => {
        const ar = lang === 'ar';
        const myScope: any[] = role === 'admin' ? clsList : visibleClasses;
        const rows = users.filter(u => u.role === 'servant' && !u.blocked && !u.leader && aqm(u.name[lang], u.id)).map(u => {
            const assigned = famTeachers.filter(x => x.teacher === u.id).map(x => x.cls);
            const grantedHere = myScope.filter((v: any) => caOn(u.id, v.id)).map((v: any) => v.id);
            const grantable = myScope.filter((c: any) => famComplete(c) && assigned.indexOf(c.id) === -1);
            return { u, assigned, grantedHere, grantable };
        }).filter(r => role === 'admin' || r.grantable.length || r.grantedHere.length);
        const allIds = rows.map(r => r.u.id);
        const setFor = (r: any, on: boolean) => caApply((on ? r.grantable.filter((c: any) => r.grantedHere.indexOf(c.id) === -1).map((c: any) => c.id) : r.grantedHere).map((cid: string) => ({ teacher: r.u.id, cls: cid, grant: on })));
        const chosen = rows.filter(r => caSelT.includes(r.u.id));
        const toggleT = (id: string) => setCaSelT(a => a.includes(id) ? a.filter(x => x !== id) : [...a, id]);
        const stopSel = () => { setCaSel(false); setCaSelT([]); };
        return <AdminScreen lang={lang} onBack={() => { if (caCount && !window.confirm(ar ? 'فيه تغييرات لسه ما اتحفظتش. تخرج من غير حفظ؟' : 'You have unsaved changes. Leave without saving?')) return; setAdminView('home'); }} titleKey="tileCompAccess" subKey="compAccessSub">
        {aqBox}
        {!caSel
            ? (rows.length > 1 ? <button type="button" className="att-mini att-mini-ghost" style={{ width: '100%', padding: '10px' }} onClick={() => { setCaSel(true); setCaSelT([]); }}>{ar ? 'تحديد عدة أساتذة' : 'Select several teachers'}</button> : null)
            : <div className="att-card" style={{ display: 'flex', flexDirection: 'column', gap: 8, border: '1.5px solid var(--orange)' }}>
                <div style={{ fontWeight: 800, fontSize: 14 }}>{ar ? `اتحدد ${num(caSelT.length, lang)} من ${num(rows.length, lang)}` : `${caSelT.length} of ${rows.length} selected`}</div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <button type="button" className="att-mini att-mini-ghost" onClick={() => setCaSelT(caSelT.length === rows.length ? [] : allIds.slice())}>{caSelT.length === rows.length && rows.length > 0 ? (ar ? 'إلغاء تحديد الكل' : 'Clear all') : (ar ? `تحديد الكل (${num(rows.length, lang)})` : `Select all (${rows.length})`)}</button>
                    <button type="button" className="att-mini att-mini-ghost" onClick={stopSel}>{t('cancel', lang)}</button>
                </div>
                <button type="button" className="att-btn" style={{ background: 'var(--orange)', color: '#fff', opacity: chosen.length ? 1 : .45 }} disabled={!chosen.length} onClick={() => { chosen.forEach(r => setFor(r, true)); }}>{ar ? `إعطاء كل الأسر للمحدد (${num(chosen.length, lang)})` : `Give all families to selected (${chosen.length})`}</button>
                <button type="button" className="att-mini att-mini-red" style={{ padding: '10px', opacity: chosen.length ? 1 : .45 }} disabled={!chosen.length} onClick={() => { chosen.forEach(r => setFor(r, false)); }}>{ar ? 'إزالة كل الصلاحيات من المحدد' : 'Remove all access from selected'}</button>
            </div>}
        {rows.map(r => {
            const { u, assigned, grantable } = r;
            const picked = caSelT.includes(u.id);
            const allOn = grantable.length > 0 && grantable.every((c: any) => r.grantedHere.indexOf(c.id) !== -1);
            const tDirty = Object.keys(caDraft).some(k => k.startsWith(u.id + '\u0001'));
            return <div className="att-card" key={u.id} style={{ display: 'flex', flexDirection: 'column', gap: 4, padding: '10px 12px', ...((caSel && picked) || tDirty ? { border: '1.5px solid var(--orange)' } : {}) }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }} {...(caSel ? { onClick: () => toggleT(u.id), style: { display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' } } : {})}>
                    {caSel && <span aria-hidden="true" style={{ flexShrink: 0, width: 22, height: 22, borderRadius: 7, border: '2px solid ' + (picked ? 'var(--orange)' : 'var(--muted)'), background: picked ? 'var(--orange)' : 'transparent', color: '#fff', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, fontWeight: 900 }}>{picked ? '✓' : ''}</span>}
                    <div style={{ fontWeight: 800, fontSize: 14.5, flex: 1, minWidth: 0 }}>{u.name[lang]} <span className="att-sub" dir="ltr" style={{ display: 'inline-block', maxWidth: '100%', overflowWrap: 'anywhere', verticalAlign: 'bottom' }}>@{u.id}</span>{tDirty && <span style={{ display: 'inline-block', marginInlineStart: 6, fontSize: 11, fontWeight: 800, color: 'var(--orange)' }}>{ar ? '● غير محفوظ' : '● Unsaved'}</span>}</div>
                    {!caSel && grantable.length > 0 && <button type="button" className="att-mini att-mini-ghost" onClick={() => setFor(r, !allOn)}>{allOn ? (ar ? 'مسح الكل' : 'Clear all') : (ar ? 'كل الأسر' : 'All families')}</button>}
                </div>
                {assigned.length > 0 && <div>
                    <div className="att-sub" style={{ fontWeight: 700, marginBottom: 2, fontSize: 12 }}>{t('compAccessAssigned', lang)}</div>
                    <div className="att-chips" style={{ flexWrap: 'wrap', gap: 6 }}>{assigned.map(cid => { const fc = clsOf(cid); return <span key={cid} className="att-chip on" style={{ cursor: 'default' }}><span className="att-dot" style={{ background: fc.color }} />{fc.name[lang]}</span>; })}</div>
                </div>}
                {grantable.length > 0 && <div>
                    <div className="att-sub" style={{ fontWeight: 700, marginBottom: 2, fontSize: 12 }}>{t('compAccessExtra', lang)}</div>
                    <div className="att-chips" style={{ flexWrap: 'wrap', gap: 6 }}>{grantable.map((c: any) => { const on = caOn(u.id, c.id); const dirty = caKey(u.id, c.id) in caDraft; return <button key={c.id} type="button" className={dirty ? (on ? 'att-chip pend-on' : 'att-chip pend-off') : (on ? 'att-chip on' : 'att-chip')} onClick={() => caApply([{ teacher: u.id, cls: c.id, grant: !on }])}><span className="att-dot" style={{ background: c.color }} />{c.name[lang]}</button>; })}</div>
                </div>}
            </div>;
        })}
        {caCount > 0 && <div className="att-savebar">
            <div className="att-savecount"><b>{num(caCount, lang)}</b> {ar ? 'تغيير غير محفوظ' : 'unsaved changes'}</div>
            <div style={{ display: 'flex', gap: 8, flex: '0 0 auto' }}>
                <button type="button" className="att-mini att-mini-ghost" disabled={caSaving} onClick={() => setCaDraft({})}>{ar ? 'تجاهل' : 'Discard'}</button>
                <button type="button" className="att-btn att-btn-orange" disabled={caSaving} style={{ opacity: caSaving ? 0.6 : 1, flex: '0 0 auto', width: 'auto', padding: '10px 22px' }} onClick={caSave}>{caSaving ? (ar ? 'جاري الحفظ…' : 'Saving…') : (ar ? 'حفظ' : 'Save')}</button>
            </div>
        </div>}
    </AdminScreen>;
    })();

    const admin = adminView === 'home' ? adminHome
        : adminView === 'users' ? usersScreen
        : adminView === 'kids' ? adminKidsScreen
        : adminView === 'families' ? familiesScreen
        : adminView === 'assign' ? assignScreen
        : adminView === 'compaccess' ? compAccessScreen
        : adminView === 'svcs' ? svcTypesScreen
        : adminView === 'names' ? namesScreen
        : adminView === 'srvatt' ? srvAttScreen
        : adminView === 'follow' ? followScreen
        : adminView === 'dcheck' ? dcheckScreen
        : adminView === 'events' ? eventsScreen
        : adminView === 'bdays' ? bdaysScreen
        : adminView === 'broadcast' ? broadcastScreen
        : adminView === 'points' ? pointsScreen
        : adminView === 'settings' ? settingsScreen
        : adminView === 'sched' ? schedScreen
        : adminView === 'files' ? filesScreen
        : adminView === 'perms' ? (role === 'admin' ? permsScreen : reportsScreen)
        : reportsScreen;

    const topbar = <div className="att-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
            <img src={CHURCH_IMG} alt="" style={{ width: 42, height: 42, borderRadius: 13, objectFit: 'cover', border: '2px solid var(--orange)', flexShrink: 0 }} />
            <div style={{ minWidth: 0 }}>
                <div className="att-title" style={{ fontSize: 15, lineHeight: 1.3 }}>{t('appTitle', lang)}</div>
                <div className="att-sub" style={{ fontSize: 11 }}>{session ? (lang === 'en' ? (session.nameEn || STAFF_EN[session.name] || session.name) : session.name) : (role === 'admin' ? t('admin', lang) : role === 'parent' ? t('roleParent', lang) : t('servant', lang))} · {t(session ? 'live' : 'demo', lang)}</div>
            </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {session && <button type="button" data-testid="bell" aria-label={t('notifTitle', lang)} onClick={() => { notifOpenedAt.current = Date.now(); setNotifOpen(true); }} style={{ position: 'relative', background: 'var(--card)', border: '1px solid var(--line)', borderRadius: 12, width: 38, height: 38, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: 'var(--navy)' }}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.7 21a2 2 0 0 1-3.4 0" /></svg>
                {(shownUnread + (updNote ? 1 : 0)) > 0 && <span data-testid="bell-badge" style={{ position: 'absolute', top: -5, insetInlineEnd: -5, minWidth: 18, height: 18, borderRadius: 9, background: 'var(--red)', color: '#fff', fontSize: 11, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0 4px' }}>{(shownUnread + (updNote ? 1 : 0)) > 9 ? '9+' : num(shownUnread + (updNote ? 1 : 0), lang)}</span>}
            </button>}
            {session && alertSheet && alertsSheet}
            {session && alertDetail}
            {session && notifOpen && <Sheet onClose={() => setNotifOpen(false)}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, position: 'sticky', top: -18, zIndex: 3, background: 'var(--bg)', padding: '14px 0 8px', margin: '-14px 0 -8px' }}>
                    <button type="button" data-testid="notif-close" aria-label={lang === 'ar' ? 'إغلاق' : 'Close'} onClick={() => setNotifOpen(false)} style={{ flex: '0 0 auto', width: 44, height: 44, borderRadius: 14, border: '1px solid var(--line)', background: 'var(--surface)', color: 'var(--navy)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', fontSize: 24, lineHeight: 1, fontFamily: 'inherit' }}>×</button>
                    <div className="att-title" style={{ fontSize: 18, flex: 1 }}>{t('notifTitle', lang)}</div>
                    {(shownUnread > 0 || updNote) && <button type="button" className="att-chip" style={{ cursor: 'pointer', border: 'none' }} onClick={() => { if (Date.now() - notifOpenedAt.current < 600) return; readUpd(); markNotifs('all'); }}>{t('notifMarkAll', lang)}</button>}
                </div>
                <InstallCard key={iosGuideN} lang={lang} panel />
                {PUSH_APP_ID !== '' && pushState !== 'na' && <div className="att-card" data-testid="push-box" style={{ margin: '10px 0' }}>
                    {pushState === 'on' ? <div className="att-sub">{t('pushOn', lang)}</div>
                        : pushState === 'blocked' ? <div className="att-sub">{t('pushBlocked', lang)}</div>
                        : <>
                            <button type="button" className="att-btn att-btn-orange" onClick={() => {
                                const isIos = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && (navigator as any).maxTouchPoints > 1);
                                const sa = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || (navigator as any).standalone === true;
                                if (isIos && !sa) { setIosGuideN(n => n + 1); return; }
                                enablePush();
                            }}>{t('pushEnable', lang)}</button>
                            {iosGuideN > 0 && <div className="att-sub" data-testid="push-ios-hint" style={{ marginTop: 6, fontSize: 12 }}>{t('pushIos', lang)}</div>}
                        </>}
                </div>}
                <div style={{ marginTop: 8 }}>
                    {!notifLoaded && notifs.items.length === 0 && <NoteSkel n={3} />}
                    {session && session.role !== 'parent' && dataAlerts.length > 0 && <>
                        <div className="att-sub" style={{ marginTop: 8, marginBottom: 6, fontWeight: 700 }} data-testid="notif-alerts-head">{AL('بيانات محتاجة مراجعة', 'Records to review')} ({num(dataAlerts.length, lang)})</div>
                        {dataAlerts.slice(0, 5).map(a => alertCard(a))}
                        {dataAlerts.length > 5 && <button type="button" data-testid="notif-alerts-more" className="att-btn att-btn-ghost" style={{ width: '100%', marginBottom: 8 }} onClick={() => setAlertSheet(true)}>{AL(`شوف كل التنبيهات (${num(dataAlerts.length, lang)})`, `See all alerts (${dataAlerts.length})`)}</button>}
                        <div style={{ height: 1, background: 'var(--line)', margin: '10px 0' }} />
                    </>}
                    {updNote && <NoteRow testid="upd-note" kind="update" title={t('updTitle', lang)} body={t('updBody', lang)} at="" unread lang={lang} onClick={() => { if (Date.now() - notifOpenedAt.current < 600) return; readUpd(); }} />}
                    {localNotes.map(n => <NoteRow key={n.id} testid="notif-local" kind={n.type} title={n.title} body={n.body} at="" unread={lread.indexOf(n.id) === -1} lang={lang} onClick={() => { if (Date.now() - notifOpenedAt.current < 600) return; setLread(lread.indexOf(n.id) === -1 ? [...lread, n.id] : lread); }} />)}
                    {notifs.items.filter(n => String(n.title || '').trim() || String(n.body || '').trim()).map(n => <NoteRow key={n.id} testid="notif-item" kind={n.type} title={lang === 'en' ? (TITLE_EN[n.title] || n.title) : n.title} body={lang === 'en' ? noteEn(n.body, kids, users, CLASSES_LIVE) : n.body} at={n.at} unread={!n.read || notifFresh.indexOf(n.id) !== -1} go={!!noteTarget(n.type)} lang={lang} onClick={() => { if (Date.now() - notifOpenedAt.current < 600) return; if (!n.read) markNotifs([n.id]); const g = noteTarget(n.type); if (g) g(); }} />)}
                    {notifMoreBusy && <NoteSkel n={2} />}
                    {notifs.more && <button type="button" data-testid="notif-more" className="att-btn att-btn-ghost" style={{ width: '100%', marginTop: 8 }} disabled={notifMoreBusy} onClick={loadMoreNotifs}>{t('notifMore', lang)}</button>}
                </div>
                <button type="button" className="att-btn att-btn-ghost" onClick={() => setNotifOpen(false)}>{lang === 'ar' ? 'إغلاق' : 'Close'}</button>
            </Sheet>}
            {session && <button type="button" className="att-chip" style={{ cursor: 'pointer', border: 'none' }} onClick={() => setLogoutAsk(true)}>{t('logout', lang)}</button>}
            {session && logoutAsk && <Sheet onClose={() => setLogoutAsk(false)}>
                <div className="att-title" style={{ fontSize: 18, textAlign: 'center' }}>{t('logoutAsk', lang)}</div>
                <button type="button" className="att-btn att-btn-orange" onClick={async () => { const tok = session.token; setLsSession(null); apiCall('logout', { token: tok }).catch(() => {}); await pushUnlink(); window.location.reload(); }}>{t('logoutYes', lang)}</button>
                <button type="button" className="att-btn att-btn-ghost" onClick={() => setLogoutAsk(false)}>{t('logoutNo', lang)}</button>
            </Sheet>}
            <ModeButtons dark={dark} setDark={setDark} lang={lang} setLang={setLang} />
        </div>
    </div>;

    return <FileCard dir={dir} lang={lang}>
        <EB>
        <div className={dark ? 'att-app att-dark' : 'att-app'}>
            <NetBar />
            <ConfirmHost lang={lang} />
            <UpdateBanner lang={lang} />
            {session && !mustChange && updToast && <div data-testid="upd-toast" onClick={() => { setUpdToast(false); setNotifOpen(true); }} style={{ position: 'fixed', top: 10, insetInline: 12, zIndex: 90, maxWidth: 460, margin: '0 auto', background: 'var(--orange)', color: '#0b1a3a', borderRadius: 16, padding: '12px 16px', fontWeight: 800, fontSize: 14, boxShadow: '0 12px 30px rgba(0,0,0,.3)', animation: 'att-slide-down .5s cubic-bezier(.2,.9,.3,1)', cursor: 'pointer' }}>{t('updTitle', lang)}</div>}
            {session && !mustChange && !updToast && <InstallCard lang={lang} />}
            {mustChange && session ? <ChangePassword lang={lang} onSubmit={async p1 => changePw(p1)} /> : !role ? <Login lang={lang} onPick={setRole} onLiveLogin={liveLogin} dark={dark} setDark={setDark} setLang={setLang} /> : role === 'parent' ? <div className="att-shell">
                {topbar}
                {conflictN > 0 && <div className="att-banner" data-testid="conflict-banner">{I.warn}<div style={{ flex: 1 }}>{t('conflictMsg', lang)} · {num(conflictN, lang)}</div><button type="button" className="att-mini att-mini-ghost" onClick={() => { writeConflicts([]); setConflictN(0); }}>{t('conflictOk', lang)}</button></div>}
                {offline && <div className="att-banner">{I.warn}<div style={{ flex: 1 }}>{t('offlineMsg', lang)}</div></div>}
                {parentView}
            </div> : <div className="att-shell">
                {topbar}
                {conflictN > 0 && <div className="att-banner" data-testid="conflict-banner">{I.warn}<div style={{ flex: 1 }}>{t('conflictMsg', lang)} · {num(conflictN, lang)}</div><button type="button" className="att-mini att-mini-ghost" onClick={() => { writeConflicts([]); setConflictN(0); }}>{t('conflictOk', lang)}</button></div>}
                {offline && <div className="att-banner">{I.warn}<div style={{ flex: 1 }}>{t('offlineMsg', lang)}{lsQueue.length ? ` · ${num(lsQueue.length, lang)}` : ''}</div></div>}
                {rq.msg && <div className="att-banner" role="alert" data-testid="req-banner" style={{ position: 'sticky', top: 8, zIndex: 60 }}>{I.warn}<div style={{ flex: 1 }}>{rq.msg}</div></div>}
                {syncMsg && (['connErr', 'connErrOld', 'noPermGen', 'noPerms', 'oneFamilyErr', 'coinsNoFunds', 'delErr', 'errKidSexReq', 'errStaffSexReq', 'errMismatch', 'errClassIncomplete', 'errBadDob', 'errNameArMissing', 'errNameArLang', 'errNameEnMissing', 'errNameEnLang'].some(k => syncMsg.startsWith(t(k as any, lang))) ? <div className="att-banner" role="alert" style={{ position: 'sticky', top: 8, zIndex: 60 }}>{I.warn}<div style={{ flex: 1 }}>{syncMsg}</div>{syncMsg.startsWith(t('connErr' as any, lang)) ? <button type="button" className="att-mini" onClick={() => { setSyncMsg(null); refresh(true); }}>{lang === 'ar' ? 'حاول تاني' : 'Retry'}</button> : null}</div> : <div className="att-saved">{I.check}{syncMsg}</div>)}
                <nav className="att-tabs" aria-label="app">
                    <NavLink to="/" end className="att-tab">{T.tabs.attendance[lang]}</NavLink>
                    <NavLink to="/comp" className="att-tab">{T.tabs.comp[lang]}</NavLink>
                    <NavLink to="/daylog" className="att-tab">{T.tabs.daylog[lang]}</NavLink>
                    <NavLink to="/stats" className="att-tab">{T.tabs.stats[lang]}</NavLink>
                    {role === 'servant' && <NavLink to="/follow" className="att-tab">{t('tileFollow', lang)}</NavLink>}
                    {(role === 'admin' || (role === 'servant' && (!!session?.leader || !!session?.perms?.['users'] || !!session?.perms?.['nurseryFam']))) && <NavLink to="/admin" className="att-tab">{T.tabs.admin[lang]}</NavLink>}
                </nav>
                <Routes>
                    <Route path="/" element={attendance} />
                    <Route path="/comp" element={compScreen} />
                    <Route path="/daylog" element={dayLogScreen} />
                    <Route path="/stats" element={stats} />
                    <Route path="/follow" element={role === 'servant' ? followScreen : attendance} />
                    <Route path="/admin" element={(role === 'admin' || (role === 'servant' && (!!session?.leader || !!session?.perms?.['users'] || !!session?.perms?.['nurseryFam']))) ? admin : attendance} />
                </Routes>
            </div>}
            {selectedKid && <KidOverlay addrCard={role !== 'parent' ? <AddrEditor kid={selectedKid} lang={lang} addr={addrs.find(a => a.kid === selectedKid.id) || null} canEdit={true} onAddr={addrSave} /> : undefined} alertThreshold={alertThreshold} acked={isAcked(selectedKid)} onAck={() => setAckConfirmId(selectedKid.id)} kid={selectedKid} lang={lang} dates={allDates} onClose={() => setSelectedKid(null)} onOpenKid={(code2) => { const k2 = kids.find(x => x.id === code2); if (k2) setSelectedKid(k2); }} sibCtl={session && role !== 'parent' && (role === 'admin' || !!session?.perms?.['siblings']) ? { canEdit: true, busy: moveBusy, guardians: guardianAccts.filter(g => g.email !== (selectedKid.guardianEmail || '').trim().toLowerCase()), currentEmail: (selectedKid.guardianEmail || '').trim().toLowerCase(), onMove: (email2: string) => moveKidGuardian(selectedKid, email2), onAddKid: () => { const k0 = selectedKid; if (!k0) return; setSelectedKid(null); setKidForm({ sex: '', name: '', nameEn: '', cls: 'sky', birthday: '', guardianName: '', guardianPhone: '', motherName: k0.guardian?.ar || k0.motherName || '', motherNameEn: k0.guardianNameEn || '', motherDob: k0.motherDob || '', motherEmail: k0.guardianEmail || '', motherPhone: k0.phone || k0.motherPhone || '', kidPhone: '', momName: '', momNameEn: '' }); setKidGuardPick(guardianAccts.find(g => g.email === (k0.guardianEmail || '').trim().toLowerCase()) || null); setKidAddOpen(true); setAdminView('kids'); navigate('/admin'); } } : undefined} coinsCtl={canManageCoins(selectedKid) ? { busy: coinBusy, onSubmit: (d, r2) => awardCoins(selectedKid, d, r2), onClearAll: (r2) => clearCoins(selectedKid, r2) } : undefined} evalCtl={canEvalKid(selectedKid) ? { kind: attKindRef.current, level: (todayEvals[selectedKid.id] || {})[attKindRef.current] || '', busy: evalBusy, onSave: (lv, note) => saveEval(selectedKid, lv, note) } : undefined} />}
            {selectedUser && (() => { const su = selectedUser; const fams = famTeachers.filter(x => x.teacher === su.id);
                const eff = (k: string) => !!su.perms[k as keyof Perms] || (!!su.leader && LEADER_EFF.indexOf(k) !== -1);
                const suKid = su.kid ? kids.find(k => k.id === su.kid) : undefined;
                return <Sheet onClose={() => setSelectedUser(null)}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '4px 2px 12px' }}>
                        <div className="att-avatar" style={{ width: 52, height: 52, fontSize: 20, background: su.blocked ? 'var(--muted)' : (su.cls ? clsOf(su.cls).color : 'var(--navy)') }}>{su.name[lang][0]}</div>
                        <div style={{ flex: 1, minWidth: 0, textAlign: 'start' }}>
                            <div style={{ fontWeight: 800, fontSize: 17, color: 'var(--title)' }}>{su.name[lang]}</div>
                            <div style={{ marginTop: 4 }}><span className={roleChipCls(su)} style={roleChipStyle(su)}>{roleChipLbl(su)}</span>{su.blocked ? <span className="att-perm" style={{ background: '#F6E7E4', color: 'var(--red)', marginInlineStart: 6 }}>{t('blockedTag', lang)}</span> : null}</div>
                            {!!su.leader && !!su.leaderStage && <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 3 }}>{t(su.leaderSex === 'بنات' ? 'leaderScopeF' : 'leaderScope', lang)} {stageLbl(su.leaderStage)}{su.leaderStage === 'شباب' ? '' : ' ' + sexLbl(su.leaderSex || '')}</div>}
                        </div>
                    </div>
                    {su.role === 'parent'
                        ? <div className="att-rowline"><div style={{ flex: 1 }}>{t('roleParent', lang)}</div><strong>{suKid ? suKid.name[lang] : '-'}</strong></div>
                        : <>
                            <div className="att-section-t">{t('staffFams', lang)}</div>
                            {su.leader && !!su.leaderStage && <>
                                <div className="att-sub" style={{ fontSize: 11 }}>{t(su.leaderSex === 'بنات' ? 'scopeFamsTF' : 'scopeFamsT', lang)} · {stageLbl(su.leaderStage)}{su.leaderStage === 'شباب' ? '' : ' ' + sexLbl(su.leaderSex || '')}</div>
                                {clsList.filter((c: any) => c.stage === su.leaderStage && c.sex === su.leaderSex).map((c: any) => <div className="att-rowline" key={'sf' + c.id}><span className="att-dot" style={{ background: c.color, width: 9, height: 9 }} /><div style={{ flex: 1 }}>{c.name[lang]}<span style={{ fontSize: 11, color: 'var(--muted)' }}> · {famPlace(c)}</span></div><span className="att-perm full">{su.leaderSex === 'بنات' ? t('leaderChipF', lang) : t('leaderChip', lang)}</span><span className="att-perm">{num(kids.filter(k => k.cls === c.id).length, lang)}</span></div>)}
                            </>}
                            {su.leader && <div className="att-sub" style={{ fontSize: 11 }}>{t(su.leaderSex === 'بنات' ? 'leaderInheritedNoteF' : 'leaderInheritedNote', lang)}</div>}
                            {fams.length === 0 && !su.leader && <div className="att-sub">{su.full ? t('allClasses', lang) : t('staffNoFams', lang)}</div>}
                            {fams.map((f, i) => { const fc: any = clsOf(f.cls); return <div className="att-rowline" key={i}><span className="att-dot" style={{ background: fc.color, width: 9, height: 9 }} /><div style={{ flex: 1 }}>{fc.name[lang]}{fc.stage ? <span style={{ fontSize: 11, color: 'var(--muted)' }}> · {famPlace(fc)}</span> : null}</div><span className="att-perm">{f.kind === 'hymn' ? t('attKindHymn', lang) : t('attKindSchool', lang)}</span><span className="att-perm">{num(kids.filter(k => k.cls === f.cls).length, lang)}</span></div>; })}
                            <div className="att-section-t" style={{ marginTop: 8 }}>{t('staffPermsT', lang)}</div>
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
                                {permKeys.filter(eff).map(k => { const inherited = !!su.leader && LEADER_EFF.indexOf(k) !== -1 && !su.perms[k]; return <span key={k} className="att-permt on" style={inherited ? { opacity: .75 } : undefined}>{(T as any)['perm_' + k][lang]}{inherited ? ' · ' + t('leaderInherited', lang) : ''}</span>; })}
                                {!!su.leader && <span className="att-permt on" style={{ opacity: .75 }}>{t(su.leaderSex === 'بنات' ? 'leaderCreateShortF' : 'leaderCreateShort', lang)} · {t('leaderInherited', lang)}</span>}
                                {permKeys.filter(eff).length === 0 && !su.leader && <span className="att-sub">-</span>}
                            </div>
                            <div className="att-section-t" style={{ marginTop: 8 }}>{t('staffActT', lang)}</div>
                            {su.act && su.act.marks > 0
                                ? <div className="att-rowline"><div style={{ flex: 1, fontSize: 13 }}>{lang === 'ar' ? `سجّل حضور ${num(su.act.marks, lang)} مرة` : `Recorded ${num(su.act.marks, lang)} attendance marks`}<span style={{ fontSize: 11, color: 'var(--muted)' }}>{lang === 'ar' ? ' · من سجلات الحضور' : ' · from attendance records'}</span></div><span className="att-perm">{su.act.last ? fmtDay(su.act.last, lang) : ''}</span></div>
                                : <div className="att-sub">{t('staffActNone', lang)}</div>}
                        </>}
                </Sheet>; })()}
            {(() => { const ackKid = ackConfirmId ? kids.find(k => k.id === ackConfirmId) : null; return ackKid ? (
            <Sheet onClose={() => setAckConfirmId(null)}>
                <div className="att-title" style={{ fontSize: 16 }}>{ackKid.name[lang]}</div>
                <div className="att-sub">{t('ackSureQ', lang)}</div>
                <div className="att-banner" style={{ background: '#FFF3E4', borderColor: 'var(--orange)', color: 'var(--navy)' }}>{I.warn}<div style={{ flex: 1 }}>{lang === 'ar' ? `متأكد إنك تواصلت مع الأهل؟ هيتشال تنبيه غياب ${num(ackKid.streak, lang)} مرات ورا بعض من القائمة، وسجل الغياب نفسه مش هيتمسح.` : `Confirm you contacted the family? The ${ackKid.streak}-in-a-row absence alert will leave the list; the absence record itself stays.`}</div></div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <button type="button" className="att-btn" disabled={ackBusy} style={{ flex: '1 1 150px', minWidth: 0, background: 'var(--orange)', color: '#fff', opacity: ackBusy ? 0.6 : 1, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6 }} onClick={() => ackContact(ackKid)}>{I.check}{ackBusy ? t('saving', lang) : t('ackYes', lang)}</button>
                    <button type="button" className="att-btn att-btn-ghost" style={{ flex: '0 1 auto' }} onClick={() => setAckConfirmId(null)}>{t('cancel', lang)}</button>
                </div>
            </Sheet> ) : null; })()}
            {hymnKid && <Sheet onClose={() => setHymnKid(null)}>
                <div className="att-topbar">
                    <button type="button" className="att-iconbtn" onClick={() => setHymnKid(null)} style={lang === 'ar' ? {} : { transform: 'scaleX(-1)' }}>{I.back}</button>
                    <div className="att-title" style={{ fontSize: 18 }}>{hymnKid.name[lang]}</div>
                    <span style={{ width: 40 }} />
                </div>
                <div className="att-sub">{t('parentHymns', lang)} · {num((hymnProg[hymnKid.id] || []).length, lang)}/{num(hymns.length, lang)}</div>
                {hymns.map(h => { const done = (hymnProg[hymnKid.id] || []).includes(h.id); return <div key={h.id} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 0', borderBottom: '1px solid var(--line)' }}>
                    <button type="button" className={done ? 'att-mark att-p-on' : 'att-mark att-p-off'} onClick={() => toggleHymn(hymnKid.id, h.id)}>{done ? t('hymnDone', lang) : t('notYet', lang)}</button>
                    <div style={{ flex: 1, fontSize: 13.5, fontWeight: 600 }}>{nm('hymn', h.id, h.name, lang)}</div>
                    {role === 'admin' && <button type="button" className="att-mini att-mini-red" onClick={() => setConfirmDel({ kind: 'hymn', id: h.id, name: h.name })}>{I.trash}</button>}
                </div>; })}
                {hymns.length === 0 && <div className="att-sub">{t('noHymns', lang)}</div>}
            </Sheet>}
            {phoneClash && <Sheet onClose={() => setPhoneClash(null)}><div data-testid="phone-clash" style={{ display: 'flex', flexDirection: 'column', gap: 10, color: 'var(--title)' }}>
                <div style={{ fontWeight: 800, fontSize: 16 }}>{t('phoneClashT', lang)}</div>
                <div className="att-sub" style={{ margin: 0 }}>{t('phoneClashB', lang)}</div>
                <div className="att-sibbox" style={{ display: 'flex', flexDirection: 'column', gap: 3, color: 'var(--title)' }}>
                    <div style={{ fontWeight: 800, fontSize: 14 }}>{phoneClash.acct.nameAr || phoneClash.acct.nameEn}</div>
                    <div dir="ltr" style={{ textAlign: 'right', fontSize: 13 }}>{phoneClash.acct.email}</div>
                    <div style={{ fontSize: 12.5, color: 'var(--muted)' }}>{lang === 'ar' ? 'الأولاد على الحساب' : 'Kids on the account'}: {phoneClash.acct.kids.map(x => x.name).join(lang === 'ar' ? '، ' : ', ')}</div>
                </div>
                <button type="button" data-testid="phone-clash-same" className="att-btn att-btn-orange" onClick={() => { const g = phoneClash.acct; setPhoneClash(null); setKidGuardPick(g); setKidForm({ ...kidForm, motherName: g.nameAr, motherNameEn: g.nameEn, motherPhone: g.phone, motherEmail: g.email }); }}>{t('phoneClashUseOld', lang)}</button>
                <button type="button" data-testid="phone-clash-diff" className="att-mini att-mini-ghost" onClick={() => { setPhoneClash(null); doAddKid(false); }}>{t('phoneClashKeepNew', lang)}</button>
                <button type="button" data-testid="phone-clash-cancel" className="att-mini att-mini-ghost" onClick={() => setPhoneClash(null)}>{t('cancel', lang)}</button>
            </div></Sheet>}
            {notMineAsk && (() => { const flagKids = parentMyKids.filter(mk0 => hiddenKids.indexOf(mk0.code) === -1); const list2 = flagKids.length ? flagKids : (pv && pv.code ? [{ code: String(pv.code), name: pv.name }] : []); return <Sheet onClose={() => setNotMineAsk(false)}><div data-testid="notmine-ask" style={{ display: 'flex', flexDirection: 'column', gap: 10, color: 'var(--title)' }}>
                <div style={{ fontWeight: 800, fontSize: 16 }}>{t('notMyKid', lang)}</div>
                <div className="att-sub" style={{ margin: 0 }}>{t('notMyKidAsk', lang)}</div>
                {list2.map(k => <button key={k.code} type="button" data-testid={'notmine-pick-' + k.code} className="att-btn att-btn-orange" style={{ width: 'auto' }} onClick={() => {
                    setHiddenKids(hs => hs.indexOf(k.code) === -1 ? [...hs, k.code] : hs);
                    setGuardReqs(rs => [...rs, { id: 'r' + Date.now(), kind: 'notmine', parent: (session && ((session as any).guardianEmail || session.username)) || '', kidCode: k.code, kidName: k.name, done: false }]);
                    if (API_URL && session) greqCall('greqCreate', { kind: 'notmine', kidCode: k.code });
                    setNotMineAsk(false); flashMsg(t('notMyKidDone', lang));
                }}>{k.name}</button>)}
                <button type="button" className="att-mini att-mini-ghost" onClick={() => setNotMineAsk(false)}>{t('cancel', lang)}</button>
            </div></Sheet>; })()}
            {missingOpen && <Sheet onClose={() => setMissingOpen(false)}><div data-testid="missing-sheet" style={{ display: 'flex', flexDirection: 'column', gap: 10, color: 'var(--title)' }}>
                <div style={{ fontWeight: 800, fontSize: 16 }}>{t('myKidMissing', lang)}</div>
                <div className="att-sub" style={{ margin: 0 }}>{t('myKidMissingHint', lang)}</div>
                <div className="att-field" style={{ margin: 0 }}><textarea data-testid="missing-name" className="att-textarea" rows={4} maxLength={400} value={missingName} onChange={e => setMissingName(e.target.value)} placeholder={t('myKidMissingPh', lang)} /></div>
                {missingSent ? <div className="att-sub" data-testid="missing-sent" style={{ margin: 0 }}>{t('missingSent', lang)}</div> : <button type="button" data-testid="missing-send" className="att-btn att-btn-orange" disabled={missingName.trim().length < 3} onClick={() => { setGuardReqs(rs => [...rs, { id: 'r' + Date.now(), kind: 'missing', parent: (session && ((session as any).guardianEmail || session.username)) || '', kidName: missingName.trim(), done: false }]); if (API_URL && session) greqCall('greqCreate', { kind: 'missing', text: missingName.trim() }); setMissingSent(true); flashMsg(t('myKidMissingDone', lang)); }}>{t('myKidMissingSend', lang)}</button>}
                <button type="button" className="att-mini att-mini-ghost" onClick={() => setMissingOpen(false)}>{t('cancel', lang)}</button>
            </div></Sheet>}
            {saveAskId && (() => { const sk = kids.find(x => x.id === saveAskId); if (!sk) return null; return <Sheet onClose={() => { setSaveAskId(null); setEditKidId(null); setKidDraft(null); flashMsg(t('noChangesSaved', lang)); }}>
                <div className="att-title" style={{ fontSize: 16 }}>{sk.name[lang]}</div>
                <div className="att-sub">{t('saveAsk', lang)} {sk.name[lang]}؟</div>
                <div style={{ display: 'flex', gap: 8 }}>
                    <button type="button" className="att-btn att-btn-orange" disabled={!kidDraft} onClick={() => doSaveKid(sk)}>{I.check}{t('saveYes', lang)}</button>
                    <button type="button" className="att-btn att-btn-navy" onClick={() => { setSaveAskId(null); setEditKidId(null); setKidDraft(null); flashMsg(t('noChangesSaved', lang)); }}>{t('cancel', lang)}</button>
                </div>
            </Sheet>; })()}
            {waDraft && <WaComposer draft={waDraft} lang={lang} inert={!session} onClose={() => setWaDraft(null)} />}
            {bdel && (() => {
                const ar = lang === 'ar'; const n = bdel.ids.length;
                const names: string[] = bdel.ids.map(id => bdel.kind === 'cls' ? ((clsList.find(c => c.id === id) || { name: { ar: id, en: id } } as any).name[lang]) : bdel.kind === 'user' ? ((users.find(u => u.id === id) || { name: { ar: id, en: id } } as any).name[lang]) : ((kids.find(k => k.id === id) || { name: { ar: id, en: id } } as any).name[lang]));
                const lines: string[] = [];
                let title = '';
                if (bdel.kind === 'cls') {
                    const kidN = kids.filter(k => bdel.ids.includes(k.cls)).length;
                    const staff = new Set<string>(); users.forEach(u => { if (u.cls && bdel.ids.includes(u.cls)) staff.add(u.id); }); famTeachers.forEach(x => { if (bdel.ids.includes(x.cls)) staff.add(x.teacher); });
                    title = ar ? `حذف ${num(n, lang)} أسرة` : `Delete ${n} families`;
                    lines.push(ar ? `${num(kidN, lang)} طفل هيتمسحوا نهائيًا من الأسر دي، بكل سجلاتهم: الحضور، الألحان، نقاط المسابقات، التقييم والملاحظات.` : `${kidN} kids are permanently removed with these families, with all their records: attendance, hymns, contest points, evaluations and notes.`);
                    lines.push(ar ? 'حسابات أولياء الأمور المربوطة بالأطفال دول بس هتتمسح. لو الحساب مشترك مع أخ في أسرة تانية بيفضل شغال.' : 'Parent accounts linked only to these kids are deleted. An account shared with a sibling in another family stays.');
                    lines.push(ar ? `الأساتذة (${num(staff.size, lang)}) حساباتهم بتفضل، بس هيفضلوا من غير الأسرة دي.` : `The teachers (${staff.size}) keep their accounts but lose these families.`);
                } else if (bdel.kind === 'user') {
                    const us = bdel.ids.map(id => users.find(u => u.id === id)).filter(Boolean) as any[];
                    const nP = us.filter(u => u.role === 'parent').length; const nL = us.filter(u => u.leader).length; const nT = us.length - nP - nL;
                    const fams = new Set<string>(); us.forEach(u => { if (u.cls) fams.add(u.cls); famTeachers.forEach(x => { if (x.teacher === u.id) fams.add(x.cls); }); });
                    title = ar ? `حذف ${num(n, lang)} حساب` : `Delete ${n} accounts`;
                    lines.push(ar ? `الحسابات دي هتتمسح ومش هيعرفوا يدخلوا تاني: ${num(nT, lang)} أستاذ، ${num(nL, lang)} أمين خدمة، ${num(nP, lang)} ولي أمر.` : `These accounts are deleted and can no longer sign in: ${nT} teachers, ${nL} service leaders, ${nP} parents.`);
                    lines.push(ar ? `الأطفال مش بيتأثروا، ولا سجلات الحضور اللي اتسجلت.${nP ? ' أولياء الأمور بيفقدوا دخولهم على بيانات أطفالهم.' : ''}` : `Kids and recorded attendance are not affected.${nP ? ' Parents lose their access to their kids\' data.' : ''}`);
                    if (fams.size) lines.push(ar ? `الأسر اللي كانوا مكلفين بيها (${num(fams.size, lang)}): ${[...fams].map(f => (clsList.find(c => c.id === f) as any)?.name[lang] || f).slice(0, 6).join('، ')} — هتفضل من غير الأستاذ ده.` : `Families they were assigned to (${fams.size}): ${[...fams].map(f => (clsList.find(c => c.id === f) as any)?.name[lang] || f).slice(0, 6).join(', ')} - they lose these teachers.`);
                } else {
                    title = ar ? `حذف ${num(n, lang)} طفل` : `Delete ${n} kids`;
                    lines.push(ar ? 'لكل طفل بيتمسح: سجل الحضور، متابعة الألحان، نقاط المسابقات، التقييم والملاحظات، وبيتشال من المسابقات المشترك فيها.' : 'For each kid: attendance, hymn progress, contest points, evaluations and notes are removed, and the kid leaves the contests.');
                    lines.push(ar ? 'حساب ولي الأمر المربوط بطفل واحد بس بيتمسح. المشترك مع إخواته بيفضل شغال.' : 'A parent account linked to this kid alone is deleted. One shared with siblings stays.');
                }
                lines.push(ar ? 'كل اللي بيتمسح بيتحفظ في شيت «أرشيف الحذف» عشان نقدر نرجّعه لو اتمسح بالغلط (الاسترجاع بيتم من الأرشيف بمعرفتنا، مش بضغطة من التطبيق).' : 'Everything removed is saved in the sheet tab "Deletion archive" so it can be restored if deleted by mistake (restoring is done from the archive by us, not with one tap in the app).');
                const okTxt = normDigits(bdelTxt) === String(n);
                return <Sheet onClose={() => { if (!bulkRun) setBdel(null); }}>
                    <div className="att-title" style={{ fontSize: 16, color: dark ? '#fff' : undefined }}>{title}</div>
                    <div className="att-card" style={{ color: dark ? '#fff' : 'var(--ink)', margin: 0, border: '2px solid var(--red)', display: 'flex', flexDirection: 'column', gap: 4, maxHeight: 150, overflowY: 'auto', flexShrink: 0 }}>
                        {names.map((x, i) => <div key={i} style={{ fontSize: 13.5, fontWeight: 700, flexShrink: 0, color: dark ? '#fff' : 'var(--ink)' }}>• {x}</div>)}
                    </div>
                    <div className="att-banner" style={{ background: 'color-mix(in srgb, var(--red) 16%, var(--bg))', borderColor: 'var(--red)', color: dark ? '#fff' : 'var(--title)' }}>{I.warn}<div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>{lines.map((x, i) => <div key={i} style={{ color: dark ? '#fff' : undefined }}>{x}</div>)}</div></div>
                    <div className="att-field" style={{ margin: 0 }}><label style={{ color: dark ? '#fff' : undefined }}>{ar ? `اكتب العدد ${num(n, lang)} للتأكيد` : `Type ${n} to confirm`}</label><input inputMode="numeric" value={bdelTxt} onChange={e => setBdelTxt(e.target.value)} disabled={bulkRun} /></div>
                    {bulkRun && <div className="att-sub" style={{ textAlign: 'center' }}>{ar ? `جاري الحذف ${num(bulkProg.done, lang)} من ${num(bulkProg.total, lang)}...` : `Deleting ${bulkProg.done} of ${bulkProg.total}...`}</div>}
                    {bulkProg.failed && <div className="att-sub" style={{ textAlign: 'center', color: 'var(--red)' }}>{ar ? `وقف بعد ${num(bulkProg.done, lang)} بسبب خطأ. الباقي ما اتحذفش.` : `Stopped after ${bulkProg.done} because of an error. The rest was not deleted.`}</div>}
                    <div style={{ display: 'flex', gap: 8 }}>
                        <button type="button" className="att-btn" style={{ background: 'var(--red)', color: '#fff', opacity: okTxt ? 1 : .45 }} disabled={bulkRun || !okTxt} onClick={runBdel}>{I.trash}{ar ? 'احذف نهائيًا' : 'Delete permanently'}</button>
                        <button type="button" className="att-btn att-btn-navy" disabled={bulkRun} onClick={() => setBdel(null)}>{t('cancel', lang)}</button>
                    </div>
                </Sheet>;
            })()}
            {confirmDel && <Sheet onClose={() => setConfirmDel(null)}>
                <div className="att-title" style={{ fontSize: 16 }}>{confirmDel.kind === 'cls' ? (lang === 'ar' ? `حذف أسرة «${confirmDel.name}» وكل أطفالها (${num(confirmDel.count || 0, lang)} طفل)` : `Delete family '${confirmDel.name}' and all its ${confirmDel.count || 0} kids`) : confirmDel.name}</div>
                <div className="att-sub">{t('confirmDel', lang)}</div>
                {confirmDel.kind === 'cls' && (confirmDel.count || 0) > 0 && confirmDel.withKids && <div className="att-banner" style={{ background: 'color-mix(in srgb, var(--red) 16%, var(--bg))', borderColor: 'var(--red)', color: 'var(--title)' }}>{I.warn}<div style={{ flex: 1 }}>{t('delFamWarn', lang)} {num(confirmDel.count || 0, lang)} {t('kidsCount2', lang)}. {t('delFamAllWarn', lang)}</div></div>}
                {confirmDel.kind === 'kid' && <div className="att-banner">{I.warn}<div style={{ flex: 1 }}>{t('delKidWarn', lang)}</div></div>}
                {confirmDel.kind === 'comp' && <div className="att-banner">{I.warn}<div style={{ flex: 1 }}>{t('delCompWarn', lang)}</div></div>}
                {confirmDel.kind === 'question' && <div className="att-banner">{I.warn}<div style={{ flex: 1 }}>{t('delQWarn', lang)}</div></div>}
                {confirmDel.kind === 'qcat' && (confirmDel.count || 0) === 0 && <div className="att-banner">{I.warn}<div style={{ flex: 1 }}>{t('delQcatWarn', lang)}</div></div>}
                {confirmDel.kind === 'qcat' && (confirmDel.count || 0) > 0 && <>
                    <button type="button" className={confirmDel.mode !== 'with' ? 'att-chip on' : 'att-chip'} style={{ width: '100%', textAlign: 'start', padding: '10px 12px' }} onClick={() => setConfirmDel({ ...confirmDel, mode: 'move', typed: '' })}>{t('qcatDelMove', lang)}</button>
                    <button type="button" className={confirmDel.mode === 'with' ? 'att-chip on' : 'att-chip'} style={{ width: '100%', textAlign: 'start', padding: '10px 12px', ...(confirmDel.mode === 'with' ? { background: '#FDECEA', borderColor: 'var(--red)', color: 'var(--red)', fontWeight: 800 } : {}) }} onClick={() => setConfirmDel({ ...confirmDel, mode: 'with', typed: '' })}>{t('qcatDelWith', lang)} ({num(confirmDel.count || 0, lang)})</button>
                    {confirmDel.mode !== 'with' && <div className="att-field" style={{ margin: 0 }}><label>{t('qcatMoveTo', lang)}</label><select value={confirmDel.moveTo || ''} onChange={e => setConfirmDel({ ...confirmDel, moveTo: e.target.value })} style={{ minHeight: 44, fontSize: 14, padding: '0 12px', borderRadius: 12, border: '1px solid var(--line)', background: '#fff', width: '100%' }}>
                        <option value="">…</option>
                        {qcats.filter(x => x !== confirmDel.id).map(x => <option key={x} value={x}>{x}</option>)}
                    </select></div>}
                    {confirmDel.mode === 'with' && <div className="att-banner" style={{ background: 'color-mix(in srgb, var(--red) 16%, var(--bg))', borderColor: 'var(--red)', color: 'var(--title)' }}>{I.warn}<div style={{ flex: 1 }}>{t('delQcatWarn', lang)}</div></div>}
                </>}
                {confirmDel.kind === 'svc' && <div className="att-banner">{I.warn}<div style={{ flex: 1 }}>{(confirmDel.count || 0) > 0 ? `${t('svcDelKeep', lang)} (${num(confirmDel.count || 0, lang)} ${t('svcRecordsN', lang)})` : t('svcDelNone', lang)}</div></div>}
                {confirmDel.kind === 'cls' && (confirmDel.count || 0) > 0 && <div className="att-field" style={{ margin: 0 }}>
                    <label>{t('delFamTypeN', lang)} ({num(confirmDel.count || 0, lang)})</label>
                    <input inputMode="numeric" value={confirmDel.typed || ''} onChange={e => setConfirmDel({ ...confirmDel, typed: e.target.value })} />
                </div>}
                {confirmDel.kind === 'cls' && !!(confirmDel.tTeachers && confirmDel.tTeachers.length) && <div className="att-field" style={{ margin: 0 }} data-testid="del-move-teachers">
                    <div className="att-banner">{I.warn}<div style={{ flex: 1 }}>{t('delFamTeachers', lang)}: <b>{confirmDel.tTeachers.map(x => x.name).join('، ')}</b></div></div>
                    <label>{t('delFamMoveTo', lang)}</label>
                    <select value={confirmDel.tMove || ''} onChange={e => setConfirmDel({ ...confirmDel, tMove: e.target.value })}>
                        <option value="">{t('delFamPick', lang)}</option>
                        {clsList.filter(x => x.id !== confirmDel.id).map(x => <option key={x.id} value={x.id}>{x.name[lang]}</option>)}
                    </select>
                </div>}
                <div style={{ display: 'flex', gap: 8 }}>
                    <button type="button" className="att-btn" style={{ background: 'var(--red)', color: '#fff', opacity: ((confirmDel.kind === 'cls' && (confirmDel.count || 0) > 0 && String(confirmDel.count) !== String(confirmDel.typed || '').replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))) || (confirmDel.kind === 'qcat' && (confirmDel.count || 0) > 0 && confirmDel.mode !== 'with' && !confirmDel.moveTo)) ? 0.45 : 1 }} disabled={!!((confirmDel.kind === 'cls' && (confirmDel.count || 0) > 0 && String(confirmDel.count) !== String(confirmDel.typed || '').replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))) || (confirmDel.kind === 'qcat' && (confirmDel.count || 0) > 0 && confirmDel.mode !== 'with' && !confirmDel.moveTo))} onClick={doDelete}>{t('yesDel', lang)}</button>
                    <button type="button" className="att-btn att-btn-ghost" onClick={() => setConfirmDel(null)}>{t('cancel', lang)}</button>
                </div>
            </Sheet>}
            {schedOpen !== null && schedD && session && <Sheet onClose={() => setSchedOpen(null)}><SchedPanel renderDate={(v: string, on: (x: string) => void, min?: string) => <DateInput value={v} min={min} onChange={e => on(e.target.value)} />} lang={lang} d={schedD} setD={setSchedD} classes={clsList as any} svcTypes={svcTypes} call={(a2, p2) => apiCall(a2, { token: session.token, ...(p2 || {}) })} role={role || ''} leader={!!session.leader} kids={kids as any} attRows={attRows as any} initTab={schedOpen} /></Sheet>}
            {qrOpen && <QrOverlay lang={lang} onClose={() => setQrOpen(false)} onScan={() => {
                const target = allInClass.find(k => marks[k.id] !== 'p') || allInClass[0];
                if (target) { setMarks(m => ({ ...m, [target.id]: 'p' })); setSaved(false); }
                setQrOpen(false);
            }} />}
        </div>
        </EB>
    </FileCard>;
}
