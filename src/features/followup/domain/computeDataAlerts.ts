import { DAlert, DRec } from './followup';
import { Kid } from '../../kids/domain/kid';
import { num } from '../../../core/ui/pager';
import { genderKey } from '../../kids/domain/people';
import { SrvUser } from '../../staff/domain/permissions';
import type { Session } from '../../auth/domain/session';

/** Screen markup for "dataAlerts". All state and handlers come from the shell (app/App.tsx) through `s`. */
export interface computeDataAlertsProps {
    AL: (a: string, b: string) => string;
    alertDec: { [x: string]: string; };
    canRemoveRec: boolean;
    clsList: { id: string; color: string; name: { ar: string; en: string; }; stage: string; year: number; sex: string; }[];
    dobOk: (v: unknown) => boolean;
    dobTxt: (v: unknown) => string;
    famNameOf: (id: string | null) => string;
    famTeachers: { cls: string; kind: string; teacher: string; perms?: string; }[];
    inAlertScope: (cls: string | null) => boolean;
    kidRec: (k: Kid, dup?: boolean) => DRec;
    kids: Kid[];
    lang: "ar" | "en";
    myScope: { me: SrvUser | undefined; isAdmin: boolean; isLeader: boolean; isTeacher: boolean; myFams: string[]; myStage: string; mySex: string; };
    session: Session | null;
    users: SrvUser[];
}

