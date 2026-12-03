import { notificationsData } from '../../data/notificationsData';
import type { Session } from '../../../auth/domain/session';

/** Handler "loadMoreNotifs". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeLoadMoreNotifsDeps {
    applyNotifPage: (r: any) => void;
    flashErr: (key: string) => void;
    notifMoreBusy: boolean;
    notifNext: React.RefObject<{ off: number; r: any; } | null>;
    notifs: { items: { id: string; type: string; title: string; body: string; at: string; read: boolean; }[]; unread: number; more?: boolean; };
    session: Session | null;
    setNotifMoreBusy: (value: React.SetStateAction<boolean>) => void;
}

export function makeLoadMoreNotifs(s: makeLoadMoreNotifsDeps) {
    const { applyNotifPage, flashErr, notifMoreBusy, notifNext, notifs, session, setNotifMoreBusy } = s;
    return async () => {
        if (!session || notifMoreBusy) return;
        const off = notifs.items.length;
        const pre = notifNext.current;
        if (pre && pre.off === off) { notifNext.current = null; applyNotifPage(pre.r); return; }
        setNotifMoreBusy(true);
        try {
            const r = await notificationsData.notifList({ token: session.token, offset: off, limit: 10, _bg: true });
            if (r && r.ok) applyNotifPage(r);
        } catch { flashErr('connErr'); }
        setNotifMoreBusy(false);
    };
}
