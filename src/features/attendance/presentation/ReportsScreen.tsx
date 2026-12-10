import React from 'react';
import { t } from '../../../core/i18n/strings';
import { num } from '../../../core/ui/pager';
import { fmtNumDate } from '../../../core/format/dates';
import { AdminScreen } from '../../../core/ui/AdminScreen';
import { DateInput } from '../../../core/ui/DateInput';
import { BarDate } from './DayCalendar';
import type { Kid } from '../../kids/domain/kid';
import { Txt } from '../../../core/ui/Txt';
import { Empty } from '../../../core/ui/Empty';
import { I } from '../../../core/i18n/icons';

/** Screen markup for "reportsScreen". All state and handlers come from the shell (app/App.tsx) through `s`. */
export interface ReportsScreenProps {
    CLASS_ATT: { [x: string]: number; };
    clsList: { id: string; color: string; name: { ar: string; en: string; }; stage: string; year: number; sex: string; }[];
    doExport: (kind: "excel" | "pdf") => Promise<void>;
    lang: "ar" | "en";
    points: { [x: string]: number; };
    repA: number;
    repByDate: { [x: string]: { p: number; a: number; }; };
    repDates: string[];
    repFrom: string;
    repMax: number;
    repMonthEnd: string;
    repMonthStart: string;
    repP: number;
    repPrev: { from: string; to: string; };
    repTo: string;
    reportPanel: React.JSX.Element;
    setAdminView: (value: React.SetStateAction<"users" | "home" | "names" | "kids" | "families" | "compaccess" | "svcs" | "srvatt" | "lessons" | "prep" | "follow" | "dcheck" | "events" | "bdays" | "broadcast" | "points" | "settings" | "reports" | "sched" | "files" | "perms" | "archive" | "actlog">) => void;
    setRepFrom: (value: React.SetStateAction<string>) => void;
    setRepTo: (value: React.SetStateAction<string>) => void;
    topByPoints: Kid[];
}

export function ReportsScreen(s: ReportsScreenProps) {
    const { CLASS_ATT, clsList, doExport, lang, points, repA, repByDate, repDates, repFrom, repMax, repMonthEnd, repMonthStart, repP, repPrev, repTo, reportPanel, setAdminView, setRepFrom, setRepTo, topByPoints } = s;
    return <AdminScreen lang={lang} onBack={() => setAdminView('home')} titleKey="tileReports">
        <div className="att-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div className="att-section-t" style={{ marginBottom: 0 }}>{t('repPeriodT', lang)}</div>
            <div className="att-chips">
                <button type="button" className={repFrom === repMonthStart && repTo === repMonthEnd ? 'att-chip on' : 'att-chip'} onClick={() => { setRepFrom(repMonthStart); setRepTo(repMonthEnd); }}>{t('repThisMonth', lang)}</button>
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
            {repDates.length === 0 && <Empty compact ic={I.chart} text={t('repNoData', lang)} />}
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
                <Txt s={12.5} w={700} style={{ width: 84, flexShrink: 0, overflowWrap: 'anywhere', lineHeight: 1.3 }}>{c.name[lang]}</Txt>
                <div style={{ flex: 1, minWidth: 20, height: 12, borderRadius: 6, background: 'var(--chip)', overflow: 'hidden' }}><div style={{ width: (has ? Math.max(0, Math.min(100, cv)) : 0) + '%', height: '100%', background: c.color, borderRadius: 6 }} /></div>
                <Txt as="strong"  s={12.5} style={{ color: 'var(--title)', width: 44, flexShrink: 0, textAlign: 'end' }}>{has ? num(cv, lang) + (lang === 'en' ? '%' : '٪') : '—'}</Txt>
            </div>; })}
        </div>
        <div className="att-card" style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <div className="att-section-t">{t('topKids', lang)}</div>
            {topByPoints.slice(0, 5).map((k, i) => <div className="att-rowline" key={k.id}>
                <Txt s={13} w={800} style={{ width: 20, color: i < 3 ? 'var(--orange)' : 'var(--muted)' }}>{num(i + 1, lang)}</Txt>
                <Txt s={13.5} style={{ flex: 1 }}>{k.name[lang]}</Txt>
                <Txt as="strong"  s={13}>{num(points[k.id], lang)} {t('ptsUnit', lang)}</Txt>
            </div>)}
        </div>
        {reportPanel}
    </AdminScreen>;
}
