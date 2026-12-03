

/** Handler "famIncomplete". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeFamIncompleteDeps {

}

export function makeFamIncomplete(s: makeFamIncompleteDeps) {
    return (f: any) => !f || !f.stage || !f.sex || (f.stage !== 'شباب' && !Number(f.year));
}
