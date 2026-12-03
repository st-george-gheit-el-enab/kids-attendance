
import type { Role, Session } from '../session';

/** Handler "doKick". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeDoKickDeps {
    setLsSession: (v: Session | null) => void;
    setRole: (value: React.SetStateAction<Role | null>) => void;
    setSession: (value: React.SetStateAction<Session | null>) => void;
}

export function makeDoKick(s: makeDoKickDeps) {
    const { setLsSession, setRole, setSession } = s;
    return () => { try { sessionStorage.setItem('att_kicked', '1'); } catch {} setSession(null); setLsSession(null); setRole(null); };
}
