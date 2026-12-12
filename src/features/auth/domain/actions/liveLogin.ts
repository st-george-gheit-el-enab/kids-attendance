import { authData } from '../../data/authData';
import { setOwnerUsername } from '../session';
import { t } from '../../../../core/i18n/strings';
import { Session } from '../session';
import { checkVerifier, saveVerifier, touchVerifier } from '../../../../core/offline/offline';
import type { Role } from '../session';

/** Handler "liveLogin". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeLiveLoginDeps {
    flashErr: (m: string) => void;
    cacheOwner: (c: any) => string;
    cacheSaved: { ready: boolean; message?: string; };
    lang: "ar" | "en";
    lsCache: any;
    marksDirtyRef: React.RefObject<boolean>;
    sessSaved: { ready: boolean; message?: string; };
    setLsCache: (v: any) => void;
    setLsSession: (v: Session | null) => void;
    setMustChange: (value: React.SetStateAction<boolean>) => void;
    setOffline: (value: React.SetStateAction<boolean>) => void;
    setRole: (value: React.SetStateAction<Role | null>) => void;
    setSession: (value: React.SetStateAction<Session | null>) => void;
    applyBootstrap: (r: any) => void;
    bootstrap: (sess: Session, bg?: boolean, kid?: string) => Promise<void>;
}

export function makeLiveLogin(s: makeLiveLoginDeps) {
    const { flashErr, cacheOwner, cacheSaved, lang, lsCache, marksDirtyRef, sessSaved, setLsCache, setLsSession, setMustChange, setOffline, setRole, setSession } = s;
    return async (username: string, password: string, remember: boolean): Promise<string | null> => {
        try {
            // 12 Dec (speed): the session comes back first and the app paints the shell at once;
            // the bootstrap payload follows in the background instead of blocking the login screen.
            const r = await authData.login({ username, password, remember, withBoot: false });
            if (!r.ok) return r.error === 'blocked' ? t('blockedMsg', lang) : (r.error ? t('wrongCreds', lang) : t('connErrOld', lang));
            setOwnerUsername((r as any).owner);
            const sess: Session = { token: r.token, username: r.user.username, name: r.user.name, nameEn: r.user.nameEn || undefined, role: r.user.role, cls: r.user.cls, perms: Object.fromEntries((r.user.perms || []).map((p: string) => [p, true])), mustChange: r.mustChange, priest: !!r.user.priest, leader: !!r.user.leader, leaderStage: r.user.leaderStage || '', leaderSex: r.user.leaderSex || '' };
            saveVerifier(username, password, { ...sess, token: '' }).catch(() => {});
            setSession(sess);
            if (r.mustChange) { setMustChange(true); return null; }
            if (sessSaved.ready) setLsSession(sess);
            marksDirtyRef.current = false;
            setRole(sess.role);
            // Progressive render: the shell is on screen now; the data arrives right after.
            // A failed background load says so on screen (flashErr) instead of a skeleton forever.
            if (r.boot && r.boot.ok) { s.applyBootstrap(r.boot); touchVerifier(sess.username); if (cacheSaved.ready) setLsCache({ at: Date.now(), user: sess.username, data: r.boot }); setOffline(false); }
            else s.bootstrap(sess, true).catch(() => flashErr(t('connErr', lang)));
            // Land on the role's home screen: a leftover #/admin from a previous session used to
            // drop every fresh login into the settings hub.
            { const h = String((window as any).location.hash || ''); if (h.indexOf('#/admin') === 0) { (window as any).location.hash = '#/'; } }
            return null;
        } catch (e: any) {
            // No connection: this device can log in offline only for an account that signed in here
            // online before, and only when the password matches the one checked at that sign-in.
            const uname = username.trim().toLowerCase();
            const chk = await checkVerifier(uname, password);
            if (chk.ok && chk.profile && lsCache && lsCache.data && cacheOwner(lsCache) === uname) {
                const prof = { ...chk.profile, mustChange: false } as Session;
                setSession(prof);
                if (sessSaved.ready) setLsSession(prof);
                s.applyBootstrap(lsCache.data);
                setOffline(true);
                setRole(prof.role);
                return null;
            }
            if (chk.reason === 'wrong') return t('wrongCreds', lang);
            if (chk.reason === 'expired') return t('connErr', lang) + '\n' + (lang === 'ar' ? 'برجاء تسجيل الدخول مرة واحدة عبر الإنترنت لتجديد الدخول على هذا الجهاز' : 'Sign in once online to renew access on this device');
            // Never show the raw browser/JS error text: it reached a screen once as "signal is aborted without reason".
            return e && e.message === 'old_backend' ? t('connErrOld', lang) : t('connErr', lang);
        }
    };
}
