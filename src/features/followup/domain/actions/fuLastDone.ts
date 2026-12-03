
import type { FuRow } from '../followup';

/** Handler "fuLastDone". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeFuLastDoneDeps {
    fuRows: FuRow[];
}

export function makeFuLastDone(s: makeFuLastDoneDeps) {
    const { fuRows } = s;
    return (kid: string) => fuRows.filter(r => r.kid === kid && r.status === 'done').sort((x, y) => (y.date + y.time).localeCompare(x.date + x.time))[0];
}
