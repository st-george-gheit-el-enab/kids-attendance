

/** Handler "flashMsg". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeFlashMsgDeps {
    setSyncMsg: (value: React.SetStateAction<string | null>) => void;
}

export function makeFlashMsg(s: makeFlashMsgDeps) {
    const { setSyncMsg } = s;
    return (m: string) => { setSyncMsg(m); setTimeout(() => setSyncMsg(null), 4000); };
}
