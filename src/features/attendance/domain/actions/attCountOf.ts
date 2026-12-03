import { Kid } from '../../../kids/domain/kid';

/** Handler "attCountOf". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeAttCountOfDeps {
    attRows: [string, string, string, (string | undefined)?][];
    kindOfRow: (r: [string, string, string, string?]) => string;
    periodCut: string;
    periodEnd: string;
}

export function makeAttCountOf(s: makeAttCountOfDeps) {
    const { attRows, kindOfRow, periodCut, periodEnd } = s;
    return (k: Kid): number => attRows.length
        ? attRows.filter(r => r[1] === k.id && r[2] === 'p' && kindOfRow(r) === 'school' && (!periodCut || String(r[0]) >= periodCut) && (!periodEnd || String(r[0]) <= periodEnd)).length
        : k.hist.filter(h => h === 'p').length;
}
