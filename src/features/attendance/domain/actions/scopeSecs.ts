import { FSec } from '../attendance';
import type { SrvUser } from '../../../staff/domain/permissions';

/** Handler "scopeSecs". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeScopeSecsDeps {
    clsList: { id: string; color: string; name: { ar: string; en: string; }; stage: string; year: number; sex: string; }[];
    myScope: { me: SrvUser | undefined; isAdmin: boolean; isLeader: boolean; isTeacher: boolean; myFams: string[]; myStage: string; mySex: string; };
}

export function makeScopeSecs(s: makeScopeSecsDeps) {
    const { clsList, myScope } = s;
    return (secs: FSec[], keys: string[]): FSec[] => {
        if (myScope.isAdmin) return secs;
        const out: FSec[] = [];
        secs.forEach((sec, i) => {
            const k = keys[i];
            if (myScope.isTeacher) {
                if (k === 'fam') out.push({ ...sec, locked: true, allOn: false, sel: myScope.myFams, onAll: () => { }, onToggle: () => { }, opts: sec.opts.filter(o => myScope.myFams.includes(o.id)) });
                return;
            }
            if (k === 'type' || k === 'role') return;
            if (k === 'stage') out.push({ ...sec, locked: true, allOn: !myScope.myStage, sel: myScope.myStage ? [myScope.myStage] : [], onAll: () => { }, onToggle: () => { }, opts: myScope.myStage ? [{ id: myScope.myStage, label: myScope.myStage }] : sec.opts });
            else if (k === 'fam') out.push({ ...sec, opts: sec.opts.filter(o => !myScope.myStage || String(((clsList as any[]).find((c: any) => c.id === o.id) || {}).stage || '') === myScope.myStage) });
            else out.push(sec);
        });
        return out;
    };
}
