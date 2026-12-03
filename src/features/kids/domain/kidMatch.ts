// Fuzzy, best-effort matching of a parent's free-text description to kids. Pure functions, no server.
export type KidLike = { id: string; nameAr: string; nameEn: string; bdayIso?: string; stage: string; year: number; fam: string; phone?: string };
export type Match = { id: string; score: number; pct: number; age: number; ageState: 'ok' | 'near' | 'no' | 'na'; stageState: 'ok' | 'near' | 'no' | 'na'; famState: 'ok' | 'no' | 'na'; nameSim: number };

const AR_DIG = '٠١٢٣٤٥٦٧٨٩';
const PE_DIG = '۰۱۲۳۴۵۶۷۸۹';
export const normAr = (s: string) => String(s || '').toLowerCase()
    .replace(/[٠-٩]/g, d => String(AR_DIG.indexOf(d))).replace(/[۰-۹]/g, d => String(PE_DIG.indexOf(d)))
    .replace(/[\u064B-\u0652\u0640\u0670]/g, '')
    .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/گ/g, 'ك').replace(/پ/g, 'ب')
    .replace(/[^a-z0-9\u0621-\u064a]+/g, ' ').replace(/\s+/g, ' ').trim();

const lev = (a: string, b: string) => {
    const m = a.length, n = b.length; if (!m) return n; if (!n) return m;
    let prev = Array.from({ length: n + 1 }, (_, j) => j);
    for (let i = 1; i <= m; i++) { const cur = [i]; for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = cur; }
    return prev[n];
};
const skel = (w: string) => w.replace(/[اويy]/g, '');
const stripAl = (w: string) => (w.length > 3 && w.startsWith('ال') ? w.slice(2) : w);
export const wordSim = (qa: string, wa: string) => {
    const q = stripAl(qa), w = stripAl(wa); if (!q || !w) return 0; if (q === w) return 1;
    let s = 1 - lev(q, w) / Math.max(q.length, w.length);
    const sq = skel(q), sw = skel(w);
    if (sq.length >= 2 && sw.length >= 2) s = Math.max(s, (1 - lev(sq, sw) / Math.max(sq.length, sw.length)) * 0.92);
    if (q.length >= 3 && (w.startsWith(q) || q.startsWith(w))) s = Math.max(s, 0.8);
    return s;
};

const STAGES: { st: string; keys: string[] }[] = [
    { st: 'حضانة', keys: ['حضانه', 'kg', 'nursery', 'حضانات', 'كيجي'] },
    { st: 'ابتدائي', keys: ['ابتدايي', 'ابتدائي', 'ابتدا', 'ابتدائيه', 'ابتداييه', 'primary', 'اساسي'] },
    { st: 'إعدادي', keys: ['اعدادي', 'اعداديه', 'اعداد', 'prep', 'preparatory', 'متوسط'] },
    { st: 'ثانوي', keys: ['ثانوي', 'تانوي', 'ثانويه', 'تانويه', 'ثنوي', 'secondary', 'sec', 'سنيور'] },
    { st: 'كلية', keys: ['كليه', 'college', 'جامعه', 'جامعي', 'جامعة'] },
    { st: 'شباب', keys: ['شباب', 'youth'] },
];
const ORD: { n: number; keys: string[] }[] = [
    { n: 1, keys: ['اولي', 'اول', 'اوله', 'اولا', 'first', '1st', 'وحده'] },
    { n: 2, keys: ['تانيه', 'ثانيه', 'تاني', 'ثاني', 'second', '2nd'] },
    { n: 3, keys: ['تالته', 'ثالثه', 'تالت', 'ثالث', 'third', '3rd'] },
    { n: 4, keys: ['رابعه', 'رابع', 'fourth', '4th'] },
    { n: 5, keys: ['خامسه', 'خامس', 'fifth', '5th'] },
    { n: 6, keys: ['سادسه', 'سادس', 'sixth', '6th'] },
];
const AGE_AFTER = new Set(['سنه', 'سنين', 'سنوات', 'عام', 'اعوام', 'year', 'years', 'yo', 'y', 'yr', 'yrs', 'شهر']);
const AGE_BEFORE = new Set(['عمره', 'عمر', 'سن', 'سنه', 'age', 'aged', 'حوالي', 'تقريبا', 'about', 'around', 'نحو', 'عندو', 'عنده']);
const STOP = new Set(['عيله', 'عايله', 'اسره', 'family', 'اسمه', 'اسم', 'ابني', 'ابنى', 'ابن', 'الطفل', 'طفل', 'ولدي', 'ولد', 'في', 'ب', 'و', 'من', 'يا', 'هو', 'دي', 'ده', 'بتاع', 'بتاعه', 'مش', 'ظاهر', 'عندي', 'مرحله', 'الصف', 'صف', 'سنه', 'سنين', 'سنوات', 'حوالي', 'تقريبا', 'عمره', 'سن', 'عام', 'the', 'my', 'son', 'name', 'is', 'age', 'old', 'class', 'stage', 'year', 'years', 'about', 'around', 'of', 'in', 'fl', 'خدمه', 'مدارس', 'احد', 'سنه']);

