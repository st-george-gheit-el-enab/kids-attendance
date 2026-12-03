import { Kid } from '../kid';
import type { Session } from '../../../auth/domain/session';
import type { Perms } from '../../../staff/domain/permissions';

/** Handler "canEvalKid". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeCanEvalKidDeps {
    session: Session | null;
    effCan: (cls: string, kind: "school" | "hymn" | null, perm: keyof Perms) => boolean;
    visibleClasses: { id: string; color: string; name: { ar: string; en: string; }; stage: string; year: number; sex: string; }[];
}

export function makeCanEvalKid(s: makeCanEvalKidDeps) {
    const { session } = s;
    return (kid: Kid) => !!session && session.role !== 'parent' && (s.effCan(kid.cls, null, 'recAtt') || (session.role === 'servant' && !!session.leader && s.visibleClasses.some(c => c.id === kid.cls)));
}
