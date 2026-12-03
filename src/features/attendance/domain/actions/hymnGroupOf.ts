

/** Handler "hymnGroupOf". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeHymnGroupOfDeps {
    hymnGroups: { [x: string]: { teacher: string; teacherName: string; kids: string[]; }; };
}

export function makeHymnGroupOf(s: makeHymnGroupOfDeps) {
    const { hymnGroups } = s;
    return (clsId: string) => hymnGroups[clsId] || null;
}