const bestKey = (w: string, keys: string[]) => {
    let b = 0; for (const k of keys) { if (w === k || stripAl(w) === k) return 1; if (w.length >= 4 && k.length >= 4) b = Math.max(b, 1 - lev(stripAl(w), k) / Math.max(w.length, k.length)); }
    return b >= 0.75 ? b : 0;
};

export type Parsed = { stage: string; year: number; age: number; birthYear: number; nameTokens: string[]; famTokens: string[] };
export const parseDescription = (text: string): Parsed => {
    const toks = normAr(text).split(' ').filter(Boolean);
    const used = new Array(toks.length).fill(false);
    let stage = '', year = 0, age = NaN, birthYear = NaN;
    const stageIdx: number[] = [];
    toks.forEach((w, i) => { for (const s of STAGES) { if (bestKey(w, s.keys) > 0) { if (!stage) stage = s.st; stageIdx.push(i); used[i] = true; break; } } });
    const ordIdx: number[] = [];
    toks.forEach((w, i) => { if (used[i]) return; for (const o of ORD) { if (o.keys.some(k => w === k || stripAl(w) === k)) { if (!year) year = o.n; ordIdx.push(i); used[i] = true; break; } } });
    toks.forEach((w, i) => {
        if (!/^\d+$/.test(w)) return;
        const n = parseInt(w, 10); used[i] = true;
        if (n >= 1900 && n <= 2100) { birthYear = n; return; }
        const nxt = toks[i + 1] || '', prv = toks[i - 1] || '';
        if (AGE_AFTER.has(nxt) || AGE_BEFORE.has(prv)) { if (isNaN(age)) age = n; return; }
        const nearStage = [...stageIdx, ...ordIdx].some(j => Math.abs(j - i) <= 2);
        if (nearStage && n >= 1 && n <= 6) { if (!year) year = n; return; }
        if (n <= 25 && isNaN(age)) age = n;
    });
    const rest: string[] = [];
    const fam: string[] = [];
    toks.forEach((w, i) => { if (used[i] || /^\d+$/.test(w)) return; if (STOP.has(w) || STOP.has(stripAl(w))) { return; } if (w.length >= 2) rest.push(w); });
    // words right after "عيلة/عايلة/اسرة/family" are family candidates
    toks.forEach((w, i) => { if (['عيله', 'عايله', 'اسره', 'family'].includes(toks[i - 1] || '') && !used[i] && w.length >= 2) fam.push(w); });
    return { stage, year, age, birthYear, nameTokens: rest, famTokens: fam };
};

