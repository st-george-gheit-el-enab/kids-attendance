import type { Lang } from '../../auth/domain/session';

export const CLASSES = [
    { id: 'sky', color: '#E8735A', name: { ar: 'السماويين', en: 'Heavenly' }, stage: 'حضانة', year: 1, sex: 'ولاد' },
    { id: 'mint', color: '#4FBF9A', name: { ar: 'الملايكة', en: 'Angels' }, stage: 'حضانة', year: 1, sex: 'بنات' },
    { id: 'yellow', color: '#F2C84B', name: { ar: 'النجوم', en: 'Stars' }, stage: 'ابتدائي', year: 1, sex: 'ولاد' },
    { id: 'purple', color: '#9B7EDE', name: { ar: 'الأميرات', en: 'Princesses' }, stage: 'ابتدائي', year: 1, sex: 'بنات' },
];

export let CLASSES_LIVE = CLASSES;

export const UNASSIGNED = { id: 'none', color: '#B0A892', name: { ar: 'بدون أسرة', en: 'Unassigned' } };

// A family without a color (or still the default gray) gets a stable color from its id. Display only, never written back.
export const NOBLUE = ['#E8735A', '#E87BA6', '#C98B3F', '#3DBE8B', '#F2B84B', '#9B7EDE'];

export const famColor = (id: any, col: any): string => {
    const c = String(col || '').trim().toLowerCase();
    const pal = ['#E8735A', '#3DBE8B', '#9B7EDE', '#F2B84B', '#E87BA6', '#C98B3F', '#4CAF7A'];
    const hk = (v: any) => { let h = 0; const k = String(v); for (let i = 0; i < k.length; i++) h = (h * 31 + k.charCodeAt(i)) >>> 0; return h; };
    let out = (c && c !== '#888' && c !== '#888888' && c !== 'gray' && c !== 'grey') ? String(col) : pal[hk(id) % pal.length];
    const m = /^#([0-9a-f]{6})$/i.exec(out.trim());
    if (m) {
        const r = parseInt(m[1].slice(0, 2), 16) / 255, g = parseInt(m[1].slice(2, 4), 16) / 255, bl = parseInt(m[1].slice(4, 6), 16) / 255;
        const mx = Math.max(r, g, bl), mn = Math.min(r, g, bl), d = mx - mn;
        if (d > 0.15) {
            let h = mx === r ? ((g - bl) / d) % 6 : mx === g ? (bl - r) / d + 2 : (r - g) / d + 4; h = (h * 60 + 360) % 360;
            if (h >= 185 && h <= 265) out = NOBLUE[hk(id) % NOBLUE.length];
        }
    }
    return out;
};

export const clsOf = (id: string) => (CLASSES_LIVE.find(c => c.id === id) || (!id || id === 'none' ? UNASSIGNED : CLASSES_LIVE[0]))!;

export type FamOpt = { id: string; name: string; color?: string; count?: number };

// Stage > year (not nursery) > family picker. One component for every list/filter
// (his rule 2026-11-26 + 2026-12-01). scope=true also emits 's:<stage>' / 'y:<stage>:<year>'.
export type TreeFam = { id: string; name: { ar: string; en: string }; color?: string; stage?: string; year?: number; sex?: string };

export const famInScope = (c: TreeFam | undefined, v: string): boolean => {
    if (v === 'all') return true;
    if (v === 'none') return !c || !c.stage;
    if (!c) return false;
    if (v.startsWith('s:')) return String(c.stage || '') === v.slice(2);
    if (v.startsWith('y:')) { const [, st, yr] = v.split(':'); return String(c.stage || '') === st && (Number(c.year) || 0) === Number(yr); }
    return c.id === v;
};

// Natural spoken-Arabic grade names: كي جي وان / كي جي تو, أولى ابتدائي, تانية ثانوي. English: KG 1, Primary 1, Secondary 2.
export function gradeText(st: string, n: number, lang: Lang): string {
    if (st === 'حضانة') return (PICK_STAGES.find(x => x.ar === st) as any)?.[lang] || st; // nursery has no school year: families sit directly under the stage
    const sn: string = (PICK_STAGES.find(x => x.ar === st) as any)?.[lang] || st;
    if (st === 'شباب' || !n) return sn;
    const w = lang === 'ar' ? PICK_YEARS.ar[n - 1] : '';
    return lang === 'ar' ? (w ? `${w} ${sn}` : sn) : `${sn} ${n}`;
}

export const PICK_YEARS: Record<Lang, string[]> = { ar: ['أولى', 'تانية', 'تالتة', 'رابعة', 'خامسة', 'سادسة'], en: ['1st', '2nd', '3rd', '4th', '5th', '6th'] };

export const PICK_STAGES = [
    { ar: 'حضانة', en: 'Nursery' }, { ar: 'ابتدائي', en: 'Primary' }, { ar: 'إعدادي', en: 'Prep' }, { ar: 'ثانوي', en: 'Secondary' }, { ar: 'كلية', en: 'College' }, { ar: 'شباب', en: 'Youth' },
];

// Virtual family id for mixed youth attendance: the union of ONLY the شباب
// families the signed-in user may record for (recAtt). Backend stays
// unchanged: saveAttendance derives each kid's class and checks per-kid
// permission server-side, so a mixed save is exactly as authorized as the
// same marks entered family by family.
export const YOUTH_MIXED = '__youthMixed';

// Visible unique ID next to a name, and search by name or ID (Arabic digits and a leading # are accepted).
export const normQ = (v: string) => String(v || '').trim().toLowerCase().replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/[\u064B-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه');

export const matchQ = (name: string, id: string, q: string) => { const n = normQ(q); if (!n) return true; return normQ(name).includes(n) || normQ(id).includes(n.replace(/^#/, '')); };

export function setClassesLive(v: any) { CLASSES_LIVE = v; }
