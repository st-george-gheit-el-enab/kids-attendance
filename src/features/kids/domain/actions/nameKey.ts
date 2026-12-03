import { nameProblem } from '../people';

/** Handler "nameKey". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeNameKeyDeps {

}

export function makeNameKey(s: makeNameKeyDeps) {
    return (ar: string, en: string): string | null => { const p = nameProblem(ar, en); return p === 'ar_missing' ? 'errNameArMissing' : p === 'ar_not_arabic' ? 'errNameArLang' : p === 'en_missing' ? 'errNameEnMissing' : p === 'en_not_english' ? 'errNameEnLang' : null; };
}
