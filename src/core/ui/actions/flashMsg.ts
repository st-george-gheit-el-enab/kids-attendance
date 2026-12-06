

/** Handler "flashMsg". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export type MsgKind = 'ok' | 'err';

export interface makeFlashMsgDeps {
    setSyncMsg: (value: React.SetStateAction<string | null>) => void;
    setSyncKind?: (value: React.SetStateAction<MsgKind>) => void;
}

export function makeFlashMsg(s: makeFlashMsgDeps) {
    const { setSyncMsg, setSyncKind } = s;
    // The colour follows the real result, never the wording: a caller that knows it failed passes 'err'.
    return (m: string, kind: MsgKind = 'ok') => { setSyncMsg(m); if (setSyncKind) setSyncKind(kind); setTimeout(() => setSyncMsg(null), 4000); };
}
