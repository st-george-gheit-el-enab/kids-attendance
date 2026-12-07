import React from 'react';
import { PAGE_SIZE, PageBar, num } from '../../../core/ui/pager';
import { I } from '../../../core/i18n/icons';
import { t } from '../../../core/i18n/strings';
import { confirm } from '../../../core/ui/Confirm';
import { clsOf } from '../../families/domain/families';
import { kidWho } from '../../kids/domain/kid';
import { AdminScreen } from '../../../core/ui/AdminScreen';
import { AttFilter } from '../../attendance/presentation/AttFilter';
import { Empty } from '../../../core/ui/Empty';
import type { Kid } from '../../kids/domain/kid';
import type { FSec } from '../../attendance/domain/attendance';
import type { Session } from '../../auth/domain/session';
import { Avatar } from '../../../core/avatars/Avatar';

/** Screen markup for "pointsScreen". All state and handlers come from the shell (app/App.tsx) through `s`. */
export interface PointsScreenProps {
    aq: string;
    aqBox: React.JSX.Element;
    aqm: (...parts: string[]) => boolean;
    kids: Kid[];
    lang: "ar" | "en";
    points: { [x: string]: number; };
    ptsAll: Kid[];
    ptsBusy: string | null;
    ptsPages: number;
    ptsPgC: number;
    ptsSecs: FSec[];
    ptsSel: string[] | null;
    runMut: (action: string, payload: Record<string, unknown>, resyncOnFail?: boolean) => Promise<any | null>;
    session: Session | null;
    setAdminView: (value: React.SetStateAction<"users" | "home" | "names" | "kids" | "families" | "compaccess" | "svcs" | "srvatt" | "lessons" | "prep" | "follow" | "dcheck" | "events" | "bdays" | "broadcast" | "points" | "settings" | "reports" | "sched" | "files" | "perms" | "archive" | "actlog">) => void;
    setPoints: (value: React.SetStateAction<Record<string, number>>) => void;
    setPtsBusy: (value: React.SetStateAction<string | null>) => void;
    setPtsPg: (value: React.SetStateAction<number>) => void;
    setPtsSel: (value: React.SetStateAction<string[] | null>) => void;
    setSelectedKid: (value: React.SetStateAction<Kid | null>) => void;
}

export function PointsScreen(s: PointsScreenProps) {
    const { aq, aqBox, aqm, kids, lang, points, ptsAll, ptsBusy, ptsPages, ptsPgC, ptsSecs, ptsSel, runMut, session, setAdminView, setPoints, setPtsBusy, setPtsPg, setPtsSel, setSelectedKid } = s;
    return <AdminScreen lang={lang} onBack={() => setAdminView('home')} titleKey="tilePoints" subKey="pointsSub">
        {aqBox}
        <AttFilter lang={lang} testid="pts-filter" chips secs={ptsSecs} />
        {(() => { const list = ptsAll; const ar = lang === 'ar';
            if (ptsSel === null) return <div className="att-chips"><button type="button" className="att-chip" onClick={() => setPtsSel([])}>{ar ? 'تحديد أكتر من طفل' : 'Select several'}</button></div>;
            const ids = list.map(k => k.id);
            return <div className="att-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ fontWeight: 800, fontSize: 14 }}>{ar ? `اتحدد ${num(ptsSel.length, lang)} من ${num(ids.length, lang)}` : `${ptsSel.length} of ${ids.length} selected`}</div>
                <div className="att-chips" style={{ gap: 8 }}>
                    <button type="button" className="att-chip" onClick={() => setPtsSel(ptsSel.length === ids.length ? [] : ids)}>{ptsSel.length === ids.length ? (ar ? 'إلغاء الكل' : 'Clear all') : (ar ? 'تحديد الكل' : 'Select all')}</button>
                    <button type="button" className="att-chip" onClick={() => setPtsSel(null)}>{ar ? 'إلغاء' : 'Cancel'}</button>
                </div>
                <button type="button" className="att-btn att-btn-orange" disabled={!ptsSel.length || !!ptsBusy} style={{ opacity: ptsSel.length ? 1 : .45 }} onClick={async () => {
                    const pick = ptsSel.slice(); if (!(await confirm({ msg: ar ? `تدّي 5 نقط لـ ${num(pick.length, lang)} طفل؟` : `Give 5 points to ${pick.length} kids?`, confirmLabel: ar ? 'إدّي 5 نقط' : 'Give 5 points' }))) return;
                    setPtsBusy('bulk');
                    for (const id of pick) { setPoints(p => ({ ...p, [id]: p[id] + 5 })); if (session) await runMut('addPoints', { code: id, delta: 5 }); }
                    setPtsBusy(null); setPtsSel(null);
                }}>{ar ? 'إدّي 5 نقط للمحددين' : 'Give 5 points to selected'}</button>
            </div>; })()}
        {aq.trim() && [...kids].filter(k => aqm(k.name[lang], k.id)).length === 0 && <Empty ic={I.search} text={t('noSearchResults', lang)} />}
        {ptsAll.slice((ptsPgC - 1) * PAGE_SIZE, ptsPgC * PAGE_SIZE).map((k, i) => <div className="att-kid" key={k.id} onClick={ptsSel !== null ? () => setPtsSel(v => (v || []).includes(k.id) ? (v || []).filter(x => x !== k.id) : [...(v || []), k.id]) : () => setSelectedKid(k)} style={ptsSel !== null ? { cursor: 'pointer', outline: (ptsSel || []).includes(k.id) ? '2px solid var(--orange)' : 'none', background: (ptsSel || []).includes(k.id) ? 'var(--soft, #FFF3E3)' : undefined } : { cursor: 'pointer' }}>
            <div style={{ width: 24, textAlign: 'center', fontWeight: 800, color: i < 3 ? 'var(--orange)' : 'var(--muted)', fontSize: 15 }}>{num(i + 1, lang)}</div>
            <Avatar name={k.name[lang]} role="kid" stage={String(((clsOf(k.cls) as any) || {}).stage || '')} sex={k.sex || String(((clsOf(k.cls) as any) || {}).sex || '')} seed={k.id} chosen={(k as any).avatar} px={38} color={clsOf(k.cls).color} />
            <div className="att-kidname">
                <div style={{ fontWeight: 700, fontSize: 14 }}>{k.name[lang]}</div>
                <div className="att-kidclass" style={{ whiteSpace: 'normal' }}>{kidWho(k, lang)}</div>
            </div>
            <strong style={{ color: 'var(--title)', fontSize: 14 }}>{num(points[k.id], lang)} {t('ptsUnit', lang)}</strong>
            <button type="button" className="att-mini att-mini-green" disabled={!!ptsBusy || ptsSel !== null} onClick={async () => {
                if (ptsBusy) return;
                setPtsBusy(k.id);
                setPoints(p => ({ ...p, [k.id]: p[k.id] + 5 }));
                if (session) await runMut('addPoints', { code: k.id, delta: 5 });
                setPtsBusy(null);
            }}>{t('award', lang)}</button>
        </div>)}
        <PageBar lang={lang} testid="pts-pager" page={ptsPgC} pages={ptsPages} total={ptsAll.length} onPage={setPtsPg} />
    </AdminScreen>;
}
