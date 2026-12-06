import { QUEUEABLE, enqueue } from '../../offline/offline';
import { apiCall } from '../client';
import type { Session } from '../../../features/auth/domain/session';

/** Handler "runMut". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeRunMutDeps {
    flashErr: (key: string, retry?: () => void) => void;
    offline: boolean;
    session: Session | null;
    setLsQueue: (value: React.SetStateAction<any[]>) => void;
    setOffline: (value: React.SetStateAction<boolean>) => void;
    srvErrKey: (r: any) => string;
    confirmKick: (tok: string) => Promise<boolean>;
    doKick: () => void;
    refresh: (bg?: boolean) => void;
}

export function makeRunMut(s: makeRunMutDeps) {
    const { flashErr, offline, session, setLsQueue, setOffline, srvErrKey } = s;
    const runMut = async (action: string, payload: Record<string, unknown>, resyncOnFail: boolean = true): Promise<any | null> => {
        if (!session) return { ok: true };
        if (offline && QUEUEABLE.has(action)) { setLsQueue(enqueue({ type: 'mut', action, payload, user: session.username })); return { ok: true, queued: true }; }
        try {
            const r = await apiCall(action, { token: session.token, ...payload });
            if (r && r.ok) return r;
            const errCode = r && r.error ? String(r.error) : '';
            if (errCode === 'not_logged_in') { if (await s.confirmKick(session.token)) { s.doKick(); return null; } flashErr('connErr'); return null; }
            // Name the real cause when the server gave a code, and let حاول تاني send the same call again.
            flashErr(errCode ? 'api|' + errCode : srvErrKey(r), () => { void runMut(action, payload, resyncOnFail); });
            if (resyncOnFail) s.refresh(true);
            return null;
        } catch {
            if (QUEUEABLE.has(action)) { setLsQueue(enqueue({ type: 'mut', action, payload, user: session.username })); setOffline(true); return { ok: true, queued: true }; }
            flashErr('connErr', () => { void runMut(action, payload, resyncOnFail); });
            if (resyncOnFail) s.refresh(true);
            return null;
        }
    };
    return runMut;
}
