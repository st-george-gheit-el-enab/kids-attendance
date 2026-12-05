import { t } from '../../../../core/i18n/strings';
import { clsOf } from '../../../families/domain/families';

/** Handler "roleChipLbl". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeRoleChipLblDeps {
    famPlace: (c: any) => string;
    famTeachers: { cls: string; kind: string; teacher: string; perms?: string; }[];
    lang: "ar" | "en";
    sexLbl: (sx: string) => string;
    stageLbl: (s: string) => any;
}

export function makeRoleChipLbl(s: makeRoleChipLblDeps) {
    const { famPlace, famTeachers, lang, sexLbl, stageLbl } = s;
    return (su: any) => {
        if (su.role === 'parent') return t('roleParent', lang);
        if (su.role === 'admin') return t('admin', lang);
        if (su.priest) return lang === 'ar' ? 'أب كاهن' : 'Priest';
        if (su.leader) return t('leaderChip', lang) + (su.leaderStage ? ' · ' + (su.leaderStage === 'شباب' ? stageLbl(su.leaderStage) : stageLbl(su.leaderStage) + ' ' + sexLbl(su.leaderSex || '')) : '');
        const fams = [...new Set(famTeachers.filter(x => x.teacher === su.id).map(x => x.cls))];
        if (!fams.length) return t('servant', lang);
        const c0: any = clsOf(fams[0]);
        return t('servant', lang) + ' · ' + [famPlace(c0), c0.name ? c0.name[lang] : ''].filter(Boolean).join(' · ') + (fams.length > 1 ? ` +${fams.length - 1}` : '');
    };
}
