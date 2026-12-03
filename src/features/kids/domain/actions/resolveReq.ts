import { API_URL } from '../../../../core/api/client';
import type { Session } from '../../../auth/domain/session';

/** Handler "resolveReq". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeResolveReqDeps {
    greqCall: (action: string, p: Record<string, unknown>) => Promise<any>;
    session: Session | null;
    setGuardReqs: (value: React.SetStateAction<{ id: string; kind: "notmine" | "missing" | "addoffer" | "claim" | "delreq"; parent: string; kidCode?: string; kidName: string; kidAge?: string; famName?: string; done: boolean; status?: "waiting" | "accepted" | "declined"; propKid?: string; prop?: any; parentName?: string; kidsCount?: number; created?: string; }[]>) => void;
}

export function makeResolveReq(s: makeResolveReqDeps) {
    const { greqCall, session, setGuardReqs } = s;
    return (id: string, op: 'close' | 'again') => { setGuardReqs(rs => rs.map(y => y.id === id ? (op === 'close' ? { ...y, done: true } : { ...y, status: undefined, propKid: undefined }) : y)); if (API_URL && session) greqCall('greqResolve', { id, op }); };
}
