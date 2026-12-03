import { Kid } from '../../../kids/domain/kid';
import { DRec } from '../followup';
import { clsOf } from '../../../families/domain/families';

/** Handler "kidRec". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeKidRecDeps {
    AL: (a: string, b: string) => string;
    dobTxt: (v: unknown) => any;
    famNameOf: (id: string | null) => string;
    lang: "ar" | "en";
}

export function makeKidRec(s: makeKidRecDeps) {
    const { AL, dobTxt, famNameOf, lang } = s;
    return (k: Kid, dup?: boolean): DRec => ({
        code: k.id, name: k.name[lang], dup, color: String((clsOf(k.cls) as any).color || '#F28C28'),
        rows: [[AL('الكود', 'Code'), k.id], [AL('الاسم', 'Name'), k.name[lang]], [AL('الأسرة', 'Family'), famNameOf(k.cls) || '—'], [AL('الميلاد', 'Born'), dobTxt(k.bdayIso)], [AL('النوع', 'Sex'), k.sex || AL('مش متسجل', 'not set')]],
    });
}
