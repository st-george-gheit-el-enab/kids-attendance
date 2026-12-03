import { num } from '../../../../core/ui/pager';
import { gradeText } from '../families';

/** Handler "yearLbl". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeYearLblDeps {
    lang: "ar" | "en";
}

export function makeYearLbl(s: makeYearLblDeps) {
    const { lang } = s;
    return (y: any, st?: string) => { const n = Number(y) || 0; if (!st) return ''; if (st === 'شباب') return n ? (lang === 'ar' ? `دفعة ${num(n, lang)}` : `Cohort ${n}`) : ''; return gradeText(st, n, lang); };
}
