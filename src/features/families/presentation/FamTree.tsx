import React, { useEffect, useState } from 'react';
import type { Lang } from '../../auth/domain/session';
import { PICK_STAGES, UNASSIGNED, gradeText } from '../domain/families';
import type { TreeFam } from '../domain/families';
import { genderKey } from '../../kids/domain/people';
import { num } from '../../../core/ui/pager';
import { I } from '../../../core/i18n/icons';
import { TI } from '../../../core/i18n/icons';
import { Empty } from '../../../core/ui/Empty';

export function FamTree({ lang, value, onChange, fams, allLabel, countOf, scope, sex, noAll, noneCount, testid }: { lang: Lang; value: string; onChange: (v: string) => void; fams: TreeFam[]; allLabel: string; countOf?: (id: string) => number; scope?: boolean; sex?: string; noAll?: boolean; noneCount?: number; testid?: string }) {
    const ar = lang === 'ar';
    const list = fams.filter(c => !sex || !c.sex || genderKey(c.sex) === genderKey(sex));
    const fromVal = (): [string, number | null] => {
        if (value.startsWith('s:')) return [value.slice(2), null];
        if (value.startsWith('y:')) { const p = value.split(':'); return [p[1], Number(p[2])]; }
        const c = fams.find(x => x.id === value); return c ? [String(c.stage || '-'), c.stage === 'حضانة' ? null : (Number(c.year) || 0)] : ['', null];
    };
    const [stage, setStage] = useState<string>(() => fromVal()[0]);
    const [year, setYear] = useState<number | null>(() => fromVal()[1]);
    React.useEffect(() => { if (value !== 'all') { const [s, y] = fromVal(); setStage(s); setYear(y); } }, [value]);
    const cnt = (l: TreeFam[]) => countOf ? l.reduce((a, c) => a + countOf(c.id), 0) : undefined;
    const stNames = [...PICK_STAGES.map(x => x.ar), '-'].filter(s => list.some(c => String(c.stage || '-') === s));
    const stName = (s: string) => s === '-' ? (ar ? 'من غير مرحلة' : 'No stage') : ((PICK_STAGES.find(x => x.ar === s) as any)?.[lang] || s);
    const inStage = list.filter(c => String(c.stage || '-') === stage);
    const hasYears = stage !== '' && stage !== 'حضانة' && stage !== '-';
    const years = hasYears ? [...new Set(inStage.map(c => Number(c.year) || 0))].sort((a, b) => a - b) : [];
    const yLbl = (n: number) => stage === 'شباب' ? (n ? (ar ? `دفعة ${num(n, lang)}` : `Cohort ${n}`) : (ar ? 'عام' : 'General')) : (n ? gradeText(stage, n, lang) : (ar ? 'عام' : 'General'));
    const showFams = stage !== '' && (!hasYears || year !== null);
    const famList = inStage.filter(c => !hasYears || (Number(c.year) || 0) === year);
    const chip = (key: string, on: boolean, label: React.ReactNode, onClick: () => void, n?: number) => <button key={key} type="button" className={on ? 'att-chip on' : 'att-chip'} onClick={onClick}>{label}{n !== undefined && <span style={{ opacity: .7, marginInlineStart: 4 }}>{num(n, lang)}</span>}</button>;
    const lbl = (a: string, e: string) => <div className="att-sub" style={{ fontWeight: 700, margin: '0 0 3px' }}>{ar ? a : e}</div>;
    const pickStage = (s: string) => { setStage(s); setYear(null); onChange(scope ? 's:' + s : 'all'); };
    const pickYear = (n: number) => { setYear(n); onChange(scope ? 'y:' + stage + ':' + n : 'all'); };
    return <div className="att-fam att-tree" data-testid={testid || 'fam-tree'} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div>{lbl('المرحلة', 'Stage')}<div className="att-chips" style={{ flexWrap: 'wrap', overflowX: 'visible' }}>
            {!noAll && chip('all', value === 'all' && stage === '', allLabel, () => { setStage(''); setYear(null); onChange('all'); }, scope ? undefined : undefined)}
            {noneCount !== undefined && chip('none', value === 'none', UNASSIGNED.name[lang], () => { setStage(''); setYear(null); onChange('none'); }, noneCount)}
            {stNames.map(s => chip('st' + s, stage === s, stName(s), () => pickStage(s), cnt(list.filter(c => String(c.stage || '-') === s))))}
        </div></div>
        {hasYears && <div>{lbl(stage === 'شباب' ? 'الدفعة' : 'السنة', stage === 'شباب' ? 'Cohort' : 'Year')}<div className="att-chips" style={{ flexWrap: 'wrap', overflowX: 'visible' }}>
            {years.map(n => chip('y' + n, year === n, yLbl(n), () => pickYear(n), cnt(inStage.filter(c => (Number(c.year) || 0) === n))))}
        </div></div>}
        {showFams && <div>{lbl('الأسرة', 'Family')}<div className="att-chips" style={{ flexWrap: 'wrap', overflowX: 'visible' }}>
            {famList.length === 0 && <Empty compact ic={TI.families} text={ar ? 'مفيش أسر هنا لسه' : 'No families here yet'} />}
            {famList.map(c => chip(c.id, value === c.id, <><span className="att-dot" style={{ background: c.color }} />{c.name[lang]}</>, () => onChange(c.id), countOf ? countOf(c.id) : undefined))}
        </div></div>}
    </div>;
}
