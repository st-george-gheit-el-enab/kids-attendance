import { SD } from '../../features/schedule/presentation/Schedule';

export function waNum(ph: string): string { return ph.replace(/\D/g, '').replace(/^0/, '20'); }

// Country-aware phone entry: pick the country (Egypt default), type the national
// number, and the max length follows that country's numbering plan.
// National-number lengths sourced from libphonenumber metadata (ITU E.164 plans).
export const COUNTRIES: { iso: string; cc: string; ar: string; en: string; mlen: number[]; mre: string; trunk?: string }[] = [
    { iso: 'EG', cc: '20', ar: 'مصر', en: 'Egypt', mlen: [10], mre: '1[0-25]\\d{8}', trunk: '0' }, // mobile
    { iso: 'SA', cc: '966', ar: 'السعودية', en: 'Saudi Arabia', mlen: [9], mre: '579[0-8]\\d{5}|5(?:[013-689]\\d|7[0-8])\\d{6}', trunk: '0' }, // mobile
    { iso: 'AE', cc: '971', ar: 'الإمارات', en: 'UAE', mlen: [9], mre: '5[02-68]\\d{7}', trunk: '0' }, // mobile
    { iso: 'KW', cc: '965', ar: 'الكويت', en: 'Kuwait', mlen: [8], mre: '(?:41\\d\\d|5(?:(?:[05]\\d|1[0-7]|6[56])\\d|2(?:22|5[25])|7(?:55|77)|88[58]|999)|6(?:(?:0[034679]|5[015-9]|6\\d)\\d|1(?:00|11|6[16])|2[26]2|3[36]3|4[46]4|7(?:0[013-9]|[67]\\d)|8[68]8|9(?:[069]\\d|3[039]))|9(?:(?:[04679]\\d|8[057-9])\\d|1(?:00|1[01]|99)|2(?:00|2\\d)|3(?:00|3[03])|5(?:00|5\\d)))\\d{4}' }, // mobile
    { iso: 'QA', cc: '974', ar: 'قطر', en: 'Qatar', mlen: [8], mre: '[35-7]\\d{7}' }, // mobile
    { iso: 'BH', cc: '973', ar: 'البحرين', en: 'Bahrain', mlen: [8], mre: '(?:3(?:[0-79]\\d|8[0-57-9])\\d|6(?:3(?:00|33|6[16])|441|6(?:3[03-9]|[69]\\d|7[0-689])))\\d{4}' }, // mobile
    { iso: 'OM', cc: '968', ar: 'عُمان', en: 'Oman', mlen: [8], mre: '(?:1505|90[1-9]\\d)\\d{4}|(?:7[124-9]|9[1-9])\\d{6}', trunk: '0' }, // mobile
    { iso: 'JO', cc: '962', ar: 'الأردن', en: 'Jordan', mlen: [9], mre: '(?:427|7(?:11|[29]\\d|[78][0-25-9]))\\d{6}', trunk: '0' }, // mobile
    { iso: 'LB', cc: '961', ar: 'لبنان', en: 'Lebanon', mlen: [7,8], mre: '(?:(?:3|81)\\d|7(?:[01]\\d|6[013-9]|8[7-9]|9[0-4]))\\d{5}', trunk: '0' }, // mobile
    { iso: 'IQ', cc: '964', ar: 'العراق', en: 'Iraq', mlen: [10], mre: '7[3-9]\\d{8}', trunk: '0' }, // mobile
    { iso: 'YE', cc: '967', ar: 'اليمن', en: 'Yemen', mlen: [9], mre: '7[0-378]\\d{7}', trunk: '0' }, // mobile
    { iso: 'SY', cc: '963', ar: 'سوريا', en: 'Syria', mlen: [9], mre: '(?:50|9[03-689])\\d{7}', trunk: '0' }, // mobile
    { iso: 'PS', cc: '970', ar: 'فلسطين', en: 'Palestine', mlen: [9], mre: '5[69]\\d{7}', trunk: '0' }, // mobile
    { iso: 'SD', cc: '249', ar: 'السودان', en: 'Sudan', mlen: [9], mre: '(?:1[0-2]|9[0-3569])\\d{7}', trunk: '0' }, // mobile
    { iso: 'LY', cc: '218', ar: 'ليبيا', en: 'Libya', mlen: [9], mre: '9[1-6]\\d{7}', trunk: '0' }, // mobile
    { iso: 'TN', cc: '216', ar: 'تونس', en: 'Tunisia', mlen: [8], mre: '3(?:001|[12]40)\\d{4}|(?:(?:[259]\\d|4[0-8])\\d|3(?:1[1-35]|6[0-4]|91))\\d{5}' }, // mobile
    { iso: 'DZ', cc: '213', ar: 'الجزائر', en: 'Algeria', mlen: [9], mre: '5(?:4[0-29]|6[0-5])\\d{6}|(?:55|6\\d|7[7-9])\\d{7}', trunk: '0' }, // mobile
    { iso: 'MA', cc: '212', ar: 'المغرب', en: 'Morocco', mlen: [9], mre: '(?:6(?:[0-79]\\d|8[0-247-9])|7(?:[016-8]\\d|2[0-8]|3[01]|5[0-5]))\\d{6}', trunk: '0' }, // mobile
    { iso: 'US', cc: '1', ar: 'أمريكا', en: 'United States', mlen: [10], mre: '[2-9]\\d{9}|3\\d{6}', trunk: '1' }, // gen
    { iso: 'GB', cc: '44', ar: 'بريطانيا', en: 'United Kingdom', mlen: [10], mre: '7(?:457[0-57-9]|700[01]|911[028])\\d{5}|7(?:[1-3]\\d\\d|4(?:[0-46-9]\\d|5[0-689])|5(?:0[0-8]|[13-9]\\d|2[0-35-9])|7(?:0[1-9]|[1-7]\\d|8[02-9]|9[0-689])|8(?:[014-9]\\d|[23][0-8])|9(?:[024-9]\\d|1[02-9]|3[0-689]))\\d{6}', trunk: '0' }, // mobile
    { iso: 'DE', cc: '49', ar: 'ألمانيا', en: 'Germany', mlen: [10,11], mre: '1(?:6[023]|7\\d)\\d{7,8}|15(?:[0-25-9]\\d\\d|3(?:10|33)|410)\\d{6}', trunk: '0' }, // mobile
    { iso: 'FR', cc: '33', ar: 'فرنسا', en: 'France', mlen: [9], mre: '(?:6(?:[0-24-8]\\d|3[0-8]|9[589])|7[3-9]\\d)\\d{6}', trunk: '0' }, // mobile
    { iso: 'IT', cc: '39', ar: 'إيطاليا', en: 'Italy', mlen: [9,10], mre: '3[2-9]\\d{7,8}|(?:31|43)\\d{8}' }, // mobile
    { iso: 'CA', cc: '1', ar: 'كندا', en: 'Canada', mlen: [10], mre: '[2-9]\\d{9}|3\\d{6}', trunk: '1' }, // gen
    { iso: 'AU', cc: '61', ar: 'أستراليا', en: 'Australia', mlen: [9], mre: '4(?:79[01]|83[0-36-9]|9(?:5[0-3]|6[0-4]))\\d{5}|4(?:[0-36]\\d|4[047-9]|[58][0-24-9]|7[02-8]|9[0-47-9])\\d{6}', trunk: '0' }, // mobile
    { iso: 'TR', cc: '90', ar: 'تركيا', en: 'Turkey', mlen: [10], mre: '5(?:61(?:011|61\\d)|82[2-5]\\d\\d)\\d{4}|5(?:[03-5]\\d|1[06]|24|6[24]|7[245]|9[46])\\d{7}', trunk: '0' }, // mobile
];

