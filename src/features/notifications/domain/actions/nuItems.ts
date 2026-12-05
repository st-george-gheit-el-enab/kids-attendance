import { ReqItem, reqNames } from '../../../../core/form/requirements';
import { cleanName, genderKey } from '../../../kids/domain/people';
import { gmailOk } from '../../../auth/domain/validation';

/** Handler "nuItems". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeNuItemsDeps {
    nuCls: string | null;
    nuEmail: string;
    nuKid: string | null;
    nuLStage: string;
    nuLead: boolean;
    nuName: string;
    nuNameEn: string;
    nuRole: "servant" | "admin" | "parent" | "priest";
    nuSex: string;
    parentOnlyCreator: boolean;
}

export function makeNuItems(s: makeNuItemsDeps) {
    const { nuCls, nuEmail, nuKid, nuLStage, nuLead, nuName, nuNameEn, nuRole, nuSex, parentOnlyCreator } = s;
    return (): ReqItem[] => {
        const isPar = nuRole === 'parent' || parentOnlyCreator;
        const it: ReqItem[] = [];
        if (!isPar) it.push(['nu.sex', 'النوع (ذكر أو أنثى)', 'Gender (male or female)', !!genderKey(nuSex)]);
        if (!isPar && nuRole === 'servant' && nuLead) it.push(['nu.lstage', 'فئة أمين الخدمة', 'Lead category', !!nuLStage]);
        if (!isPar && nuRole === 'servant' && !nuLead) it.push(['nu.cls', 'الأسرة', 'Family', !!nuCls]);
        if (isPar) { it.push(['nu.ar', 'اسم ولي الأمر بالعربي', 'Guardian name in Arabic', !!cleanName(nuName)]); it.push(['nu.kid', 'الطفل', 'Child', !!nuKid]); }
        else it.push(...reqNames('nu', nuName, nuNameEn, 'الاسم بالعربي', 'الاسم بالإنجليزي', 'Arabic name', 'English name'));
        it.push(['nu.email', 'الإيميل (جيميل)', 'Email (Gmail)', gmailOk(nuEmail)]);
        return it;
    };
}
