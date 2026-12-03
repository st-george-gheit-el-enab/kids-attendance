import { SrvUser } from '../permissions';
import { clsOf } from '../../../families/domain/families';
import type { T } from '../../../../core/i18n/strings';
import type { Session } from '../../../auth/domain/session';

/** Handler "assignClass". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeAssignClassDeps {
    chainMut: <T>(fn: () => Promise<T>) => Promise<T>;
    nowLine: { ar: string; en: string; };
    refresh: (bg?: boolean) => void;
    runMut: (action: string, payload: Record<string, unknown>, resyncOnFail?: boolean) => Promise<any | null>;
    session: Session | null;
    setAudit: (value: React.SetStateAction<{ ar: string; en: string; when: { ar: string; en: string; }; }[]>) => void;
    setUBusy: (value: React.SetStateAction<string | null>) => void;
    setUsers: (value: React.SetStateAction<SrvUser[]>) => void;
}

export function makeAssignClass(s: makeAssignClassDeps) {
    const { chainMut, nowLine, refresh, runMut, session, setAudit, setUBusy, setUsers } = s;
    return async (u: SrvUser, cls: string | null) => {
        if (session) {
            setUBusy(u.id + ':cls');
            setUsers(us => us.map(x => x.id === u.id ? { ...x, cls } : x));
            const r = await chainMut(() => runMut('setClass', { target: u.id, cls }, false));
            setUBusy(null);
            refresh(true);
            return;
        }
        setUsers(us => us.map(x => x.id === u.id ? { ...x, cls } : x));
        setAudit(a => [{
            ar: `المسؤول عيّن ${u.name.ar} على فصل ${cls ? clsOf(cls).name.ar : 'كل الفصول'}`,
            en: `Admin assigned ${u.name.en} to ${cls ? clsOf(cls).name.en : 'all classes'}`,
            when: nowLine,
        }, ...a]);
    };
}
