import React from 'react';
import { t } from '../../../core/i18n/strings';
import { Empty } from '../../../core/ui/Empty';
import { I } from '../../../core/i18n/icons';
import { clsOf, matchQ } from '../../families/domain/families';
import { num } from '../../../core/ui/pager';
import { ageLabel, cairoTodayIso, fmtDmy } from '../../kids/domain/people';
import { kidWho, waDefaultMsg } from '../../kids/domain/kid';
import { FollowUpSection } from '../../followup/presentation/Insights';
import { DateInput } from '../../../core/ui/DateInput';
import { NotRecStats } from '../../schedule/presentation/Schedule';
import { FamTree } from '../../families/presentation/FamTree';
import { BarDate } from './DayCalendar';
import type { Kid } from '../../kids/domain/kid';
import type { Role, Session } from '../../auth/domain/session';
import type { SD } from '../../schedule/presentation/Schedule';
import { Avatar } from '../../../core/avatars/Avatar';
import { Txt } from '../../../core/ui/Txt';

/** Screen markup for "stats". All state and handlers come from the shell (app/App.tsx) through `s`. */
export interface StatsScreenProps {
    absFrom: string;
    absFromEff: string;
    absTo: string;
    absToEff: string;
    alertThreshold: number;
    aq: string;
    ar: boolean;
    attCountOf: (k: Kid) => number;
    attRows: [string, string, string, (string | undefined)?][];
    attTopCls: string;
    bestShown: { label: { ar: string; en: string; }; count: number; };
    birthdays: Kid[];
    clsList: { id: string; color: string; name: { ar: string; en: string; }; stage: string; year: number; sex: string; }[];
    kids: Kid[];
    lang: "ar" | "en";
    monthBdays: Kid[];
    mostAbsent: { k: Kid; a: number; }[];
    periodCut: string;
    periodEnd: string;
    reportBody: React.JSX.Element;
    reportOpen: boolean;
    role: Role | null;
    schedD: SD | null;
    session: Session | null;
    setAbsFrom: (value: React.SetStateAction<string>) => void;
    setAbsTo: (value: React.SetStateAction<string>) => void;
    setAckConfirmId: (value: React.SetStateAction<string | null>) => void;
    setAq: (value: React.SetStateAction<string>) => void;
    setAttTopCls: (value: React.SetStateAction<string>) => void;
    setReportOpen: (value: React.SetStateAction<boolean>) => void;
    setSelectedKid: (value: React.SetStateAction<Kid | null>) => void;
    setStFrom: (value: React.SetStateAction<string>) => void;
    setStTo: (value: React.SetStateAction<string>) => void;
    setStatsPeriod: (value: React.SetStateAction<"all" | "month" | "3m" | "year" | "custom">) => void;
    setWaDraft: (value: React.SetStateAction<{ phone: string; who: string; text: string; } | null>) => void;
    stFrom: string;
    stTo: string;
    statsPeriod: "all" | "month" | "3m" | "year" | "custom";
    streakKids: Kid[];
    todayStr: string;
    visibleClasses: { id: string; color: string; name: { ar: string; en: string; }; stage: string; year: number; sex: string; }[];
    week: number[];
    weekLabels: { ar: string[]; en: string[]; };
}

