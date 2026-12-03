

/** Handler "probKey". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeProbKeyDeps {

}

export function makeProbKey(s: makeProbKeyDeps) {
    return (pr: string) => pr === 'class_incomplete' ? 'errClassIncomplete' : pr === 'gender_mismatch' ? 'errMismatch' : '';
}
