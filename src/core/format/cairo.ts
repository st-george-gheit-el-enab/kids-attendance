import type { Lang } from '../../features/auth/domain/session';

// Egypt wall-clock helpers. One home for "today in Cairo" and the shared date
// shapes, so no screen keeps its own Intl call.
const LOC = (lang: Lang) => (lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB');

/** Today's calendar date in Egypt (Africa/Cairo), not the device or UTC date. */
export function cairoTodayIso(now: Date = new Date()): string {
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}

/** Cairo "yyyy-MM-dd HH:mm" for a moment, to compare with the server's stamps. */
export function cairoStampNow(d: Date = new Date()): string {
    return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(d);
}

/** «الخميس ١٠ ديسمبر» / «Thursday, 10 December» */
export function fmtWdDayMonth(iso: string, lang: Lang): string {
    try { return new Date(iso + 'T12:00:00').toLocaleDateString(LOC(lang), { weekday: 'long', day: 'numeric', month: 'long' }); } catch { return iso; }
}

/** «١٠ ديسمبر» / «10 December» */
export function fmtDayMonth(iso: string, lang: Lang): string {
    try { return new Date(iso + 'T12:00:00').toLocaleDateString(LOC(lang), { day: 'numeric', month: 'long' }); } catch { return iso; }
}

/** «ديسمبر ٢٠٢٦» / «December 2026» */
export function fmtMonthYear(d: Date, lang: Lang): string {
    return new Intl.DateTimeFormat(LOC(lang), { month: 'long', year: 'numeric' }).format(d);
}

/** Weekday name for an explicit locale tag. */
export function fmtWeekday(iso: string, locale: string): string {
    try { return new Date(iso + 'T12:00:00').toLocaleDateString(locale, { weekday: 'long' }); } catch { return ''; }
}
