import React from 'react';
import { t } from '../../../core/i18n/strings';
import { API_URL, apiCall } from '../../../core/api/client';
import { num } from '../../../core/ui/pager';
import { clsOf } from '../../families/domain/families';
import { I } from '../../../core/i18n/icons';
import { evalLevelColor, evalLevelEn } from '../../kids/domain/kid';
import { fmtDay, fmtDayW } from '../../../core/format/dates';
import { nm, pn, trData } from '../../../core/i18n/names';
import { FilesParent } from '../../files/presentation/Files';
import { ParentEvents } from '../../events/presentation/Events';
import { ParentAddress } from '../../followup/presentation/AddrEditor';
import { DateInput, DayInput } from '../../../core/ui/DateInput';
import { DayCalendar } from '../../attendance/presentation/DayCalendar';
import type { AddrRow } from '../../followup/domain/followup';
import type { Role, Session } from '../../auth/domain/session';
import type { Mark } from '../../attendance/domain/attendance';

/** Screen markup for "parentView". All state and handlers come from the shell (app/App.tsx) through `s`. */
export interface ParentViewProps {
    addrParent: (status: string, note: string) => Promise<boolean>;
    addrs: AddrRow[];
    answerProposal: (rid: string, yes: boolean) => Promise<void>;
    bootstrap: (sess: Session, bg?: boolean, kid?: string) => Promise<void>;
    claimBusy: boolean;
    claimKid: (code: string) => void;
    claimOpen: boolean;
    claimQ: string;
    claimRes: { kid: string; mask: string; age: string; clsName: string; }[];
    filesCall: (a: string, p?: Record<string, unknown>) => Promise<any>;
    flagNotMine: (code: string, nm: string) => void;
    guardReqs: { id: string; kind: "notmine" | "missing" | "addoffer" | "claim" | "delreq"; parent: string; kidCode?: string; kidName: string; kidAge?: string; famName?: string; done: boolean; status?: "waiting" | "accepted" | "declined"; propKid?: string; prop?: any; parentName?: string; kidsCount?: number; created?: string; }[];
    hiddenKids: string[];
    hymns: { id: string; name: string; }[];
    lang: "ar" | "en";
    occList: string[];
    openParDay: (d: string) => Promise<void>;
    openParHymnDay: (d: string) => Promise<void>;
    parCalDates: string[];
    parCalOpen: boolean;
    parDay: string;
    parDayData: any;
    parDayHasContent: boolean;
    parEvDate: string;
    parFrom: string;
    parHymnDate: string;
    parHymnDayData: { date: string; rows: any[]; } | null;
    parRangeBad: boolean;
    parRangeOn: boolean;
    parShown: string[];
    parShownP: number;
    parTo: string;
    parentEvents: { d: string; t: string; txt: string; }[];
    parentHymnOcc: string[];
    parentMyKids: { code: string; name: string; }[];
    propInfo: (r: any) => { name: string; by: number; stage: string; year: number; fam: string; color: any; } | null;
    pv: any;
    pvStOf: (d: string) => Mark | null;
    role: Role | null;
    session: Session | null;
    setClaimOpen: (value: React.SetStateAction<boolean>) => void;
    setClaimQ: (value: React.SetStateAction<string>) => void;
    setClaimRes: (value: React.SetStateAction<{ kid: string; mask: string; age: string; clsName: string; }[]>) => void;
    setMissingAge: (value: React.SetStateAction<string>) => void;
    setMissingFam: (value: React.SetStateAction<string>) => void;
    setMissingName: (value: React.SetStateAction<string>) => void;
    setMissingOpen: (value: React.SetStateAction<boolean>) => void;
    setMissingSent: (value: React.SetStateAction<boolean>) => void;
    setNotMineAsk: (value: React.SetStateAction<boolean>) => void;
    setParCalOpen: (value: React.SetStateAction<boolean>) => void;
    setParEvDate: (value: React.SetStateAction<string>) => void;
    setParFrom: (value: React.SetStateAction<string>) => void;
    setParRangeOn: (value: React.SetStateAction<boolean>) => void;
    setParTo: (value: React.SetStateAction<string>) => void;
    svcTypes: { id: string; name: string; archived?: boolean; }[];
    todayStr: string;
}

