
import type { t } from '../../../../core/i18n/strings';

/** Handler "caApply". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeCaApplyDeps {
    caKey: (t: string, c: string) => string;
    compAccess: { teacher: string; cls: string; }[];
    setCaDraft: (value: React.SetStateAction<Record<string, boolean>>) => void;
}

export function makeCaApply(s: makeCaApplyDeps) {
    const { caKey, compAccess, setCaDraft } = s;
    return (pairs: { teacher: string; cls: string; grant: boolean }[]) => {
        if (!pairs.length) return;
        setCaDraft(d => { const n = { ...d }; pairs.forEach(p => { const k = caKey(p.teacher, p.cls); const server = compAccess.some(x => x.teacher === p.teacher && x.cls === p.cls); if (p.grant === server) delete n[k]; else n[k] = p.grant; }); return n; });
    };
}
