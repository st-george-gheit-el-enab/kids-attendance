

/** Handler "normDigits". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeNormDigitsDeps {

}

export function makeNormDigits(s: makeNormDigitsDeps) {
    return (x: string) => x.replace(/[\u0660-\u0669]/g, d => String(d.charCodeAt(0) - 0x0660)).replace(/\s/g, '');
}
