import { competitionsData } from '../../data/competitionsData';
import type { Session } from '../../../auth/domain/session';

/** Handler "qcatRename". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeQcatRenameDeps {
    flashErr: (key: string) => void;
    qcatApplyRename: (oldN: string, name: string) => void;
    qcatDraft: string;
    qcats: string[];
    session: Session | null;
    setQcatBusy: (value: React.SetStateAction<boolean>) => void;
    setQcatEditName: (value: React.SetStateAction<string | null>) => void;
}

export function makeQcatRename(s: makeQcatRenameDeps) {
    const { flashErr, qcatApplyRename, qcatDraft, qcats, session, setQcatBusy, setQcatEditName } = s;
    return async (oldN: string) => {
        const name = qcatDraft.trim();
        if (!name || name === oldN) { setQcatEditName(null); return; }
        if (qcats.includes(name)) { flashErr('qCatDup'); return; }
        if (!session) { qcatApplyRename(oldN, name); return; }
        setQcatBusy(true);
        try {
            const r = await competitionsData.qcatEdit({ token: session.token, old: oldN, name });
            if (r && r.ok) qcatApplyRename(oldN, name);
            else flashErr(r && r.error === 'dup_cat' ? 'qCatDup' : (r && String(r.error || '').indexOf('no_perm') === 0) ? 'noPermGen' : 'connErr');
        } catch { flashErr('connErr'); }
        setQcatBusy(false);
    };
}
