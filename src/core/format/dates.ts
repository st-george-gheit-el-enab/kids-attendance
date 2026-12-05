import type { Lang } from '../../features/auth/domain/session';
import { num } from '../ui/pager';
import { ageOn, cairoTodayIso } from '../../features/kids/domain/people';

export const AR_MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

export const EN_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const AR_WD = ['الأحد', 'الاتنين', 'التلات', 'الأربع', 'الخميس', 'الجمعة', 'السبت'];

export const EN_WD = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function fmtFull(iso: string, lang: Lang): string {
    if (!iso) return '';
    const d = new Date(iso + 'T00:00:00');
    if (isNaN(d.getTime())) return iso;
    return lang === 'ar' ? `${AR_WD[d.getDay()]} ${num(d.getDate(), 'ar')} ${AR_MONTHS[d.getMonth()]}` : `${EN_WD[d.getDay()]}, ${EN_MONTHS[d.getMonth()]} ${d.getDate()}`;
}

export function fmtDay(iso: string, lang: Lang): string {
    const d = new Date(iso + 'T00:00:00');
    if (isNaN(d.getTime())) return iso;
    return lang === 'ar' ? `${num(d.getDate(), 'ar')} ${AR_MONTHS[d.getMonth()]}` : `${EN_MONTHS[d.getMonth()]} ${d.getDate()}`;
}

export function fmtDayY(iso: string, lang: Lang): string {
    const d = new Date(iso + 'T00:00:00');
    if (isNaN(d.getTime())) return iso;
    return lang === 'ar' ? `${num(d.getDate(), 'ar')} ${AR_MONTHS[d.getMonth()]} ${num(d.getFullYear(), 'ar')}` : `${EN_MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
}

export function fmtDayW(iso: string, lang: Lang): string {
    const d = new Date(iso + 'T00:00:00');
    if (isNaN(d.getTime())) return iso;
    const wd = d.toLocaleDateString(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-US', { weekday: 'long' });
    return wd + ' ' + fmtDay(iso, lang);
}

export function daysToBirthday(iso: string): number {
    const d = new Date(iso + 'T00:00:00');
    if (isNaN(d.getTime())) return 9999;
    const now = new Date(); now.setHours(0, 0, 0, 0);
    let next = new Date(now.getFullYear(), d.getMonth(), d.getDate());
    if (next < now) next = new Date(now.getFullYear() + 1, d.getMonth(), d.getDate());
    return Math.round((next.getTime() - now.getTime()) / 86400000);
}

// Cairo wall-clock "now" as a UTC-style number, so it compares with the server's Cairo "yyyy-MM-dd HH:mm" stamps on any device time zone.
export function cairoWallNow(): number {
    try {
        const o: Record<string, number> = {};
        new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Cairo', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).formatToParts(new Date()).forEach(x => { if (x.type !== 'literal') o[x.type] = Number(x.value); });
        return Date.UTC(o.year, o.month - 1, o.day, o.hour, o.minute);
    } catch { const n = new Date(); return Date.UTC(n.getFullYear(), n.getMonth(), n.getDate(), n.getHours(), n.getMinutes()); }
}

export function ageFrom(iso?: string): number | null { return ageOn(iso, cairoTodayIso()); }

// 12/2/2024 style date (day/month/year, Latin digits) for charts and report lines.
export function fmtNumDate(iso: string): string {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || '');
    return m ? `${+m[3]}/${+m[2]}/${m[1]}` : iso;
}

export function todayLocalIso(): string { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
