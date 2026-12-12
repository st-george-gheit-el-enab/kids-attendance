import { attendanceData } from '../data/attendanceData';
import React from 'react';
import { t } from '../../../core/i18n/strings';
import { fmtFull } from '../../../core/format/dates';
import { PICK_STAGES, YOUTH_MIXED, clsOf } from '../../families/domain/families';
import { nm, trData } from '../../../core/i18n/names';
import { num } from '../../../core/ui/pager';
import { I } from '../../../core/i18n/icons';
import { Mark } from '../domain/attendance';
import { askConfirm } from '../../../core/ui/ConfirmHost';
import { apiCall } from '../../../core/api/client';
import { enqueue } from '../../../core/offline/offline';
import { TodayBanner } from '../../schedule/presentation/Schedule';
import { FamilyPicker, IdTag } from '../../families/presentation/FamilyPicker';
import { AttFilter } from './AttFilter';
import { PICK_STAGES } from '../../families/domain/families';
import { DayCalendar } from './DayCalendar';
import { Empty } from '../../../core/ui/Empty';
import type { Kid } from '../../kids/domain/kid';
import type { Perms } from '../../staff/domain/permissions';
import type { Role, Session } from '../../auth/domain/session';
import type { SD } from '../../schedule/presentation/Schedule';
import { Avatar } from '../../../core/avatars/Avatar';
import { StatusToast } from '../../../core/ui/StatusToast';
import { Txt } from '../../../core/ui/Txt';

/** Screen markup for "attendanceFull". All state and handlers come from the shell (app/App.tsx) through `s`. */
export interface AttendanceScreenProps {
    activeCls: string;
    alertThreshold: number;
    allInClass: Kid[];
    attClasses: { id: string; color: string; name: { ar: string; en: string; }; stage: string; year: number; sex: string; }[];
    attKind: string;
    /** Stage filter: when set, the kids list is every child of that stage, across all families. */
    attStage?: string;
    canRecStage?: boolean;
    onSetAttStage?: (v: string) => void;
    stageOpts?: string[];
    attRows: [string, string, string, (string | undefined)?][];
    calDates: string[];
    calOpen: boolean;
    canRecHere: boolean;
    classKids: Kid[];
    clsList: { id: string; color: string; name: { ar: string; en: string; }; stage: string; year: number; sex: string; }[];
    currentCls: string;
    effCan: (cls: string, kind: "school" | "hymn" | null, perm: keyof Perms) => boolean;
    effKind: string;
    flashErr: (key: string) => void;
    histOf: (k: Kid) => Mark[];
    hymnAtt: { [x: string]: { d: string; lesson: string; status: string; g?: string; }[]; };
    isPast: boolean;
    kids: Kid[];
    kindOfRow: (r: [string, string, string, string?]) => string;
    lang: "ar" | "en";
    mark: (id: string, v: Mark) => void;
    marks: { [x: string]: Mark; };
    marksDirtyRef: React.RefObject<boolean>;
    marksInitRef: React.RefObject<Record<string, Mark>>;
    mixedActive: boolean;
    /** Switch to the teachers' roll (same two-section screen, his 12 Dec request). */
    onOpenSrvAtt?: () => void;
    /** Admin filter: boys/girls (his 12 Dec 04:20 note). */
    attSex?: string;
    onSetAttSex?: (v: string) => void;
    pastDates: string[];
    pickerShown: boolean;
    presentCount: number;
    query: string;
    queued: boolean;
    refresh: (bg?: boolean) => void;
    role: Role | null;
    saveBusy: boolean;
    saved: boolean;
    schedD: SD | null;
    session: Session | null;
    setActiveCls: (value: React.SetStateAction<string>) => void;
    setAttKind: (value: React.SetStateAction<string>) => void;
    setCalOpen: (value: React.SetStateAction<boolean>) => void;
    setLsQueue: (value: React.SetStateAction<any[]>) => void;
    setMarks: (value: React.SetStateAction<Record<string, Mark>>) => void;
    setOffline: (value: React.SetStateAction<boolean>) => void;
    setQrOpen: (value: React.SetStateAction<boolean>) => void;
    setQuery: (value: React.SetStateAction<string>) => void;
    setQueued: (value: React.SetStateAction<boolean>) => void;
    setSaveBusy: (value: React.SetStateAction<boolean>) => void;
    setSaved: (value: React.SetStateAction<boolean>) => void;
    setSchedOpen: (value: React.SetStateAction<number | null>) => void;
    setSelectedKid: (value: React.SetStateAction<Kid | null>) => void;
    setViewDate: (value: React.SetStateAction<string>) => void;
    stepDay: (dir: 1 | -1) => void;
    svcTypes: { id: string; name: string; archived?: boolean; }[];
    todayIso: string;
    todayStr: string;
    viewDate: string;
    viewMarks: { [x: string]: Mark; };
    visibleClasses: { id: string; color: string; name: { ar: string; en: string; }; stage: string; year: number; sex: string; }[];
    youthMixedOk: boolean;
    youthRecFams: { id: string; color: string; name: { ar: string; en: string; }; stage: string; year: number; sex: string; }[];
}

