import { API_URL } from '../../../../core/api/client';
import { adminData } from '../../data/adminData';
import { t } from '../../../../core/i18n/strings';
import type { Session } from '../../../auth/domain/session';

/** Handler "archLoad". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeArchLoadDeps {
    flashMsg: (m: string, kind?: 'ok' | 'err') => void;
    lang: "ar" | "en";
    session: Session | null;
    setArch: (value: React.SetStateAction<{ items: { group: string; time: string; type: string; count: number; name: string; detail: string; }[]; counts: Record<string, number>; forType?: string; }>) => void;
    setArchBusy: (value: React.SetStateAction<boolean>) => void;
}

export function makeArchLoad(s: makeArchLoadDeps) {
    const { flashMsg, lang, session, setArch, setArchBusy } = s;
    return async (tp: string) => {
        if (!API_URL || !session) return;
        setArchBusy(true);
        const r = await adminData.archList({ token: session.token, type: tp }).catch(() => null);
        if (r && r.ok) setArch({ items: r.items || [], counts: r.counts || {}, forType: tp });
        else flashMsg(t('connErr', lang), 'err');
        setArchBusy(false);
    };
}
