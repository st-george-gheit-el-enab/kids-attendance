import type { Mark } from '../../attendance/domain/attendance';
import type { Lang } from '../../auth/domain/session';
import { PICK_STAGES, clsOf, gradeText } from '../../families/domain/families';

export interface Kid {
    id: string; cls: string; streak: number; note: boolean;
    name: { ar: string; en: string }; guardian: { ar: string; en: string };
    birthday: { ar: string; en: string }; sex?: string; avatar?: number | null; avatarPool?: string | null; hist: Mark[];
    phone?: string; noteText?: string; bdayIso?: string; pts?: number;
    motherName?: string; motherDob?: string; nameEnMissing?: boolean; motherPhone?: string; kidPhone?: string; coins?: number;
    guardianEmail?: string; guardianNameEn?: string; siblings?: { code: string; name: string }[];
}

// Stage · year · family line shown under a kid's name in points and prize lists.
export function kidWho(k: { cls: string }, lang: Lang): string {
    const c: any = clsOf(k.cls);
    const st: string = c.stage || '';
    const stL = st ? ((PICK_STAGES.find(x => x.ar === st) as any)?.[lang] || st) : '';
    const n = Number(c.year) || 0;
    const yL = gradeText(st, n, lang);
    const fam = k.cls ? (lang === 'ar' ? `أسرة ${c.name[lang]}` : `${c.name[lang]} family`) : '';
    return [yL || stL, fam].filter(Boolean).join(' · ');
}

export function waDefaultMsg(kid: { name: { ar: string; en: string }; streak: number }, who: string, alertAt: number, lang: Lang): string {
    return lang === 'ar'
        ? (kid.streak >= alertAt ? `أهلًا ${who}، مع حضرتك أساتذة خدمة الأطفال، بنطمن على ${kid.name.ar} لأنه غاب آخر ${alertAt} مرات ورا بعض` : `أهلًا ${who}، مع حضرتك أساتذة خدمة الأطفال، حاببين نطمن على ${kid.name.ar}`)
        : `Hi ${who}, this is the kids service team checking in on ${kid.name.en}`;
}

export function mkHist(presents: number, streak: number): Mark[] {
    const arr: Mark[] = Array(18).fill('p');
    const abs = 18 - presents;
    for (let i = 0; i < abs; i++) arr[(i * 5 + 2) % 18] = 'a';
    for (let i = 0; i < streak; i++) arr[17 - i] = 'a';
    return arr;
}

