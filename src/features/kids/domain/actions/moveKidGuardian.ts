import { Kid } from '../kid';
import { API_URL } from '../../../../core/api/client';
import { askConfirm } from '../../../../core/ui/ConfirmHost';
import { t } from '../../../../core/i18n/strings';
import { kidsData } from '../../data/kidsData';
import type { GuardAcct } from '../kid';
import type { Session } from '../../../auth/domain/session';

/** Handler "moveKidGuardian". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeMoveKidGuardianDeps {
    flashErr: (key: string) => void;
    flashMsg: (m: string, kind?: 'ok' | 'err') => void;
    greqSyncRef: React.RefObject<() => void>;
    guardianAccts: GuardAcct[];
    lang: "ar" | "en";
    moveBusy: boolean;
    session: Session | null;
    setKids: (value: React.SetStateAction<Kid[]>) => void;
    setMoveBusy: (value: React.SetStateAction<boolean>) => void;
    setSelectedKid: (value: React.SetStateAction<Kid | null>) => void;
    srvErrKey: (r: any) => string;
}

export function makeMoveKidGuardian(s: makeMoveKidGuardianDeps) {
    const { flashErr, flashMsg, greqSyncRef, guardianAccts, lang, moveBusy, session, setKids, setMoveBusy, setSelectedKid, srvErrKey } = s;
    return (kid: Kid, email: string, onDone?: () => void) => {
        if ((!session && API_URL) || moveBusy) return;
        askConfirm('save', async () => {
            setMoveBusy(true);
            if (!API_URL) {
                // Preview only: local move, no server.
                const g = guardianAccts.find(x => x.email === email);
                setKids(ks => ks.map(x => x.id === kid.id ? { ...x, guardianEmail: email, guardian: g ? { ar: g.nameAr, en: g.nameEn } : x.guardian, guardianNameEn: g ? g.nameEn : x.guardianNameEn, phone: g ? g.phone : x.phone, siblings: (g ? g.kids.filter(k2 => k2.id !== kid.id).map(k2 => ({ code: k2.id, name: k2.name })) : []) } : x).map(x => g && g.kids.some(k2 => k2.id === x.id) ? { ...x, siblings: [...(x.siblings || []).filter(s2 => s2.code !== kid.id), { code: kid.id, name: kid.name[lang] }] } : x));
                setMoveBusy(false);
                setSelectedKid(null);
                flashMsg(t('moveGuardianDone', lang));
                if (onDone) onDone();
                return;
            }
            // Cross-guardian move is a pending request now (his 2026-12-02 rule):
            // the guardian confirms it from his side before anything moves.
            const r = await kidsData.greqAdminAdd({ token: session!.token, kid: kid.id, parent: email }).catch(() => null);
            setMoveBusy(false);
            if (r && r.ok) { flashMsg(t('addOfferSent', lang)); greqSyncRef.current(); if (onDone) onDone(); }
            else flashErr(srvErrKey(r));
        }, t('moveGuardianAsk', lang));
    };
}
