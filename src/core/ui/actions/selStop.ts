

/** Handler "selStop". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeSelStopDeps {
    setSelIds: (value: React.SetStateAction<string[]>) => void;
    setSelKind: (value: React.SetStateAction<"cls" | "user" | "kid" | null>) => void;
}

export function makeSelStop(s: makeSelStopDeps) {
    const { setSelIds, setSelKind } = s;
    return () => { setSelKind(null); setSelIds([]); };
}
