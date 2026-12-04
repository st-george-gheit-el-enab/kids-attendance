import { clsOf } from '../../../families/domain/families';
import type { Kid } from '../kid';

/** Handler "propInfo". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makePropInfoDeps {
    famNameOf: (id: string | null) => string;
    kids: Kid[];
    lang: "ar" | "en";
}

export function makePropInfo(s: makePropInfoDeps) {
    const { famNameOf, kids, lang } = s;
    return (r: any) => {
        if (r.prop && r.prop.masked) return { masked: true, name: String(r.prop.name || ''), by: NaN, stage: '', year: 0, fam: '', color: 'var(--muted)' };
        if (r.prop) { const c: any = clsOf(r.prop.cls); return { name: String(lang === 'ar' ? r.prop.name : (r.prop.nameEn || r.prop.name)), by: parseInt(String(r.prop.birthday || '').slice(0, 4), 10), stage: String(r.prop.stage || ''), year: Number(r.prop.year || 0), fam: String(r.prop.clsName || ''), color: c.color }; }
        const k = kids.find(x => x.id === r.propKid); if (!k) return null; const ci: any = clsOf(k.cls);
        return { name: k.name[lang], by: k.bdayIso ? parseInt(String(k.bdayIso).slice(0, 4), 10) : NaN, stage: String(ci.stage || ''), year: Number(ci.year || 0), fam: famNameOf(k.cls), color: ci.color };
    };
}
