// Pure helpers for gender and age. No DOM, no clock reads except cairoTodayIso().
export type G = 'm' | 'f' | '';
export function genderKey(v: unknown): G {
    const x = String(v || '').trim();
    if (x === 'ولد' || x === 'ذكر' || x === 'ولاد') return 'm';
    if (x === 'بنت' || x === 'أنثى' || x === 'بنات') return 'f';
    return '';
}
/** Today's calendar date in Egypt (Africa/Cairo), not the device or UTC date. */
export function cairoTodayIso(now: Date = new Date()): string {
    const p = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
    return p; // en-CA gives yyyy-mm-dd
}
/** Whole years on todayIso. null when the DOB is missing, not a real calendar date, or in the future. */
export function ageOn(dobIso: string | undefined | null, todayIso: string): number | null {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dobIso || '').trim());
    const t = /^(\d{4})-(\d{2})-(\d{2})$/.exec(todayIso);
    if (!m || !t) return null;
    const by = +m[1], bm = +m[2], bd = +m[3];
    const chk = new Date(Date.UTC(by, bm - 1, bd));
    if (chk.getUTCFullYear() !== by || chk.getUTCMonth() !== bm - 1 || chk.getUTCDate() !== bd) return null;
    const ty = +t[1], tm = +t[2], td = +t[3];
    let a = ty - by;
    // A 29 Feb birthday is reached on 1 Mar in non-leap years (28 Feb < (2,29) so not yet, 1 Mar passes).
    if (tm < bm || (tm === bm && td < bd)) a--;
    return a >= 0 && a < 130 ? a : null;
}
/** "٩ سنين", "سنتين", "١١ سنة", "Not set" ... Never guesses: unknown stays unknown. */
export function ageLabel(dobIso: string | undefined | null, todayIso: string, lang: 'ar' | 'en', fmt: (n: number) => string): string {
    const a = ageOn(dobIso, todayIso);
    if (a === null) return lang === 'ar' ? 'غير محدد' : 'Not set';
    if (lang === 'en') return a === 1 ? '1 year' : `${a} years`;
    if (a === 0) return 'أقل من سنة';
    if (a === 1) return 'سنة';
    if (a === 2) return 'سنتين';
    if (a <= 10) return `${fmt(a)} سنين`;
    return `${fmt(a)} سنة`;
}
export type Fam = { stage?: string; year?: number; sex?: string } | null | undefined;
export function famComplete(c: Fam): boolean { return !!(c && c.stage && (c.stage === 'شباب' || Number(c.year) > 0) && genderKey(c.sex)); }
/** '' = allowed, else error code, mirroring the server rules. */
export function assignProblem(personSex: unknown, fam: Fam): '' | 'class_incomplete' | 'person_sex_required' | 'gender_mismatch' {
    if (!famComplete(fam)) return 'class_incomplete';
    const g = genderKey(personSex);
    if (!g) return 'person_sex_required';
    return g === genderKey(fam!.sex) ? '' : 'gender_mismatch';
}
/** yyyy-mm-dd -> dd/mm/yyyy for display. Anything else is returned unchanged. */
export function fmtDmy(iso: string | undefined | null): string {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || '').trim());
    return m ? `${m[3]}/${m[2]}/${m[1]}` : String(iso || '');
}
/** Accepts dd/mm/yyyy (also - or . separators, Arabic digits) or yyyy-mm-dd. Returns ISO, '' when empty, null when not a real date. */
export function dobToIso(text: string | undefined | null): string | null {
    const raw = String(text || '').trim().replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
    if (!raw) return '';
    let y = 0, mo = 0, d = 0, m: RegExpExecArray | null;
    if ((m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(raw))) { y = +m[1]; mo = +m[2]; d = +m[3]; }
    else if ((m = /^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})$/.exec(raw))) { d = +m[1]; mo = +m[2]; y = +m[3]; }
    else return null;
    const iso = `${String(y).padStart(4, '0')}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    return ageOn(iso, '9999-12-31') === null ? null : iso;
}

// ---- bilingual names (mandatory Arabic + English for kids, staff and admins) ----
const AR_NAME = /^[\u0621-\u063A\u0641-\u0652\u0670\u0671\u067E\u0686\u0698\u06A9\u06AF\u06CC]+(?:[ '’.-][\u0621-\u063A\u0641-\u0652\u0670\u0671\u067E\u0686\u0698\u06A9\u06AF\u06CC]+)*$/;
const EN_NAME = /^[A-Za-z]+(?:[ '’.-][A-Za-z]+)*$/;
export function cleanName(s: string): string { return (s || '').replace(/\s+/g, ' ').trim(); }
export function validArName(s: string): boolean { return AR_NAME.test(cleanName(s)); }
export function validEnName(s: string): boolean { return EN_NAME.test(cleanName(s)); }
// returns the first problem as a key, or null when both names are valid in their own language
export function nameProblem(ar: string, en: string): 'ar_missing' | 'ar_not_arabic' | 'en_missing' | 'en_not_english' | null {
    if (!cleanName(ar)) return 'ar_missing';
    if (!validArName(ar)) return 'ar_not_arabic';
    if (!cleanName(en)) return 'en_missing';
    if (!validEnName(en)) return 'en_not_english';
    return null;
}
// display: the name in the UI language; never falls back to the other language silently for new records
export function nameFor(n: { ar?: string; en?: string }, lang: 'ar' | 'en'): string { return (lang === 'ar' ? n.ar : n.en) || n.ar || n.en || ''; }
// mother age is optional: empty is fine, otherwise a whole number 18..90
export function motherAgeProblem(v: string): boolean { const t = (v || '').trim(); if (!t) return false; const n = Number(t); return !(Number.isInteger(n) && n >= 18 && n <= 90); }
