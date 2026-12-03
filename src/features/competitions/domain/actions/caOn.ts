
import type { t } from '../../../../core/i18n/strings';

/** Handler "caOn". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeCaOnDeps {
    caDraft: { [x: string]: boolean; };
    caKey: (t: string, c: string) => string;
    compAccess: { teacher: string; cls: string; }[];
}

export function makeCaOn(s: makeCaOnDeps) {
    const { caDraft, caKey, compAccess } = s;
    return (t: string, c: string) => { const k = caKey(t, c); return k in caDraft ? caDraft[k] : compAccess.some(x => x.teacher === t && x.cls === c); };
}
