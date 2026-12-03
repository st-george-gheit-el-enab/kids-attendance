import { t } from '../../../../core/i18n/strings';

/** Handler "sexLbl". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeSexLblDeps {
    lang: "ar" | "en";
}

export function makeSexLbl(s: makeSexLblDeps) {
    const { lang } = s;
    return (sx: string) => sx === 'ولاد' ? t('sexBoys', lang) : sx === 'بنات' ? t('sexGirls', lang) : sx;
}
