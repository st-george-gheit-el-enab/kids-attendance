import { askConfirm } from '../../../../core/ui/ConfirmHost';
import { API_URL } from '../../../../core/api/client';
import { t } from '../../../../core/i18n/strings';
import type { Session } from '../../../auth/domain/session';

/** Handler "flagNotMine". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeFlagNotMineDeps {
    flashMsg: (m: string) => void;
    greqCall: (action: string, p: Record<string, unknown>) => Promise<any>;
    lang: "ar" | "en";
    session: Session | null;
    setGuardReqs: (value: React.SetStateAction<{ id: string; kind: "notmine" | "missing" | "addoffer" | "claim" | "delreq"; parent: string; kidCode?: string; kidName: string; kidAge?: string; famName?: string; done: boolean; status?: "waiting" | "accepted" | "declined"; propKid?: string; prop?: any; parentName?: string; kidsCount?: number; created?: string; }[]>) => void;
    setHiddenKids: (value: React.SetStateAction<string[]>) => void;
}

export function makeFlagNotMine(s: makeFlagNotMineDeps) {
    const { flashMsg, greqCall, lang, session, setGuardReqs, setHiddenKids } = s;
    return (code: string, nm: string) => {
        if (!session) return;
        askConfirm('save', () => {
            setHiddenKids(hs => hs.indexOf(code) === -1 ? [...hs, code] : hs);
            setGuardReqs(rs => [...rs, { id: 'r' + Date.now(), kind: 'notmine', parent: (session && ((session as any).guardianEmail || session.username)) || '', kidCode: code, kidName: nm, done: false }]);
            if (API_URL) greqCall('greqCreate', { kind: 'notmine', kidCode: code });
            flashMsg(t('notMyKidDone', lang));
        }, t('notMyKidAsk', lang));
    };
}
