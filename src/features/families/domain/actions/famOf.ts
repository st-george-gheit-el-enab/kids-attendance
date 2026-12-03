

/** Handler "famOf". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeFamOfDeps {
    clsList: { id: string; color: string; name: { ar: string; en: string; }; stage: string; year: number; sex: string; }[];
}

export function makeFamOf(s: makeFamOfDeps) {
    return (id: string | null | undefined) => s.clsList.find((c: any) => c.id === id) as any;
}
