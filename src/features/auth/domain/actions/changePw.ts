import { authData } from '../../data/authData';
import { t } from '../../../../core/i18n/strings';
import type { Role, Session } from '../session';

/** Handler "changePw". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeChangePwDeps {
    bootstrap: (sess: Session, bg?: boolean, kid?: string) => Promise<void>;
    lang: "ar" | "en";
    sessSaved: { ready: boolean; message?: string; };
    session: Session | null;
    setLsSession: (v: Session | null) => void;
    setMustChange: (value: React.SetStateAction<boolean>) => void;
    setRole: (value: React.SetStateAction<Role | null>) => void;
}

export function makeChangePw(s: makeChangePwDeps) {
    const { bootstrap, lang, sessSaved, session, setLsSession, setMustChange, setRole } = s;
    return async (p1: string): Promise<string | null> => {
        if (!session) return null;
        try {
            const r = await authData.changePassword({ token: session.token, oldPassword: (window as any).__pw || '', newPassword: p1 });
            if (!r.ok) return r.error === 'weak_password' ? t('passWeak', lang) : r.error === 'default_password' ? t('errPassDefault', lang) : r.error === 'same_password' ? t('errPassSame', lang) : r.error === 'password_too_long' ? t('errPassLong', lang) : t('wrongCreds', lang);
            setMustChange(false);
            if (sessSaved.ready) setLsSession({ ...session, mustChange: false });
            await bootstrap(session);
            setRole(session.role);
            return null;
        } catch { return t('connErr', lang); }
    };
}
