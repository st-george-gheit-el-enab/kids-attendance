import { clsOf } from '../../../families/domain/families';
import type { Kid } from '../kid';

/** Handler "kidOrClsName". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeKidOrClsNameDeps {
    kids: Kid[];
    lang: "ar" | "en";
}

export function makeKidOrClsName(s: makeKidOrClsNameDeps) {
    const { kids, lang } = s;
    return (code: string) => { const k0 = kids.find(x => x.id === code); if (k0) return k0.name[lang]; const c0: any = clsOf(code); return c0 ? c0.name[lang] : code; };
}
