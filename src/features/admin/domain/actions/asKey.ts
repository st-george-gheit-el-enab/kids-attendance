

/** Handler "asKey". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeAsKeyDeps {

}

export function makeAsKey(s: makeAsKeyDeps) {
    return (c: string, k: string, tc: string) => c + '\u0001' + k + '\u0001' + tc;
}
