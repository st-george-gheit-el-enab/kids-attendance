

/** Handler "caKey". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeCaKeyDeps {

}

export function makeCaKey(s: makeCaKeyDeps) {
    return (t: string, c: string) => t + '\u0001' + c;
}
