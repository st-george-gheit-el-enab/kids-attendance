import { askConfirm } from '../../../../core/ui/ConfirmHost';
import { Kid } from '../kid';
import { t } from '../../../../core/i18n/strings';
import { API_URL } from '../../../../core/api/client';
import type { Session } from '../../../auth/domain/session';

/** Handler "proposeKid". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeProposeKidDeps {
    flashErr: (key: string) => void;
    flashMsg: (m: string, kind?: 'ok' | 'err') => void;
    greqCall: (action: string, p: Record<string, unknown>) => Promise<any>;
    lang: "ar" | "en";
    session: Session | null;
    setGuardReqs: (value: React.SetStateAction<{ id: string; kind: "notmine" | "missing" | "addoffer" | "claim" | "delreq"; parent: string; kidCode?: string; kidName: string; kidAge?: string; famName?: string; done: boolean; status?: "waiting" | "accepted" | "declined"; propKid?: string; prop?: any; parentName?: string; kidsCount?: number; created?: string; }[]>) => void;
    srvErrKey: (r: any) => string;
}

export function makeProposeKid(s: makeProposeKidDeps) {
    const { flashErr, flashMsg, greqCall, lang, session, setGuardReqs, srvErrKey } = s;
    return (rid: string, kid: Kid, hasGuardian?: boolean) => {
        askConfirm('save', async () => { setGuardReqs(rs => rs.map(y => y.id === rid ? { ...y, status: 'waiting', propKid: kid.id } : y)); if (API_URL && session) { const res = await greqCall('greqPropose', { id: rid, kid: kid.id, ...(hasGuardian ? { confirmGuardian: true } : {}) }); if (res && res.ok) flashMsg(t('reqWaitingFlash', lang)); else flashErr(srvErrKey(res)); } else flashMsg(t('reqWaitingFlash', lang)); }, hasGuardian ? t('reqProposeGuardianAsk', lang) : t('reqProposeAsk', lang));
    };
}