export function StatsScreen(s: StatsScreenProps) {
    const { absFrom, absFromEff, absTo, absToEff, alertThreshold, aq, ar, attCountOf, attRows, attTopCls, bestShown, birthdays, clsList, kids, lang, monthBdays, mostAbsent, periodCut, periodEnd, reportBody, reportOpen, role, schedD, session, setAbsFrom, setAbsTo, setAckConfirmId, setAq, setAttTopCls, setReportOpen, setSelectedKid, setStFrom, setStTo, setStatsPeriod, setWaDraft, stFrom, stTo, statsPeriod, streakKids, todayStr, visibleClasses, week, weekLabels } = s;
    return <div className="att-shell">
        <div className="att-topbar"><Txt className="att-title" s={20}>{t('stats', lang)}</Txt>{role === 'admin' && <span className="att-chip" style={{ border: 'none', background: 'var(--chip)' }}>{I.sheet}{t('sheetBadge', lang)}</span>}</div>
        {role !== 'parent' && <FollowUpSection kids={kids} attRows={attRows as any} lang={lang} clsInfo={(id: string) => ({ name: clsOf(id).name, color: clsOf(id).color })} num={(n: number | string) => num(n, lang)} who={session ? (session.name || session.username) : ''} />}
        <div className="att-chips" data-testid="stats-period">{([['month', lang === 'ar' ? 'الشهر ده' : 'This month'], ['3m', lang === 'ar' ? 'آخر 3 شهور' : 'Last 3 months'], ['year', lang === 'ar' ? 'السنة' : 'This year'], ['all', lang === 'ar' ? 'كل الفترات' : 'All time'], ['custom', lang === 'ar' ? 'فترة مخصصة' : 'Custom range']] as const).map(([v, l]) => <button key={v} type="button" className={statsPeriod === v ? 'att-chip on' : 'att-chip'} data-testid={'stp-' + v} onClick={() => setStatsPeriod(v)}>{l}</button>)}</div>
        {statsPeriod === 'custom' && <div className="att-card" data-testid="stats-custom" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', gap: 10 }}>
                <div className="att-field" style={{ flex: 1 }}><label>{t('periodFrom', lang)}</label><DateInput value={stFrom} max={stTo || todayStr} onChange={e => setStFrom(e.target.value)} /></div>
                <div className="att-field" style={{ flex: 1 }}><label>{t('periodTo', lang)}</label><DateInput value={stTo} min={stFrom || undefined} onChange={e => setStTo(e.target.value)} /></div>
            </div>
            <div className="att-sub">{stFrom || stTo ? (lang === 'ar' ? 'الأرقام تحت على الفترة دي: ' : 'Numbers below use this period: ') + (stFrom ? fmtDmy(stFrom) : '...') + ' - ' + (stTo ? fmtDmy(stTo) : '...') : (lang === 'ar' ? 'اختار تاريخ البداية والنهاية. كل الأيام متاحة.' : 'Pick a start and an end date. Every day is selectable.')}</div>
            {(stFrom || stTo) && <button type="button" className="att-chip" data-testid="stats-custom-clear" onClick={() => { setStFrom(''); setStTo(''); }}>{lang === 'ar' ? 'مسح' : 'Clear'}</button>}
        </div>}
        <div className="att-stats3">
            <div className="att-stat">{week.length > 0 ? <div className="att-stat-v" style={{ color: 'var(--green)' }}>{num(week[week.length - 1], lang)}</div> : <Txt className="att-stat-v" s={15} color="var(--muted)" style={{ lineHeight: '30px' }}>{ar ? 'لسه مفيش تسجيل' : 'Nothing recorded yet'}</Txt>}<div className="att-stat-l">{ar ? 'حضروا آخر مرة' : 'Present last time'}</div>{week.length > 0 && <div className="att-stat-s">{week[week.length - 1] <= kids.length ? (ar ? `من ${num(kids.length, lang)} مسجل` : `of ${kids.length} registered`) : (ar ? 'في كل الخدمات' : 'across all services')}</div>}</div>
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
            // Never vanish: the filter lives inside this card, so returning null on an empty
            // selection took the filter away with it and the screen looked broken (his 12 Dec note).
            if (!pool.length) return <div className="att-card" style={{ padding: 12 }}>
                <div className="att-section-t" style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--orange)' }}>{I.trophy}{t('attBestTitle', lang)}</div>
                <Txt s={10} color="var(--muted)" style={{ marginTop: -4, marginBottom: 8 }}>{t('attBestSub', lang)}</Txt>
                <div style={{ marginBottom: 10 }}><FamTree lang={lang} testid="best-tree" value={attTopCls} onChange={setAttTopCls} fams={visibleClasses as any} allLabel={t('allClasses', lang)} countOf={id => kids.filter(k => k.cls === id).length} /></div>
                <Empty compact ic={I.trophy} text={ar ? 'لسه مفيش حضور متسجل في الاختيار ده' : 'No attendance recorded for this selection yet'} />
            </div>;
            const pod = [
                { medal: '#F5B921', deep: '#B8860B', lbl: t('compGold', lang), av: 76, ped: 62, crown: true },
                { medal: '#C9D3E0', deep: '#8E99A8', lbl: t('compSilver', lang), av: 58, ped: 42, crown: false },
                { medal: '#E0965A', deep: '#B06A3B', lbl: t('compBronze', lang), av: 58, ped: 32, crown: false },
            ];
            const seq = [1, 0, 2].filter(i => pool[i]);
            return <div className="att-card" style={{ padding: 12 }}>
                <div className="att-section-t" style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--orange)' }}>{I.trophy}{t('attBestTitle', lang)}</div>
                <Txt s={10} color="var(--muted)" style={{ marginTop: -4, marginBottom: 8 }}>{t('attBestSub', lang)}</Txt>
                <div style={{ marginBottom: 10 }}><FamTree lang={lang} testid="best-tree" value={attTopCls} onChange={setAttTopCls} fams={visibleClasses as any} allLabel={t('allClasses', lang)} countOf={id => kids.filter(k => k.cls === id).length} /></div>
                <div style={{ background: 'linear-gradient(180deg,#24385A 0%,#15263F 70%,#101E33 100%)', borderRadius: 20, padding: '18px 8px 0', display: 'flex', alignItems: 'flex-end', gap: 4, position: 'relative', overflow: 'hidden', boxShadow: '0 6px 18px rgba(16,30,51,.35)' }}>
                    <Txt as="span" s={13} style={{ position: 'absolute', top: 8, left: 14, color: 'rgba(255,255,255,.35)' }}>✦</Txt>
                    <Txt as="span" s={10} style={{ position: 'absolute', top: 26, right: 18, color: 'rgba(255,255,255,.25)' }}>✦</Txt>
                    <Txt as="span" s={11} style={{ position: 'absolute', top: 12, left: '46%', color: 'rgba(245,185,33,.5)' }}>✦</Txt>
                    {seq.map(idx => { const { k, n } = pool[idx]; const m = pod[idx]; return <div key={k.id} onClick={() => setSelectedKid(k)} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end', cursor: 'pointer', minWidth: 0 }}>
                        {m.crown && <svg width="40" height="26" viewBox="0 0 40 26" style={{ marginBottom: -2, filter: 'drop-shadow(0 2px 6px rgba(245,185,33,.8))' }}><path d="M3 22 L7 7 L14 14 L20 3 L26 14 L33 7 L37 22 Z" fill="#F5B921" stroke="#B8860B" strokeWidth="1.5" strokeLinejoin="round" /><rect x="3" y="22" width="34" height="3.5" rx="1.7" fill="#F5B921" stroke="#B8860B" /><circle cx="7" cy="5.5" r="2" fill="#FFE9A8" /><circle cx="20" cy="2" r="2.2" fill="#FFE9A8" /><circle cx="33" cy="5.5" r="2" fill="#FFE9A8" /></svg>}
                        <Avatar name={k.name[lang]} role="kid" stage={String(((clsOf(k.cls) as any) || {}).stage || '')} sex={k.sex || String(((clsOf(k.cls) as any) || {}).sex || '')} seed={k.id} chosen={(k as any).avatar} px={m.av} color={clsOf(k.cls).color} style={{ margin: 0, border: '3px solid ' + m.medal, boxShadow: '0 0 0 2px rgba(255,255,255,.18), 0 0 16px 2px ' + m.medal + '99' }} />
                        <Txt s={14} w={800} style={{ width: 26, height: 26, borderRadius: '50%', background: 'linear-gradient(180deg,' + m.medal + ',' + m.deep + ')', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', marginTop: -13, border: '2px solid #fff', position: 'relative', zIndex: 1, boxShadow: '0 2px 5px rgba(0,0,0,.35)' }}>{num(idx + 1, lang)}</Txt>
                        <Txt s={12.5} w={800} style={{ color: '#fff', marginTop: 4, maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{k.name[lang]}</Txt>
                        <Txt s={9.5} style={{ color: 'rgba(255,255,255,.72)', textAlign: 'center', lineHeight: 1.3, maxWidth: '100%' }}>{kidWho(k, lang)}</Txt>
                        <Txt s={13.5} w={800} style={{ color: m.medal }}>{num(n, lang)} <Txt as="span" s={10} w={600}>{t('attDaysUnit', lang)}</Txt></Txt>
                        <Txt s={10.5} w={700} style={{ color: m.medal, opacity: .85 }}>{m.lbl}</Txt>
                        <div style={{ width: '86%', height: m.ped, marginTop: 6, borderRadius: '10px 10px 0 0', background: 'linear-gradient(180deg,' + m.medal + '59,' + m.medal + '1A)', border: '1px solid ' + m.medal + '66', borderBottom: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <Txt as="span" s={m.crown ? 26 : 20} w={800} style={{ color: 'rgba(255,255,255,.9)', textShadow: '0 1px 3px rgba(0,0,0,.4)' }}>{num(idx + 1, lang)}</Txt>
                        </div>
                    </div>; })}
                </div>
            </div>;
        })()}
        <div className="att-card">
            <div className="att-section-t">{ar ? 'الحاضرين في آخر مرات' : 'Present, last few days'}</div>
            <div className="att-sub" style={{ marginBottom: 6 }}>{ar ? 'كل عمود يوم اتسجل فيه حضور. الرقم فوقه عدد الأطفال الحاضرين، والتاريخ تحته.' : 'Each bar is a day attendance was recorded. The number on top is how many kids were present, the date is below.'}</div>
            {week.length === 0 && <Empty compact ic={I.chart} text={ar ? 'لسه مفيش حضور متسجل' : 'No attendance recorded yet'} />}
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
                <Avatar name={k.name[lang]} role="kid" stage={String(((clsOf(k.cls) as any) || {}).stage || '')} sex={k.sex || String(((clsOf(k.cls) as any) || {}).sex || '')} seed={k.id} chosen={(k as any).avatar} px={34} color={clsOf(k.cls).color} />
                <div style={{ flex: 1 }}>{k.name[lang]}</div>
                <Txt s={12} color="var(--muted)">{k.birthday[lang]} · {ageLabel(k.bdayIso, cairoTodayIso(), lang, n => num(n, lang))}</Txt>
            </div>)}
            {birthdays.length === 0 && <div className="att-sub">{t('noBdaysWeek', lang)}</div>}
        </div>
        <div className="att-search">{I.search}<input data-testid="stats-search" value={aq} onChange={e => setAq(e.target.value)} placeholder={t('searchPh', lang)} /></div>
        <div className="att-card">
            <div className="att-section-t" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>{I.gift}{t('bdMonth', lang)}</div>
            {monthBdays.filter(k => matchQ(k.name[lang], k.id, aq)).map(k => <div className="att-rowline" key={k.id}>
                <Avatar name={k.name[lang]} role="kid" stage={String(((clsOf(k.cls) as any) || {}).stage || '')} sex={k.sex || String(((clsOf(k.cls) as any) || {}).sex || '')} seed={k.id} chosen={(k as any).avatar} px={34} color={clsOf(k.cls).color} />
                <div style={{ flex: 1 }}>{k.name[lang]}</div>
                <Txt s={12} color="var(--muted)">{k.birthday[lang]} · {ageLabel(k.bdayIso, cairoTodayIso(), lang, n => num(n, lang))}</Txt>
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
            <Txt s={10} color="var(--muted)" style={{ marginTop: -4 }}>{t('mostAbsentSub', lang)}</Txt>
            <div style={{ display: 'flex', gap: 8, margin: '2px 0 8px' }}>
                <div className="att-field" style={{ flex: 1 }}><label>{t('periodFrom', lang)}</label><DateInput value={absFrom} max={absToEff} onChange={e => setAbsFrom(e.target.value)} /></div>
                <div className="att-field" style={{ flex: 1 }}><label>{t('periodTo', lang)}</label><DateInput value={absTo} min={absFromEff} max={todayStr} onChange={e => setAbsTo(e.target.value)} /></div>
            </div>
            {(aq.trim() ? mostAbsent.filter(x => matchQ(x.k.name[lang], x.k.id, aq)) : mostAbsent.slice(0, 5)).map(x => <div className="att-rowline" key={x.k.id}>
                <span className="att-dot" style={{ background: clsOf(x.k.cls).color, width: 9, height: 9 }} />
                <div style={{ flex: 1 }}>{x.k.name[lang]}</div>
                <span className="att-perm" style={x.a > 3 ? { background: 'var(--red-bg)', color: 'var(--red-t)' } : {}}>{num(x.a, lang)} {t('absencesUnit', lang)}</span>
                <button type="button" className="att-linkish" onClick={() => setSelectedKid(x.k)}>{t('kidPage', lang)}</button>
            </div>)}
            {mostAbsent.length === 0 && <div className="att-sub">{t('noAbsences', lang)}</div>}
        </div>
        <div className="att-card">
            <div className="att-best" data-testid="best-day"><span className="att-best-ic">★</span><div className="att-best-tx"><div className="att-best-t">{t('bestEver', lang)}</div><div className="att-best-d">{(() => { const raw = String(bestShown.label[lang] || '').trim(); const mi = raw.search(/[0-9\u0660-\u0669]/); const wd = mi > 0 ? raw.slice(0, mi).trim() : ''; const dt = mi >= 0 ? raw.slice(mi).trim() : raw; return wd ? <><b>{wd}</b><span dir="ltr" style={{ unicodeBidi: 'isolate' }}>{num(dt, lang)}</span></> : <bdi>{num(dt, lang)}</bdi>; })()}</div><div className="att-best-s">{lang === 'ar' ? 'أكتر عدد حاضرين في يوم' : 'Most kids present in a day'}</div></div><div className="att-best-n"><b>{num(bestShown.count, lang)}</b><span>{lang === 'ar' ? 'حاضر' : 'present'}</span></div></div>
        </div>
        <button type="button" className="att-btn att-btn-orange" onClick={() => setReportOpen(!reportOpen)}>{reportOpen ? t('hideReport', lang) : t('report', lang)}</button>
        {reportOpen && <div className="att-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {reportBody}
        </div>}
    </div>;
}
