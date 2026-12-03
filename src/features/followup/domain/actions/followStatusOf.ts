import { Kid } from '../../../kids/domain/kid';
import { FOLLOW_STATUS, FollowStatus } from '../followup';

/** Handler "followStatusOf". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeFollowStatusOfDeps {
    followSt: { [x: string]: { runStart: string; status: string; }; };
    runStartOf: (k: Kid) => any;
}

export function makeFollowStatusOf(s: makeFollowStatusOfDeps) {
    const { followSt, runStartOf } = s;
    return (k: Kid): FollowStatus => { const f = followSt[k.id]; const rs = runStartOf(k); return f && rs !== '' && f.runStart === rs && (FOLLOW_STATUS as readonly string[]).indexOf(f.status) !== -1 ? f.status as FollowStatus : 'pending'; };
}
