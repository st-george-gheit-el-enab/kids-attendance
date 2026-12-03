import { Kid } from '../../../kids/domain/kid';

/** Handler "runStartOf". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeRunStartOfDeps {
    schoolDates: string[];
}

export function makeRunStartOf(s: makeRunStartOfDeps) {
    const { schoolDates } = s;
    return (k: Kid) => (k.streak > 0 && schoolDates.length >= k.streak ? schoolDates[schoolDates.length - k.streak] : '');
}
