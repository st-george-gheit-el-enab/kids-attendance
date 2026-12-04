

/** Handler "srvErrKey". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeSrvErrKeyDeps {

}

export function makeSrvErrKey(s: makeSrvErrKeyDeps) {
    return (r: any): string => { const e = r && typeof r.error === 'string' ? r.error.replace(/^mother_/, '') : r && r.error; if (r && r.error === 'mother_email_missing') return 'errMotherEmail'; if (r && r.error === 'mother_phone_missing') return 'errMotherPhone'; return e === 'owner_protected' ? 'ownerProt' : e === 'no_permission' ? 'noPermGen' : e === 'kid_sex_required' ? 'errKidSexReq' : e === 'staff_sex_required' ? 'errStaffSexReq' : e === 'family_required' ? 'errFamReq' : e === 'last_family' ? 'errFamReq' : e === 'sibling_stage' ? 'errSiblingStage|' + String((r && r.stage) || '') : e === 'leader_locked' ? 'errLeaderLocked' : e === 'gender_mismatch' ? 'errMismatch' : e === 'class_incomplete' ? 'errClassIncomplete' : e === 'username_taken' ? 'errEmailDup' : e === 'cannot_edit_self' ? 'errCannotSelf' : e === 'no_user' ? 'errNoUser' : e === 'bad_perm' || e === 'bad_request' ? 'errServerRej' : e === 'link_failed' ? 'errLinkFailed' : e === 'bad_email' ? 'errBadEmail' : e === 'email_taken' ? 'errEmailTaken' : e === 'birthday_required' ? 'errBdayReq' : e === 'bad_dob' || e === 'bad_mother_dob' ? 'errBadDob' : e === 'name_ar_missing' ? 'errNameArMissing' : e === 'name_ar_not_arabic' ? 'errNameArLang' : e === 'name_en_missing' ? 'errNameEnMissing' : e === 'name_en_not_english' ? 'errNameEnLang' : e === 'name_taken' ? 'errNameTaken' : (r && typeof r.error === 'string' && r.error) ? 'errServerRej' : 'connErr'; };
}