export function computeDataAlerts(s: computeDataAlertsProps) {
    const { AL, alertDec, canRemoveRec, clsList, dobOk, dobTxt, famNameOf, famTeachers, inAlertScope, kidRec, kids, lang, myScope, session, users } = s;
    return (() => {
        if (!session || session.role === 'parent') return [];
        const out: DAlert[] = [];
        const push = (a: DAlert) => { if (!alertDec[a.key]) out.push(a); };
        const byName: Record<string, Kid[]> = {};
        kids.forEach(k => { const n = String(k.name.ar || '').trim(); if (!n) return; (byName[n] = byName[n] || []).push(k); });
        Object.keys(byName).forEach(n => {
            const g = byName[n];
            if (g.length < 2) return;
            const ids = g.map(x => x.id).join(AL('، ', ', '));
            push({
                key: 'dup:' + g.map(x => x.id).sort().join('+'), kind: 'kid', code: '', cls: g[0].cls, who: n, tone: 'dup',
                canRemove: canRemoveRec && g.every(x => inAlertScope(x.cls)),
                title: AL('بيانات محتاجة مراجعة', 'Record needs review'),
                why: AL(`«${n}» مسجل ${num(g.length, lang)} مرات في نفس الأسرة (${famNameOf(g[0].cls)}) وبنفس تاريخ الميلاد. الكودين: ${ids}. راجعهم وقرر.`, `"${n}" is registered ${g.length} times in the same family (${famNameOf(g[0].cls)}) with the same date of birth. Codes: ${ids}. Compare them and decide.`),
                tags: [AL('اسم مكرر', 'Duplicate name'), AL('الأطفال · ', 'Kids · ') + famNameOf(g[0].cls)],
                recs: g.map(x => kidRec(x)),
            });
        });
        kids.forEach(k => { if (!genderKey(k.sex)) push({ key: 'kidnogender:' + k.id, kind: 'kid', code: k.id, cls: k.cls, who: k.name[lang], canRemove: false, tone: 'miss',
            title: AL('نوع الطفل مش متسجل', 'Kid gender missing'),
            why: AL('من غير ولد/بنت، فمش بيظهر في فلتر النوع ولا في حساب أولاد/بنات الأسرة.', 'No boy/girl value, so the kid is missing from the gender filter and the family boys/girls split.'),
            tags: [AL('بيانات ناقصة', 'Missing data'), AL('الأطفال · ', 'Kids · ') + famNameOf(k.cls)], recs: [kidRec(k)] }); });
        kids.forEach(k => { if (!dobOk(k.bdayIso)) push({ key: 'kidnobday:' + k.id, kind: 'kid', code: k.id, cls: k.cls, who: k.name[lang], canRemove: false, tone: 'miss',
            title: AL('تاريخ الميلاد مش متسجل', 'Date of birth missing'),
            why: AL('من غير تاريخ ميلاد، فالعمر وتنبيهات أعياد الميلاد مش هيظهروا.', 'Without a date of birth the age and the birthday alerts cannot show.'),
            tags: [AL('بيانات ناقصة', 'Missing data'), AL('الأطفال · ', 'Kids · ') + famNameOf(k.cls)], recs: [kidRec(k)] }); });
        kids.forEach(k => { if (!k.motherPhone && !k.phone) push({ key: 'kidnophone:' + k.id, kind: 'kid', code: k.id, cls: k.cls, who: k.name[lang], canRemove: false, tone: 'miss',
            title: AL('رقم ولي الأمر مش متسجل', 'Guardian phone missing'),
            why: AL('من غير رقم، فالافتقاد والرسائل مش هيوصلوا لولي الأمر.', 'Without a phone the follow-up and the messages cannot reach the guardian.'),
            tags: [AL('بيانات ناقصة', 'Missing data'), AL('الأطفال · ', 'Kids · ') + famNameOf(k.cls)], recs: [kidRec(k)] }); });
        (clsList as any[]).forEach(c => {
            const famRec = (dup?: boolean): DRec => ({
                code: String(c.id), name: String((c.name || {})[lang] || ''), dup, color: String(c.color || '#3DBE8B'),
                rows: [[AL('الكود', 'Code'), String(c.id)], [AL('الاسم', 'Name'), String((c.name || {})[lang] || '')], [AL('المرحلة', 'Stage'), String(c.stage || '—')], [AL('السنة', 'Year'), String(c.year || '—')],
                    [AL('النوع', 'Sex'), String(c.sex || AL('مش متسجل', 'not set'))],
                    [AL('أطفال', 'Kids'), String(kids.filter(k => k.cls === c.id).length)]],
            });
            const hasT = famTeachers.some(x => x.cls === c.id);
            if (!hasT) push({ key: 'famnoteacher:' + c.id, kind: 'fam', code: String(c.id), cls: String(c.id), who: String((c.name || {})[lang] || ''), canRemove: false, tone: 'fam',
                title: AL('أسرة من غير أستاذ', 'Family without a teacher'),
                why: AL('مفيش أستاذ متكلف على الأسرة، فمحدش مسؤول عن متابعتها.', 'No teacher is assigned to this family, so nobody owns its follow-up.'),
                tags: [AL('بيانات ناقصة', 'Missing data'), AL('الأسر', 'Families')], recs: [famRec()] });
            const bad = kids.filter(k => k.cls === c.id && genderKey(k.sex) && genderKey(c.sex) && genderKey(k.sex) !== genderKey(c.sex));
            if (bad.length) push({ key: 'fammixed:' + c.id, kind: 'fam', code: String(c.id), cls: String(c.id), who: String((c.name || {})[lang] || ''), canRemove: false, tone: 'dup',
                title: AL('طفل نوعه مخالف للأسرة', 'Kid gender does not match the family'),
                why: AL(`${bad.map(k => k.name[lang]).join('، ')} نوعه مخالف لنوع الأسرة.`, `${bad.map(k => k.name[lang]).join(', ')} does not match the family boys/girls setting.`),
                tags: [AL('محتاج مراجعة', 'Needs review'), AL('الأسر', 'Families')], recs: [famRec(), ...bad.map(k => kidRec(k, true))] });
        });
        const tCount: Record<string, string[]> = {};
        // One family can hold several service rows (Sunday school + hymns), so count
        // distinct families per teacher, never assignment rows.
        famTeachers.forEach(x => { const arr = (tCount[x.teacher] = tCount[x.teacher] || []); if (arr.indexOf(x.cls) === -1) arr.push(x.cls); });
        (users as SrvUser[]).forEach(u => {
            const uRec = (): DRec => ({ code: String(u.id), name: u.name[lang], color: '#7E6BC9',
                rows: [[AL('الكود', 'Code'), String(u.id)], [AL('الاسم', 'Name'), u.name[lang]], [AL('الدور', 'Role'), String(u.role || '—')], [AL('الميلاد', 'Born'), dobTxt(u.dob)], [AL('الأسرة', 'Family'), famNameOf(u.cls) || '—']] });
            if (u.role !== 'parent' && !genderKey(u.sex)) push({ key: 'staffnogender:' + u.id, kind: 'user', code: u.id, cls: null, who: u.name[lang], canRemove: false, tone: 'usr',
                title: AL('نوع الحساب مش متسجل', 'Staff gender missing'),
                why: AL('حساب من غير ولد/بنت، فمش هيظهر في فلتر النوع.', 'Account has no boy/girl value, so it is missing from the gender filter.'),
                tags: [AL('بيانات ناقصة', 'Missing data'), AL('الأساتذة', 'Staff')], recs: [uRec()] });
            const fams = tCount[u.id] || [];
            if (fams.length > 1) push({ key: 'teachermulti:' + u.id, kind: 'user', code: u.id, cls: null, who: u.name[lang], canRemove: false, tone: 'usr',
                title: AL('أستاذ على أكتر من أسرة', 'Teacher on more than one family'),
                why: AL(`متكلف على ${num(fams.length, lang)} أسر. راجع التكليف لو المفروض أسرة واحدة.`, `Assigned to ${fams.length} families. Check the assignment if it should be one.`),
                tags: [AL('محتاج مراجعة', 'Needs review'), AL('الأساتذة', 'Staff')], recs: [uRec()] });
        });
        return out.filter(a => a.kind === 'user' ? myScope.isAdmin : inAlertScope(a.cls));
    })();
}
