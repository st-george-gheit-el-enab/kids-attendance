import { QUEUEABLE, enqueue } from '../../offline/offline';
import { apiCall } from '../client';
import type { Session } from '../../../features/auth/domain/session';

/** Handler "runMut". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeRunMutDeps {
    flashErr: (key: string) => void;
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
    return async (action: string, payload: Record<string, unknown>, resyncOnFail: boolean = true): Promise<any | null> => {
        if (!session) return { ok: true };
        if (offline && QUEUEABLE.has(action)) { setLsQueue(enqueue({ type: 'mut', action, payload, user: session.username })); return { ok: true, queued: true }; }
        try {
            const r = await apiCall(action, { token: session.token, ...payload });
            if (r && r.ok) return r;
            const errCode = r && r.error ? String(r.error) : '';
            if (errCode === 'not_logged_in') { if (await s.confirmKick(session.token)) { s.doKick(); return null; } flashErr('connErr'); return null; }
            flashErr(errCode.indexOf('no_perm') === 0 ? 'noPermGen' : errCode === 'one_family' ? 'oneFamilyErr' : errCode === 'insufficient_coins' ? 'coinsNoFunds' : srvErrKey(r));
            if (resyncOnFail) s.refresh(true);
            return null;
        } catch {
            if (QUEUEABLE.has(action)) { setLsQueue(enqueue({ type: 'mut', action, payload, user: session.username })); setOffline(true); return { ok: true, queued: true }; }
            flashErr('connErr');
            if (resyncOnFail) s.refresh(true);
            return null;
        }
    };
}
