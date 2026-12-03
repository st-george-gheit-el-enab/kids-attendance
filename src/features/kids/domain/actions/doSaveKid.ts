import { Kid } from '../kid';
import { API_URL } from '../../../../core/api/client';
import { kidsData } from '../../data/kidsData';
import { assignProblem, cleanName, genderKey } from '../people';
import type { T } from '../../../../core/i18n/strings';
import type { Session } from '../../../auth/domain/session';

/** Handler "doSaveKid". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeDoSaveKidDeps {
    chainMut: <T>(fn: () => Promise<T>) => Promise<T>;
    famOf: (id: string | null | undefined) => any;
    flashErr: (key: string) => void;
    kidDraft: any;
    kidEmailAsk: { owner: any; email: string; ctx: "add" | "edit"; kidId?: string; } | null;
    nameKey: (ar: string, en: string) => string | null;
    probKey: (pr: string) => "" | "errClassIncomplete" | "errMismatch";
    refresh: (bg?: boolean) => void;
    session: Session | null;
    setEditKidId: (value: React.SetStateAction<string | null>) => void;
    setKidEmailAsk: (value: React.SetStateAction<{ owner: any; email: string; ctx: "add" | "edit"; kidId?: string; } | null>) => void;
    setKids: (value: React.SetStateAction<Kid[]>) => void;
    setSaveAskId: (value: React.SetStateAction<string | null>) => void;
    setSibAskEdit: (value: any) => void;
    sibSkipEditRef: React.RefObject<string>;
    srvErrKey: (r: any) => string;
}

export function makeDoSaveKid(s: makeDoSaveKidDeps) {
    const { chainMut, famOf, flashErr, kidDraft, kidEmailAsk, nameKey, probKey, refresh, session, setEditKidId, setKidEmailAsk, setKids, setSaveAskId, setSibAskEdit, sibSkipEditRef, srvErrKey } = s;
    return async (k: Kid) => {
                        setSaveAskId(null);
                        { const nk = nameKey(kidDraft.name, kidDraft.nameEn); if (nk) { flashErr(nk); return; } }
                        { const gk = nameKey(kidDraft.guardianName, kidDraft.guardianNameEn || ''); if (gk) { flashErr(gk); return; } }
                        if (session) {
                            if (API_URL && sibSkipEditRef.current !== k.id) { const phE = String(kidDraft.guardianPhone || '').replace(/\D/g, ''); const emE = String(kidDraft.guardianEmail || '').trim().toLowerCase(); const chg = emE !== String(k.guardianEmail || '').toLowerCase() || phE !== String(k.phone || '').replace(/\D/g, ''); if (chg && (emE || phE.length >= 6 || String(kidDraft.guardianName || '').trim().length >= 6)) { sibSkipEditRef.current = k.id; const r9 = await kidsData.guardianSibMatch({ token: session.token, email: emE, phone: phE, nameAr: kidDraft.guardianName || '', excludeKid: k.id }).catch(() => null); if (r9 && r9.ok && r9.match && String(r9.match.email || '') !== String(k.guardianEmail || '').toLowerCase()) { setSibAskEdit({ kid: k.id, m: r9.match }); return; } } }
                            const moved = kidDraft.cls !== k.cls, regender = genderKey(kidDraft.sex) !== genderKey(k.sex);
                            if ((moved || regender) && kidDraft.cls) { const pr = assignProblem(kidDraft.sex, famOf(kidDraft.cls)); if (pr) { flashErr(probKey(pr) || 'errKidSexReq'); return; } }
                            const em2 = String(kidDraft.guardianEmail || '').trim().toLowerCase();
                            if (em2 && !/^[a-zA-Z0-9][a-zA-Z0-9._+-]*@gmail\.com$/i.test(em2)) { flashErr('errBadEmail'); return; }
                            const emChanged = em2 !== String(k.guardianEmail || '').toLowerCase();
                            const payload = { code: k.id, name: cleanName(kidDraft.name), nameEn: cleanName(kidDraft.nameEn), motherDob: kidDraft.motherDob || '', cls: kidDraft.cls, ...(regender ? { sex: kidDraft.sex } : {}), birthday: kidDraft.birthday, guardianName: kidDraft.guardianName, guardianPhone: kidDraft.guardianPhone, guardianNameEn: cleanName(kidDraft.guardianNameEn || ''), ...(emChanged ? { guardianEmail: em2 } : {}), motherName: kidDraft.guardianName, motherPhone: kidDraft.guardianPhone, kidPhone: kidDraft.kidPhone, ...(kidEmailAsk && kidEmailAsk.ctx === 'edit' ? { confirmLink: true } : {}) };
                            setKids(ks => ks.map(x => x.id === k.id ? { ...x, sex: kidDraft.sex, name: { ar: cleanName(kidDraft.name), en: cleanName(kidDraft.nameEn) }, nameEnMissing: false, motherDob: kidDraft.motherDob || '', cls: kidDraft.cls, bdayIso: kidDraft.birthday, guardian: { ar: kidDraft.guardianName, en: kidDraft.guardianName }, guardianNameEn: cleanName(kidDraft.guardianNameEn || ''), guardianEmail: em2, phone: kidDraft.guardianPhone, motherName: kidDraft.guardianName, motherPhone: kidDraft.guardianPhone, kidPhone: kidDraft.kidPhone } : x));
                            setEditKidId(null); setSaveAskId(null);
                            const r = await chainMut(() => kidsData.editKid({ token: session.token, ...payload }).catch(() => null));
                            if (r && r.error === 'email_exists') { setKidEmailAsk({ owner: r.owner || null, email: em2, ctx: 'edit', kidId: k.id }); refresh(true); return; }
                            if (!r || !r.ok) { flashErr(srvErrKey(r)); refresh(true); return; }
                            setKidEmailAsk(null);
                            return;
                        }
                        setKids(ks => ks.map(x => x.id === k.id ? { ...x, sex: kidDraft.sex, name: { ar: cleanName(kidDraft.name), en: cleanName(kidDraft.nameEn) }, nameEnMissing: false, motherDob: kidDraft.motherDob || '', cls: kidDraft.cls, bdayIso: kidDraft.birthday, guardian: { ar: kidDraft.guardianName, en: kidDraft.guardianName }, guardianNameEn: cleanName(kidDraft.guardianNameEn || ''), guardianEmail: String(kidDraft.guardianEmail || '').trim().toLowerCase(), phone: kidDraft.guardianPhone, motherName: kidDraft.guardianName, motherPhone: kidDraft.guardianPhone, kidPhone: kidDraft.kidPhone } : x));
                        setEditKidId(null); setSaveAskId(null);
                    };
}
