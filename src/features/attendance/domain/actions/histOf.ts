import { Kid } from '../../../kids/domain/kid';
import { Mark } from '../attendance';

/** Handler "histOf". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeHistOfDeps {
    attRows: [string, string, string, (string | undefined)?][];
    curAttKind: string;
    effKind: string;
    hymnAtt: { [x: string]: { d: string; lesson: string; status: string; g?: string; }[]; };
    kindOfRow: (r: [string, string, string, string?]) => string;
}

export function makeHistOf(s: makeHistOfDeps) {
    const { attRows, curAttKind, effKind, hymnAtt, kindOfRow } = s;
    return (k: Kid): Mark[] => effKind === 'hymn'
        ? (hymnAtt[k.id] || []).slice().sort((a, b) => (a.d < b.d ? -1 : 1)).map(x => (x.status === 'غائب' ? 'a' : 'p') as Mark)
        : (attRows.length ? attRows.filter(r => r[1] === k.id && kindOfRow(r) === curAttKind).sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(r => r[2] as Mark) : k.hist);
}
