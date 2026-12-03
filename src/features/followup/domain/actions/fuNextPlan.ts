import { todayLocalIso } from '../../../../core/format/dates';
import type { FuRow } from '../followup';

/** Handler "fuNextPlan". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeFuNextPlanDeps {
    fuRows: FuRow[];
}

export function makeFuNextPlan(s: makeFuNextPlanDeps) {
    const { fuRows } = s;
    return (kid: string) => fuRows.filter(r => r.kid === kid && r.status === 'planned' && r.date >= todayLocalIso()).sort((x, y) => x.date.localeCompare(y.date))[0];
}
