import { Kid } from '../../../kids/domain/kid';
import type { Session } from '../../../auth/domain/session';
import type { Perms } from '../../../staff/domain/permissions';

/** Handler "canManageCoins". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeCanManageCoinsDeps {
    session: Session | null;
    effCan: (cls: string, kind: "school" | "hymn" | null, perm: keyof Perms) => boolean;
}

export function makeCanManageCoins(s: makeCanManageCoinsDeps) {
    const { session } = s;
    return (kid: Kid) => !session || s.effCan(kid.cls, null, 'coins');
}
