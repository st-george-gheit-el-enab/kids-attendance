

/** Handler "nmDraft". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeNmDraftDeps {
    nmDrafts: React.RefObject<Record<string, { kind: string; key: string; en: string; old: string; }>>;
    setNmTick: (value: React.SetStateAction<number>) => void;
}

export function makeNmDraft(s: makeNmDraftDeps) {
    const { nmDrafts, setNmTick } = s;
    return (kind: string, key: string, en: string, old: string) => { const d = nmDrafts.current; if (en.trim() === old.trim()) delete d[kind + ':' + key]; else d[kind + ':' + key] = { kind, key, en: en.trim(), old }; setNmTick(x => x + 1); };
}
