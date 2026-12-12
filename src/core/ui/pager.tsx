// Shared pager + Arabic-numeral helper (used by App.tsx and Events.tsx).
import React from 'react';
type Lang = 'ar' | 'en';

const AR_D = '٠١٢٣٤٥٦٧٨٩';
// Filter-block counts render in Latin digits: at chip size the Arabic-Indic five (5) reads as a zero.
export const lat = (s: string | number) => String(s).replace(/[٠-٩]/g, d => String(AR_D.indexOf(d)));
// A bare zero is always written 0: the Arabic-Indic zero looks like a tiny dot at large sizes. Missing or NaN values show 0, never "undefined".
export const num = (n: number | string, lang: Lang) => {
    if (n === undefined || n === null || (typeof n === 'number' && !isFinite(n)) || String(n) === 'undefined' || String(n) === 'NaN') return '0';
    if (String(n) === '0') return '0';
    return String(n); // Latin digits everywhere: the Arabic-Indic five reads as a zero at chip size (his call, 2026-12-05)
};

// Arabic day-count agreement (his 12 Dec note): 1 → «يوم», 2 → «يومين», 3–10 → «N أيام», 11+ → «N يوم».
// Shared because three screens print a day count: the attendance report, trips, and birthdays.
export const arDays = (n: number, lang: Lang = 'ar') => {
    const k = Math.max(0, Math.floor(Number(n) || 0));
    if (lang !== 'ar') return k === 1 ? '1 day' : k + ' days';
    if (k === 1) return 'يوم';
    if (k === 2) return 'يومين';
    return num(k, 'ar') + (k >= 3 && k <= 10 ? ' أيام' : ' يوم');
};

export const PAGE_SIZE = 15;
export const PageBar = ({ lang, page, pages, total, onPage, testid }: { lang: Lang; page: number; pages: number; total: number; onPage: (p: number) => void; testid?: string }) => {
    if (total <= PAGE_SIZE) return null;
    const start = Math.max(1, Math.min(page - 2, pages - 4));
    const nums: number[] = [];
    for (let i = start; i <= Math.min(pages, start + 4); i++) nums.push(i);
    return <div data-testid={testid} style={{ display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'center', margin: '4px 0 2px' }}>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center' }}>
            <button type="button" className="att-btn-ghost" style={{ padding: '6px 10px', fontSize: 12.5 }} disabled={page <= 1} onClick={() => onPage(page - 1)}>{lang === 'ar' ? '\u2039 \u0627\u0644\u0633\u0627\u0628\u0642' : '\u2039 Prev'}</button>
            {nums.map(n => <button key={n} type="button" className={n === page ? 'att-chip on' : 'att-chip'} onClick={() => onPage(n)}>{num(n, lang)}</button>)}
            <button type="button" className="att-btn-ghost" style={{ padding: '6px 10px', fontSize: 12.5 }} disabled={page >= pages} onClick={() => onPage(page + 1)}>{lang === 'ar' ? '\u0627\u0644\u062A\u0627\u0644\u064A \u203A' : 'Next \u203A'}</button>
        </div>
        <div className="att-sub" style={{ margin: 0 }}>{lang === 'ar' ? `\u0635\u0641\u062D\u0629 ${num(page, lang)} \u0645\u0646 ${num(pages, lang)}` : `Page ${page} of ${pages}`}</div>
    </div>;
};
