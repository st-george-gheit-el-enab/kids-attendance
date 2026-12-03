
import type { Kid } from '../../../kids/domain/kid';

/** Handler "ptsOf". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makePtsOfDeps {
    compPts: { [x: string]: Record<string, number>; };
    kidPts: (kidId: string) => any;
    kids: Kid[];
    mainIsFam: boolean;
}

export function makePtsOf(s: makePtsOfDeps) {
    const { compPts, kidPts, kids, mainIsFam } = s;
    return (cid: string, kidId: string): number => cid === 'main' ? (mainIsFam ? kids.filter(k => k.cls === kidId).reduce((a, k) => a + kidPts(k.id), 0) : kidPts(kidId)) : ((compPts[cid] || {})[kidId] || 0);
}
