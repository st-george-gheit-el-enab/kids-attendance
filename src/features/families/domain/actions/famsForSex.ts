import { genderKey } from '../../../kids/domain/people';

/** Handler "famsForSex". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeFamsForSexDeps {

}

export function makeFamsForSex(s: makeFamsForSexDeps) {
    return (list: any[], sex: string | undefined, youthLeader: boolean, keepId?: string | null) => list.filter((c: any) => youthLeader || !genderKey(sex) || !genderKey(c.sex) || genderKey(c.sex) === genderKey(sex) || c.id === keepId);
}
