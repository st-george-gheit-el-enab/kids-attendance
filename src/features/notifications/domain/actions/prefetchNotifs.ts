import { notificationsData } from '../../data/notificationsData';
import type { Session } from '../../../auth/domain/session';

/** Handler "prefetchNotifs". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makePrefetchNotifsDeps {
    notifNext: React.RefObject<{ off: number; r: any; } | null>;
    notifPre: React.RefObject<number>;
    session: Session | null;
}

export function makePrefetchNotifs(s: makePrefetchNotifsDeps) {
    const { notifNext, notifPre, session } = s;
    return async (off: number) => {
        if (!session || notifPre.current === off || (notifNext.current && notifNext.current.off === off)) return;
        notifPre.current = off;
        try { const r = await notificationsData.notifList({ token: session.token, offset: off, limit: 10, _bg: true }); if (r && r.ok) notifNext.current = { off, r }; } catch { /* the More button fetches normally */ }
        if (notifPre.current === off) notifPre.current = -1;
    };
}
