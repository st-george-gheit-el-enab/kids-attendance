import { SrvUser } from '../permissions';
import type { T } from '../../../../core/i18n/strings';
import type { Session } from '../../../auth/domain/session';
import type { Perms } from '../permissions';

/** Handler "toggleFull". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeToggleFullDeps {
    chainMut: <T>(fn: () => Promise<T>) => Promise<T>;
    nowLine: { ar: string; en: string; };
    refresh: (bg?: boolean) => void;
    runMut: (action: string, payload: Record<string, unknown>, resyncOnFail?: boolean) => Promise<any | null>;
    session: Session | null;
    setAudit: (value: React.SetStateAction<{ ar: string; en: string; when: { ar: string; en: string; }; }[]>) => void;
    setUBusy: (value: React.SetStateAction<string | null>) => void;
    setUsers: (value: React.SetStateAction<SrvUser[]>) => void;
    permKeys: (keyof Perms)[];
}

export function makeToggleFull(s: makeToggleFullDeps) {
    const { chainMut, nowLine, refresh, runMut, session, setAudit, setUBusy, setUsers } = s;
    return async (u: SrvUser) => {
        const toFull = !u.full;
        if (session) {
            
            setUBusy(u.id + ':full');
            setUsers(us => us.map(x => x.id === u.id ? { ...x, full: toFull } : x));
            const r = await chainMut(() => runMut('setPerms', { target: u.id, perms: toFull ? s.permKeys : ['viewAtt', 'recAtt'] }, false));
            setUBusy(null);
            refresh(true);
            return;
        }
        setUsers(us => us.map(x => x.id === u.id ? { ...x, full: toFull } : x));
        setAudit(a => [{
            ar: `المسؤول غيّر صلاحية ${u.name.ar} لـ ${u.full ? 'تحضير بس' : 'صلاحية كاملة'}`,
            en: `Admin set ${u.name.en} to ${u.full ? 'attendance only' : 'full access'}`,
            when: nowLine,
        }, ...a]);
    };
}
