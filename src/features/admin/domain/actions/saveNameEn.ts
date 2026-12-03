import { NAMES_EN, nm, setNamesEn } from '../../../../core/i18n/names';
import { CLASSES_LIVE, setClassesLive } from '../../../families/domain/families';
import type { T } from '../../../../core/i18n/strings';
import type { Session } from '../../../auth/domain/session';

/** Handler "saveNameEn". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeSaveNameEnDeps {
    chainMut: <T>(fn: () => Promise<T>) => Promise<T>;
    runMut: (action: string, payload: Record<string, unknown>, resyncOnFail?: boolean) => Promise<any | null>;
    session: Session | null;
    setClsList: (value: React.SetStateAction<{ id: string; color: string; name: { ar: string; en: string; }; stage: string; year: number; sex: string; }[]>) => void;
    setNamesV: (value: React.SetStateAction<number>) => void;
}

export function makeSaveNameEn(s: makeSaveNameEnDeps) {
    const { chainMut, runMut, session, setClsList, setNamesV } = s;
    return async (kind: string, key: string, en: string): Promise<boolean> => {
        setNamesEn({ ...NAMES_EN, [kind + ':' + key]: en });
        if (kind === 'class') { const upd = (cs: any[]) => cs.map(c => c.id === key ? { ...c, name: { ...c.name, en: nm('class', key, c.name.ar, 'en') } } : c); setClsList(upd as any); setClassesLive(upd(CLASSES_LIVE as any) as any); }
        setNamesV(n => n + 1);
        if (session) { const r = await chainMut(() => runMut('nameEnSet', { kind, key, en }, false)); if (!r) return false; }
        return true;
    };
}
