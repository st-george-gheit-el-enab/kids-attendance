

/** Handler "famPlace". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeFamPlaceDeps {
    sexLbl: (sx: string) => string;
    stageLbl: (s: string) => any;
    yearLbl: (y: any, st?: string) => string;
}

export function makeFamPlace(s: makeFamPlaceDeps) {
    const { sexLbl, stageLbl, yearLbl } = s;
    return (c: any) => c && c.stage ? [yearLbl(c.year, c.stage) || stageLbl(c.stage), sexLbl(c.sex)].filter(Boolean).join(' ') : '';
}
