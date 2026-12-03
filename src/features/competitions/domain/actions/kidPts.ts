

/** Handler "kidPts". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeKidPtsDeps {
    mainRoundPts: { [x: string]: number; };
    points: { [x: string]: number; };
}

export function makeKidPts(s: makeKidPtsDeps) {
    const { mainRoundPts, points } = s;
    return (kidId: string) => mainRoundPts[kidId] !== undefined ? mainRoundPts[kidId] : (points[kidId] || 0);
}
