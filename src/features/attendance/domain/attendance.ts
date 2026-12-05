import type { Lang } from '../../auth/domain/session';
import { t } from '../../../core/i18n/strings';
import { num } from '../../../core/ui/pager';
import { gradeText } from '../../families/domain/families';

export type Mark = 'p' | 'a' | null;

export function buildReport(kidsL: { code: string; name: string; cls: string }[], attL: { d: string; code: string; status: string }[], lang: Lang, t: (k: any, l: Lang) => string, period?: string): { csv: string; html: string } {
    const esc = (v: string) => '"' + String(v).replace(/"/g, '""') + '"';
    const rows = kidsL.map(k => {
        const recs = attL.filter(a => a.code === k.code);
        const p = recs.filter(a => a.status === 'حاضر').length;
        return { name: k.name, cls: k.cls, p, a: recs.length - p, total: recs.length, rate: recs.length ? Math.round(p * 100 / recs.length) + '%' : '-' };
    });
    const csv = '﻿' + [t('repCols', lang), ...rows.map(r => [esc(r.name), esc(r.cls), r.p, r.a, r.total, r.rate].join(','))].join('\n');
    const escH = (v: string) => String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    const tds = rows.map(r => '<tr><td>' + escH(r.name) + '</td><td>' + escH(r.cls) + '</td><td>' + r.p + '</td><td>' + r.a + '</td><td>' + r.total + '</td><td>' + r.rate + '</td></tr>').join('');
    const html = '<html dir="rtl"><head><meta charset="utf-8"><title>' + t('tileReports', lang) + '</title><style>body{font-family:sans-serif;padding:24px}table{border-collapse:collapse;width:100%}td,th{border:1px solid #ccc;padding:8px;text-align:right}th{background:#1F3A5F;color:#fff}thead{display:table-header-group}tr{page-break-inside:avoid}</style></head><body onload="window.print()"><h2>' + t('tileReports', lang) + '</h2>' + (period ? '<p dir="ltr" style="text-align:right">' + period + '</p>' : '') + '<table><thead><tr><th>' + t('repCols', lang).split(',').join('</th><th>') + '</th></tr></thead><tbody>' + tds + '</tbody></table></body></html>';
    return { csv, html };
}

export const WEEK = [18, 20, 17, 21, 19, 22];

export const WEEK_LABELS = {
    ar: ['16/10/2026', '23/10/2026', '30/10/2026', '6/11/2026', '13/11/2026', '20/11/2026'],
    en: ['16/10/2026', '23/10/2026', '30/10/2026', '6/11/2026', '13/11/2026', '20/11/2026'],
};

export type FSec = { key: string; label: string; allLabel: string; allOn: boolean; onAll: () => void; opts: { id: string; label: string; color?: string; count?: number }[]; sel: string[]; onToggle: (id: string) => void; locked?: boolean; allHidden?: boolean };

export const ATT_FILTER_VARIANT: 'a' | 'b' | 'c' | 'd' | 'e' | 'f' | 'g' = 'g';

export function gndSec(lang: Lang, val: 'all' | 'm' | 'f', set: (v: 'all' | 'm' | 'f') => void, maleLabel?: string, femaleLabel?: string): FSec {
    const ar = lang === 'ar';
    return { key: 'gnd', label: ar ? 'النوع' : 'Gender', allLabel: ar ? 'الكل' : 'All', allOn: val === 'all', onAll: () => set('all'), opts: [{ id: 'm', label: maleLabel || (ar ? 'ولاد' : 'Boys') }, { id: 'f', label: femaleLabel || (ar ? 'بنات' : 'Girls') }], sel: val === 'all' ? [] : [val], onToggle: (id) => set(val === id ? 'all' : (id as 'm' | 'f')) };
}

export const yearOk = (c: any, stages: string[], years: string[]) => (stages.length === 0 || stages.includes(String(c.stage || ''))) && (years.length === 0 || (!!c.stage && ((c.stage === 'حضانة' && stages.includes('حضانة')) || years.includes(String(c.stage) + '|' + (Number(c.year) || 0)))));

export const yearSec = (lang: Lang, classes: any[], stages: string[], years: string[], setYears: (f: (v: string[]) => string[]) => void, setFams: (v: string[]) => void): FSec => {
    const ar = lang === 'ar';
    const opts: { id: string; label: string }[] = [];
    classes.filter(c => c.stage && c.stage !== 'حضانة' && (stages.length === 0 || stages.includes(String(c.stage)))).forEach(c => { const id = c.stage + '|' + (Number(c.year) || 0); if (!opts.some(o => o.id === id)) opts.push({ id, label: c.stage === 'شباب' ? (c.year ? (ar ? 'دفعة ' + num(c.year, lang) : 'Cohort ' + c.year) : (ar ? 'عام' : 'General')) : (gradeText(c.stage, Number(c.year) || 0, lang) || String(c.year)) }); });
    opts.sort((a, b) => a.id.localeCompare(b.id, 'ar', { numeric: true }));
    return { key: 'year', label: ar ? 'السنة الدراسية' : 'School year', allLabel: ar ? 'كل السنوات' : 'All years', allOn: years.length === 0, onAll: () => { setYears(() => []); setFams([]); }, opts, sel: years, onToggle: id => { setYears(v => v.includes(id) ? v.filter(x => x !== id) : [...v, id]); setFams([]); } };
};
