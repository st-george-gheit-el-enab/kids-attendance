import { newMsgToken, msgStillCurrent } from '../../../../core/ui/actions/msgSeq';
import { Kid } from '../../../kids/domain/kid';
import { FollowStatus } from '../followup';
import { followupData } from '../../data/followupData';
import { T, t } from '../../../../core/i18n/strings';
import { enqueue } from '../../../../core/offline/offline';
import type { Session } from '../../../auth/domain/session';

/** Handler "setFollowStatus". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeSetFollowStatusDeps {
    flashNote: (key: string) => void;
    flashErr: (key: string) => void;
    followBusy: boolean;
    lang: "ar" | "en";
    nowLine: { ar: string; en: string; };
    refresh: (bg?: boolean) => void;
    runStartOf: (k: Kid) => string;
    session: Session | null;
    setAudit: (value: React.SetStateAction<{ ar: string; en: string; when: { ar: string; en: string; }; }[]>) => void;
    setFollowBusy: (value: React.SetStateAction<boolean>) => void;
    setFollowSt: (value: React.SetStateAction<Record<string, { runStart: string; status: string; }>>) => void;
    setLsQueue: (value: React.SetStateAction<any[]>) => void;
    setOffline: (value: React.SetStateAction<boolean>) => void;
    setSyncMsg: (value: React.SetStateAction<string | null>) => void;
}

export function makeSetFollowStatus(s: makeSetFollowStatusDeps) {
    const { flashErr, flashNote, followBusy, lang, nowLine, refresh, runStartOf, session, setAudit, setFollowBusy, setFollowSt, setLsQueue, setOffline, setSyncMsg } = s;
    return async (k: Kid, fs: FollowStatus) => {
        const rs = runStartOf(k);
        if (!rs || followBusy) return;
        setFollowBusy(true);
        if (session) {
            try {
                const r = await followupData.followSet({ token: session.token, code: k.id, runStart: rs, status: fs });
                if (!r.ok) {
                    if (r.error === 'stale_run') { flashNote('ackStale'); refresh(true); } else flashErr('noPermGen');
                    setFollowBusy(false); return;
                }
            } catch { setLsQueue(enqueue({ type: 'mut', action: 'followSet', payload: { code: k.id, runStart: rs, status: fs }, user: session.username })); setOffline(true); const tok = newMsgToken(); setSyncMsg(t('queuedMsg', lang)); setTimeout(() => { if (msgStillCurrent(tok)) setSyncMsg(null); }, 4000); }
        }
        setFollowBusy(false);
        setFollowSt(prev => ({ ...prev, [k.id]: { runStart: rs, status: fs } }));
        setAudit(a => [{ ar: `${k.name.ar}: حالة الافتقاد أصبحت "${(T as any)['st' + fs[0].toUpperCase() + fs.slice(1)].ar}"`, en: `${k.name.en}: follow-up set to ${fs}`, when: nowLine }, ...a]);
    };
}
