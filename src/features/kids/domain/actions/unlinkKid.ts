import { Kid } from '../kid';
import { API_URL } from '../../../../core/api/client';
import { askConfirm } from '../../../../core/ui/ConfirmHost';
import { kidsData } from '../../data/kidsData';
import { t } from '../../../../core/i18n/strings';
import type { Session } from '../../../auth/domain/session';

/** Handler "unlinkKid". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeUnlinkKidDeps {
    flashErr: (key: string) => void;
    flashMsg: (m: string, kind?: 'ok' | 'err') => void;
    lang: "ar" | "en";
    moveBusy: boolean;
    refresh: (bg?: boolean) => void;
    session: Session | null;
    setMoveBusy: (value: React.SetStateAction<boolean>) => void;
    srvErrKey: (r: any) => string;
}

export function makeUnlinkKid(s: makeUnlinkKidDeps) {
    const { flashErr, flashMsg, lang, moveBusy, refresh, session, setMoveBusy, srvErrKey } = s;
    return (kid: Kid, sibCode: string) => {
        if ((!session && API_URL) || moveBusy) return;
        askConfirm('save', async () => {
            setMoveBusy(true);
            if (!API_URL) { setMoveBusy(false); return; }
            const r = await kidsData.unlinkSibling({ token: session!.token, code: sibCode }).catch(() => null);
            setMoveBusy(false);
            if (r && r.ok) { flashMsg(t('sibUnlinkDone', lang)); refresh(true); }
            else flashErr(srvErrKey(r));
        }, t('sibUnlinkAsk', lang));
    };
}
