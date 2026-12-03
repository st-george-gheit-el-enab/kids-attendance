import { T } from '../../../core/i18n/strings';
import type { Lang } from '../../auth/domain/session';
import { cairoWallNow } from '../../../core/format/dates';

// One notification row: coloured type icon, title, text, friendly time, unread accent.
export const NOTE_STYLE: Record<string, { c: string; d: string }> = {
    follow: { c: '#2E7DE0', d: 'M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z' },
    bday: { c: '#E8735A', d: 'M20 12v9H4v-9M2 7h20v5H2zM12 22V7M12 7H7.5a2.5 2.5 0 1 1 0-5C11 2 12 7 12 7zM12 7h4.5a2.5 2.5 0 1 0 0-5C13 2 12 7 12 7z' },
    address: { c: '#D64545', d: 'M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11zM12 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4' },
    absent: { c: '#D64545', d: 'M12 8v5M12 16.5v.5M10.3 3.9L2.6 17.5A2 2 0 0 0 4.3 20.5h15.4a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z' },
    alert: { c: '#F28C28', d: 'M12 21s-7-4.5-7-10a4 4 0 0 1 7-2 4 4 0 0 1 7 2c0 5.5-7 10-7 10z' },
    assign: { c: '#2E7DE0', d: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M19 8v6M22 11h-6' },
    account: { c: '#7E57C2', d: 'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8' },
    birthday: { c: '#E0577D', d: 'M20 12v9H4v-9M2 7h20v5H2zM12 22V7M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7zM12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z' },
    comp: { c: '#E0A21B', d: 'M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3' },
    broadcast: { c: '#0b1a3a', d: 'M3 11v2a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1zM15.5 8.5a5 5 0 0 1 0 7M18.5 5.500a9 9 0 0 1 0 13' },
    noatt: { c: '#D64545', d: 'M5 12l4 4 10-10' },
    update: { c: '#F28C28', d: 'M21 12a9 9 0 1 1-3-6.7L21 8M21 3v5h-5' },
};

// Notifications must always read newest first by the REAL time, whatever order the rows arrive in.
export function noteKey(at: string): number {
    const a = String(at || '');
    let m = a.match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/);
    if (!m) {
        const d = new Date(a); if (isNaN(d.getTime())) return NaN;
        const p = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(d);
        m = p.match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/);
        if (!m) return NaN;
    }
    return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4]), Number(m[5]));
}

export function sortNotes<T extends { at: string }>(list: T[]): T[] {
    return list.map((x, i) => ({ x, i, k: noteKey(x.at) })).sort((p, q) => (isNaN(p.k) || isNaN(q.k)) ? p.i - q.i : (q.k - p.k) || p.i - q.i).map(o => o.x);
}

// Facebook-style relative time: "منذ دقيقة", "منذ ساعتين", "منذ 3 أيام" (English: "5 minutes ago").
export function noteWhen(at: string, lang: Lang): string {
    const m = String(at || '').match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2}))?/);
    if (!m) { const dd = new Date(String(at || '')); if (at && !isNaN(dd.getTime())) { const p = (x: number) => String(x).padStart(2, '0'); return noteWhen(`${dd.getFullYear()}-${p(dd.getMonth() + 1)}-${p(dd.getDate())}`, lang); } return at || ''; }
    const ar = lang === 'ar';
    const nowW = cairoWallNow();
    const evW = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), m[4] ? Number(m[4]) : 0, m[5] ? Number(m[5]) : 0);
    const unit = (n: number, one: string, two: string, few: string, many: string, enOne: string, enMany: string) =>
        ar ? 'منذ ' + (n === 1 ? one : n === 2 ? two : n <= 10 ? `${n} ${few}` : `${n} ${many}`) : `${n} ${n === 1 ? enOne : enMany} ago`;
    if (!m[4]) {
        const days = Math.round((Date.UTC(new Date(nowW).getUTCFullYear(), new Date(nowW).getUTCMonth(), new Date(nowW).getUTCDate()) - evW) / 86400000);
        if (days <= 0) return ar ? 'النهارده' : 'Today';
        if (days < 30) return unit(days, 'يوم', 'يومين', 'أيام', 'يوم', 'day', 'days');
        return `${m[3]}/${m[2]}/${m[1]}`;
    }
    const mins = Math.max(0, Math.floor((nowW - evW) / 60000));
    if (mins < 1) return ar ? 'الآن' : 'Just now';
    if (mins < 60) return unit(mins, 'دقيقة', 'دقيقتين', 'دقائق', 'دقيقة', 'minute', 'minutes');
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return unit(hrs, 'ساعة', 'ساعتين', 'ساعات', 'ساعة', 'hour', 'hours');
    const days = Math.floor(hrs / 24);
    if (days < 30) return unit(days, 'يوم', 'يومين', 'أيام', 'يوم', 'day', 'days');
    return `${m[3]}/${m[2]}/${m[1]}`;
}

