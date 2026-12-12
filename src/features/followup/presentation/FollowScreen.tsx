import React from 'react';
import type { Location, NavigateFunction } from 'react-router-dom';
import { todayLocalIso } from '../../../core/format/dates';
import { confirm } from '../../../core/ui/Confirm';
import { Snack } from '../../../core/ui/Snack';
import { PAGE_SIZE, PageBar, num } from '../../../core/ui/pager';
import { yearOk, yearSec } from '../../attendance/domain/attendance';
import { facetMap, pruneSel } from '../../../core/ui/facets';
import { genderKey } from '../../kids/domain/people';
import { t } from '../../../core/i18n/strings';
import { fuWhen, isoAdd } from '../domain/followup';
import { I } from '../../../core/i18n/icons';
import { TI } from '../../../core/i18n/icons';
import { clsOf } from '../../families/domain/families';
import { AdminScreen } from '../../../core/ui/AdminScreen';
import { MonthCal } from './MonthCal';
import { AttFilter } from '../../attendance/presentation/AttFilter';
import { DateInput } from '../../../core/ui/DateInput';
import { Empty } from '../../../core/ui/Empty';
import { FollowLogSheet } from './FollowLogSheet';
import type { AddrRow, FuRow } from '../domain/followup';
import type { Kid } from '../../kids/domain/kid';
import type { FSec } from '../../attendance/domain/attendance';
import { Avatar } from '../../../core/avatars/Avatar';
import { Txt } from '../../../core/ui/Txt';

/** Screen markup for "followScreen". All state and handlers come from the shell (app/App.tsx) through `s`. */
export interface FollowScreenProps {
    addrSave: (kid: string, text: string, lat: number | "", lng: number | "") => Promise<boolean>;
    addrs: AddrRow[];
    alertThreshold: number;
    aq: string;
    aqBox: React.JSX.Element;
    aqm: (...parts: string[]) => boolean;
    clsList: { id: string; color: string; name: { ar: string; en: string; }; stage: string; year: number; sex: string; }[];
    followKids: Kid[];
    fuAdd: (p: { kid: string; kind: string; status: string; date: string; time: string; result: string; note: string; }) => Promise<boolean>;
    fuBD: string;
    fuBK: "visit" | "call";
    fuBase: Kid[];
    fuBusy: boolean;
    fuDay: string;
    fuDel: (id: string) => Promise<boolean>;
    fuEdit: (id: string, patch: Record<string, string>) => Promise<boolean>;
    fuFams: string[];
    fuGnd: "all" | "m" | "f";
    fuKid: Kid | null;
    fuKind: "visit" | "call";
    fuLastDone: (kid: string) => FuRow;
    fuList: Kid[];
    fuNextPlan: (kid: string) => FuRow;
    fuPages: number;
    fuPgC: number;
    fuRows: FuRow[];
    fuSel: string[] | null;
    fuStages: string[];
    fuTabInit: "log" | "hist" | "addr";
    fuTabV: "need" | "all" | "cal";
    fuYears: string[];
    fuYm: string;
    kids: Kid[];
    lang: "ar" | "en";
    loc: Location<any>;
    navigate: NavigateFunction;
    scopeSecs: (secs: FSec[], keys: string[]) => FSec[];
    setAdminView: (value: React.SetStateAction<"home" | "names" | "users" | "kids" | "families" | "compaccess" | "svcs" | "srvatt" | "lessons" | "prep" | "follow" | "dcheck" | "events" | "bdays" | "broadcast" | "points" | "settings" | "reports" | "sched" | "files" | "perms" | "archive" | "actlog">) => void;
    setFuBD: (value: React.SetStateAction<string>) => void;
    setFuBK: (value: React.SetStateAction<"visit" | "call">) => void;
    setFuBusy: (value: React.SetStateAction<boolean>) => void;
    setFuDay: (value: React.SetStateAction<string>) => void;
    setFuFams: (value: React.SetStateAction<string[]>) => void;
    setFuGnd: (value: React.SetStateAction<"all" | "m" | "f">) => void;
    setFuKid: (value: React.SetStateAction<Kid | null>) => void;
    setFuKind: (value: React.SetStateAction<"visit" | "call">) => void;
    setFuPg: (value: React.SetStateAction<number>) => void;
    setFuSel: (value: React.SetStateAction<string[] | null>) => void;
    setFuStages: (value: React.SetStateAction<string[]>) => void;
    setFuTab: (value: React.SetStateAction<"need" | "all" | "cal">) => void;
    setFuTabInit: (value: React.SetStateAction<"log" | "hist" | "addr">) => void;
    setFuYears: (value: React.SetStateAction<string[]>) => void;
    setFuYm: (value: React.SetStateAction<string>) => void;
    setSelectedKid: (value: React.SetStateAction<Kid | null>) => void;
}

