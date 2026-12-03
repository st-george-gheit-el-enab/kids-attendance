import { Comp } from '../competitions';
import type { Kid } from '../../../kids/domain/kid';
import type { Role } from '../../../auth/domain/session';

/** Handler "compKids". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeCompKidsDeps {
    clsList: { id: string; color: string; name: { ar: string; en: string; }; stage: string; year: number; sex: string; }[];
    compPts: { [x: string]: Record<string, number>; };
    compVisibleClasses: { id: string; color: string; name: { ar: string; en: string; }; stage: string; year: number; sex: string; }[];
    kids: Kid[];
    ptsOf: (cid: string, kidId: string) => number;
    role: Role | null;
}

export function makeCompKids(s: makeCompKidsDeps) {
    const { clsList, compPts, compVisibleClasses, kids, ptsOf, role } = s;
    return (c: Comp) => {
        // Family contests: participants are FAMILIES (his «مسابقه يا اما افراد
        // يا اما الاسره»), rendered as pseudo entries keyed by family id.
        if (c.type === 'family') {
            return clsList.filter(f => c.subs.includes(f.id) && (role === 'admin' || compVisibleClasses.some((v: any) => v.id === f.id)))
                .map(f => ({ id: f.id, cls: f.id, streak: 0, note: false, name: f.name, guardian: { ar: '', en: '' }, birthday: { ar: '', en: '' }, hist: [] }))
                .sort((a, b) => ptsOf(c.id, b.id) - ptsOf(c.id, a.id));
        }
        const autoAll = c.id === 'main' && c.subs.length === 0;
        const pool = autoAll ? kids : kids.filter(k => c.subs.includes(k.id));
        // A subscribed or point-holding code whose child profile is gone must
        // still appear — silently dropping it would hide real contest records.
        const known = new Set(pool.map(k => k.id));
        const stray = (autoAll || role !== 'admin') ? [] : Array.from(new Set([...c.subs, ...Object.keys(compPts[c.id] || {})]))
            .filter(code => !known.has(code))
            .map(code => ({ id: code, cls: 'none', streak: 0, note: false, name: { ar: code, en: code }, guardian: { ar: '', en: '' }, birthday: { ar: '', en: '' }, hist: [] }));
        return [...pool, ...stray].sort((a, b) => ptsOf(c.id, b.id) - ptsOf(c.id, a.id));
    };
}
