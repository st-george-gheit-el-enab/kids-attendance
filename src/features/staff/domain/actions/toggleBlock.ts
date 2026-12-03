import { SrvUser } from '../permissions';
import type { T } from '../../../../core/i18n/strings';
import type { Session } from '../../../auth/domain/session';

/** Handler "toggleBlock". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeToggleBlockDeps {
    chainMut: <T>(fn: () => Promise<T>) => Promise<T>;
    nowLine: { ar: string; en: string; };
    refresh: (bg?: boolean) => void;
    runMut: (action: string, payload: Record<string, unknown>, resyncOnFail?: boolean) => Promise<any | null>;
    session: Session | null;
    setAudit: (value: React.SetStateAction<{ ar: string; en: string; when: { ar: string; en: string; }; }[]>) => void;
    setUBusy: (value: React.SetStateAction<string | null>) => void;
    setUsers: (value: React.SetStateAction<SrvUser[]>) => void;
}

export function makeToggleBlock(s: makeToggleBlockDeps) {
    const { chainMut, nowLine, refresh, runMut, session, setAudit, setUBusy, setUsers } = s;
    return async (u: SrvUser) => {
        if (session) {
            
            setUBusy(u.id + ':block');
            setUsers(us => us.map(x => x.id === u.id ? { ...x, blocked: !x.blocked } : x));
            const r = await chainMut(() => runMut('setBlocked', { target: u.id, blocked: !u.blocked }, false));
            setUBusy(null);
            refresh(true);
            return;
        }
        setUsers(us => us.map(x => x.id === u.id ? { ...x, blocked: !x.blocked } : x));
        setAudit(a => [{
            ar: `المسؤول ${u.blocked ? 'فك حظر' : 'حظر'} ${u.name.ar}`,
            en: `Admin ${u.blocked ? 'unblocked' : 'blocked'} ${u.name.en}`,
            when: nowLine,
        }, ...a]);
    };
}
