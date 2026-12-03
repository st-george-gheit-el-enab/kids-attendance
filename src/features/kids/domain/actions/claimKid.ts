import { API_URL } from '../../../../core/api/client';
import { askConfirm } from '../../../../core/ui/ConfirmHost';
import { kidsData } from '../../data/kidsData';
import { t } from '../../../../core/i18n/strings';
import type { Session } from '../../../auth/domain/session';

/** Handler "claimKid". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeClaimKidDeps {
    flashErr: (key: string) => void;
    flashMsg: (m: string) => void;
    lang: "ar" | "en";
    refresh: (bg?: boolean) => void;
    session: Session | null;
    setClaimRes: (value: React.SetStateAction<{ kid: string; mask: string; age: string; clsName: string; }[]>) => void;
    srvErrKey: (r: any) => string;
}

export function makeClaimKid(s: makeClaimKidDeps) {
    const { flashErr, flashMsg, lang, refresh, session, setClaimRes, srvErrKey } = s;
    return (code: string) => {
        if (!API_URL || !session) return;
        askConfirm('save', async () => {
            const r = await kidsData.guardianClaimKid({ token: session.token, kid: code }).catch(() => null);
            if (r && r.ok) { setClaimRes(rs2 => rs2.filter(x => x.kid !== code)); flashMsg(t('claimDone', lang)); refresh(true); }
            else flashErr(srvErrKey(r));
        }, t('claimAsk', lang));
    };
}
