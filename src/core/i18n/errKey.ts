/**
 * The one place that turns the code the server sends into the i18n key the red message uses
 * (his ask, 7 Dec 2026: the status-code to language-key mapping in one place).
 *
 * Before this, the mapping lived as one long ternary chain inside srvErrKey; every screen that
 * showed a server failure went through it. The chain is now this table, with the same keys and
 * the same fallbacks, so nothing the person sees changes.
 *
 * The two mother_* codes are special: they name which guardian field is missing, and they are
 * checked before the prefix is stripped. sibling_stage carries the stage after a "|".
 */
export const ERR_KEY: Record<string, string> = {
    owner_protected: 'ownerProt',
    no_permission: 'noPermGen',
    kid_sex_required: 'errKidSexReq',
    staff_sex_required: 'errStaffSexReq',
    family_required: 'errFamReq',
    last_family: 'errFamReq',
    leader_locked: 'errLeaderLocked',
    gender_mismatch: 'errMismatch',
    class_incomplete: 'errClassIncomplete',
    username_taken: 'errEmailDup',
    cannot_edit_self: 'errCannotSelf',
    no_user: 'errNoUser',
    bad_perm: 'errServerRej',
    bad_request: 'errServerRej',
    link_failed: 'errLinkFailed',
    bad_email: 'errBadEmail',
    email_taken: 'errEmailTaken',
    birthday_required: 'errBdayReq',
    bad_dob: 'errBadDob',
    bad_mother_dob: 'errBadDob',
    name_ar_missing: 'errNameArMissing',
    name_ar_not_arabic: 'errNameArLang',
    name_en_missing: 'errNameEnMissing',
    name_en_not_english: 'errNameEnLang',
    name_taken: 'errNameTaken',
};

/** The i18n key for a server answer. An answer that names no reason at all is a connection error. */
export function errKeyOf(r: any): string {
    const raw = r && typeof r.error === 'string' ? r.error : '';
    if (!raw) return 'connErr';
    if (raw === 'mother_email_missing') return 'errMotherEmail';
    if (raw === 'mother_phone_missing') return 'errMotherPhone';
    const code = raw.replace(/^mother_/, '');
    if (code === 'sibling_stage') return 'errSiblingStage|' + String((r && r.stage) || '');
    return ERR_KEY[code] || 'errServerRej';
}
