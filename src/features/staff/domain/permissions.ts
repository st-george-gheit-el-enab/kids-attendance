

export interface Perms { viewAtt: boolean; recAtt: boolean; guardian: boolean; notes: boolean; export: boolean; users: boolean; msgs: boolean; coins: boolean; comp: boolean; nurseryFam?: boolean; siblings?: boolean; prep?: boolean; othersLessons?: boolean; events?: boolean; churchPay?: boolean; srvatt?: boolean }

export const NO_PERMS: Perms = { viewAtt: false, recAtt: false, guardian: false, notes: false, export: false, users: false, msgs: false, coins: false, comp: false };

export const ALL_PERMS: Perms = { viewAtt: true, recAtt: true, guardian: true, notes: true, export: true, users: true, msgs: true, coins: true, comp: true, nurseryFam: true, siblings: true, prep: true, othersLessons: true, events: true, churchPay: true, srvatt: true };

export const SERVANT_PERMS: Perms = { ...NO_PERMS, viewAtt: true, recAtt: true };

export interface SrvUser { nameEnMissing?: boolean; id: string; staffId?: string; phone?: string; sex?: string; dob?: string; name: { ar: string; en: string }; cls: string | null; full: boolean; blocked: boolean; perms: Perms; role?: string; kid?: string; email?: string; leader?: boolean; leaderStage?: string; leaderSex?: string; priest?: boolean; act?: { marks: number; last: string } }

export const INIT_USERS: SrvUser[] = [
    { id: 'u1', name: { ar: 'بشوي عادل', en: 'Beshoy Adel' }, cls: 'sky', full: false, blocked: false, perms: { ...SERVANT_PERMS }, email: 'beshoy.demo@mail.com' },
    { id: 'u2', name: { ar: 'مريم سامي', en: 'Mariam Samy' }, cls: 'mint', full: false, blocked: false, perms: { ...SERVANT_PERMS, guardian: true }, email: 'mariam.demo@mail.com' },
    { id: 'u3', name: { ar: 'كيرلس عماد', en: 'Kirollos Emad' }, cls: 'yellow', full: false, blocked: false, perms: { ...SERVANT_PERMS }, email: 'kirollos.demo@mail.com' },
    { id: 'u4', name: { ar: 'مونا فؤاد', en: 'Mona Fouad' }, cls: 'purple', full: false, blocked: true, perms: { ...NO_PERMS } },
    { id: 'u5', name: { ar: 'أبونا / المسؤول', en: 'Fr. / Admin' }, cls: null, full: true, blocked: false, perms: { ...ALL_PERMS } },
];

export interface Lesson { id: string; title: { ar: string; en: string }; cls: string | null; date: { ar: string; en: string }; prep: { ar: string; en: string }; done: boolean }

export const INIT_LESSONS: Lesson[] = [
    { id: 'l1', title: { ar: 'درس: العبرانيين في أرض مصر', en: 'Lesson: The Hebrews in Egypt' }, cls: 'sky', date: { ar: 'الجمعة 27 نوفمبر', en: 'Friday, Nov 27' }, prep: { ar: 'هات صور موسى النبي + نشيد الافتتاح', en: 'Bring Moses pictures + opening hymn' }, done: true },
    { id: 'l2', title: { ar: 'نشاط: ألعاب روحية', en: 'Activity: spiritual games' }, cls: 'mint', date: { ar: 'الجمعة 27 نوفمبر', en: 'Friday, Nov 27' }, prep: { ar: 'تجهيز كروت الأسئلة', en: 'Prepare question cards' }, done: false },
    { id: 'l3', title: { ar: 'درس: التوبة', en: 'Lesson: repentance' }, cls: 'yellow', date: { ar: 'الجمعة 4 ديسمبر', en: 'Friday, Dec 4' }, prep: { ar: 'قراءة الدرس + تحضير مثال العشار', en: 'Read the lesson + prepare the example' }, done: false },
    { id: 'l4', title: { ar: 'رحلة: مزار مار جرجس', en: 'Trip: St. George shrine' }, cls: null, date: { ar: 'الجمعة 11 ديسمبر', en: 'Friday, Dec 11' }, prep: { ar: 'حجز الأتوبيس وقائمة الأسماء', en: 'Book the bus and the name list' }, done: false },
];
