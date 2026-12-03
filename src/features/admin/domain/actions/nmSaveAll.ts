

/** Handler "nmSaveAll". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeNmSaveAllDeps {
    nmDrafts: React.RefObject<Record<string, { kind: string; key: string; en: string; old: string; }>>;
    saveNameEn: (kind: string, key: string, en: string) => Promise<boolean>;
    setNmBusy: (value: React.SetStateAction<boolean>) => void;
    setNmTick: (value: React.SetStateAction<number>) => void;
}

export function makeNmSaveAll(s: makeNmSaveAllDeps) {
    const { nmDrafts, saveNameEn, setNmBusy, setNmTick } = s;
    return async () => { setNmBusy(true); for (const d of (Object.values(nmDrafts.current) as { kind: string; key: string; en: string; old: string }[])) { if (await saveNameEn(d.kind, d.key, d.en)) delete nmDrafts.current[d.kind + ':' + d.key]; } setNmBusy(false); setNmTick(x => x + 1); };
}
