import { matchQ } from '../../../families/domain/families';

/** Handler "aqm". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeAqmDeps {
    aq: string;
}

export function makeAqm(s: makeAqmDeps) {
    const { aq } = s;
    return (...parts: string[]) => matchQ(parts[0] || '', parts.slice(1).join(' '), aq);
}
