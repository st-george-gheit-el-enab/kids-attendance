import { Session } from '../../../auth/domain/session';
import { attendanceData } from '../../data/attendanceData';
import { touchVerifier } from '../../../../core/offline/offline';

/** Handler "bootstrap". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeBootstrapDeps {
    onLoadFail?: () => void;
    applyBootstrap: (r: any) => void;
    cacheOwner: (c: any) => string;
    cacheSaved: { ready: boolean; message?: string; };
    confirmKick: (tok: string) => Promise<boolean>;
    doKick: () => void;
    lsCache: any;
    setLsCache: (v: any) => void;
    setOffline: (value: React.SetStateAction<boolean>) => void;
}

export function makeBootstrap(s: makeBootstrapDeps) {
    const { onLoadFail, applyBootstrap, cacheOwner, cacheSaved, confirmKick, doKick, lsCache, setLsCache, setOffline } = s;
    return async (sess: Session, bg: boolean = false, kid?: string) => {
        try {
            const r = await attendanceData.bootstrap({ token: sess.token, _bg: bg, ...(kid ? { kid } : {}) });
            if (!r.ok && r.error !== 'not_logged_in' && sess.role === 'parent') { setOffline(false); if (onLoadFail) onLoadFail(); return; }
            if (!r.ok) {
                // Session rejected: confirm once after a short wait before locking out.
                if (r.error === 'not_logged_in' && !(await confirmKick(sess.token))) return;
                // Confirmed expired token: back to the login screen,
                // and clear any queued offline saves so they can never replay
                // under a different account on the same device.
                doKick();
                return;
            }
            applyBootstrap(r);
            touchVerifier(sess.username);
            if (cacheSaved.ready) setLsCache({ at: Date.now(), user: sess.username, data: r });
            setOffline(false);
        } catch {
            if (lsCache && lsCache.data && cacheOwner(lsCache) === sess.username) { applyBootstrap(lsCache.data); setOffline(true); }
            else if (onLoadFail) onLoadFail();
        }
    };
}
