import { t } from '../../../../core/i18n/strings';

/** Handler "leaderRoleLbl". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeLeaderRoleLblDeps {
    lang: "ar" | "en";
    sexLbl: (sx: string) => string;
    stageLbl: (s: string) => any;
}

export function makeLeaderRoleLbl(s: makeLeaderRoleLblDeps) {
    const { lang, sexLbl, stageLbl } = s;
    return (u: { leader?: boolean; leaderSex?: string; leaderStage?: string }) => !u.leader ? '' : ((u.leaderSex === 'بنات' ? t('leaderChipF', lang) : t('leaderChip', lang)) + (u.leaderStage ? ' · ' + stageLbl(u.leaderStage) + ' ' + sexLbl(u.leaderSex || '') : ''));
}
