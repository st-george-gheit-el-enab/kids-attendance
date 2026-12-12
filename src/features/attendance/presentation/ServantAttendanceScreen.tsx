import React from 'react';
import { PAGE_SIZE, PageBar, num } from '../../../core/ui/pager';
import { Empty } from '../../../core/ui/Empty';
import { t } from '../../../core/i18n/strings';
import { yearOk, yearSec } from '../domain/attendance';
import { facetMap, pruneSel } from '../../../core/ui/facets';
import { genderKey } from '../../kids/domain/people';
import { clsOf } from '../../families/domain/families';
import { I } from '../../../core/i18n/icons';
import { askConfirm } from '../../../core/ui/ConfirmHost';
import { cairoTodayIso } from '../../kids/domain/people';
import { AdminScreen } from '../../../core/ui/AdminScreen';
import { AttFilter } from './AttFilter';
import type { FSec, Mark } from '../domain/attendance';
import type { Session } from '../../auth/domain/session';
import type { SrvUser } from '../../staff/domain/permissions';
import { Avatar } from '../../../core/avatars/Avatar';
import { staffRole, staffSex } from '../../../core/avatars';
import { StatusToast } from '../../../core/ui/StatusToast';
import { Txt } from '../../../core/ui/Txt';
import { DayCalendar } from './DayCalendar';
import { fmtFull } from '../../../core/format/dates';

/** Screen markup for "srvAttScreen". All state and handlers come from the shell (app/App.tsx) through `s`. */
export interface ServantAttendanceScreenProps {
    aqBox: React.JSX.Element;
    clsList: { id: string; color: string; name: { ar: string; en: string; }; stage: string; year: number; sex: string; }[];
    lang: "ar" | "en";
    /** Switch back to the kids' roll (same two-section screen, his 12 Dec request). */
    onOpenKids?: () => void;
    runMut: (action: string, payload: Record<string, unknown>, resyncOnFail?: boolean) => Promise<any | null>;
    scopeSecs: (secs: FSec[], keys: string[]) => FSec[];
    session: Session | null;
    setAdminView: (value: React.SetStateAction<"users" | "home" | "names" | "kids" | "families" | "compaccess" | "svcs" | "srvatt" | "lessons" | "prep" | "follow" | "dcheck" | "events" | "bdays" | "broadcast" | "points" | "settings" | "reports" | "sched" | "files" | "perms" | "archive" | "actlog">) => void;
    setSelectedUser: (value: React.SetStateAction<SrvUser | null>) => void;
    setSrvBusy: (value: React.SetStateAction<boolean>) => void;
    setSrvInfo: (value: React.SetStateAction<{ by: string; at: string; } | null>) => void;
    setSrvMarks: (value: React.SetStateAction<Record<string, Mark>>) => void;
    setSrvPg: (value: React.SetStateAction<number>) => void;
    setSrvSaved: (value: React.SetStateAction<boolean>) => void;
    setSvFams: (value: React.SetStateAction<string[]>) => void;
    setSvGnd: (value: React.SetStateAction<"all" | "m" | "f">) => void;
    setSvRoles: (value: React.SetStateAction<string[]>) => void;
    setSvStages: (value: React.SetStateAction<string[]>) => void;
    setSvYears: (value: React.SetStateAction<string[]>) => void;
    srvBusy: boolean;
    srvInfo: { by: string; at: string; } | null;
    srvLoaded: boolean;
    srvMarks: { [x: string]: Mark; };
    srvPages: number;
    srvPgC: number;
    srvSaved: boolean;
    /** r511: the day being shown/saved, picked from the calendar like the kids' roll. */
    srvDay: string;
    srvDays: string[];
    setSrvDay: (value: React.SetStateAction<string>) => void;
    srvShown: SrvUser[];
    svFams: string[];
    svGnd: "all" | "m" | "f";
    svRoles: string[];
    svStages: string[];
    svYears: string[];
    users: SrvUser[];
}

