import { Sheet } from '../../../core/ui/Sheet';
import { Empty } from '../../../core/ui/Empty';

// ===== Live Google Sheet backend (Apps Script web app). Empty URL = demo mode. =====
// Seconds per question for every competition that has the timer switched on.
export const QUIZ_SECS = 20;

export type Comp = { id: string; name: string; owner: string; subs: string[]; type?: 'individual' | 'family'; timer?: boolean; run?: number };

export type Question = { id: string; cat: string; q: string; choices: string[]; answer: number; round?: number; comp?: string; pts?: number; diff?: number };

export const QCATS = [{ ar: 'عامة', en: 'General' }, { ar: 'دينية', en: 'Religious' }, { ar: 'تاريخ', en: 'History' }];

export const qCatLbl = (cat: string, lang: 'ar' | 'en') => { const c = QCATS.find(x => x.ar === cat); return c ? c[lang] : cat; };

export const DEMO_COMPS: Comp[] = [
    { id: 'main', name: 'مسابقة الخدمة', owner: '', subs: [] },
    { id: 'm-book', name: 'مسابقة حفظ الكتاب', owner: 'كيرلس عماد', subs: ['k1', 'k3', 'k5', 'k7', 'k9', 'k11'] },
];

export const DEMO_COMP_PTS: Record<string, Record<string, number>> = { 'm-book': { k1: 40, k3: 35, k5: 30, k7: 25, k9: 20, k11: 15 } };

export const DEMO_QUESTIONS: Question[] = [
    { id: 'q1', cat: 'عامة', q: 'عاصمة مصر إيه؟', choices: ['القاهرة', 'الإسكندرية', 'أسوان', 'المنصورة'], answer: 0, round: 1 },
    { id: 'q2', cat: 'دينية', q: 'مين أول بطاركة الكنيسة؟', choices: ['الأنبا مرقس', 'الأنبا أثناسيوس', 'الأنبا كيرلس', 'الأنبا شنودة'], answer: 0, round: 1 },
    { id: 'q3', cat: 'تاريخ', q: 'الكنيسة القبطية اتأسست في القرن الكام؟', choices: ['الأول', 'التالت', 'الرابع', 'العاشر'], answer: 0, round: 1 },
    { id: 'q4', cat: 'دينية', q: 'عدد أجيال المسيح في متى ١ كام جيل؟', choices: ['٤٢ جيل', '٤٠ جيل', '١٤ جيل', '٧٧ جيل'], answer: 0, round: 1 },
    { id: 'q5', cat: 'عامة', q: 'نهر النيل بيصب في أنهي بحر؟', choices: ['البحر المتوسط', 'البحر الأحمر', 'المحيط الأطلنطي', 'بحر قزوين'], answer: 0, round: 2 },
    { id: 'q6', cat: 'تاريخ', q: 'أقدم مدرسة لاهوتية في العالم كانت فين؟', choices: ['الإسكندرية', 'روما', 'أنطاكية', 'القسطنطينية'], answer: 0, round: 2 },
];
