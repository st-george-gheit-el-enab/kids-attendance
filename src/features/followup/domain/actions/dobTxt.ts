

/** Handler "dobTxt". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeDobTxtDeps {
    AL: (a: string, b: string) => string;
}

export function makeDobTxt(s: makeDobTxtDeps) {
    const { AL } = s;
    return (v: unknown) => { const t = String(v == null ? '' : v).trim(); return t ? (/^\d{4}-\d{2}-\d{2}/.test(t) ? t.slice(0, 10) : t) : AL('مش متسجل', 'not set'); };
}
