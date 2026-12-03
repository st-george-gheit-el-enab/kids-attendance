
import type { Session } from '../../../auth/domain/session';

/** Handler "userBulkOk". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeUserBulkOkDeps {
    session: Session | null;
    canManageU: (u: any) => any;
}

export function makeUserBulkOk(s: makeUserBulkOkDeps) {
    const { session } = s;
    return (u: any) => s.canManageU(u) && u.role !== 'admin' && (!session || u.id !== session.username);
}
