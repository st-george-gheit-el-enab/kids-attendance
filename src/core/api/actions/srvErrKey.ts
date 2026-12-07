
import { errKeyOf } from '../../i18n/errKey';

/** Handler "srvErrKey". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeSrvErrKeyDeps {

}

export function makeSrvErrKey(s: makeSrvErrKeyDeps) {
    // The code -> i18n key table lives in core/i18n/errKey (one place, his 7 Dec rule).
    return (r: any): string => errKeyOf(r);
}
