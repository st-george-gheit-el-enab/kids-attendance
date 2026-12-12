import { authData } from '../../data/authData';
import { t } from '../../../../core/i18n/strings';
import type { Role, Session } from '../session';

/** Handler "changePw". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeChangePwDeps {
    applyBootstrap: (r: any) => void;
    bootstrap: (sess: Session, bg?: boolean, kid?: string) => Promise<void>;
    lang: "ar" | "en";
    navigate: (to: string) => void;
    sessSaved: { ready: boolean; message?: string; };
    session: Session | null;
    setLsSession: (v: Session | null) => void;
    setMustChange: (value: React.SetStateAction<boolean>) => void;
    setRole: (value: React.SetStateAction<Role | null>) => void;
    setSession: (value: React.SetStateAction<Session | null>) => void;
}

export function makeChangePw(s: makeChangePwDeps) {
    const { applyBootstrap, bootstrap, lang, navigate, sessSaved, session, setLsSession, setMustChange, setRole, setSession } = s;
    // r513: the current password comes from the field on the screen, never from a global.
    return async (p0: string, p1: string): Promise<string | null> => {
        if (!session) return null;
        try {
            const r = await authData.changePassword({ token: session.token, oldPassword: p0, newPassword: p1 });
            if (!r.ok) return r.error === 'weak_password' ? t('passWeak', lang) : r.error === 'default_password' ? t('errPassDefault', lang) : r.error === 'same_password' ? t('errPassSame', lang) : r.error === 'password_too_long' ? t('errPassLong', lang) : t('wrongCreds', lang);
            setMustChange(false);
            // The backend drops the old token when the password changes, so sign in again with the
            // new password and carry on into the app instead of bouncing the user to the login screen.
            const r2 = await authData.login({ username: session.username, password: p1, remember: true, withBoot: true });
            if (r2 && r2.ok) {
                const sess: Session = { token: r2.token, username: r2.user.username, name: r2.user.name, nameEn: r2.user.nameEn || undefined, role: r2.user.role, cls: r2.user.cls, perms: Object.fromEntries((r2.user.perms || []).map((p: string) => [p, true])), mustChange: false, priest: !!r2.user.priest, leader: !!r2.user.leader, leaderStage: r2.user.leaderStage || '', leaderSex: r2.user.leaderSex || '' };
                setSession(sess);
                if (sessSaved.ready) setLsSession(sess);
                if (r2.boot && r2.boot.ok) applyBootstrap(r2.boot);
                else await bootstrap(sess);
                setRole(sess.role);
                navigate('/');
                return null;
            }
            if (sessSaved.ready) setLsSession({ ...session, mustChange: false });
            await bootstrap(session);
            setRole(session.role);
            navigate('/');
            return null;
        } catch { return t('connErr', lang); }
    };
}
