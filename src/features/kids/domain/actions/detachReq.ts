import { API_URL } from '../../../../core/api/client';
import { kidsData } from '../../data/kidsData';
import type { Session } from '../../../auth/domain/session';

/** Handler "detachReq". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeDetachReqDeps {
    flashErr: (key: string) => void;
    greqCall: (action: string, p: Record<string, unknown>) => Promise<any>;
    refresh: (bg?: boolean) => void;
    session: Session | null;
    setGuardReqs: (value: React.SetStateAction<{ id: string; kind: "notmine" | "missing" | "addoffer" | "claim" | "delreq"; parent: string; kidCode?: string; kidName: string; kidAge?: string; famName?: string; done: boolean; status?: "waiting" | "accepted" | "declined"; propKid?: string; prop?: any; parentName?: string; kidsCount?: number; created?: string; }[]>) => void;
    srvErrKey: (r: any) => string;
}

export function makeDetachReq(s: makeDetachReqDeps) {
    const { flashErr, greqCall, refresh, session, setGuardReqs, srvErrKey } = s;
    return async (r: any) => {
        if (!API_URL || !session) { setGuardReqs(rs => rs.map(x => x.id === r.id ? { ...x, done: true } : x)); return; }
        const res = await kidsData.unlinkSibling({ token: session.token, code: r.kidCode }).catch(() => null);
        if (!(res && res.ok)) { flashErr(srvErrKey(res)); return; }
        await greqCall('greqResolve', { id: r.id, op: 'close' }); refresh(true);
    };
}
