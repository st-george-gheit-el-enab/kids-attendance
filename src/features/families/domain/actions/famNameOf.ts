import { clsOf } from '../families';

/** Handler "famNameOf". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeFamNameOfDeps {
    lang: "ar" | "en";
}

export function makeFamNameOf(s: makeFamNameOfDeps) {
    const { lang } = s;
    return (id: string | null) => (id ? String(((clsOf(id) as any).name || {})[lang] || '') : '');
}
