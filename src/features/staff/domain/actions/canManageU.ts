import { ownerLockedFor } from '../../../auth/domain/session';
import { clsOf } from '../../../families/domain/families';
import type { Session } from '../../../auth/domain/session';

/** Handler "canManageU". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeCanManageUDeps {
    famTeachers: { cls: string; kind: string; teacher: string; perms?: string; }[];
    session: Session | null;
}

export function makeCanManageU(s: makeCanManageUDeps) {
    const { famTeachers, session } = s;
    return (u: any) => {
        if (!session) return true;
        if (ownerLockedFor(u.id, session.username)) return false;
        if (session.role === 'admin') return true;
        if (u.id === session.username) return false;
        if (session.leader && session.leaderStage && (session.leaderStage === 'شباب' || session.leaderSex) && u.role === 'servant' && !u.leader) {
            const sxOk = (sx: any) => session.leaderStage === 'شباب' || sx === session.leaderSex;
            if (u.cls) { const fc: any = clsOf(u.cls); if (fc && fc.stage === session.leaderStage && sxOk(fc.sex)) return true; }
            return famTeachers.some(x => x.teacher === u.id && (clsOf(x.cls) as any).stage === session.leaderStage && sxOk((clsOf(x.cls) as any).sex));
        }
        return !!session.perms['users'];
    };
}
