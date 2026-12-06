/** One table for the reasons the server gives us, so the red message says the real cause everywhere. */
export type ErrLang = 'ar' | 'en';

export const ERR_TEXT: Record<string, { ar: string; en: string }> = {
    no_permission: { ar: 'مفيش صلاحية لكده', en: 'You do not have permission for this' },
    no_perm: { ar: 'مفيش صلاحية لكده', en: 'You do not have permission for this' },
    not_logged_in: { ar: 'الجلسة انتهت. سجّل دخول تاني', en: 'Your session ended. Sign in again' },
    bad_year: { ar: 'السنة دي مش صح للمرحلة المختارة', en: 'That year is not valid for the chosen stage' },
    bad_stage: { ar: 'المرحلة المختارة مش صح', en: 'That stage is not valid' },
    bad_value: { ar: 'القيمة دي مش مقبولة', en: 'That value is not accepted' },
    bad_number: { ar: 'الرقم ده مش صح', en: 'That number is not valid' },
    bad_date: { ar: 'التاريخ ده مش صح', en: 'That date is not valid' },
    bad_email: { ar: 'الإيميل ده مش شكله صح', en: 'That email is not valid' },
    email_taken: { ar: 'الإيميل ده مستخدم في حساب تاني', en: 'That email is already used by another account' },
    same_email: { ar: 'ده نفس الإيميل القديم', en: 'That is the same email as before' },
    name_taken: { ar: 'الاسم ده مستخدم قبل كده', en: 'That name is already used' },
    err_name_taken: { ar: 'الاسم ده مستخدم قبل كده', en: 'That name is already used' },
    dup_cat: { ar: 'الفئة دي موجودة بالفعل', en: 'That category already exists' },
    one_family: { ar: 'مكلّف بأسرة تانية', en: 'Already assigned to another family' },
    insufficient_coins: { ar: 'النقط مش كفاية', en: 'Not enough points' },
    not_found: { ar: 'الحاجة دي مش موجودة، ممكن تكون اتمسحت', en: 'That item is not there any more' },
    no_kid: { ar: 'الطفل ده مش موجود، ممكن يكون اتمسح', en: 'That kid is not there any more' },
    no_user: { ar: 'الحساب ده مش موجود، ممكن يكون اتمسح', en: 'That account is not there any more' },
    missing_field: { ar: 'فيه بيانات ناقصة، كمّل الحقول الفاضية', en: 'Something is missing, fill the empty fields' },
    required: { ar: 'فيه بيانات ناقصة، كمّل الحقول الفاضية', en: 'Something is missing, fill the empty fields' },
    locked: { ar: 'الحساب مقفول دلوقتي', en: 'The account is locked right now' },
    account_locked: { ar: 'الحساب مقفول دلوقتي', en: 'The account is locked right now' },
    wrong_credentials: { ar: 'البيانات غلط', en: 'Those details are wrong' },
    too_many_attempts: { ar: 'محاولات كتير، استنى شوية وجرب تاني', en: 'Too many tries, wait a bit and try again' },
    weak_password: { ar: 'كلمة السر ضعيفة', en: 'That password is too weak' },
    default_password: { ar: 'لازم تغيّر كلمة السر الافتراضية', en: 'You have to change the default password' },
    same_password: { ar: 'كلمة السر الجديدة زي القديمة', en: 'The new password is the same as the old one' },
    owner_protected: { ar: 'الحساب ده محمي ومينفعش يتغير', en: 'That account is protected' },
    owner_only: { ar: 'ده لحساب المالك بس', en: 'Only the owner can do this' },
    class_in_use: { ar: 'الأسرة دي فيها أطفال، انقلهم الأول', en: 'That family still has kids, move them first' },
    busy: { ar: 'فيه عملية شغالة دلوقتي، استنى ثانية', en: 'Something is still running, wait a second' },
};

export function errText(code: string, lang: ErrLang): string | null {
    const e = ERR_TEXT[String(code || '').trim()];
    return e ? e[lang] : null;
}
