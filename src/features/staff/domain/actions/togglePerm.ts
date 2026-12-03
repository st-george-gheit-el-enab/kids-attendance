import { Perms, SrvUser } from '../permissions';
import { T } from '../../../../core/i18n/strings';
import type { Session } from '../../../auth/domain/session';

/** Handler "togglePerm". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeTogglePermDeps {
    chainMut: <T>(fn: () => Promise<T>) => Promise<T>;
    nowLine: { ar: string; en: string; };
    refresh: (bg?: boolean) => void;
    runMut: (action: string, payload: Record<string, unknown>, resyncOnFail?: boolean) => Promise<any | null>;
    session: Session | null;
    setAudit: (value: React.SetStateAction<{ ar: string; en: string; when: { ar: string; en: string; }; }[]>) => void;
    setUBusy: (value: React.SetStateAction<string | null>) => void;
    setUsers: (value: React.SetStateAction<SrvUser[]>) => void;
    userPermList: (u: SrvUser) => (keyof Perms)[];
}

export function makeTogglePerm(s: makeTogglePermDeps) {
    const { chainMut, nowLine, refresh, runMut, session, setAudit, setUBusy, setUsers, userPermList } = s;
    return async (u: SrvUser, k: keyof Perms) => {
        const permName = (T as any)['perm_' + k];
        if (session) {
            
            const next = userPermList(u);
            const i = next.indexOf(k);
            if (i >= 0) next.splice(i, 1); else next.push(k);
            setUBusy(u.id + ':' + k);
            setUsers(us => us.map(x => x.id === u.id ? { ...x, perms: { ...x.perms, [k]: !x.perms[k] } } : x));
            const r = await chainMut(() => runMut('setPerms', { target: u.id, perms: next }, false));
            setUBusy(null);
            refresh(true);
            return;
        }
        setUsers(us => us.map(x => x.id === u.id ? { ...x, perms: { ...x.perms, [k]: !x.perms[k] } } : x));
        setAudit(a => [{
            ar: `المسؤول ${u.perms[k] ? 'شال' : 'أضاف'} صلاحية "${permName.ar}" لـ ${u.name.ar}`,
            en: `Admin ${u.perms[k] ? 'removed' : 'granted'} "${permName.en}" for ${u.name.en}`,
            when: nowLine,
        }, ...a]);
    };
}
