import React, { useEffect, useState } from 'react';
import type { Lang } from '../../auth/domain/session';
import { PICK_STAGES, YOUTH_MIXED, gradeText } from '../domain/families';
import { T, t } from '../../../core/i18n/strings';
import { num } from '../../../core/ui/pager';
import { Txt } from '../../../core/ui/Txt';

export function IdTag({ id }: { id: string }) { return <Txt as="span" dir="ltr" s={10.5} w={800} style={{ display: 'inline-block', marginInlineStart: 6, padding: '1px 7px', borderRadius: 8, letterSpacing: .3, color: 'var(--muted)', background: 'var(--surface)', border: '1px solid var(--line)', verticalAlign: 'middle' }}>{id}</Txt>; }

// Stage → year → boys/girls → family, limited to the families the signed-in user may already see.
// A level with only one option is skipped, so a servant with one family sees nothing extra.
export function FamilyPicker({ classes, current, onPick, lang, extra, extraFor, allStages, mixedOn }: { classes: any[]; current: string; onPick: (id: string) => void; lang: Lang; extra?: React.ReactNode; extraFor?: string; allStages?: boolean; mixedOn?: boolean }) {
    const explicit = !!allStages; // admin: always show every step, even when a step has one option
    const cur = classes.find(c => c.id === current);
    const [stage, setStage] = useState<string>('');
    const [year, setYear] = useState<number | null>(null);
    const [sex, setSex] = useState<string>('');
    const NONE = '__none';
    const hasNone = classes.some(c => !c.stage);
    const stages = [...PICK_STAGES.map(x => x.ar).filter(a => !!allStages || classes.some(c => c.stage === a)), ...classes.map(c => c.stage).filter((a: string) => a && !PICK_STAGES.some(x => x.ar === a)).filter((a: string, i: number, arr: string[]) => arr.indexOf(a) === i), ...(hasNone ? [NONE] : [])];
    const effStage = stages.includes(stage) ? stage : (stages.length === 1 ? stages[0] : (cur ? (cur.stage || NONE) : ''));
    const inStage = classes.filter(c => (c.stage || NONE) === effStage);
    const years = [...new Set(inStage.map(c => Number(c.year) || 0))].sort((a, b) => a - b);
    // Progressive disclosure (his rule 2026-11-26): picking a stage reveals its
    // years/cohorts, picking one reveals boys/girls, picking that reveals the
    // families. The current family does NOT pre-fill year/sex — rows appear
    // only as he narrows; single-option levels still skip themselves.
    const effYear = year !== null && years.includes(year) ? year : (years.length === 1 ? years[0] : null);
    const inYear = effYear === null ? [] : inStage.filter(c => (Number(c.year) || 0) === effYear);
    const sexes = [...new Set(inYear.map(c => c.sex || ''))];
    const effSex = sex && sexes.includes(sex) ? sex : (sexes.length === 1 ? sexes[0] : null);
    const fams = effSex === null ? [] : inYear.filter(c => (c.sex || '') === effSex);
    const stageLbl = (a: string) => a === NONE ? t('noStageFams', lang) : (PICK_STAGES.find(x => x.ar === a)?.[lang] || a);
    const yearLbl = (n: number, st: string) => { if (st === 'شباب') return n ? (lang === 'ar' ? `دفعة ${num(n, lang)}` : `Cohort ${n}`) : (lang === 'ar' ? 'عام' : 'General'); if (!n) return lang === 'ar' ? 'عام' : 'General'; return gradeText(st, n, lang) || String(n); };
    const sexLbl = (x: string) => x === 'ولاد' ? t('sexBoys', lang) : x === 'بنات' ? t('sexGirls', lang) : (lang === 'ar' ? 'مختلط' : 'Mixed');
    const only = fams.length === 1 ? fams[0] : null;
    // A virtual selection (mixed youth) is never overridden by auto-picks.
    React.useEffect(() => { if (only && current !== 'none' && current !== YOUTH_MIXED && only.id !== current) onPick(only.id); }, [only?.id, current]);
    const autoPick = (list: any[]) => { if (list.length === 1 && current !== YOUTH_MIXED) onPick(list[0].id); };
    const chip = (key: string, on: boolean, label: React.ReactNode, onClick: () => void) => <button key={key} type="button" className={on ? 'att-chip on' : 'att-chip'} onClick={onClick}>{label}</button>;
    const lbl = (k: keyof typeof T) => <div className="att-sub" style={{ fontWeight: 700, marginBottom: 2 }}>{t(k, lang)}</div>;
    return <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {!mixedOn && (explicit || stages.length > 1) && <div>{lbl('pickStage')}<div className="att-chips">{stages.map(a => chip(a, effStage === a, stageLbl(a), () => { setStage(a); setYear(null); setSex(''); const ins = classes.filter(c => (c.stage || NONE) === a); const ys = [...new Set(ins.map(c => Number(c.year) || 0))]; if (ys.length === 1) { const ss = [...new Set(ins.map(c => c.sex || ''))]; if (ss.length === 1) { autoPick(ins); return; } } if (current !== YOUTH_MIXED && current !== 'none' && !ins.some(c => c.id === current)) onPick(''); }))}</div></div>}
        {!mixedOn && effStage && effStage !== NONE && inStage.length === 0 && <div className="att-sub">{t('noFamInStage', lang)}</div>}
        {!mixedOn && effStage && effStage !== NONE && effStage !== 'حضانة' && (explicit || years.length > 1 || (extra && extraFor === effStage)) && <div>{lbl(effStage === 'شباب' ? 'pickCohort' : 'pickYear')}<div className="att-chips">{years.map(n => chip('y' + n, effYear === n, yearLbl(n, effStage), () => { setYear(n); setSex(''); const iy = inStage.filter(c => (Number(c.year) || 0) === n); const ss = [...new Set(iy.map(c => c.sex || ''))]; if (ss.length === 1) { autoPick(iy); return; } if (current !== YOUTH_MIXED && current !== 'none' && !iy.some(c => c.id === current)) onPick(''); }))}
            {!mixedOn && extra && extraFor === effStage ? extra : null}
        </div></div>}
        {!mixedOn && effYear !== null && effStage !== NONE && (explicit || sexes.length > 1) && <div>{lbl('pickSex')}<div className="att-chips">{sexes.map(x => chip('s' + x, effSex === x, sexLbl(x), () => { setSex(x); const isx = inYear.filter(c => (c.sex || '') === x); if (isx.length === 1) { autoPick(isx); return; } if (current !== YOUTH_MIXED && current !== 'none' && !isx.some(c => c.id === current)) onPick(''); }))}</div></div>}
        {((!mixedOn && fams.length > 1) || (mixedOn && extra && (!extraFor || effStage === extraFor))) && <div>{lbl(mixedOn ? 'allYouth' : 'pickFamily')}<div className="att-chips">
            {!mixedOn && fams.map(c => <button key={c.id} type="button" className={current === c.id ? 'att-chip on' : 'att-chip'} onClick={() => onPick(c.id)}><span className="att-dot" style={{ background: c.color }} />{lang === 'ar' ? `أسرة ${c.name[lang]}` : `${c.name[lang]} family`}</button>)}
            {mixedOn && extra && (!extraFor || effStage === extraFor) ? extra : null}
        </div></div>}
    </div>;
}
