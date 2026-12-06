import React from 'react';
import { I } from '../../../core/i18n/icons';
import { T, t } from '../../../core/i18n/strings';
import { clsOf } from '../../families/domain/families';
import { fmtFull } from '../../../core/format/dates';
import { askConfirm } from '../../../core/ui/ConfirmHost';
import { nm, pn } from '../../../core/i18n/names';
import { num } from '../../../core/ui/pager';
import { DayCalendar } from './DayCalendar';
import { DayCompose, FilesStaff } from '../../files/presentation/Files';
import type { Perms } from '../../staff/domain/permissions';
import type { Kid } from '../../kids/domain/kid';
import type { Role, Session } from '../../auth/domain/session';
import type { DayFilter } from '../../files/presentation/Files';
import { Avatar } from '../../../core/avatars/Avatar';

/** Screen markup for "dayLogScreen". All state and handlers come from the shell (app/App.tsx) through `s`. */
export interface DayLogScreenProps {
    chainMut: <T>(fn: () => Promise<T>) => Promise<T>;
    clsList: { id: string; color: string; name: { ar: string; en: string; }; stage: string; year: number; sex: string; }[];
    cmtFor: string | null;
    cmtTxt: string;
    dayLogDate: string;
    dayLogDates: string[];
    dlAllMode: boolean;
    dlCalOpen: boolean;
    dlData: any;
    dlEmpty: string[];
    dlFilesTick: number;
    dlFilter: { stages: string[]; sex: "" | "\u0648\u0644\u0627\u062F" | "\u0628\u0646\u0627\u062A"; fams: string[]; years?: string[]; };
    dlForms: { [x: string]: { kind: "school" | "hymn"; vis: boolean; txt: string; }; };
    dlScope: { id: string; name: { ar: string; en: string; }; color: string; year: any; stage: any; sex: any; }[];
    dlShowEmpty: boolean;
    dlShown: { id: string; color: string; name: { ar: string; en: string; }; stage: string; year: number; sex: string; }[];
    dlStageOpts: { ar: string; label: string; }[];
    effCan: (cls: string, kind: "school" | "hymn" | null, perm: keyof Perms) => boolean;
    filesCall: (a: string, p?: Record<string, unknown>) => Promise<any>;
    hymnAtt: { [x: string]: { d: string; lesson: string; status: string; g?: string; }[]; };
    hymnGroupOf: (clsId: string) => { teacher: string; teacherName: string; kids: string[]; };
    kids: Kid[];
    lang: "ar" | "en";
    reloadDayLog: () => void;
    role: Role | null;
    runMut: (action: string, payload: Record<string, unknown>, resyncOnFail?: boolean) => Promise<any | null>;
    session: Session | null;
    setCmtFor: (value: React.SetStateAction<string | null>) => void;
    setCmtTxt: (value: React.SetStateAction<string>) => void;
    setDayLogDate: (value: React.SetStateAction<string>) => void;
    setDlCalOpen: (value: React.SetStateAction<boolean>) => void;
    setDlDataRaw: (value: any) => void;
    setDlFilesTick: (value: React.SetStateAction<number>) => void;
    setDlFilter: (value: React.SetStateAction<DayFilter>) => void;
    setDlForms: (value: React.SetStateAction<Record<string, { kind: "school" | "hymn"; vis: boolean; txt: string; }>>) => void;
    setDlShowEmpty: (value: React.SetStateAction<boolean>) => void;
    setSelectedKid: (value: React.SetStateAction<Kid | null>) => void;
}