export function ServantAttendanceScreen(s: ServantAttendanceScreenProps) {
    const { aqBox, clsList, lang, onOpenKids, runMut, scopeSecs, session, setAdminView, setSelectedUser, setSrvBusy, setSrvInfo, setSrvMarks, setSrvPg, setSrvSaved, setSvFams, setSvGnd, setSvRoles, setSvStages, setSvYears, srvBusy, srvInfo, srvLoaded, srvMarks, srvPages, srvPgC, srvSaved, srvShown, srvDay, srvDays, setSrvDay, svFams, svGnd, svRoles, svStages, svYears, users } = s;
    // r500: the admin accounts are auto-present and never listed here (his 12 Dec request):
    // the list is the teachers/leaders roll only, so the name and the counter both skip them.
    // r502 (his 12 Dec 04:28 note): guardians are never in this list - it is
    // teachers and أمناء only. Admins are auto-present and skipped too.
    const staff = users.filter(u => u.role === 'teacher' || u.role === 'servant');
    const [srvCal, setSrvCal] = React.useState(false);
    return <AdminScreen lang={lang} onBack={() => setAdminView('home')} titleKey="tileSrvAtt" subKey="srvAttSub">

        <div className="att-summary"><Txt s={15} w={800}>{num(staff.filter(u => srvMarks[u.id] === 'p').length, lang)} {t('presentOf', lang)} {num(staff.length, lang)}</Txt></div>
        {/* r511 (his 12 Dec request): same calendar as the kids' roll, so any past day can be opened and saved. */}
        <div className="att-chips" style={{ gap: 8, marginBottom: 8 }}>
            <button type="button" className={srvDay === cairoTodayIso() ? 'att-chip' : 'att-chip on'} data-testid="srv-day" onClick={() => setSrvCal(o => !o)}>
                {srvDay === cairoTodayIso() ? (lang === 'ar' ? 'النهارده' : 'Today') : fmtFull(srvDay, lang)}
            </button>
        </div>
        {srvCal && <div className="att-card" style={{ marginBottom: 10 }}>
            <DayCalendar dates={srvDays} selected={srvDay} lang={lang} onPick={d => { setSrvDay(d); setSrvCal(false); setSrvSaved(false); }} />
        </div>}
        {(() => {
            // r194: المرحلة → النوع → السنة → الأسرة (then الدور), each list driven by the choice before it.
            const roleOf = (u: any) => u.role === 'admin' ? 'admin' : (u.leader ? 'leader' : 'teacher');
            const stOf = (u: any) => { if (u.leader) return String(u.leaderStage || ''); const c = (clsList as any[]).find(x => x.id === u.cls); return (c && c.stage) || ''; };
            const yrOf = (u: any) => { if (u.leader) return ''; const c = (clsList as any[]).find(x => x.id === u.cls); if (!c || !c.stage || c.stage === 'حضانة') return ''; return String(c.stage) + '|' + (Number(c.year) || 0); };
            const rows = (staff as any[]).map(u => ({ stage: stOf(u), gnd: genderKey(u.sex) || '', year: yrOf(u), fam: u.cls || '', kind: roleOf(u) }));
            const sel = { stage: svStages, gnd: svGnd === 'all' ? [] : [svGnd as string], year: svYears, fam: svFams, kind: svRoles };
            const fStage = facetMap(rows, sel, 'stage'), fGnd = facetMap(rows, sel, 'gnd'), fYear = facetMap(rows, sel, 'year'), fFam = facetMap(rows, sel, 'fam'), fKind = facetMap(rows, sel, 'kind');
            const yBase = yearSec(lang, clsList as any[], svStages, svYears, setSvYears, v => { setSvFams(v); setSrvSaved(false); });
            const ySec: FSec = { ...yBase, opts: yBase.opts.filter(o => fYear.has(o.id)).map(o => ({ ...o, count: fYear.get(o.id) })) };
            // r196: a stage with no school years (حضانة) hides the year dropdown instead of showing it empty.
            const yearStages = new Set(yBase.opts.map(o => String(o.id).split('|')[0]));
            const noYearStage = svStages.length > 0 && !svStages.some(st => yearStages.has(st));
            const tStage = (id: string) => {
                const next = svStages.includes(id) ? svStages.filter(x => x !== id) : [...svStages, id];
                setSvStages(next);
                const years = pruneSel(svYears, facetMap(rows, { ...sel, stage: next }, 'year'));
                setSvYears(years);
                setSvFams(pruneSel(svFams, facetMap(rows, { ...sel, stage: next, year: years }, 'fam')));
                setSrvSaved(false);
            };
            const tGnd = (id: string) => {
                const g = svGnd === id ? 'all' : id;
                setSvGnd(g as 'all' | 'm' | 'f');
                const s2 = { ...sel, gnd: g === 'all' ? [] : [g] };
                const years = pruneSel(svYears, facetMap(rows, s2, 'year'));
                setSvYears(years);
                setSvFams(pruneSel(svFams, facetMap(rows, { ...s2, year: years }, 'fam')));
                setSrvSaved(false);
            };
            const tRole = (id: string) => {
                const next = svRoles.includes(id) ? svRoles.filter(x => x !== id) : [...svRoles, id];
                setSvRoles(next);
                const s2 = { ...sel, kind: next };
                const stages = pruneSel(svStages, facetMap(rows, s2, 'stage'));
                setSvStages(stages);
                const years = pruneSel(svYears, facetMap(rows, { ...s2, stage: stages }, 'year'));
                setSvYears(years);
                setSvFams(pruneSel(svFams, facetMap(rows, { ...s2, stage: stages, year: years }, 'fam')));
                setSrvSaved(false);
            };
            return <AttFilter lang={lang} testid="srv-filter" secs={scopeSecs([
                { key: 'stage', label: lang === 'ar' ? 'المرحلة' : 'Stage', allLabel: lang === 'ar' ? 'كل المراحل' : 'All stages', allOn: svStages.length === 0, onAll: () => { setSvStages([]); setSvYears([]); setSvFams([]); setSrvSaved(false); }, opts: Array.from(new Set((clsList as any[]).map(c => String(c.stage || '')).filter(Boolean))).filter(st => fStage.has(st)).map(st => ({ id: st, label: st, count: fStage.get(st) })), sel: svStages, onToggle: tStage },
                { key: 'gnd', label: lang === 'ar' ? 'النوع' : 'Gender', allLabel: lang === 'ar' ? 'الكل' : 'All', allOn: svGnd === 'all', onAll: () => setSvGnd('all'), opts: [{ id: 'm', label: lang === 'ar' ? 'ذكر' : 'Male' }, { id: 'f', label: lang === 'ar' ? 'أنثى' : 'Female' }].filter(o => fGnd.has(o.id)).map(o => ({ ...o, count: fGnd.get(o.id) })), sel: svGnd === 'all' ? [] : [svGnd], onToggle: tGnd },
                ...(noYearStage ? [] : [ySec]),
                { key: 'role', label: lang === 'ar' ? 'الدور' : 'Role', allLabel: lang === 'ar' ? 'الكل' : 'All', allOn: svRoles.length === 0, onAll: () => { setSvRoles([]); setSrvSaved(false); }, opts: [{ id: 'leader', label: lang === 'ar' ? 'أمين خدمة' : 'Leader' }, { id: 'teacher', label: lang === 'ar' ? 'أستاذ' : 'Teacher' }].filter(o => fKind.has(o.id)).map(o => ({ ...o, count: fKind.get(o.id) })), sel: svRoles, onToggle: tRole },
            ], ['stage', 'gnd', 'year', 'role'])} />;
        })()}
        <div className="att-sub" style={{ margin: 0 }} data-testid="srv-count">{lang === 'ar' ? `${num(srvShown.length, lang)} من ${num(staff.length, lang)}` : `${srvShown.length} of ${staff.length}`}</div>
        {aqBox}
        {(() => { const vis = srvShown; const setAll = (v: 'p' | 'a' | null) => { setSrvMarks(m => { const n = { ...m }; vis.forEach(u => { n[u.id] = v; }); return n; }); setSrvSaved(false); }; return vis.length > 0 && <div className="att-chips" style={{ gap: 8 }}>
            <button type="button" className="att-chip att-markall" onClick={() => setAll('p')}>{lang === 'ar' ? 'حضّر الكل' : 'All present'}</button>
            <button type="button" className="att-chip" onClick={() => setAll('a')}>{lang === 'ar' ? 'غيّب الكل' : 'All absent'}</button>
            <button type="button" className="att-chip" onClick={() => setAll(null)}>{lang === 'ar' ? 'مسح الكل' : 'Clear all'}</button>
        </div>; })()}
        {srvShown.slice((srvPgC - 1) * PAGE_SIZE, srvPgC * PAGE_SIZE).map(u => <div className="att-kid" key={u.id} style={session && u.id === session.username ? { border: '2px solid var(--orange)' } : undefined}>
            <div onClick={() => setSelectedUser(u)} style={{ cursor: 'pointer' }}><Avatar name={u.name[lang]} role={staffRole(u)} sex={staffSex(u)} seed={String(u.staffId || u.id)} px={40} color={u.cls ? clsOf(u.cls).color : 'var(--navy)'} /></div>
            <div className="att-kidname" onClick={() => setSelectedUser(u)} style={{ cursor: 'pointer' }}>
                <Txt s={14} w={700}>{u.name[lang]}{session && u.id === session.username ? <Txt as="span" data-testid="srv-me" className="att-perm"  w={900} style={{ background: 'var(--orange)', color: '#1b1204', marginInlineStart: 6 }}>{lang === 'ar' ? 'أنت' : 'You'}</Txt> : null}</Txt>
                <div className="att-kidclass">{u.role === 'admin' ? (lang === 'ar' ? 'مسؤول' : 'Admin') : u.role === 'parent' ? (lang === 'ar' ? 'ولي أمر' : 'Parent') : u.leader ? (lang === 'ar' ? 'أمين خدمة' : 'Leader') : (lang === 'ar' ? 'أستاذ' : 'Teacher')}{u.cls ? ' · ' + clsOf(u.cls).name[lang] : ''}{srvMarks[u.id] === 'p' ? ' · ' + t('present', lang) : srvMarks[u.id] === 'a' ? ' · ' + t('absent', lang) : ''}</div>
            </div>
            <button type="button" className={srvMarks[u.id] === 'p' ? 'att-mark att-p-on' : 'att-mark att-p-off'} onClick={() => { setSrvMarks(m => ({ ...m, [u.id]: m[u.id] === 'p' ? null : 'p' })); setSrvSaved(false); }}>{t('present', lang)}</button>
            <button type="button" className={srvMarks[u.id] === 'a' ? 'att-mark att-a-on' : 'att-mark att-a-off'} onClick={() => { setSrvMarks(m => ({ ...m, [u.id]: m[u.id] === 'a' ? null : 'a' })); setSrvSaved(false); }}>{t('absent', lang)}</button>
        </div>)}
        <PageBar lang={lang} testid="srv-pager" page={srvPgC} pages={srvPages} total={srvShown.length} onPage={setSrvPg} />
        {srvShown.length === 0 && <Empty ic={I.search} text={lang === 'ar' ? 'مفيش حد بالفلاتر دي' : 'Nobody matches these filters'} />}
        <StatusToast msg={srvSaved ? t('savedOk', lang) : null} kind="ok" lang={lang} />
        {srvInfo && <div className="att-sub" data-testid="srv-saved-info" style={{ textAlign: 'center' }}>{lang === 'ar' ? `آخر حفظ: ${srvInfo.at}` : `Last saved: ${srvInfo.at}`}</div>}
        <button type="button" data-testid="srv-save" className="att-btn att-btn-orange" disabled={srvBusy || !srvLoaded} style={srvBusy || !srvLoaded ? { opacity: 0.6 } : {}} onClick={() => askConfirm('save', async () => {
            setSrvBusy(true);
            try {
                const marks: Record<string, string | null> = {};
                Object.keys(srvMarks).forEach(k => { if (srvMarks[k] === 'p' || srvMarks[k] === 'a') marks[k] = srvMarks[k] as string; else if (srvMarks[k] === null) marks[k] = null; });
                const r = await runMut('srvAttSave', { date: srvDay, marks }, false);
                if (r && r.ok) { setSrvSaved(true); setSrvInfo({ by: String(r.savedBy || ''), at: String(r.savedAt || '') }); }
            } finally { setSrvBusy(false); }
        }, lang === 'ar' ? `هتحفظ حضور الأساتذة ${srvDay === cairoTodayIso() ? 'النهارده' : 'ليوم ' + fmtFull(srvDay, lang)} (${num(staff.filter(u => srvMarks[u.id] === 'p').length, lang)} حاضر، ${num(staff.filter(u => srvMarks[u.id] === 'a').length, lang)} غايب). متأكد؟` : `Save today's teacher attendance (${staff.filter(u => srvMarks[u.id] === 'p').length} present, ${staff.filter(u => srvMarks[u.id] === 'a').length} absent)?`)}>{srvBusy ? <span className="att-spinner" /> : null}{t('saveSrv', lang)}</button>
    </AdminScreen>;
}
