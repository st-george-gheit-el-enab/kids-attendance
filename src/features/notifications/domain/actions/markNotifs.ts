import { notificationsData } from '../../data/notificationsData';
import type { Session } from '../../../auth/domain/session';

/** Handler "markNotifs". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeMarkNotifsDeps {
    localNotes: { id: string; type: string; title: string; body: string; }[];
    session: Session | null;
    setLread: (v: string[]) => void;
    setNotifs: (value: React.SetStateAction<{ items: { id: string; type: string; title: string; body: string; at: string; read: boolean; }[]; unread: number; more?: boolean; }>) => void;
}

export function makeMarkNotifs(s: makeMarkNotifsDeps) {
    const { localNotes, session, setLread, setNotifs } = s;
    return async (ids: string[] | 'all') => {
        if (!session) return;
        if (ids === 'all') setLread(localNotes.map(n => n.id));
        setNotifs(n => ({ ...n, items: n.items.map(x => (ids === 'all' || ids.indexOf(x.id) !== -1) ? { ...x, read: true } : x), unread: ids === 'all' ? 0 : Math.max(0, n.unread - ids.filter(i => n.items.some(x => x.id === i && !x.read)).length) }));
        try { await notificationsData.notifRead(ids === 'all' ? { token: session.token, all: true, _bg: true } : { token: session.token, ids, _bg: true }); } catch { /* retried next open */ }
    };
}
