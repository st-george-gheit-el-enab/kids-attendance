
import type { SrvUser } from '../../../staff/domain/permissions';

/** Handler "inAlertScope". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeInAlertScopeDeps {
    clsList: { id: string; color: string; name: { ar: string; en: string; }; stage: string; year: number; sex: string; }[];
    myScope: { me: SrvUser | undefined; isAdmin: boolean; isLeader: boolean; isTeacher: boolean; myFams: string[]; myStage: string; mySex: string; };
}

export function makeInAlertScope(s: makeInAlertScopeDeps) {
    const { clsList, myScope } = s;
    return (cls: string | null) => {
        if (myScope.isAdmin) return true;
        if (!cls) return false;
        if (myScope.isTeacher) return myScope.myFams.includes(cls);
        return !!myScope.myStage && String(((clsList as any[]).find((c: any) => c.id === cls) || {}).stage || '') === myScope.myStage;
    };
}