export function ParentView(s: ParentViewProps) {
    const { addrParent, addrs, answerProposal, bootstrap, claimBusy, claimKid, claimOpen, claimQ, claimRes, filesCall, flagNotMine, guardReqs, hiddenKids, hymns, lang, occList, openParDay, openParHymnDay, parCalDates, parCalOpen, parDay, parDayData, parDayHasContent, parEvDate, parFrom, parHymnDate, parHymnDayData, parRangeBad, parRangeOn, parShown, parShownP, parTo, parentEvents, parentHymnOcc, parentMyKids, propInfo, pv, pvStOf, role, session, setClaimOpen, setClaimQ, setClaimRes, setMissingAge, setMissingFam, setMissingName, setMissingOpen, setMissingSent, setNotMineAsk, setParCalOpen, setParEvDate, setParFrom, setParRangeOn, setParTo, svcTypes, todayStr } = s;
    return pv ? <div className="att-shell">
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
        {session && role === 'parent' && <div className="att-card" data-testid="mykids-manage" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ fontWeight: 800, fontSize: 14 }}>{t('switchKidLbl', lang)}</div>
            {guardReqs.filter(rq2 => rq2.kind === 'addoffer' && rq2.status === 'waiting').map(rq2 => { const pi = propInfo(rq2); return <div key={rq2.id} data-testid={'addoffer-' + rq2.id} style={{ display: 'flex', flexDirection: 'column', gap: 6, border: '1.5px dashed var(--orange)', borderRadius: 12, padding: '8px 12px' }}>
                <div style={{ fontWeight: 700, fontSize: 13.5 }}>{t('addOfferT', lang)}</div>
                {pi && <div style={{ fontSize: 14 }}><b>{pi.name}</b>{pi.fam ? ' · ' + pi.fam : ''}</div>}
                <div style={{ display: 'flex', gap: 8 }}><button type="button" className="att-mini att-mini-or" style={{ flex: 1 }} data-testid={'addoffer-yes-' + rq2.id} onClick={() => answerProposal(rq2.id, true)}>{t('confYes', lang)}</button><button type="button" className="att-mini att-mini-ghost" style={{ flex: 1 }} data-testid={'addoffer-no-' + rq2.id} onClick={() => answerProposal(rq2.id, false)}>{t('confNo', lang)}</button></div>
            </div>; })}
            {parentMyKids.filter(mk0 => hiddenKids.indexOf(mk0.code) === -1).map(mk2 => <div key={mk2.code} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{ flex: 1, minWidth: 0, fontWeight: 700, fontSize: 14 }}>{mk2.name}</div>
                <button type="button" className="att-mini att-mini-red" data-testid={'notmine-' + mk2.code} onClick={() => flagNotMine(mk2.code, mk2.name)}>{t('notMineShort', lang)}</button>
            </div>)}
            <button type="button" className="att-mini att-mini-or" data-testid="claim-open" onClick={() => { setClaimOpen(o => !o); setClaimQ(''); setClaimRes([]); }}>{t('myKidsAdd', lang)}</button>
            {claimOpen && <div data-testid="claim-panel" style={{ display: 'flex', flexDirection: 'column', gap: 8, borderTop: '1px solid var(--line)', paddingTop: 8 }}>
                <div className="att-field" style={{ margin: 0 }}><input data-testid="claim-search" placeholder={t('myKidsSearchPh', lang)} value={claimQ} onChange={e => setClaimQ(e.target.value)} /></div>
                {claimBusy && <div className="att-sub" style={{ margin: 0 }}>{t('loading', lang)}</div>}
                {claimRes.map(m3 => <div key={m3.kid} data-testid={'claim-res-' + m3.kid} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div style={{ flex: 1, minWidth: 0 }}><div style={{ fontWeight: 700, fontSize: 14 }}>{m3.mask}</div><div style={{ fontSize: 12, color: 'var(--muted)' }}>{[m3.age ? (lang === 'ar' ? `${m3.age} سنين` : `${m3.age} yrs`) : '', m3.clsName].filter(Boolean).join(' · ')}</div></div>
                    <button type="button" className="att-mini att-mini-or" data-testid={'claim-pick-' + m3.kid} onClick={() => claimKid(m3.kid)}>{t('myKidsClaim', lang)}</button>
                </div>)}
                <div className="att-sub" style={{ margin: 0 }}>{t('claimNote', lang)}</div>
            </div>}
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
    </div> : (session ? null : <div className="att-shell"><div className="att-sub" style={{ textAlign: "center", padding: 30 }}>...</div></div>);
}