export function splitPhone(v?: string): { iso: string; nat: string } {
    const digits = (v || '').replace(/\D/g, '');
    if (!digits) return { iso: 'EG', nat: '' };
    const byCcLen = [...COUNTRIES].sort((a, b) => b.cc.length - a.cc.length || COUNTRIES.indexOf(a) - COUNTRIES.indexOf(b));
    for (const c of byCcLen) if (digits.startsWith(c.cc) && c.mlen.some(l => digits.length - c.cc.length <= l)) return { iso: c.iso, nat: digits.slice(c.cc.length) };
    for (const c of byCcLen) if (digits.startsWith(c.cc)) return { iso: c.iso, nat: digits.slice(c.cc.length) };
    // Legacy local Egyptian entry (010…) folds into the default country.
    if (digits.startsWith('0') && COUNTRIES[0].mlen.includes(digits.length - 1)) return { iso: 'EG', nat: digits.slice(1) };
    // Anything else (unsupported country, unusual format): keep exactly as stored, never reinterpreted.
    return { iso: 'OTHER', nat: digits };
}

// Digits-only entry: strips anything that is not a digit, and folds
// Arabic-Indic/Persian digits (common on Egyptian keyboards) into ASCII first.
export function onlyDigits(raw: string): string {
    return raw.replace(/[٠-٩۰-۹]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d) !== -1 ? '٠١٢٣٤٥٦٧٨٩'.indexOf(d) : '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))).replace(/\D/g, '');
}

// Phone digits for search/compare: Egyptian mobiles are stored as 20XXXXXXXXXX
// while people type 01XXXXXXXXX — compare on the national significant digits.
export function phoneNat(v: any): string {
    let d = String(v || '').replace(/\D/g, '');
    if (d.length >= 12 && d.indexOf('20') === 0) d = d.slice(2);
    if (d.length === 11 && d.indexOf('0') === 0) d = d.slice(1);
    return d;
}