export const KIDS: Kid[] = [
    { id: 'k1', cls: 'sky', streak: 4, note: true, name: { ar: 'ماريو صموئيل', en: 'Mario Samuel' }, guardian: { ar: 'أ/ صموئيل فؤاد', en: 'Mr. Samuel Fouad' }, birthday: { ar: '15 ديسمبر', en: 'Dec 15' }, hist: mkHist(14, 4), bdayIso: '2018-12-15', motherName: 'م/ مريم', motherPhone: '+201555000001', coins: 45 },
    { id: 'k2', cls: 'sky', streak: 0, note: false, name: { ar: 'ساندي ميلاد', en: 'Sandy Milad' }, guardian: { ar: 'أ/ ميلاد ناجح', en: 'Mr. Milad Naguib' }, birthday: { ar: '3 مارس', en: 'Mar 3' }, hist: mkHist(16, 0), bdayIso: '2017-03-03', motherName: 'م/ تونيا', motherPhone: '+201555000002', coins: 30 },
    { id: 'k3', cls: 'sky', streak: 1, note: false, name: { ar: 'يوستينا عادل', en: 'Yustina Adel' }, guardian: { ar: 'أ/ عادل رزق', en: 'Mr. Adel Rizk' }, birthday: { ar: '22 يوليو', en: 'Jul 22' }, hist: mkHist(13, 1), bdayIso: '2016-07-22', motherName: 'م/ فيبي', motherPhone: '+201555000003', kidPhone: '+201555000099', coins: 52 },
    { id: 'k4', cls: 'sky', streak: 0, note: false, name: { ar: 'بيتر أشرف', en: 'Peter Ashraf' }, guardian: { ar: 'أ/ أشرف وجيه', en: 'Mr. Ashraf Waguih' }, birthday: { ar: '9 يناير', en: 'Jan 9' }, hist: mkHist(17, 0) },
    { id: 'k5', cls: 'sky', streak: 0, note: false, name: { ar: 'كاراس فؤاد', en: 'Karas Fouad' }, guardian: { ar: 'أ/ فؤاد حنا', en: 'Mr. Fouad Hanna' }, birthday: { ar: '11 مايو', en: 'May 11' }, hist: mkHist(15, 0) },
    { id: 'k6', cls: 'sky', streak: 0, note: false, name: { ar: 'مريم إيهاب', en: 'Mariam Ehab' }, guardian: { ar: 'أ/ إيهاب شكري', en: 'Mr. Ehab Shokry' }, birthday: { ar: '25 نوفمبر', en: 'Nov 25' }, hist: mkHist(16, 0), bdayIso: '2016-11-25' },
    { id: 'k7', cls: 'mint', streak: 4, note: true, name: { ar: 'فريدة هاني', en: 'Farida Hany' }, guardian: { ar: 'أ/ هاني زكي', en: 'Mr. Hany Zaki' }, birthday: { ar: '7 أبريل', en: 'Apr 7' }, hist: mkHist(12, 4), bdayIso: '2017-04-07', motherName: 'م/ نانسي', motherPhone: '+201555000004', coins: 18 },
    { id: 'k8', cls: 'mint', streak: 0, note: false, name: { ar: 'جورج رأفت', en: 'George Rafat' }, guardian: { ar: 'أ/ رأفت سيدهم', en: 'Mr. Rafat Sidhom' }, birthday: { ar: '28 نوفمبر', en: 'Nov 28' }, hist: mkHist(15, 0), bdayIso: '2017-11-28' },
    { id: 'k9', cls: 'mint', streak: 0, note: false, name: { ar: 'كيرا سامح', en: 'Kira Sameh' }, guardian: { ar: 'أ/ سامح بطرس', en: 'Mr. Sameh Botros' }, birthday: { ar: '19 سبتمبر', en: 'Sep 19' }, hist: mkHist(17, 0) },
    { id: 'k10', cls: 'mint', streak: 1, note: false, name: { ar: 'أنطون مجدي', en: 'Anton Magdy' }, guardian: { ar: 'أ/ مجدي فهيم', en: 'Mr. Magdy Faheem' }, birthday: { ar: '2 فبراير', en: 'Feb 2' }, hist: mkHist(14, 1) },
    { id: 'k11', cls: 'mint', streak: 0, note: false, name: { ar: 'ديمة وائل', en: 'Dima Wael' }, guardian: { ar: 'أ/ وائل لمعي', en: 'Mr. Wael Lamai' }, birthday: { ar: '28 أغسطس', en: 'Aug 28' }, hist: mkHist(16, 0) },
    { id: 'k12', cls: 'mint', streak: 0, note: false, name: { ar: 'ماركو إسحاق', en: 'Marco Ishaq' }, guardian: { ar: 'أ/ إسحاق عزيز', en: 'Mr. Ishaq Aziz' }, birthday: { ar: '5 يونيو', en: 'Jun 5' }, hist: mkHist(15, 0) },
    { id: 'k13', cls: 'yellow', streak: 0, note: false, name: { ar: 'نور أبانوب', en: 'Nour Abanoub' }, guardian: { ar: 'أ/ أبانوب سمير', en: 'Mr. Abanoub Samir' }, birthday: { ar: '14 أكتوبر', en: 'Oct 14' }, hist: mkHist(16, 0), bdayIso: '2017-10-14' },
    { id: 'k14', cls: 'yellow', streak: 1, note: false, name: { ar: 'تيا كيرلس', en: 'Tia Kirollos' }, guardian: { ar: 'أ/ كيرلس عوض', en: 'Mr. Kirollos Awad' }, birthday: { ar: '1 نوفمبر', en: 'Nov 1' }, hist: mkHist(13, 1), bdayIso: '2018-11-01' },
    { id: 'k15', cls: 'yellow', streak: 0, note: false, name: { ar: 'يوليا شادي', en: 'Yulia Shady' }, guardian: { ar: 'أ/ شادي فتحي', en: 'Mr. Shady Fathy' }, birthday: { ar: '24 ديسمبر', en: 'Dec 24' }, hist: mkHist(17, 0), bdayIso: '2016-12-24' },
    { id: 'k16', cls: 'yellow', streak: 0, note: false, name: { ar: 'مينا رفيق', en: 'Mina Rafik' }, guardian: { ar: 'أ/ رفيق غالي', en: 'Mr. Rafik Ghaly' }, birthday: { ar: '16 فبراير', en: 'Feb 16' }, hist: mkHist(15, 0) },
    { id: 'k17', cls: 'yellow', streak: 0, note: true, name: { ar: 'سيلا فادي', en: 'Sila Fady' }, guardian: { ar: 'أ/ فادي مرقس', en: 'Mr. Fady Morcos' }, birthday: { ar: '8 يونيو', en: 'Jun 8' }, hist: mkHist(14, 0) },
    { id: 'k18', cls: 'yellow', streak: 0, note: false, name: { ar: 'توني هشام', en: 'Tony Hesham' }, guardian: { ar: 'أ/ هشام صليب', en: 'Mr. Hesham Salib' }, birthday: { ar: '20 أبريل', en: 'Apr 20' }, hist: mkHist(16, 0) },
    { id: 'k19', cls: 'purple', streak: 1, note: false, name: { ar: 'أليكس نبيل', en: 'Alex Nabil' }, guardian: { ar: 'أ/ نبيل حبيب', en: 'Mr. Nabil Habib' }, birthday: { ar: '12 يناير', en: 'Jan 12' }, hist: mkHist(13, 1) },
    { id: 'k20', cls: 'purple', streak: 0, note: false, name: { ar: 'ميلار رامي', en: 'Milar Ramy' }, guardian: { ar: 'أ/ رامي توفيق', en: 'Mr. Ramy Tawfik' }, birthday: { ar: '30 مايو', en: 'May 30' }, hist: mkHist(15, 0) },
    { id: 'k21', cls: 'purple', streak: 0, note: false, name: { ar: 'جاسمين عاطف', en: 'Jasmine Atef' }, guardian: { ar: 'أ/ عاطف لبيب', en: 'Mr. Atef Labib' }, birthday: { ar: '4 سبتمبر', en: 'Sep 4' }, hist: mkHist(17, 0) },
    { id: 'k22', cls: 'purple', streak: 0, note: false, name: { ar: 'رافائيل ماجد', en: 'Rafael Maged' }, guardian: { ar: 'أ/ ماجد فريد', en: 'Mr. Maged Farid' }, birthday: { ar: '25 مارس', en: 'Mar 25' }, hist: mkHist(14, 0) },
    { id: 'k23', cls: 'purple', streak: 0, note: false, name: { ar: 'ناتالي بهاء', en: 'Natalie Bahaa' }, guardian: { ar: 'أ/ بهاء ذكي', en: 'Mr. Bahaa Zaki' }, birthday: { ar: '17 يوليو', en: 'Jul 17' }, hist: mkHist(16, 0) },
    { id: 'k24', cls: 'purple', streak: 0, note: false, name: { ar: 'ديفيد مينا', en: 'David Mina' }, guardian: { ar: 'أ/ مينا عياد', en: 'Mr. Mina Ayyad' }, birthday: { ar: '6 أكتوبر', en: 'Oct 6' }, hist: mkHist(15, 0) },
];

export const EVAL_LEVELS = ['يحتاج تشجيع', 'كويس', 'ممتاز'];

export const evalLevelEn = (lv: string) => lv === 'ممتاز' ? 'Excellent' : lv === 'كويس' ? 'Good' : 'Needs encouragement';

export const evalLevelColor = (lv: string) => lv === 'ممتاز' ? 'var(--green)' : lv === 'كويس' ? 'var(--navy)' : 'var(--orange)';

export interface GuardAcct { email: string; nameAr: string; nameEn: string; phone: string; kids: { id: string; name: string }[] }
