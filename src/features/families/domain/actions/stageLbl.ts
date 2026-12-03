

/** Handler "stageLbl". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeStageLblDeps {
    STAGE_NAMES: { ar: string; en: string; }[];
    lang: "ar" | "en";
}

export function makeStageLbl(s: makeStageLblDeps) {
    const { STAGE_NAMES, lang } = s;
    return (s: string) => { const f = STAGE_NAMES.find(x => x.ar === s); return f ? f[lang] : s; };
}
