
import type { Session } from '../../../auth/domain/session';

/** Handler "saveKidAvatar". Stores the avatar a kid picked, so every kid card and list shows it. */
export interface makeSaveKidAvatarDeps {
    flashErr: (k: string) => void;
    runMut: (action: string, payload: Record<string, unknown>, resyncOnFail?: boolean) => Promise<any | null>;
    session: Session | null;
    setKids: (value: React.SetStateAction<any[]>) => void;
    setKidAvBusy: (value: React.SetStateAction<boolean>) => void;
    setSelectedKid: (value: React.SetStateAction<any | null>) => void;
}

export function makeSaveKidAvatar(s: makeSaveKidAvatarDeps) {
    const { flashErr, runMut, session, setKids, setKidAvBusy, setSelectedKid } = s;
    return async (code: string, idx: number, pool: string) => {
        if (!session) return;
        setKidAvBusy(true);
        const r = await runMut('setKidAvatar', { kid: code, idx, pool }, false);
        setKidAvBusy(false);
        if (!r || !r.ok) { flashErr(String((r && r.error) || 'errSave')); return; }
        setKids(ks => ks.map((k: any) => (k.id === code ? { ...k, avatar: idx, avatarPool: pool } : k)));
        setSelectedKid((sk: any) => (sk && (sk as any).id === code ? ({ ...(sk as any), avatar: idx, avatarPool: pool } as any) : sk));
    };
}
