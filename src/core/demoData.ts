

export const BDAY_DAYS: Record<string, number> = { k6: 2, k8: 5, k1: 21, k15: 30, k4: 46, k19: 49 };

export const FAKE_HYMNS = [
    { id: 'h1', name: 'تيشوري' },
    { id: 'h2', name: 'أبنوس اوشي' },
    { id: 'h3', name: 'آف نان نان' },
    { id: 'h4', name: 'مرد مزمور التسبحة' },
    { id: 'h5', name: 'أليلويا فاي بيهوي' },
];

export const FAKE_PROG: Record<string, string[]> = { k1: ['h1', 'h2'], k2: ['h1'], k4: ['h1', 'h2', 'h3'], k7: ['h2'], k9: ['h1', 'h4'] };

export const INIT_AUDIT = [
    { ar: 'المسؤول حظر مونا فؤاد', en: 'Admin blocked Mona Fouad', when: { ar: '24 نوفمبر، 1:10 م', en: 'Nov 24, 1:10 PM' } },
    { ar: 'المسؤول غيّر صلاحية كيرلس عماد لـ تحضير بس', en: 'Admin set Kirollos Emad to attendance only', when: { ar: '22 نوفمبر، 7:45 م', en: 'Nov 22, 7:45 PM' } },
    { ar: 'المسؤول أضاف مريم سامي كأستاذة', en: 'Admin added Mariam Samy as a teacher', when: { ar: '20 نوفمبر، 6:00 م', en: 'Nov 20, 6:00 PM' } },
];