export function AttendanceScreen(s: AttendanceScreenProps) {
    const { activeCls, alertThreshold, allInClass, attStage, canRecStage, onSetAttStage, stageOpts, attClasses, attKind, attRows, calDates, calOpen, canRecHere, classKids, clsList, currentCls, effCan, effKind, flashErr, histOf, hymnAtt, isPast, kids, kindOfRow, lang, mark, marks, marksDirtyRef, marksInitRef, mixedActive, onOpenSrvAtt, attSex, onSetAttSex, pastDates, pickerShown, presentCount, query, queued, refresh, role, saveBusy, saved, schedD, session, setActiveCls, setAttKind, setCalOpen, setLsQueue, setMarks, setOffline, setQrOpen, setQuery, setQueued, setSaveBusy, setSaved, setSchedOpen, setSelectedKid, setViewDate, stepDay, svcTypes, todayIso, todayStr, viewDate, viewMarks, visibleClasses, youthMixedOk, youthRecFams } = s;
    // r498 (his 12 Dec 04:20 note): the admin filter uses the same compact
    // users-screen filter shape (core/ui/FilterBlock) instead of stacked chip rows:
    // one row of dropdowns - service, stage (full list), gender, family - and the
    // chosen values as removable chips right under it, so families are reachable
    // without scrolling.
    const svcSec: FSec = {
        key: 'svc', label: lang === 'ar' ? 'الخدمة' : 'Service', allLabel: lang === 'ar' ? 'الكل' : 'All', allOn: false, allHidden: true, onAll: () => setAttKind('school'),
        // r501: a role only sees the services it can actually record in (his 12 Dec 04:22 note).
        opts: svcTypes.filter(s2 => !s2.archived).filter(s2 => role === 'admin' || (attClasses as any[]).some(c => effCan(c.id, s2.id === 'hymn' ? 'hymn' : s2.id === 'school' ? 'school' : null, 'recAtt'))).map(s2 => ({ id: s2.id, label: nm('svc', s2.id, s2.name, lang) })),
        sel: [effKind],
        onToggle: (id) => { setAttKind(id); setViewDate(''); if (id !== 'school' && activeCls === YOUTH_MIXED && youthRecFams.length) setActiveCls(youthRecFams[0].id); const tm: Record<string, Mark> = {}; kids.forEach(k => { tm[k.id] = null; }); if (id === 'hymn') kids.forEach(k => { const hx = (hymnAtt[k.id] || []).find(x => x.d === todayStr); if (hx) tm[k.id] = hx.status === 'غائب' ? 'a' : 'p'; }); else attRows.forEach(rw => { if (rw[0] === todayStr && kindOfRow(rw) === id) tm[rw[1]] = rw[2] as Mark; }); setMarks(tm); setSaved(false); setQueued(false); },
    };
    const stageSec: FSec = {
        key: 'stage', label: lang === 'ar' ? 'المرحلة' : 'Stage', allLabel: lang === 'ar' ? 'كل المراحل' : 'All stages', allOn: !attStage, onAll: () => onSetAttStage && onSetAttStage(''),
        opts: (role === 'admin' ? PICK_STAGES.map(x => x.ar) : [...new Set((attClasses as any[]).map(c => String(c.stage || '')).filter(Boolean))] as string[]).map(st => ({ id: st, label: (PICK_STAGES.find(x => x.ar === st) as any)?.[lang] || st })),
        sel: attStage ? [attStage] : [],
        onToggle: (id) => { if (!onSetAttStage) return; onSetAttStage(attStage === id ? '' : id); },
    };
    const sexSec: FSec = {
        key: 'gnd', label: lang === 'ar' ? 'النوع' : 'Gender', allLabel: lang === 'ar' ? 'الكل' : 'All', allOn: !attSex, onAll: () => onSetAttSex && onSetAttSex(''),
        opts: [{ id: 'ولاد', label: t('sexBoys', lang) }, { id: 'بنات', label: t('sexGirls', lang) }],
        sel: attSex ? [attSex] : [],
        onToggle: (id) => { if (!onSetAttSex) return; onSetAttSex(attSex === id ? '' : id); },
    };
    const famSec: FSec = {
        key: 'fam', label: lang === 'ar' ? 'الأسرة' : 'Family', allLabel: lang === 'ar' ? 'كل الأسر' : 'All families', allOn: !currentCls, onAll: () => setActiveCls(''),
        opts: (attClasses as any[]).filter(c => (!attStage || String(c.stage) === attStage) && (!attSex || String(c.sex || '') === attSex)).map(c => ({ id: c.id, label: (lang === 'ar' ? 'أسرة ' : '') + c.name[lang], color: c.color })),
        sel: currentCls && currentCls !== YOUTH_MIXED ? [currentCls] : [],
        onToggle: (id) => { if (attStage && onSetAttStage) onSetAttStage(''); setActiveCls(currentCls === id ? '' : id); },
    };
    return <div className="att-shell att-tight">
        <div className="att-topbar">
            <div>
                <Txt className="att-title"  s={20}>{isPast ? t('pastTitle', lang) : t('today', lang)}</Txt>
                <div className="att-sub">{fmtFull(isPast ? viewDate : todayStr, lang)}</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 3, flexWrap: 'wrap', minWidth: 0 }}>
                    <Txt as="span" s={17} w={800} style={{ color: 'var(--title)', overflowWrap: 'break-word', minWidth: 0 }}>{currentCls === '' ? t('pickFamilyFirst', lang) : <><span className="att-dot" style={{ background: mixedActive ? 'var(--orange)' : clsOf(currentCls).color, width: 11, height: 11, display: 'inline-block', marginInlineEnd: 5 }} />{mixedActive ? t('allYouth', lang) : (lang === 'ar' ? `أسرة ${clsOf(currentCls).name[lang]}` : `${clsOf(currentCls).name[lang]} family`)}</>}</Txt>
                    {!mixedActive && currentCls !== '' && <span className="att-sub" style={{ overflowWrap: 'break-word', minWidth: 0 }}>{[(((clsOf(currentCls) as any).stage || '') ? ((PICK_STAGES.find(x => x.ar === (clsOf(currentCls) as any).stage) as any)?.[lang] || (clsOf(currentCls) as any).stage) : ''), trData((clsOf(currentCls) as any).sex || '', lang), (((clsOf(currentCls) as any).stage === 'شباب' && Number((clsOf(currentCls) as any).year) > 0) ? (lang === 'ar' ? `دفعة ${num((clsOf(currentCls) as any).year, lang)}` : `Cohort ${(clsOf(currentCls) as any).year}`) : '')].filter(Boolean).join(' · ')}</span>}
                </div>
                {mixedActive && <div className="att-sub" style={{ marginTop: 2, overflowWrap: 'break-word', lineHeight: 1.6 }}>{youthRecFams.map((c: any) => c.name[lang] + (Number(c.year) > 0 ? (lang === 'ar' ? ` (دفعة ${num(c.year, lang)})` : ` (cohort ${c.year})`) : '')).join(' + ')}</div>}
            </div>
        </div>
        {!isPast && schedD && session && role !== 'parent' && <TodayBanner lang={lang} d={schedD} classes={clsList as any} role={role || ''} kind={effKind} svcName={(svcTypes.find(s2 => s2.id === effKind) || { name: '' }).name} kids={kids as any} attRows={attRows as any} onOpen={() => setSchedOpen(0)} />}
        <AttFilter lang={lang} testid="att-filter" secs={famSec.opts.length > 1 ? [svcSec, stageSec, sexSec, famSec] : [svcSec, stageSec, sexSec]} />
        {visibleClasses.length > 0 && visibleClasses.some((c: any) => !c.stage) && (role === 'admin' || attClasses.length === 0) && <div className="att-banner" style={{ color: 'var(--title)' }}>{I.warn}<div style={{ flex: 1 }}>{role === 'admin' ? t('unclassHintAdmin', lang) : t('unclassHintUser', lang)}</div></div>}
        {(pastDates.length > 0 || calDates.length > 0) && <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {attKind === 'school' && pastDates.length > 0 && <button type="button" className="att-iconbtn" onClick={() => stepDay(-1)} disabled={isPast && pastDates.indexOf(viewDate) === 0} style={lang === 'ar' ? {} : { transform: 'scaleX(-1)' }}>{I.back}</button>}
            <Txt s={13} w={700} style={{ flex: 1, textAlign: 'center', color: 'var(--title)' }}>{fmtFull(isPast ? viewDate : todayStr, lang)}</Txt>
            {attKind === 'school' && pastDates.length > 0 && <button type="button" className="att-iconbtn" onClick={() => stepDay(1)} disabled={!isPast} style={lang === 'ar' ? { transform: 'scaleX(-1)' } : {}}>{I.back}</button>}
            <button type="button" className={calOpen ? 'att-mini' : 'att-mini att-mini-ghost'} onClick={() => setCalOpen(o => !o)}>{t('calOpen', lang)}</button>
        </div>}
        {calOpen && <div className="att-card">{calDates.length ? <DayCalendar dates={calDates} selected={isPast ? viewDate : todayStr} lang={lang} onPick={d => { setViewDate(d === todayStr ? '' : d); setCalOpen(false); }} /> : <div className="att-sub">{t('calNoDays', lang)}</div>}</div>}
        {isPast && <div className="att-banner" style={{ background: 'color-mix(in srgb, var(--orange) 16%, var(--bg))', color: 'var(--title)' }}>{I.warn}<div style={{ flex: 1 }}>{t('pastDay', lang)}</div><button type="button" className="att-mini att-mini-ghost" onClick={() => setViewDate('')}>{t('backToday', lang)}</button></div>}
        {currentCls !== '' && <div className="att-summary">
            <div style={{ flex: '1 1 170px', minWidth: 0 }}>
            <Txt s={15} w={800} style={{ whiteSpace: 'nowrap' }}>{num(presentCount, lang)} {t('presentOf', lang)} {num(allInClass.length, lang)}</Txt>
            <Txt s={12} style={{ opacity: .85 }}>{isPast ? fmtFull(viewDate, lang) : `${t('savingFor', lang)} ${fmtFull(todayStr, lang)}`}</Txt>
            </div>
        {!isPast && (attStage ? !!canRecStage : currentCls === YOUTH_MIXED ? mixedActive : canRecHere) && allInClass.length > 0 && <div className="att-chips" style={{ gap: 8 }}>
            <button type="button" className="att-chip att-markall" data-testid="mark-all" onClick={() => { marksDirtyRef.current = true; setMarks(m => { const n = { ...m }; classKids.forEach(k => { n[k.id] = 'p'; }); return n; }); setSaved(false); setQueued(false); }}>{lang === 'ar' ? 'حضّر الكل' : 'All present'}</button>
            <button type="button" className="att-chip" data-testid="mark-all-absent" onClick={() => { marksDirtyRef.current = true; setMarks(m => { const n = { ...m }; classKids.forEach(k => { n[k.id] = 'a'; }); return n; }); setSaved(false); setQueued(false); }}>{lang === 'ar' ? 'غيّب الكل' : 'All absent'}</button>
            <button type="button" className="att-chip" data-testid="mark-all-clear" onClick={() => { marksDirtyRef.current = true; setMarks(m => { const n = { ...m }; classKids.forEach(k => { n[k.id] = null; }); return n; }); setSaved(false); setQueued(false); }}>{lang === 'ar' ? 'مسح الكل' : 'Clear all'}</button>
        </div>}
        </div>}
        {session && role !== 'admin' && visibleClasses.length === 0 && <Txt className="att-card"  s={13} style={{ textAlign: 'center', color: 'var(--muted)' }}>{t('noClassesForYou', lang)}</Txt>}
        {currentCls !== '' && <div className="att-search">{I.search}<input value={query} onChange={e => setQuery(e.target.value)} placeholder={t('searchPh', lang)} /></div>}
        <Txt s={14} style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--muted)', padding: '0 4px', flexWrap: 'wrap' }}>
            <Txt as="span"  w={700}>{t('histLegend', lang)}:</Txt>
            <span style={{ width: 16, height: 16, borderRadius: 5, background: 'var(--green)', display: 'inline-block' }} />
            <span>{t('histP', lang)}</span>
            <span style={{ width: 16, height: 16, borderRadius: 5, background: 'var(--red-bg)', border: '1px solid var(--red)', display: 'inline-block' }} />
            <span>{t('histA', lang)}</span>
            <span>({t('histDir', lang)})</span>
        </Txt>
        {classKids.map(k => {
            const c = clsOf(k.cls);
            const kidRec = attStage ? !!canRecStage : currentCls === YOUTH_MIXED ? (mixedActive && effCan(k.cls, 'school', 'recAtt')) : canRecHere;
            return <div className="att-kid" key={k.id}>
                <button type="button" className="att-avatar" style={{ background: c.color, padding: 0, overflow: 'hidden' }} onClick={() => setSelectedKid(k)}><Avatar name={k.name[lang]} role="kid" stage={String(((clsOf(k.cls) as any) || {}).stage || '')} sex={k.sex || String(((clsOf(k.cls) as any) || {}).sex || '')} seed={k.id} chosen={(k as any).avatar} px={44} color={c.color} /></button>
                <div className="att-kidname">
                    <button type="button" onClick={() => setSelectedKid(k)}>{k.name[lang]}</button><IdTag id={k.id} />
                    <div className="att-kidclass"><span className="att-dot" style={{ background: c.color, width: 7, height: 7 }} />{c.name[lang]}{k.streak >= alertThreshold ? ` · ⚠ ${num(k.streak, lang)}` : ''}</div>
                    <div style={{ display: 'flex', gap: 3, marginTop: 4 }}>{histOf(k).slice(-5).map((h, i) => <span key={i} style={{ width: 12, height: 12, borderRadius: 4, background: h === 'p' ? 'var(--green)' : h === 'a' ? 'var(--red-bg)' : 'var(--line)', border: h === 'a' ? '1px solid var(--red)' : 'none' }} />)}</div>
                </div>
                <button type="button" disabled={isPast || !kidRec} className={viewMarks[k.id] === 'p' ? 'att-mark att-p-on' : 'att-mark att-p-off'} onClick={() => mark(k.id, 'p')}>{t('present', lang)}{viewMarks[k.id] === 'p' ? ' ✓' : ''}</button>
                <button type="button" disabled={isPast || !kidRec} className={viewMarks[k.id] === 'a' ? 'att-mark att-a-on' : 'att-mark att-a-off'} onClick={() => mark(k.id, 'a')}>{t('absent', lang)}{viewMarks[k.id] === 'a' ? ' ✕' : ''}</button>
            </div>;
        })}
        {classKids.length === 0 && allInClass.length > 0 && <Empty ic={I.search || I.warn} text={t('noSearchResults', lang)} />}
        <StatusToast msg={saved && currentCls !== '' ? `${t('savedOk', lang)} · ${num(presentCount, lang)}/${num(allInClass.length, lang)}` : null} kind="ok" lang={lang} />
        <StatusToast msg={queued && currentCls !== '' ? t('queuedMsg', lang) : null} kind="ok" lang={lang} />
        {!isPast && (currentCls !== '' || !!attStage) && (attStage ? !!canRecStage : currentCls === YOUTH_MIXED ? mixedActive : canRecHere) && <button type="button" className="att-btn att-btn-orange att-attsave" disabled={saveBusy} style={saveBusy ? { opacity: 0.6 } : {}} onClick={() => askConfirm('save', async () => {
            if (session) {
                if (saveBusy) return;
                const m: Record<string, string | null> = {};
                allInClass.forEach(k => { if (marks[k.id]) m[k.id] = marks[k.id]!; else if (marksInitRef.current[k.id]) m[k.id] = null; });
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
                            const rr = await attendanceData.setHymnAtt(now2 ? { token: session.token, code: k.id, date: todayIso, group: k.cls || currentCls, present: now2 === 'p', lesson: '' } : { token: session.token, code: k.id, date: todayIso, group: k.cls || currentCls, clear: true });
                            if (!rr || !rr.ok) { r = rr || { ok: false }; break; }
                        }
                    } else r = await attendanceData.saveAttendance({ token: session.token, date: todayIso, marks: m, kind: currentCls === YOUTH_MIXED ? 'school' : effKind });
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
}
