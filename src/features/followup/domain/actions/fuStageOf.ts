

/** Handler "fuStageOf". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeFuStageOfDeps {
    clsList: { id: string; color: string; name: { ar: string; en: string; }; stage: string; year: number; sex: string; }[];
}

export function makeFuStageOf(s: makeFuStageOfDeps) {
    const { clsList } = s;
    return (cid?: string | null) => { const c = (clsList as any[]).find(x => x.id === cid); return (c && c.stage) || ''; };
}
