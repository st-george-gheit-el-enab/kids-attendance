

/** Handler "srvChip". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeSrvChipDeps {

}

export function makeSrvChip(s: makeSrvChipDeps) {
    return (on: boolean) => 'att-chip' + (on ? ' on' : '');
}
