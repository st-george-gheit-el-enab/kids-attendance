import { DAlert } from '../../../followup/domain/followup';
import { kidsData } from '../../data/kidsData';
import { t } from '../../../../core/i18n/strings';
import { followupData } from '../../../followup/data/followupData';
import type { Session } from '../../../auth/domain/session';

/** Handler "decideAlert". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeDecideAlertDeps {
    alertBusy: string;
    alertFromBell: boolean;
    flashErr: (key: string) => void;
    lang: "ar" | "en";
    refresh: (bg?: boolean) => void;
    session: Session | null;
    setAlertBusy: (value: React.SetStateAction<string>) => void;
    setAlertDec: (value: React.SetStateAction<Record<string, string>>) => void;
    setAlertFromBell: (value: React.SetStateAction<boolean>) => void;
    setAlertOpenKey: (value: React.SetStateAction<string>) => void;
    setNotifOpen: (value: React.SetStateAction<boolean>) => void;
}

export function makeDecideAlert(s: makeDecideAlertDeps) {
    const { alertBusy, alertFromBell, flashErr, lang, refresh, session, setAlertBusy, setAlertDec, setAlertFromBell, setAlertOpenKey, setNotifOpen } = s;
    return async (a: DAlert, dec: 'keep' | 'remove' | 'report', delCode?: string) => {
        if (!session || alertBusy) return;
        const tag = a.key + ':' + dec + ':' + (delCode || '');
        setAlertBusy(tag);
        try {
            const del = dec === 'remove' ? (delCode || a.code) : '';
            if (del) {
                const d = await kidsData.deleteKid({ token: session.token, code: del }).catch(() => null);
                if (!d || !d.ok) { flashErr(t('noPerms', lang)); return; }
            }
            const r = await followupData.alertDecide({ token: session.token, key: a.key, kind: a.kind, decision: dec, code: del || a.code || '', note: a.title }).catch(() => null);
            if (!r || !r.ok) { flashErr(t('connErr', lang)); return; }
            setAlertDec(m => ({ ...m, [a.key]: dec }));
            setAlertOpenKey('');
            if (alertFromBell) { setAlertFromBell(false); setNotifOpen(true); }
            if (dec === 'remove') refresh(true);
        } finally { setAlertBusy(''); }
    };
}
