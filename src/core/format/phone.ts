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


// The rest of the world. The exact mobile plan is only known for the countries
// above; for these the digits after the country code follow the international
// maximum of 15 digits in total (country code included).
// ISO 3166-1 alpha-2 + ITU calling code, e.g. AF93 = Afghanistan +93.
const EXTRA_CC = 'AD376 AF93 AL355 AM374 AO244 AR54 AT43 AW297 AZ994 BA387 BD880 BE32 BF226 BG359 BI257 BJ229 BN673 BO591 BR55 BT975 BW267 BY375 BZ501 CD243 CF236 CG242 CH41 CI225 CK682 CL56 CM237 CN86 CO57 CR506 CU53 CV238 CW599 CY357 CZ420 DJ253 DK45 EC593 EE372 ER291 ES34 ET251 FI358 FJ679 FK500 FM691 FO298 GA241 GE995 GF594 GH233 GI350 GL299 GM220 GN224 GP590 GQ240 GR30 GT502 GW245 GY592 HK852 HN504 HR385 HT509 HU36 ID62 IE353 IL972 IN91 IO246 IR98 IS354 JP81 KE254 KG996 KH855 KI686 KM269 KP850 KR82 LA856 LI423 LK94 LR231 LS266 LT370 LU352 LV371 MC377 MD373 ME382 MG261 MH692 MK389 ML223 MM95 MN976 MO853 MQ596 MR222 MT356 MU230 MV960 MW265 MX52 MY60 MZ258 NA264 NC687 NE227 NF672 NG234 NI505 NL31 NO47 NP977 NR674 NU683 NZ64 PA507 PE51 PF689 PG675 PH63 PK92 PL48 PM508 PT351 PW680 PY595 RE262 RO40 RS381 RU7 RW250 SB677 SC248 SE46 SG65 SH290 SI386 SK421 SL232 SM378 SN221 SO252 SR597 SS211 ST239 SV503 SZ268 TD235 TG228 TH66 TJ992 TK690 TL670 TM993 TO676 TV688 TW886 TZ255 UA380 UG256 UY598 UZ998 VE58 VN84 VU678 WF681 WS685 XK383 ZA27 ZM260 ZW263'.split(' ');
// Territories that share a calling code with the country above them (+1, +44,
// +7, +61, +39, +212, +262, +47, +358, +500, +590, +599). They are selectable,
// but a stored number is never split against them: it belongs to the main
// country of that code.
const SHARED_CC = 'AG1 AI1 AS1 AX358 BB1 BL590 BM1 BQ599 BS1 BV47 CC61 CX61 DM1 DO1 EH212 GD1 GG44 GS500 GU1 IM44 JE1 JM1 KN1 KY1 KZ7 LC1 MF590 MP1 MS1 PR1 SJ47 SX1 TC1 TT1 UM1 VA39 VC1 VG1 VI1 YT262'.split(' ');
export type Country = { iso: string; cc: string; ar: string; en: string; mlen: number[]; mre: string; trunk?: string; general?: boolean; shared?: boolean };
let _dn: { ar?: any; en?: any } | null = null;
/** Localized country name; the long tail is resolved on first use so startup stays light. */
export function nameOf(c: Country, lang: 'ar' | 'en'): string {
    if (c[lang]) return c[lang];
    try {
        if (!_dn) _dn = { ar: new (Intl as any).DisplayNames(['ar'], { type: 'region' }), en: new (Intl as any).DisplayNames(['en'], { type: 'region' }) };
        const n = _dn[lang].of(c.iso) || c.iso;
        c[lang] = n;
        return n;
    } catch { return c.iso; }
}
// Most numbering plans use 0 as the trunk prefix, so a leading 0 typed for a
// national number is dropped before the country code. Italy, San Marino and the
// Vatican keep it (it is part of the number there).
const NO_TRUNK = new Set(['IT', 'SM', 'VA']);
function mk(list: string[], shared?: boolean): Country[] {
    return list.map(x => {
        const iso = x.slice(0, 2), cc = x.slice(2);
        return { iso, cc, ar: '', en: '', mlen: [15 - cc.length], mre: '\\d+', general: true, shared, trunk: cc === '1' ? '1' : NO_TRUNK.has(iso) ? undefined : '0' };
    });
}
export const ALL_COUNTRIES: Country[] = [...COUNTRIES, ...mk(EXTRA_CC), ...mk(SHARED_CC, true)];
/** Countries a stored number can be split against (shared calling codes excluded). */
const SPLIT_CC = ALL_COUNTRIES.filter(c => !c.shared);
export function countryOf(iso: string): Country | undefined { return ALL_COUNTRIES.find(x => x.iso === iso); }
export function flagOf(iso: string): string { return /^[A-Z]{2}$/.test(iso) ? String.fromCodePoint(...iso.split('').map(ch => 127397 + ch.charCodeAt(0))) : ''; }
export function maxNat(c: Country): number { return Math.max(...c.mlen); }
export function minNat(c: Country): number { return Math.min(...c.mlen); }
/** Status of a stored value "+<cc><digits>": complete = valid for that country, over = too long, badPrefix = right length but not a mobile pattern. */
export function phoneStatus(v?: string): { iso: string; nat: string; complete: boolean; over: boolean; badPrefix: boolean; empty: boolean } {
    const { iso, nat } = splitPhone(v);
    if (!nat) return { iso, nat, complete: false, over: false, badPrefix: false, empty: true };
    const c = countryOf(iso);
    if (!c) return { iso, nat, complete: nat.length >= 6 && nat.length <= 15, over: nat.length > 15, badPrefix: false, empty: false };
    if (c.general) return { iso, nat, complete: nat.length >= 6 && nat.length <= maxNat(c), over: nat.length > maxNat(c), badPrefix: false, empty: false };
    const okLen = c.mlen.includes(nat.length);
    const okRe = new RegExp('^(?:' + c.mre + ')$').test(nat);
    return { iso, nat, complete: okLen && okRe, over: nat.length > maxNat(c), badPrefix: okLen && !okRe, empty: false };
}

export function splitPhone(v?: string): { iso: string; nat: string } {
    let digits = (v || '').replace(/\D/g, '');
    // 00 is the international prefix, never part of a number: 0020… is +20…
    if (digits.startsWith('00')) digits = digits.slice(2);
    if (!digits) return { iso: 'EG', nat: '' };
    const byCcLen = [...SPLIT_CC].sort((a, b) => b.cc.length - a.cc.length || SPLIT_CC.indexOf(a) - SPLIT_CC.indexOf(b));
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
