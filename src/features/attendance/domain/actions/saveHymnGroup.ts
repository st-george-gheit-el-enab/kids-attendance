
import type { T } from '../../../../core/i18n/strings';
import type { Session } from '../../../auth/domain/session';
import type { SrvUser } from '../../../staff/domain/permissions';

/** Handler "saveHymnGroup". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeSaveHymnGroupDeps {
    chainMut: <T>(fn: () => Promise<T>) => Promise<T>;
    hgKids: string[];
    hgTeacher: string;
    lang: "ar" | "en";
    runMut: (action: string, payload: Record<string, unknown>, resyncOnFail?: boolean) => Promise<any | null>;
    session: Session | null;
    setHymnGroupEdit: (value: React.SetStateAction<string | null>) => void;
    setHymnGroups: (value: React.SetStateAction<Record<string, { teacher: string; teacherName: string; kids: string[]; }>>) => void;
    users: SrvUser[];
}

export function makeSaveHymnGroup(s: makeSaveHymnGroupDeps) {
    const { chainMut, hgKids, hgTeacher, lang, runMut, session, setHymnGroupEdit, setHymnGroups, users } = s;
    return async (clsId: string) => {
        const teacherUser = users.find(x => x.id === hgTeacher);
        setHymnGroups(g => ({ ...g, [clsId]: { teacher: hgTeacher, teacherName: teacherUser ? teacherUser.name[lang] : '', kids: hgKids } }));
        setHymnGroupEdit(null);
        if (session) { const r = await chainMut(() => runMut('setHymnGroup', { cls: clsId, teacher: hgTeacher, kids: hgKids })); if (!r) return; }
    };
}