export const matchKids = (text: string, kids: KidLike[], nowY: number, opts?: { nameOnly?: boolean; max?: number; min?: number }): Match[] => {
    const p = parseDescription(text);
    const all = [...p.nameTokens];
    const qDigits = normAr(text).replace(/\D/g, '');
    const out: Match[] = [];
    kids.forEach(k => {
        const nameToks = (normAr(k.nameAr) + ' ' + normAr(k.nameEn)).split(' ').filter(w => w.length >= 2);
        const famToks = normAr(k.fam).split(' ').filter(w => w.length >= 2);
        // each query token takes its best name word; a token that fits the family name counts for family instead
        let nameSum = 0, nameN = 0, famHit = 0;
        const taken = new Set<number>();
        all.forEach(q => {
            let bi = -1, bs = 0; nameToks.forEach((w, i) => { if (taken.has(i)) return; const s = wordSim(q, w); if (s > bs) { bs = s; bi = i; } });
            const fs = famToks.reduce((m, w) => Math.max(m, wordSim(q, w)), 0);
            if (fs >= 0.75 && fs > bs) { famHit = Math.max(famHit, fs); return; }
            if (bs >= 0.6 && bi >= 0) { taken.add(bi); nameSum += bs; }
            nameN++;
        });
        const famOkAny = famHit >= 0.75 || p.famTokens.some(q => famToks.some(w => wordSim(q, w) >= 0.75));
        const fam = opts?.nameOnly ? 'na' : (famOkAny ? 'ok' : p.famTokens.length ? 'no' : 'na');
        const by = k.bdayIso ? parseInt(String(k.bdayIso).slice(0, 4), 10) : NaN;
        const age = isNaN(by) ? NaN : nowY - by;
        let ageState: Match['ageState'] = 'na', ageScore = 0;
        if (!opts?.nameOnly && (!isNaN(p.age) || !isNaN(p.birthYear))) {
            if (isNaN(by)) ageState = 'na';
            else if (!isNaN(p.birthYear)) { const d = Math.abs(p.birthYear - by); ageState = d === 0 ? 'ok' : d <= 1 ? 'near' : 'no'; }
            else { const d = Math.abs(p.age - age); ageState = d === 0 ? 'ok' : d <= 1 ? 'near' : 'no'; }
            ageScore = ageState === 'ok' ? 2 : ageState === 'near' ? 1 : 0;
        }
        let stageState: Match['stageState'] = 'na', stageScore = 0;
        if (!opts?.nameOnly && p.stage) {
            if (k.stage === p.stage) { stageState = 'ok'; stageScore = 1.5; if (p.year && k.year && k.stage !== 'حضانة') { if (p.year === k.year) stageScore += 0.5; else { stageState = 'near'; stageScore = 1; } } }
            else stageState = 'no';
        }
        const famScore = fam === 'ok' ? 1 : 0;
        const nameScore = nameSum * 3;
        // phone: any 4+ digit run from the request that sits inside the kid's phone (or the reverse) is decisive
        let phoneHit = false;
        if (!opts?.nameOnly && qDigits.length >= 4) { const kd = normAr(String(k.phone || '')).replace(/\D/g, ''); if (kd.length >= 4 && (kd.indexOf(qDigits) !== -1 || qDigits.indexOf(kd) !== -1)) phoneHit = true; }
        const phoneScore = phoneHit ? 6 : 0;
        const score = nameScore + ageScore + stageScore + famScore + phoneScore;
        const maxScore = (all.length ? Math.min(all.length, 3) * 3 : 0) + (ageState !== 'na' || !isNaN(p.age) || !isNaN(p.birthYear) ? 2 : 0) + (p.stage ? 1.5 + (p.year && p.stage !== 'حضانة' ? 0.5 : 0) : 0) + (fam !== 'na' && famHit ? 1 : 0) + (p.famTokens.length ? 1 : 0) + (qDigits.length >= 4 ? 6 : 0);
        const pct = maxScore > 0 ? Math.min(100, Math.round((score / maxScore) * 100)) : 0;
        out.push({ id: k.id, score, pct, age, ageState, stageState, famState: fam as any, nameSim: nameN ? nameSum / Math.max(1, all.length) : 0 });
    });
    const min = opts?.min ?? 0.8;
    return out.filter(m => m.score >= min).sort((a, b) => b.score - a.score).slice(0, opts?.max ?? 5);
};
