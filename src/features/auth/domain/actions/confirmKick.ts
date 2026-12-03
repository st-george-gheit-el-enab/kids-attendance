import { authData } from '../../data/authData';

/** Handler "confirmKick". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeConfirmKickDeps {

}

export function makeConfirmKick(s: makeConfirmKickDeps) {
    return async (tok: string): Promise<boolean> => {
        await new Promise(r => setTimeout(r, 3500));
        try { const r2 = await authData.session({ token: tok, _bg: true }); return !!(r2 && r2.error === 'not_logged_in'); } catch { return false; }
    };
}