export function DayLogScreen(s: DayLogScreenProps) {
    const { chainMut, clsList, cmtFor, cmtTxt, dayLogDate, dayLogDates, dlAllMode, dlCalOpen, dlData, dlEmpty, dlFilesTick, dlFilter, dlForms, dlScope, dlShowEmpty, dlShown, dlStageOpts, effCan, filesCall, hymnAtt, hymnGroupOf, kids, lang, reloadDayLog, role, runMut, session, setCmtFor, setCmtTxt, setDayLogDate, setDlCalOpen, setDlDataRaw, setDlFilesTick, setDlFilter, setDlForms, setDlShowEmpty, setSelectedKid } = s;
    return <div className="att-shell">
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
        {dlShown.length === 0 && <div className="att-card" data-testid="dl-empty" style={{ textAlign: 'center', color: 'var(--muted)', fontSize: 13 }}>{session && role !== 'admin' && dlScope.length === 0 ? t('noClassesForYou', lang) : (lang === 'ar' ? 'مفيش أسر بالاختيار ده. غيّر المرحلة أو السنة أو النوع.' : 'No families match this selection. Change the stage, year or gender.')}</div>}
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
                                <Avatar name={kid.name[lang]} role="kid" stage={String(((clsOf(kid.cls) as any) || {}).stage || '')} sex={kid.sex} seed={kid.id} chosen={(kid as any).avatar} px={30} color={c.color} />
                                <div style={{ flex: 1, minWidth: 0, cursor: 'pointer' }} onClick={() => setSelectedKid(kid)}>
                                    <div style={{ fontWeight: 700, fontSize: 13, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{kid.name[lang]}</div>
                                    <div style={{ fontSize: 10, color: 'var(--muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{t('recByLbl', lang)}: {String(by).split(' · ')[0]}</div>
                                </div>
                                {canNote && <button type="button" className="att-mini att-mini-ghost" style={{ flexShrink: 0 }} onClick={() => { setCmtFor(cmtFor === code ? null : code); setCmtTxt(''); }}>{t('cmtAdd', lang)}</button>}
                                <span className={st === 'حاضر' ? 'att-perm full' : 'att-perm'} style={{ flexShrink: 0 }}>{st === 'حاضر' ? t('hymnPresent', lang) : t('hymnAbsent', lang)}</span>
                            </div>
                            {cmtFor === code && <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
                                <input value={cmtTxt} onChange={e => setCmtTxt(e.target.value)} placeholder={t('cmtPh', lang)} style={{ flex: 1, minHeight: 38, fontSize: 13, padding: '0 10px', borderRadius: 10, border: '1px solid var(--line)', background: 'var(--surface)' }} />
                                <button type="button" className="att-mini" onClick={async () => {
                                    if (!cmtTxt.trim()) return;
                                    const txt0 = cmtTxt.trim(); setCmtFor(null); setCmtTxt('');
                                    if (session) { const r = await chainMut(() => runMut('kidCommentAdd', { date: dayLogDate, code, kind: dlF.kind, txt: txt0 }, false)); if (r) reloadDayLog(); }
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
                        <button type="button" className={n.vis ? 'att-permt on' : 'att-permt'} onClick={() => askConfirm('save', async () => { const on0 = !n.vis; setDlDataRaw((d: any) => d && d.notes ? { ...d, notes: d.notes.map((x: any) => x.row === n.row ? { ...x, vis: on0 } : x) } : d); const r = await chainMut(() => runMut('dayNoteVis', { row: n.row, on: on0 }, false)); if (!r) reloadDayLog(); }, lang === 'ar' ? (n.vis ? `هتخفي الملاحظة «${String(n.txt).slice(0, 60)}» عن الأهل. متأكد؟` : `هتظهّر الملاحظة «${String(n.txt).slice(0, 60)}» للأهل. متأكد؟`) : (n.vis ? `Hide the note '${String(n.txt).slice(0, 60)}' from parents?` : `Show the note '${String(n.txt).slice(0, 60)}' to parents?`))}>{t('noteVisLbl', lang)}</button>
                    </div>)}
                </div>
            </div>;
        })}
        {dlEmpty.length > 0 && <button type="button" className="att-card" data-testid="dl-empty" onClick={() => setDlShowEmpty(v => !v)} style={{ textAlign: 'center', cursor: 'pointer', border: 'none', fontWeight: 700, color: 'var(--title)' }}>{lang === 'ar' ? `${num(dlEmpty.length, lang)} أسر من غير تسجيل اليوم` : `${dlEmpty.length} families with no records`} <span style={{ color: 'var(--orange)' }}>· {dlShowEmpty ? (lang === 'ar' ? 'إخفاء' : 'Hide') : (lang === 'ar' ? 'إظهار' : 'Show')}</span></button>}
        {session && session.role !== 'parent' && <FilesStaff key={dlFilesTick} lang={lang} call={filesCall} date={dayLogDate} kids={kids as any} classes={clsList as any} admin={role === 'admin'} onPickDate={setDayLogDate} />}
    </div>;
}
