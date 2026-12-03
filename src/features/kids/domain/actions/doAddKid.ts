import { kidsData } from '../../data/kidsData';
import { cleanName } from '../people';
import type { GuardAcct } from '../kid';
import type { Session } from '../../../auth/domain/session';

/** Handler "doAddKid". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeDoAddKidDeps {
    flashErr: (key: string) => void;
    kidBusy: boolean;
    kidForm: { sex: string; name: string; nameEn: string; cls: string; birthday: string; guardianName: string; guardianPhone: string; motherName: string; motherNameEn: string; motherDob: string; motherEmail: string; motherPhone: string; kidPhone: string; momName: string; momNameEn: string; };
    kidGuardPick: GuardAcct | null;
    pendingLinkFormRef: React.RefObject<any>;
    refresh: (bg?: boolean) => void;
    session: Session | null;
    setKidBusy: (value: React.SetStateAction<boolean>) => void;
    setKidDone: (value: React.SetStateAction<{ username: string; password?: string; linked?: boolean; generated?: boolean; } | null>) => void;
    setKidEmailAsk: (value: React.SetStateAction<{ owner: any; email: string; ctx: "add" | "edit"; kidId?: string; } | null>) => void;
    setKidForm: (value: React.SetStateAction<{ sex: string; name: string; nameEn: string; cls: string; birthday: string; guardianName: string; guardianPhone: string; motherName: string; motherNameEn: string; motherDob: string; motherEmail: string; motherPhone: string; kidPhone: string; momName: string; momNameEn: string; }>) => void;
    setKidGuardPick: (value: React.SetStateAction<GuardAcct | null>) => void;
    setKidPickOpen: (value: React.SetStateAction<boolean>) => void;
    setKidPickQ: (value: React.SetStateAction<string>) => void;
    setSibAskAdd: (value: any) => void;
    sibLinkedRef: React.RefObject<boolean>;
    sibSkipAddRef: React.RefObject<boolean>;
    srvErrKey: (r: any) => string;
}

export function makeDoAddKid(s: makeDoAddKidDeps) {
    const { flashErr, kidBusy, kidForm, kidGuardPick, pendingLinkFormRef, refresh, session, setKidBusy, setKidDone, setKidEmailAsk, setKidForm, setKidGuardPick, setKidPickOpen, setKidPickQ, setSibAskAdd, sibLinkedRef, sibSkipAddRef, srvErrKey } = s;
    return async (confirmLink: boolean) => {
        if (!session || kidBusy) return;
        setKidBusy(true); setKidDone(null);
        try {
            const kf = pendingLinkFormRef.current || kidForm;
            pendingLinkFormRef.current = null;
            const em = kf.motherEmail.trim().toLowerCase();
            const r = await kidsData.addKid({ token: session.token, name: cleanName(kf.name), nameEn: cleanName(kf.nameEn), motherDob: kf.motherDob, cls: kf.cls, sex: kf.sex, birthday: kf.birthday, guardianNameAr: kf.motherName, guardianNameEn: cleanName(kf.motherNameEn), guardianEmail: em, guardianPhone: kf.motherPhone, kidPhone: kf.kidPhone, ...((confirmLink || kidGuardPick) ? { confirmLink: true } : {}) });
            if (r && r.ok) {
                setKidEmailAsk(null);
                setKidGuardPick(null); setKidPickOpen(false); setKidPickQ('');
                setKidDone(r.parentAccount || null);
                sibSkipAddRef.current = false; setSibAskAdd(null); sibLinkedRef.current = false;
                setKidForm({ sex: '', name: '', nameEn: '', cls: '', birthday: '', guardianName: '', guardianPhone: '', motherName: '', motherNameEn: '', motherDob: '', motherEmail: '', motherPhone: '', kidPhone: '', momName: '', momNameEn: '' });
                refresh(true);
            } else if (r && r.error === 'email_exists') {
                setKidEmailAsk({ owner: r.owner || null, email: em, ctx: 'add' });
            } else flashErr(srvErrKey(r));
        } catch { flashErr('connErr'); }
        setKidBusy(false);
    };
}