export function FollowScreen(s: FollowScreenProps) {
    const { addrSave, addrs, alertThreshold, aq, aqBox, aqm, clsList, followKids, fuAdd, fuBD, fuBK, fuBase, fuBusy, fuDay, fuDel, fuEdit, fuFams, fuGnd, fuKid, fuKind, fuLastDone, fuList, fuNextPlan, fuPages, fuPgC, fuRows, fuSel, fuStages, fuTabInit, fuTabV, fuYears, fuYm, kids, lang, loc, navigate, scopeSecs, setAdminView, setFuBD, setFuBK, setFuBusy, setFuDay, setFuFams, setFuGnd, setFuKid, setFuKind, setFuPg, setFuSel, setFuStages, setFuTab, setFuTabInit, setFuYears, setFuYm, setSelectedKid } = s;
    return (() => { const ar = lang === 'ar'; const tdy = todayLocalIso(); const mStart = tdy.slice(0, 8) + '01';
        const nMonth = fuRows.filter(r => r.status === 'done' && r.date >= mStart && r.date <= tdy).length;
        const nPlan = fuRows.filter(r => r.status === 'planned' && r.date >= tdy).length;
        return <AdminScreen lang={lang} onBack={() => { if (loc.pathname === '/follow') navigate('/'); else setAdminView('home'); }} titleKey="tileFollow" subKey="followSub">
        {/* r516: one compact summary line instead of three big cards, so the list starts higher on the page. */}
        <div className="att-card" data-testid="fu-summary" style={{ display: 'flex', alignItems: 'center', gap: 18, padding: '8px 12px', flexWrap: 'wrap' }}>
            <button type="button" data-testid="fu-sum-need" className="att-chip" style={{ display: 'flex', alignItems: 'baseline', gap: 6, padding: '3px 8px', background: 'transparent', border: fuTabV === 'need' ? '1.5px solid var(--orange)' : '1.5px solid transparent' }} onClick={() => setFuTab(fuTabV === 'need' ? 'all' : 'need')}>
                <b style={{ fontSize: 16, fontWeight: 800, color: 'var(--red)' }}>{num(followKids.length, lang)}</b>
                <span className="att-sub" style={{ margin: 0, fontSize: 12 }}>{ar ? 'محتاجين افتقاد' : 'Need follow-up'}</span>
            </button>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
                <b style={{ fontSize: 16, fontWeight: 800, color: 'var(--green)' }}>{num(nMonth, lang)}</b>
                <span className="att-sub" style={{ margin: 0, fontSize: 12 }}>{ar ? 'تمت الشهر ده' : 'Done this month'}</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
                <b style={{ fontSize: 16, fontWeight: 800, color: 'var(--title)' }}>{num(nPlan, lang)}</b>
                <span className="att-sub" style={{ margin: 0, fontSize: 12 }}>{ar ? 'مخططة جاية' : 'Planned'}</span>
            </div>
        </div>
        <div className="att-chips" style={{ gap: 8 }}>
            <button type="button" data-testid="fu-tab-kids" className={fuTabV !== 'cal' ? 'att-chip on' : 'att-chip'} onClick={() => setFuTab(fuTabV === 'need' ? 'need' : 'all')}>{ar ? 'الأطفال' : 'Kids'}</button>
            <button type="button" data-testid="fu-tab-cal" className={fuTabV === 'cal' ? 'att-chip on' : 'att-chip'} onClick={() => setFuTab('cal')}>{ar ? 'التقويم' : 'Calendar'}</button>
        </div>
        {fuTabV === 'cal' && <div className="att-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div className="att-sub" style={{ margin: 0 }}>{ar ? 'الأيام اللي فيها زيارة أو اتصال متعلّمة. دوس على يوم تشوف مين.' : 'Days with a visit or call are marked. Tap a day to see who.'}</div>
            <MonthCal ym={fuYm} lang={lang} sel={fuDay} marks={fuRows.filter(r => r.status === 'done' || r.status === 'planned').reduce((m: Record<string, number>, r) => { m[r.date] = (m[r.date] || 0) + 1; return m; }, {})}
                onNav={d => { const [y, mo] = fuYm.split('-').map(Number); const dt = new Date(y, mo - 1 + d, 1); setFuYm(dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0')); setFuDay(''); }}
                onPick={iso => setFuDay(fuDay === iso ? '' : iso)} />
            {fuDay && <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                {fuRows.filter(r => r.date === fuDay).length === 0 && <Empty compact ic={I.search} text={ar ? 'مفيش في اليوم ده' : 'Nothing on this day'} />}
                {fuRows.filter(r => r.date === fuDay).map(r => { const k = kids.find(x => x.id === r.kid); return <div key={r.id} className="att-rowline" style={{ gap: 8, flexWrap: 'wrap' }}><Txt as="b"  s={13}>{k ? k.name[lang] : r.kid}</Txt><span className="att-sub">{(r.kind === 'visit' ? (ar ? 'زيارة' : 'Visit') : (ar ? 'اتصال' : 'Call')) + (r.status === 'planned' ? (ar ? ' (مخططة)' : ' (planned)') : '')}{r.time ? ' ' + num(r.time, lang) : ''}</span></div>; })}
            </div>}
        </div>}
        {fuTabV !== 'cal' && <>
        {(() => {
            // r194: المرحلة → النوع → السنة → الأسرة, each list driven by the choice before it.
            const stOf = (k: any) => { const c = (clsList as any[]).find(x => x.id === k.cls); return (c && c.stage) || ''; };
            const yrOf = (k: any) => { const c = (clsList as any[]).find(x => x.id === k.cls); if (!c || !c.stage || c.stage === 'حضانة') return ''; return String(c.stage) + '|' + (Number(c.year) || 0); };
            const rows = (kids as any[]).map(k => ({ stage: stOf(k), gnd: genderKey(k.sex) || '', year: yrOf(k), fam: k.cls || '' }));
            const sel = { stage: fuStages, gnd: fuGnd === 'all' ? [] : [fuGnd as string], year: fuYears, fam: fuFams };
            const fStage = facetMap(rows, sel, 'stage'), fGnd = facetMap(rows, sel, 'gnd'), fYear = facetMap(rows, sel, 'year'), fFam = facetMap(rows, sel, 'fam');
            const yBase = yearSec(lang, clsList as any[], fuStages, fuYears, setFuYears, setFuFams);
            const ySec: FSec = { ...yBase, opts: yBase.opts.filter(o => fYear.has(o.id)).map(o => ({ ...o, count: fYear.get(o.id) })) };
            // r196: a stage with no school years (حضانة) hides the year dropdown instead of showing it empty.
            const yearStages = new Set(yBase.opts.map(o => String(o.id).split('|')[0]));
            const noYearStage = fuStages.length > 0 && !fuStages.some(st => yearStages.has(st));
            const tStage = (id: string) => {
                const next = fuStages.includes(id) ? fuStages.filter(x => x !== id) : [...fuStages, id];
                setFuStages(next);
                const years = pruneSel(fuYears, facetMap(rows, { ...sel, stage: next }, 'year'));
                setFuYears(years);
                setFuFams(pruneSel(fuFams, facetMap(rows, { ...sel, stage: next, year: years }, 'fam')));
            };
            const tGnd = (id: string) => {
                const g = fuGnd === id ? 'all' : id;
                setFuGnd(g as 'all' | 'm' | 'f');
                const s2 = { ...sel, gnd: g === 'all' ? [] : [g] };
                const years = pruneSel(fuYears, facetMap(rows, s2, 'year'));
                setFuYears(years);
                setFuFams(pruneSel(fuFams, facetMap(rows, { ...s2, year: years }, 'fam')));
            };
            return <AttFilter lang={lang} testid="fu-filter" secs={scopeSecs([
                { key: 'stage', label: ar ? 'المرحلة' : 'Stage', allLabel: ar ? 'كل المراحل' : 'All stages', allOn: fuStages.length === 0, onAll: () => { setFuStages([]); setFuYears([]); setFuFams([]); }, opts: Array.from(new Set((clsList as any[]).map(c => String(c.stage || '')).filter(Boolean))).filter(st => fStage.has(st)).map(st => ({ id: st, label: st, count: fStage.get(st) })), sel: fuStages, onToggle: tStage },
                { key: 'gnd', label: ar ? 'النوع' : 'Gender', allLabel: ar ? 'كل الأنواع' : 'All genders', allOn: fuGnd === 'all', onAll: () => setFuGnd('all'), opts: [{ id: 'm', label: ar ? 'ولاد' : 'Boys' }, { id: 'f', label: ar ? 'بنات' : 'Girls' }].filter(o => fGnd.has(o.id)).map(o => ({ ...o, count: fGnd.get(o.id) })), sel: fuGnd === 'all' ? [] : [fuGnd], onToggle: tGnd },
                ...(noYearStage ? [] : [ySec]),
                { key: 'fam', label: ar ? 'الأسرة' : 'Family', allLabel: ar ? 'كل الأسر' : 'All families', allOn: fuFams.length === 0, onAll: () => setFuFams([]), opts: (clsList as any[]).filter(c => yearOk(c, fuStages, fuYears) && fFam.has(c.id)).map((c: any) => ({ id: c.id, label: c.name[lang], color: c.color, count: fFam.get(c.id) })), sel: fuFams, onToggle: id => setFuFams(v => v.includes(id) ? v.filter(x => x !== id) : [...v, id]) },
            ], ['stage', 'gnd', 'year', 'fam'])} />;
        })()}
        <div className="att-sub" style={{ margin: 0 }} data-testid="fu-count">{ar ? `${num(fuList.length, lang)} من ${num(fuBase.length, lang)}` : `${fuList.length} of ${fuBase.length}`}</div>
        {aqBox}
        {fuList.length === 0 && <Empty ic={TI.follow} text={fuTabV === 'need' ? (ar ? 'مفيش أطفال محتاجين افتقاد دلوقتي 👍' : 'No kids need a follow-up right now') : t('noAlerts', lang)} />}
        {(() => { const ar = lang === 'ar'; const vis = fuList.filter(k => aqm(k.name[lang], k.id)).map(k => k.id);
            if (fuSel === null) return vis.length > 0 && <div className="att-chips"><button type="button" className="att-chip" onClick={() => { setFuSel([]); if (!fuBD) setFuBD(isoAdd(todayLocalIso(), 1)); }}>{ar ? 'تحديد أكتر من طفل' : 'Select several'}</button></div>;
            const date = fuBD || isoAdd(todayLocalIso(), 1);
            return <div className="att-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <Txt s={14} w={800}>{ar ? `اتحدد ${num(fuSel.length, lang)} من ${num(vis.length, lang)}` : `${fuSel.length} of ${vis.length} selected`}</Txt>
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
                    const pick = fuSel.slice(); if (!(await confirm({ msg: ar ? `تخطّط ${fuBK === 'visit' ? 'زيارة' : 'اتصال'} لـ ${num(pick.length, lang)} طفل يوم ${date}؟` : `Plan a ${fuBK} for ${pick.length} kids on ${date}?`, confirmLabel: ar ? 'خطّط' : 'Plan' }))) return;
                    setFuBusy(true); let bad = 0;
                    for (const id of pick) { const ok = await fuAdd({ kid: id, kind: fuBK, status: 'planned', date, time: '', result: '', note: '' }); if (!ok) bad++; }
                    setFuBusy(false); setFuSel(null); if (bad) Snack.showError(ar ? `${num(bad, lang)} ماتحفظوش` : `${bad} not saved`);
                }}>{ar ? 'خطّط للمحددين' : 'Plan for selected'}</button>
            </div>; })()}
        <div className="att-sub" style={{ margin: 0 }} data-testid="fu-hint">{fuTabV === 'need' ? (ar ? `الأطفال اللي غابوا ${num(alertThreshold, lang)} مرات ورا بعض أو أكتر. دوس اتصال أو زيارة وسجّل اللي حصل.` : `Kids who missed ${alertThreshold} or more in a row. Tap Call or Visit and record what happened.`) : (ar ? 'كل الأطفال. دوس اتصال أو زيارة لأي طفل.' : 'All kids. Tap Call or Visit for any kid.')}</div>
        {aq.trim() && fuList.length > 0 && fuList.filter(k => aqm(k.name[lang], k.id)).length === 0 && <Empty ic={I.search} text={t('noSearchResults', lang)} />}
        {fuList.slice((fuPgC - 1) * PAGE_SIZE, fuPgC * PAGE_SIZE).map(k => {
            const last = fuLastDone(k.id); const nxt = fuNextPlan(k.id);
            return <div className="att-card att-fu-card" key={k.id} onClick={fuSel !== null ? () => setFuSel(v => (v || []).includes(k.id) ? (v || []).filter(x => x !== k.id) : [...(v || []), k.id]) : () => setSelectedKid(k)} style={{ display: 'flex', flexDirection: 'column', gap: 8, cursor: 'pointer', ...(fuSel !== null ? { outline: fuSel.includes(k.id) ? '2px solid var(--orange)' : 'none' } : {}) }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <Avatar name={k.name[lang]} role="kid" stage={String(((clsOf(k.cls) as any) || {}).stage || '')} sex={k.sex || String(((clsOf(k.cls) as any) || {}).sex || '')} seed={k.id} chosen={(k as any).avatar} px={34} color={clsOf(k.cls).color} />
                    <div className="att-kidname" style={{ flex: 1, minWidth: 0 }}>
                        <Txt s={14.5} w={800}>{k.name[lang]}</Txt>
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
        <PageBar lang={lang} testid="fu-pager" page={fuPgC} pages={fuPages} total={fuList.length} onPage={setFuPg} />
        </>}
        {fuKid && <FollowLogSheet key={fuKid.id + fuKind + fuTabInit} kid={fuKid} lang={lang} rows={fuRows} addr={addrs.find(a => a.kid === fuKid.id) || null} canEdit={true} initKind={fuKind} initTab={fuTabInit} onClose={() => setFuKid(null)} onAdd={fuAdd} onEdit={fuEdit} onDel={fuDel} onAddr={addrSave} />}
    </AdminScreen>; })();
}
