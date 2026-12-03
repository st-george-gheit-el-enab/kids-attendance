import { Perms } from '../permissions';
import type { Session } from '../../../auth/domain/session';

/** Handler "effCan". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeEffCanDeps {
    famTeachers: { cls: string; kind: string; teacher: string; perms?: string; }[];
    myUsername: string;
    session: Session | null;
}

export function makeEffCan(s: makeEffCanDeps) {
    const { famTeachers, myUsername, session } = s;
    return (cls: string, kind: 'school' | 'hymn' | null, perm: keyof Perms): boolean => {
        if (!session || session.role === 'admin') return true;
        if (session.leader) return true; // أمين خدمة: authority over every family
        const rows = famTeachers.filter(x => x.cls === cls && x.teacher === myUsername);
        // Strict exclusivity: only his own assignment rows decide — global
        // perms and class binding grant an ordinary ostaz nothing.
        if (!rows.length) return false;
        const has = (r: { perms?: string }) => !r.perms || r.perms === 'all' || r.perms.split(',').map(s => s.trim()).indexOf(perm) !== -1;
        if (kind) { const r = rows.find(x => x.kind === kind); if (r) return has(r); return false; }
        return rows.some(has);
    };
}
