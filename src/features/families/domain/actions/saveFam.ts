import { t } from '../../../../core/i18n/strings';
import { setClassesLive } from '../families';
import type { T } from '../../../../core/i18n/strings';
import type { Session } from '../../../auth/domain/session';

/** Handler "saveFam". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeSaveFamDeps {
    chainMut: <T>(fn: () => Promise<T>) => Promise<T>;
    clsList: { id: string; color: string; name: { ar: string; en: string; }; stage: string; year: number; sex: string; }[];
    famDraft: any;
    famEdit: string | null;
    famIncomplete: (f: any) => boolean;
    lang: "ar" | "en";
    runMut: (action: string, payload: Record<string, unknown>, resyncOnFail?: boolean) => Promise<any | null>;
    session: Session | null;
    setClsList: (value: React.SetStateAction<{ id: string; color: string; name: { ar: string; en: string; }; stage: string; year: number; sex: string; }[]>) => void;
    setFamEdit: (value: React.SetStateAction<string | null>) => void;
    setFamErr: (value: React.SetStateAction<string | null>) => void;
}

export function makeSaveFam(s: makeSaveFamDeps) {
    const { chainMut, clsList, famDraft, famEdit, famIncomplete, lang, runMut, session, setClsList, setFamEdit, setFamErr } = s;
    return async () => {
        if (!famDraft || !famDraft.name.trim() || !famEdit || famIncomplete(famDraft)) return;
        if (clsList.some(x => x.id !== famEdit && String(x.name.ar || '').trim() === famDraft.name.trim())) { setFamErr(t('errNameTaken', lang)); return; }
        setFamErr(null);
        const fid0 = famEdit, fd0 = famDraft;
        setClsList(cs => { const n = cs.map(x => x.id === fid0 ? { ...x, name: { ar: fd0.name.trim(), en: fd0.name.trim() }, color: fd0.color, stage: fd0.stage || '', year: fd0.year || 0, sex: fd0.sex || '' } : x); setClassesLive(n); return n; });
        setFamEdit(null);
        if (session) await chainMut(() => runMut('editClass', { id: fid0, name: fd0.name.trim(), color: fd0.color, stage: fd0.stage || '', year: fd0.year || 0, sex: fd0.sex || '' }));
    };
}
