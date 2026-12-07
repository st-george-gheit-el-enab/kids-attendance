
import type { NavigateFunction } from 'react-router-dom';
import type { Role } from '../../../auth/domain/session';

/** Handler "noteTarget". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeNoteTargetDeps {
    adminView: "users" | "home" | "names" | "kids" | "families" | "compaccess" | "svcs" | "srvatt" | "lessons" | "prep" | "follow" | "dcheck" | "events" | "bdays" | "broadcast" | "points" | "settings" | "reports" | "sched" | "files" | "perms" | "archive" | "actlog";
    navigate: NavigateFunction;
    role: Role | null;
    setAdminView: (value: React.SetStateAction<"users" | "home" | "names" | "kids" | "families" | "compaccess" | "svcs" | "srvatt" | "lessons" | "prep" | "follow" | "dcheck" | "events" | "bdays" | "broadcast" | "points" | "settings" | "reports" | "sched" | "files" | "perms" | "archive" | "actlog">) => void;
    setNotifOpen: (value: React.SetStateAction<boolean>) => void;
}

export function makeNoteTarget(s: makeNoteTargetDeps) {
    const { adminView, navigate, role, setAdminView, setNotifOpen } = s;
    return (type: string): (() => void) | null => {
        const adm = role === 'admin';
        const go = (path: string, view?: typeof adminView) => () => { if (view) setAdminView(view); setNotifOpen(false); navigate(path); };
        if (type === 'alert' || type === 'follow' || type === 'address') return adm ? go('/admin', 'follow') : role === 'servant' ? go('/follow') : go('/');
        if (type === 'account') return adm ? go('/admin', 'users') : null;
        if (type === 'delreq') return adm ? go('/admin', 'dcheck') : null;
        if (type === 'birthday' || type === 'bday') return adm ? go('/admin', 'bdays') : go('/');
        if (type === 'comp') return go('/comp');
        if (type === 'assign' || type === 'absent' || type === 'noatt' || type === 'cancel') return go('/');
        return null;
    };
}