// Server notifications are written in Arabic. In English mode: translate the fixed titles/sentences and swap known Arabic names for their English names.
export const NOTE_T: [RegExp, string][] = [
    [/^ولي أمر (.+?) بلّغ إن العنوان غلط: (.+)$/, 'The parent of $1 reported the address as wrong: $2'],
    [/^ولي أمر (.+?) بلّغ إن العنوان غلط$/, 'The parent of $1 reported the address as wrong'],
    [/^(.+) غاب ([\d٠-٩]+) مرات ورا بعض$/, '$1 missed $2 times in a row'],
    [/^اتكلفت بأسرة (.+)$/, 'You were assigned to family $1'],
    [/^(.+) اتكلف بأسرة (.+)$/, '$1 was assigned to family $2'],
    [/^(.+) اتضاف بواسطة (.+)$/, '$1 was added by $2'],
    [/^(.+) اتوقف$/, '$1 was blocked'], [/^(.+) اتفعّل$/, '$1 was activated'],
    [/^أسرة (.+) اتضافت للمسابقة$/, 'Family $1 was added to the contest'], [/^أسرة (.+) اتشالت من المسابقة$/, 'Family $1 was removed from the contest'],
    [/^(.+) عيد ميلاده بكرة$/, '$1\'s birthday is tomorrow'], [/^بكرة عيد ميلاد (.+)$/, 'Tomorrow is $1\'s birthday'],
    [/^(.+) اتسجل غايب (.+)$/, '$1 was marked absent on $2'],
    [/^حضور مدارس الأحد النهارده لسه مش متسجل$/, 'Sunday school attendance for today is not recorded yet'],
];

export const TITLE_EN: Record<string, string> = {
    'طفل محتاج افتقاد': 'Child needs a follow-up', 'اتكلفت بأسرة': 'You were assigned to a family', 'تكليف أستاذ': 'Teacher assignment', 'تكليف خادم': 'Teacher assignment', 'حساب جديد': 'New account',
    'تغيير حالة حساب': 'Account status changed', 'رسالة من الخدمة': 'Message from the service', 'المسابقة': 'Contest', 'عيد ميلاد بكرة': 'Birthday tomorrow', 'عنوان غلط': 'Address reported wrong',
    'عيد ميلاد سعيد': 'Happy birthday', 'غياب النهارده': 'Absent today', 'الحضور لسه مش متسجل': 'Attendance not recorded yet',
};

export function noteEn(text: string, kids: any[], users: any[], classes: any[]): string {
    let x = String(text || '');
    for (const [re, to] of NOTE_T) { if (re.test(x)) { x = x.replace(re, to); break; } }
    const subs: [string, string][] = [];
    kids.forEach(k => { if (k.name && k.name.ar && k.name.en && k.name.ar !== k.name.en) subs.push([k.name.ar, k.name.en]); });
    users.forEach(u => { if (u.name && u.name.ar && u.name.en && u.name.ar !== u.name.en) subs.push([u.name.ar, u.name.en]); });
    classes.forEach(c => { if (c.name && c.name.ar && c.name.en && c.name.ar !== c.name.en) subs.push([c.name.ar, c.name.en]); });
    subs.sort((a, b) => b[0].length - a[0].length).forEach(([a, b]) => { x = x.split(a).join(b); });
    return x;
}
