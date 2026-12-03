

/** Handler "asServer". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeAsServerDeps {
    famTeachers: { cls: string; kind: string; teacher: string; perms?: string; }[];
}

export function makeAsServer(s: makeAsServerDeps) {
    const { famTeachers } = s;
    return (c: string, k: string, tc: string) => famTeachers.find(x => x.cls === c && x.kind === k && x.teacher === tc);
}
