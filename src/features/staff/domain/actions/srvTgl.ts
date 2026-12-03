

/** Handler "srvTgl". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeSrvTglDeps {
    setSrvSaved: (value: React.SetStateAction<boolean>) => void;
}

export function makeSrvTgl(s: makeSrvTglDeps) {
    const { setSrvSaved } = s;
    return (arr: string[], set: (v: string[]) => void, v: string) => () => { set(arr.includes(v) ? arr.filter(x => x !== v) : [...arr, v]); setSrvSaved(false); };
}
