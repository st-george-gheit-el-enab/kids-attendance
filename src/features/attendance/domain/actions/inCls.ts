import { Kid } from '../../../kids/domain/kid';
import { YOUTH_MIXED } from '../../../families/domain/families';

/** Handler "inCls". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeInClsDeps {
    currentCls: string;
    youthRecFams: { id: string; color: string; name: { ar: string; en: string; }; stage: string; year: number; sex: string; }[];
}

export function makeInCls(s: makeInClsDeps) {
    const { currentCls, youthRecFams } = s;
    return (k: Kid) => currentCls === YOUTH_MIXED ? youthRecFams.some((c: any) => c.id === k.cls) : (currentCls === 'none' ? !k.cls : k.cls === currentCls);
}
