import { SrvUser } from '../permissions';
import { cleanName } from '../../../kids/domain/people';
import type { T } from '../../../../core/i18n/strings';
import type { Session } from '../../../auth/domain/session';

/** Handler "saveUserName". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeSaveUserNameDeps {
    chainMut: <T>(fn: () => Promise<T>) => Promise<T>;
    flashErr: (key: string) => void;
    nameEdits: { [x: string]: string; };
    nameEnEdits: { [x: string]: string; };
    nameKey: (ar: string, en: string) => string | null;
    refresh: (bg?: boolean) => void;
    runMut: (action: string, payload: Record<string, unknown>, resyncOnFail?: boolean) => Promise<any | null>;
    session: Session | null;
    setUBusy: (value: React.SetStateAction<string | null>) => void;
    setUsers: (value: React.SetStateAction<SrvUser[]>) => void;
}

export function makeSaveUserName(s: makeSaveUserNameDeps) {
    const { chainMut, flashErr, nameEdits, nameEnEdits, nameKey, refresh, runMut, session, setUBusy, setUsers } = s;
    return async (u: SrvUser) => {
        const nmAr = cleanName(nameEdits[u.id] !== undefined ? nameEdits[u.id] : u.name.ar);
        const nmEn = cleanName(nameEnEdits[u.id] !== undefined ? nameEnEdits[u.id] : (u.nameEnMissing ? '' : u.name.en));
        if (u.role !== 'parent') { const nk = nameKey(nmAr, nmEn); if (nk) { flashErr(nk); return; } } else if (!nmAr) { flashErr('errNameArMissing'); return; }
        if (session) {
            setUBusy(u.id + ':name');
            setUsers(us => us.map(x => x.id === u.id ? { ...x, name: { ar: nmAr, en: u.role !== 'parent' ? nmEn : nmAr }, nameEnMissing: false } : x));
            const r = await chainMut(() => runMut('editUser', { target: u.id, name: nmAr, ...(u.role !== 'parent' ? { nameEn: nmEn } : {}) }, false));
            setUBusy(null);
            refresh(true);
            return;
        }
        setUsers(us => us.map(x => x.id === u.id ? { ...x, name: { ar: nmAr, en: u.role !== 'parent' ? nmEn : nmAr }, nameEnMissing: false } : x));
    };
}
