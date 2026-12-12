// Single source of truth for what each role may do (his rules, settled 2026-12-04).
// Used by the Settings permissions screen, the add-user form, the edit-user panel,
// the admin tiles and the screen gates, so nothing can diverge.
export type Role4 = 'admin' | 'leader' | 'teacher' | 'parent' | 'priest';
export type PState = 'lock' | 'opt' | 'never';
export type PKey =
    | 'viewAtt' | 'recAtt' | 'prep' | 'othersLessons'
    | 'guardian' | 'notes' | 'coins' | 'kids' | 'siblings' | 'fams' | 'assign'
    | 'export' | 'reports' | 'follow' | 'dcheck' | 'msgs'
    | 'team' | 'users' | 'compaccess' | 'grant'
    | 'famtimes' | 'events' | 'tripAdd' | 'tripView'
    | 'kidscls' | 'svcs' | 'bcast' | 'names' | 'churchpay' | 'srvatt' | 'svctypes' | 'bdays' | 'gview'
    | 'points' | 'namesEn' | 'settings' | 'archive' | 'actlog' | 'retention';
export type Row = { key: PKey; ar: string; en: string; s: Record<Role4, PState> };
const R = (admin: PState, leader: PState, teacher: PState, parent: PState, priest: PState = 'never'): Record<Role4, PState> => ({ admin, leader, teacher, parent, priest });

export const GROUPS: { ar: string; en: string; rows: Row[] }[] = [
    { ar: 'الحضور', en: 'Attendance', rows: [
        { key: 'viewAtt', ar: 'مشاهدة الحضور', en: 'View attendance', s: R('lock', 'lock', 'lock', 'never', 'lock') },
        { key: 'recAtt', ar: 'تسجيل الحضور', en: 'Record attendance', s: R('lock', 'lock', 'lock', 'never') },
        { key: 'srvatt', ar: 'حضور الأساتذة (قراءة فقط)', en: 'Teachers attendance (read only)', s: R('lock', 'lock', 'never', 'never', 'opt') },
    ] },
    { ar: 'بيانات الأطفال والأسر', en: 'Kids and families data', rows: [
        { key: 'guardian', ar: 'بيانات الأهالي', en: 'Guardian contacts', s: R('lock', 'lock', 'opt', 'never', 'lock') },
        { key: 'notes', ar: 'الملاحظات الخاصة', en: 'Private notes', s: R('lock', 'lock', 'opt', 'never') },
        { key: 'coins', ar: 'إضافة الكوينز', en: 'Give coins', s: R('lock', 'lock', 'opt', 'never') },
        { key: 'kids', ar: 'إضافة وحذف الأطفال', en: 'Add and delete kids', s: R('lock', 'lock', 'lock', 'never') },
        { key: 'siblings', ar: 'ربط الإخوة بولي الأمر', en: 'Link siblings to the guardian', s: R('lock', 'lock', 'never', 'never') },
        { key: 'fams', ar: 'إضافة وتعديل وحذف الأسر', en: 'Add, edit and delete families', s: R('lock', 'never', 'never', 'never', 'lock') },
        { key: 'assign', ar: 'تكليف الأسر', en: 'Assign families', s: R('lock', 'lock', 'opt', 'never') },
    ] },
    { ar: 'التقارير والرسائل', en: 'Reports and messages', rows: [
        { key: 'export', ar: 'تصدير التقارير', en: 'Export reports', s: R('lock', 'opt', 'opt', 'never', 'opt') },
        { key: 'reports', ar: 'التقارير والإحصائيات', en: 'Reports and stats', s: R('lock', 'opt', 'never', 'never', 'lock') },
        { key: 'follow', ar: 'الافتقاد', en: 'Absence follow-up', s: R('lock', 'opt', 'never', 'never', 'lock') },
        { key: 'dcheck', ar: 'مراجعة البيانات', en: 'Data review', s: R('lock', 'opt', 'never', 'never', 'lock') },
        { key: 'msgs', ar: 'إرسال رسائل', en: 'Send messages', s: R('lock', 'opt', 'opt', 'never', 'lock') },
    ] },
    { ar: 'الحسابات والصلاحيات', en: 'Accounts and permissions', rows: [
        { key: 'team', ar: 'إدارة أساتذة مرحلته', en: 'Manage his stage teachers', s: R('lock', 'lock', 'never', 'never') },
            { key: 'users', ar: 'إدارة المستخدمين', en: 'Manage users', s: R('lock', 'never', 'never', 'never', 'opt') },
    { key: 'gview', ar: 'أولياء أمور أسرته', en: "His family's guardians", s: R('never', 'never', 'opt', 'never') },
        { key: 'grant', ar: 'منح الصلاحيات', en: 'Grant permissions', s: R('lock', 'never', 'never', 'never', 'lock') },,
    ] },
    { ar: 'الخدمة', en: 'Service', rows: [,
        { key: 'famtimes', ar: 'تغيير مواعيد الأسر وإلغاء الخدمة', en: 'Change family times and cancel services', s: R('lock', 'lock', 'never', 'never', 'opt') },
        { key: 'tripAdd', ar: 'يعمل رحلات (إضافة وتعديل وإلغاء)', en: 'Create trips', s: R('lock', 'opt', 'opt', 'never', 'opt') },
        { key: 'tripView', ar: 'يشوف الرحلات', en: 'See trips', s: R('lock', 'opt', 'opt', 'never', 'opt') },
        { key: 'churchpay', ar: 'تغطية الكنيسة لباقي دفع الرحلة', en: 'Church covers the rest of a trip payment', s: R('lock', 'opt', 'opt', 'never', 'lock') },,,
    ] },
    { ar: 'الدروس', en: 'Lessons', rows: [
        { key: 'prep', ar: 'الدروس والأنشطة', en: 'Lessons & activities', s: R('lock', 'lock', 'lock', 'never', 'opt') },
    ] },
    { ar: 'النظام (للأدمن فقط)', en: 'System (admin only)', rows: [
        { key: 'kidscls', ar: 'الأطفال والفصول', en: 'Kids and classes', s: R('lock', 'never', 'never', 'never', 'opt') },
        { key: 'svcs', ar: 'أنواع الخدمات والإعدادات', en: 'Service types and settings', s: R('lock', 'never', 'never', 'never') },
        { key: 'bcast', ar: 'الرسائل الجماعية والنقاط', en: 'Broadcast and points', s: R('lock', 'never', 'never', 'never') },
        { key: 'names', ar: 'الأسماء والتقارير العامة', en: 'Names and overall reports', s: R('lock', 'never', 'never', 'never') },
        { key: 'svctypes', ar: 'أنواع الخدمة', en: 'Service types', s: R('lock', 'never', 'never', 'never', 'lock') },
        { key: 'bdays', ar: 'أعياد الميلاد', en: 'Birthdays', s: R('lock', 'lock', 'lock', 'never', 'lock') },
        // 12 Dec: أب كاهن بلا ✗ — كل صف كان مقفول عليه بقى اختياري.
        { key: 'points', ar: 'النقط والجوائز', en: 'Points and awards', s: R('lock', 'opt', 'opt', 'never', 'opt') },
        { key: 'namesEn', ar: 'الأسماء بالإنجليزي', en: 'English names', s: R('lock', 'never', 'never', 'never', 'opt') },
        { key: 'settings', ar: 'الإعدادات والنسخ', en: 'Settings and backups', s: R('lock', 'never', 'never', 'never', 'opt') },
        { key: 'archive', ar: 'المحذوفات', en: 'Deleted items', s: R('lock', 'never', 'never', 'never', 'opt') },
        { key: 'actlog', ar: 'سجل الحركة', en: 'Activity log', s: R('lock', 'never', 'never', 'never', 'opt') },
        { key: 'retention', ar: 'مدة حفظ الملفات', en: 'File retention', s: R('lock', 'never', 'never', 'never', 'opt') },
    ] },
];
export const ROWS: Row[] = GROUPS.flatMap(g => g.rows);

