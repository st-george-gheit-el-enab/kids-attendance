import { SrvUser } from '../permissions';

/** Handler "srvStageOf". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeSrvStageOfDeps {
    clsList: { id: string; color: string; name: { ar: string; en: string; }; stage: string; year: number; sex: string; }[];
}

export function makeSrvStageOf(s: makeSrvStageOfDeps) {
    const { clsList } = s;
    return (u: SrvUser) => (u.leader ? (u.leaderStage || '') : (() => { const c = (clsList as any[]).find(x => x.id === u.cls); return (c && c.stage) || ''; })());
}
