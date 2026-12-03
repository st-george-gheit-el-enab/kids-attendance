import { reqCheck, reqNames } from '../../../../core/form/requirements';
import { assignProblem, genderKey } from '../people';
import { API_URL } from '../../../../core/api/client';
import { kidsData } from '../../data/kidsData';
import { phoneNat } from '../../../../core/format/phone';
import { clsOf } from '../../../families/domain/families';
import { askConfirm } from '../../../../core/ui/ConfirmHost';
import { t } from '../../../../core/i18n/strings';
import type { GuardAcct } from '../kid';
import type { Session } from '../../../auth/domain/session';

/** Handler "submitKidForm". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx), including itself for the sibling-check retry. */
export interface makeSubmitKidFormDeps {
    doAddKid: (confirmLink: boolean) => Promise<void>;
    famOf: (id: string | null | undefined) => any;
    flashErr: (key: string) => void;
    kidForm: { sex: string; name: string; nameEn: string; cls: string; birthday: string; guardianName: string; guardianPhone: string; motherName: string; motherNameEn: string; motherDob: string; motherEmail: string; motherPhone: string; kidPhone: string; momName: string; momNameEn: string; };
    kidGuardPick: GuardAcct | null;
    lang: "ar" | "en";
    nameKey: (ar: string, en: string) => string | null;
    probKey: (pr: string) => "" | "errClassIncomplete" | "errMismatch";
    session: Session | null;
    setPhoneClash: (value: React.SetStateAction<{ acct: GuardAcct; email: string; } | null>) => void;
    setSibAskAdd: (value: any) => void;
    sibLinkedRef: React.RefObject<boolean>;
    sibSkipAddRef: React.RefObject<boolean>;
    guardianAccts: GuardAcct[];
    submitKidForm: () => void;
}

export function makeSubmitKidForm(s: makeSubmitKidFormDeps) {
    const { doAddKid, famOf, flashErr, kidForm, kidGuardPick, lang, nameKey, probKey, session, setPhoneClash, setSibAskAdd, sibLinkedRef, sibSkipAddRef } = s;
    return () => {
        if (!reqCheck([...reqNames('kid', kidForm.name, kidForm.nameEn, 'اسم الطفل بالعربي', 'اسم الطفل بالإنجليزي', "Child's Arabic name", "Child's English name"), ['kid.sex', 'النوع (ولد أو بنت)', 'Gender (boy or girl)', !!genderKey(kidForm.sex)], ['kid.cls', 'أسرة الطفل', "Child's family", !!kidForm.cls], ['kid.bday', 'تاريخ ميلاد الطفل', "Child's birth date", !!kidForm.birthday], ...reqNames('kid.m', kidForm.motherName, kidForm.motherNameEn, 'اسم ولي الأمر بالعربي', 'اسم ولي الأمر بالإنجليزي', "Guardian's Arabic name", "Guardian's English name")], lang)) return;
        { const nk = nameKey(kidForm.name, kidForm.nameEn); if (nk) { flashErr(nk); return; } }
        { const mk = nameKey(kidForm.motherName, kidForm.motherNameEn); if (mk) { flashErr(mk); return; } }
        if (!genderKey(kidForm.sex)) { flashErr('errKidSexReq'); return; }
        { const pr = assignProblem(kidForm.sex, famOf(kidForm.cls)); if (pr) { flashErr(probKey(pr) || 'errKidSexReq'); return; } }
        const em = kidForm.motherEmail.trim();
        if (em && !/^[a-zA-Z0-9][a-zA-Z0-9._+-]*@gmail\.com$/i.test(em)) { flashErr('errBadEmail'); return; }
        // Guardian phone is the family key (his 2026-12-01 model): a known phone with a
        // different email must be an explicit choice, never a silent merge or duplicate.
        if (API_URL && session && !kidGuardPick && !sibSkipAddRef.current) { const ph0 = String(kidForm.motherPhone || '').replace(/\D/g, ''); if (kidForm.motherEmail.trim() || ph0.length >= 6 || kidForm.motherName.trim().length >= 6) { kidsData.guardianSibMatch({ token: session.token, email: kidForm.motherEmail.trim().toLowerCase(), phone: ph0, nameAr: kidForm.motherName.trim(), _bg: true }).then((r2: any) => { sibSkipAddRef.current = true; if (r2 && r2.ok && r2.match) { setSibAskAdd(r2.match); return; } s.submitKidForm(); }).catch(() => { sibSkipAddRef.current = true; s.submitKidForm(); }); return; } }
        if (!kidGuardPick) { const phN0 = phoneNat;
            const phN = phN0(kidForm.motherPhone);
            if (phN.length >= 10) { const g0 = s.guardianAccts.find(g => { const d = phN0(g.phone); return d.length >= 10 && d === phN && g.email !== em.toLowerCase(); });
                if (g0) { setPhoneClash({ acct: g0, email: em.toLowerCase() }); return; } } }
        const baseMsg = lang === 'ar' ? `هتضيف الطفل «${kidForm.name.trim() || kidForm.nameEn.trim()}» في أسرة ${clsOf(kidForm.cls).name[lang]}. متأكد؟` : `Add the kid '${kidForm.nameEn.trim() || kidForm.name.trim()}' to the family ${clsOf(kidForm.cls).name[lang]}?`;
        const noPhone = !String(kidForm.motherPhone || '').replace(/\D/g, '');
        askConfirm('add', () => doAddKid(sibLinkedRef.current), noPhone ? baseMsg + ' ' + t('phoneEmptyWarn', lang) : baseMsg);
    };
}
