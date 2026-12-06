import { API_URL } from '../../../../core/api/client';
import { kidsData } from '../../data/kidsData';
import { t } from '../../../../core/i18n/strings';
import type { GuardAcct, Kid } from '../kid';
import type { Session } from '../../../auth/domain/session';

/** Handler "answerProposal". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeAnswerProposalDeps {
    flashErr: (key: string) => void;
    flashMsg: (m: string, kind?: 'ok' | 'err') => void;
    greqSyncRef: React.RefObject<() => void>;
    guardReqs: { id: string; kind: "notmine" | "missing" | "addoffer" | "claim" | "delreq"; parent: string; kidCode?: string; kidName: string; kidAge?: string; famName?: string; done: boolean; status?: "waiting" | "accepted" | "declined"; propKid?: string; prop?: any; parentName?: string; kidsCount?: number; created?: string; }[];
    guardianAccts: GuardAcct[];
    kids: Kid[];
    lang: "ar" | "en";
    refresh: (bg?: boolean) => void;
    session: Session | null;
    setGuardReqs: (value: React.SetStateAction<{ id: string; kind: "notmine" | "missing" | "addoffer" | "claim" | "delreq"; parent: string; kidCode?: string; kidName: string; kidAge?: string; famName?: string; done: boolean; status?: "waiting" | "accepted" | "declined"; propKid?: string; prop?: any; parentName?: string; kidsCount?: number; created?: string; }[]>) => void;
    setKids: (value: React.SetStateAction<Kid[]>) => void;
    srvErrKey: (r: any) => string;
}

export function makeAnswerProposal(s: makeAnswerProposalDeps) {
    const { flashErr, flashMsg, greqSyncRef, guardReqs, guardianAccts, kids, lang, refresh, session, setGuardReqs, setKids, srvErrKey } = s;
    return async (rid: string, yes: boolean) => {
        const r = guardReqs.find(y => y.id === rid); if (!r) return;
        if (API_URL && session) {
            const res = await kidsData.greqAnswer({ token: session.token, id: rid, yes }).catch(() => null);
            if (!(res && res.ok)) { flashErr(srvErrKey(res)); greqSyncRef.current(); return; }
            greqSyncRef.current(); if (yes) refresh(true); flashMsg(t(yes ? 'confYesDone' : 'confNoDone', lang)); return;
        }
        if (!yes) { setGuardReqs(rs => rs.map(y => y.id === rid ? { ...y, status: 'declined' } : y)); flashMsg(t('confNoDone', lang)); return; }
        const kid = kids.find(x => x.id === r.propKid); if (!kid) return;
        const email = String(r.parent || '').toLowerCase();
        const g = guardianAccts.find(x => x.email === email);
        setKids(ks => ks.map(x => x.id === kid.id ? { ...x, guardianEmail: email, guardian: g ? { ar: g.nameAr, en: g.nameEn } : x.guardian, guardianNameEn: g ? g.nameEn : x.guardianNameEn, phone: g ? g.phone : x.phone } : x));
        setGuardReqs(rs => rs.map(y => y.id === rid ? { ...y, status: 'accepted' } : y)); flashMsg(t('confYesDone', lang));
    };
}
