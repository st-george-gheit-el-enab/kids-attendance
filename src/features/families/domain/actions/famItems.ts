import { ReqItem } from '../../../../core/form/requirements';

/** Handler "famItems". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeFamItemsDeps {

}

export function makeFamItems(s: makeFamItemsDeps) {
    return (f: any, pre: string): ReqItem[] => [[pre + '.name', 'اسم الأسرة', 'Family name', !!String(f && f.name || '').trim()], [pre + '.stage', 'المرحلة', 'Stage', !!(f && f.stage)], ...(f && f.stage && f.stage !== 'شباب' ? [[pre + '.year', 'السنة', 'Year', !!Number(f.year)] as ReqItem] : []), [pre + '.sex', 'ولاد أو بنات', 'Boys or girls', !!(f && f.sex)]];
}
