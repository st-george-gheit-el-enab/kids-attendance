
import type { Session } from '../../features/auth/domain/session';

/** Handler "refresh". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeRefreshDeps {
    bootstrap: (sess: Session, bg?: boolean, kid?: string) => Promise<void>;
    session: Session | null;
}

export function makeRefresh(s: makeRefreshDeps) {
    const { bootstrap, session } = s;
    return (bg: boolean = false) => { if (session) bootstrap(session, bg); };
}
