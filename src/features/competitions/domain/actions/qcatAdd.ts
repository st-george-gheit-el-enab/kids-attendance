import { competitionsData } from '../../data/competitionsData';
import type { Session } from '../../../auth/domain/session';

/** Handler "qcatAdd". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeQcatAddDeps {
    flashErr: (key: string) => void;
    qcatBusy: boolean;
    qcatNew: string;
    qcats: string[];
    session: Session | null;
    setQcatBusy: (value: React.SetStateAction<boolean>) => void;
    setQcatNew: (value: React.SetStateAction<string>) => void;
    setQcats: (value: React.SetStateAction<string[]>) => void;
}

export function makeQcatAdd(s: makeQcatAddDeps) {
    const { flashErr, qcatBusy, qcatNew, qcats, session, setQcatBusy, setQcatNew, setQcats } = s;
    return async () => {
        const name = qcatNew.trim(); if (!name || qcatBusy) return;
        if (qcats.includes(name)) { flashErr('qCatDup'); return; }
        if (!session) { setQcats(cs => [...cs, name]); setQcatNew(''); return; }
        setQcatBusy(true);
        try {
            const r = await competitionsData.qcatAdd({ token: session.token, name });
            if (r && r.ok) { setQcats(cs => [...cs, name]); setQcatNew(''); }
            else flashErr(r && r.error === 'dup_cat' ? 'qCatDup' : (r && String(r.error || '').indexOf('no_perm') === 0) ? 'noPermGen' : 'connErr');
        } catch { flashErr('connErr'); }
        setQcatBusy(false);
    };
}