// Row key -> the key stored in the sheet's perms column. null = the row is decided by the role alone.
export const STORE: Partial<Record<PKey, string>> = {
    viewAtt: 'viewAtt', recAtt: 'recAtt', guardian: 'guardian', notes: 'notes', coins: 'coins',
    kids: 'kids', siblings: 'siblings', fams: 'nurseryFam', assign: 'assign',
    export: 'export', reports: 'reports', follow: 'follow', dcheck: 'dcheck', msgs: 'msgs',
    users: 'users', compaccess: 'comp', prep: 'prep', othersLessons: 'othersLessons', tripAdd: 'tripAdd', tripView: 'tripView', events: 'events', churchpay: 'churchPay', srvatt: 'srvatt', famtimes: 'famtimes', gview: 'gview',
};

export const role4Of = (u: { role?: string; leader?: boolean; priest?: boolean } | null | undefined): Role4 => {
    if (!u) return 'teacher';
    if (u.role === 'admin') return 'admin';
    if (u.role === 'parent') return 'parent';
    if (u.role === 'priest' || u.priest) return 'priest';
    return u.leader ? 'leader' : 'teacher';
};
export const stateOf = (role: Role4, key: PKey): PState => (ROWS.find(r => r.key === key) || { s: R('never', 'never', 'never', 'never') }).s[role];
export const lockedKeys = (role: Role4): PKey[] => ROWS.filter(r => r.s[role] === 'lock').map(r => r.key);
export const optionalKeys = (role: Role4): PKey[] => ROWS.filter(r => r.s[role] === 'opt').map(r => r.key);
export const optionalStore = (role: Role4): string[] => optionalKeys(role).map(k => STORE[k]).filter(Boolean) as string[];
export const lockedStore = (role: Role4): string[] => lockedKeys(role).map(k => STORE[k]).filter(Boolean) as string[];
export const isNever = (role: Role4, key: PKey): boolean => stateOf(role, key) === 'never';
export const isOptional = (role: Role4, key: PKey): boolean => stateOf(role, key) === 'opt';

/** Can this role do `key`? `perms` is the user's stored perms record (sheet column). */
export const canDo = (role: Role4, perms: Record<string, boolean | undefined> | null | undefined, key: PKey): boolean => {
    const st = stateOf(role, key);
    if (st === 'never') return false;
    if (st === 'lock') return true;
    const sk = STORE[key];
    return !!(sk && perms && perms[sk]);
};
/** The perms to store for a user of this role: locked keys plus whichever optional keys are ticked. */
export const buildPerms = (role: Role4, on: Record<string, boolean | undefined> | null | undefined): string[] => {
    const out = new Set<string>(lockedStore(role));
    optionalKeys(role).forEach(k => { const sk = STORE[k]; if (sk && on && on[k]) out.add(sk); });
    return Array.from(out);
};
