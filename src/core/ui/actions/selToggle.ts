

/** Handler "selToggle". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeSelToggleDeps {
    setSelIds: (value: React.SetStateAction<string[]>) => void;
}

export function makeSelToggle(s: makeSelToggleDeps) {
    const { setSelIds } = s;
    return (id: string) => setSelIds(a => a.includes(id) ? a.filter(x => x !== id) : [...a, id]);
}
