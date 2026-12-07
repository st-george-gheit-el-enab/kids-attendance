
import { msgStillCurrent, newMsgToken } from './msgSeq';

/** Handler "flashMsg". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export type MsgKind = 'ok' | 'err';

export interface makeFlashMsgDeps {
    setSyncMsg: (value: React.SetStateAction<string | null>) => void;
    setSyncKind?: (value: React.SetStateAction<MsgKind>) => void;
    setSyncRetry?: (value: React.SetStateAction<(() => void) | null>) => void;
}

export function makeFlashMsg(s: makeFlashMsgDeps) {
    const { setSyncMsg, setSyncKind, setSyncRetry } = s;
    // The colour follows the real result, never the wording: a caller that knows it failed passes 'err'.
    // Green confirms a server answer and fades on its own; red stays until he retries or cancels.
    return (m: string, kind: MsgKind = 'ok', retry?: () => void) => {
        const tok = newMsgToken();
        if (setSyncRetry) setSyncRetry(kind === 'err' && retry ? () => retry : null);
        setSyncMsg(m);
        if (setSyncKind) setSyncKind(kind);
        // Only this exact message may clear itself: a later message keeps its own lifetime.
        if (kind === 'ok') setTimeout(() => { if (msgStillCurrent(tok)) setSyncMsg(null); }, 2600);
    };
}
