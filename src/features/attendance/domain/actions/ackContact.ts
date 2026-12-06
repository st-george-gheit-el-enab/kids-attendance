import { newMsgToken, msgStillCurrent } from '../../../../core/ui/actions/msgSeq';
import { Kid } from '../../../kids/domain/kid';
import { attendanceData } from '../../data/attendanceData';
import { t } from '../../../../core/i18n/strings';
import { enqueue } from '../../../../core/offline/offline';
import type { Session } from '../../../auth/domain/session';

/** Handler "ackContact". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeAckContactDeps {
    ackBusy: boolean;
    flashNote: (key: string) => void;
    flashErr: (key: string) => void;
    lang: "ar" | "en";
    runStartOf: (k: Kid) => string;
    session: Session | null;
    setAbsenceAcks: (value: React.SetStateAction<Record<string, { runStart: string; by: string; at: string; }>>) => void;
    setAckBusy: (value: React.SetStateAction<boolean>) => void;
    setAckConfirmId: (value: React.SetStateAction<string | null>) => void;
    setLsQueue: (value: React.SetStateAction<any[]>) => void;
    setOffline: (value: React.SetStateAction<boolean>) => void;
    setSyncMsg: (value: React.SetStateAction<string | null>) => void;
    refresh: (bg?: boolean) => void;
}

export function makeAckContact(s: makeAckContactDeps) {
    const { ackBusy, flashNote, lang, runStartOf, session, setAbsenceAcks, setAckBusy, setAckConfirmId, setLsQueue, setOffline, setSyncMsg } = s;
    return async (k: Kid) => {
        const rs = runStartOf(k);
        if (!rs || ackBusy) return;
        setAckBusy(true);
        if (session) {
            try {
                const r = await attendanceData.ackAbsence({ token: session.token, code: k.id, runStart: rs });
                if (!r.ok) {
                    if (r.error === 'stale_run') { flashNote('ackStale'); s.refresh(true); } else s.flashErr('noPermGen');
                    setAckBusy(false); return;
                }
            } catch { setLsQueue(enqueue({ type: 'mut', action: 'ackAbsence', payload: { code: k.id, runStart: rs }, user: session.username })); setOffline(true); const tok = newMsgToken(); setSyncMsg(t('queuedMsg', lang)); setTimeout(() => { if (msgStillCurrent(tok)) setSyncMsg(null); }, 4000); }
        }
        setAckBusy(false);
        setAbsenceAcks(prev => ({ ...prev, [k.id]: { runStart: rs, by: session?.username || 'demo', at: new Date().toISOString().slice(0, 16).replace('T', ' ') } }));
        setAckConfirmId(null);
    };
}
