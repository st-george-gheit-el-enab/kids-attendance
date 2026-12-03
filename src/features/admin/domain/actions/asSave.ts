import { num } from '../../../../core/ui/pager';
import type { T } from '../../../../core/i18n/strings';
import type { Session } from '../../../auth/domain/session';

/** Handler "asSave". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeAsSaveDeps {
    asCount: number;
    asDraft: { [x: string]: { on: boolean; perms: string; }; };
    asSaving: boolean;
    chainMut: <T>(fn: () => Promise<T>) => Promise<T>;
    lang: "ar" | "en";
    refresh: (bg?: boolean) => void;
    runMut: (action: string, payload: Record<string, unknown>, resyncOnFail?: boolean) => Promise<any | null>;
    session: Session | null;
    setAsDraft: (value: React.SetStateAction<Record<string, { on: boolean; perms: string; }>>) => void;
    setAsSaving: (value: React.SetStateAction<boolean>) => void;
    setFamTeachers: (value: React.SetStateAction<{ cls: string; kind: string; teacher: string; perms?: string; }[]>) => void;
}

export function makeAsSave(s: makeAsSaveDeps) {
    const { asCount, asDraft, asSaving, chainMut, lang, refresh, runMut, session, setAsDraft, setAsSaving, setFamTeachers } = s;
    return async () => {
        if (!asCount || asSaving) return; setAsSaving(true);
        const draft0 = asDraft; const keys = Object.keys(draft0);
        for (const key of keys) {
            const [c, k, tc] = key.split('\u0001'); const d = draft0[key];
            setFamTeachers(ft => { const rest = ft.filter(x => !(x.cls === c && x.kind === k && x.teacher === tc)); return d.on ? [...rest, { cls: c, kind: k, teacher: tc, perms: d.perms }] : rest; });
        }
        setAsDraft({});
        const left: Record<string, { on: boolean; perms: string }> = {}; let bad = 0;
        if (session) for (const key of keys) {
            const [c, k, tc] = key.split('\u0001'); const d = draft0[key];
            const r = await chainMut(() => runMut('famTeacherSet', d.on ? { cls: c, kind: k, teacher: tc, perms: d.perms === 'all' ? 'all' : d.perms.split(',') } : { cls: c, kind: k, teacher: tc, remove: true }, false));
            if (!r) { left[key] = d; bad++; }
        }
        setAsSaving(false);
        if (bad) { setAsDraft(left); refresh(true); window.alert(lang === 'ar' ? `${num(bad, lang)} تغيير ماتحفظش، جرب تاني` : `${bad} change(s) were not saved, try again`); }
    };
}
