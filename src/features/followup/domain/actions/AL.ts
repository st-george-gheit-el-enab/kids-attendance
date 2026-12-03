

/** Handler "AL". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeALDeps {
    lang: "ar" | "en";
}

export function makeAL(s: makeALDeps) {
    const { lang } = s;
    return (a: string, b: string) => (lang === 'ar' ? a : b);
}
