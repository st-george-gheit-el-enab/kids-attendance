

/** Handler "kindOfRow". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeKindOfRowDeps {

}

export function makeKindOfRow(s: makeKindOfRowDeps) {
    return (r: [string, string, string, string?]) => r[3] || 'school';
}
