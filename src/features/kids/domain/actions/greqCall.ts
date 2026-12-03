import { API_URL, apiCall } from '../../../../core/api/client';
import type { Session } from '../../../auth/domain/session';

/** Handler "greqCall". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeGreqCallDeps {
    greqSyncRef: React.RefObject<() => void>;
    session: Session | null;
}

export function makeGreqCall(s: makeGreqCallDeps) {
    const { greqSyncRef, session } = s;
    return async (action: string, p: Record<string, unknown>) => { if (!API_URL || !session) return null; const res = await apiCall(action, { token: session.token, ...p }).catch(() => null); greqSyncRef.current(); return res; };
}
