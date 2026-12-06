import { AVATAR_FILES } from './manifest';

/** Who the avatar belongs to. Kids use boy/girl; staff and parents use their own pools. */
export type AvatarRole = 'kid' | 'teacher' | 'servant' | 'parent' | 'priest' | 'admin';
export type AvatarSize = '512' | '96' | '40';

const POOL: Record<string, string> = {
    'kid|ولاد': 'boy', 'kid|بنات': 'girl',
    'teacher|ولاد': 'teacher-m', 'teacher|بنات': 'teacher-f',
    'servant|ولاد': 'servant-m', 'servant|بنات': 'servant-f',
    'parent|ولاد': 'parent-m', 'parent|بنات': 'parent-f',
    'priest|ولاد': 'priest', 'priest|بنات': 'priest',
    'admin|ولاد': 'admin-male', 'admin|بنات': 'admin-female',
};

/** Stage slugs the art side uses in its file names (hasana-boy-01.png). */
const STAGE_SLUG: Record<string, string> = {
    'حضانة': 'hasana', 'ابتدائي': 'ebtedai', 'إعدادي': 'eadadi', 'ثانوي': 'thanawy', 'كلية': 'kollia', 'شباب': 'shabab',
};

/** The pool key for a person, or null when the role/sex combination has no art. */
export function poolFor(role: AvatarRole, sex?: string | null, stage?: string | null): string | null {
    const s = String(sex || '');
    // The Sheet writes the singular for a kid ("ولد") and the plural on a family
    // ("ولاد"), so both spellings have to land on the same pool.
    const female = s === 'بنات' || s === 'بنت' || s === 'أنثى' || s === 'f' || s === 'F' || s === 'female';
    const male = s === 'ولاد' || s === 'ولد' || s === 'ذكر' || s === 'm' || s === 'M' || s === 'male';
    // A kid gets the art for his own stage when that stage has been drawn, and the
    // plain boy/girl art otherwise, so a stage without art never loses its face.
    if (role === 'kid' && (female || male) && stage) {
        const slug = STAGE_SLUG[String(stage).trim()];
        if (slug) {
            const sp = slug + '-' + (female ? 'girl' : 'boy');
            if (AVATAR_FILES[sp] && AVATAR_FILES[sp].length) return sp;
        }
    }
    // The priest has one pool. Every other role must know the gender: showing a girl
    // a boy's face is worse than showing her the letter, so unknown falls back.
    const key = role === 'priest' ? 'priest|ولاد' : (role + '|' + (female ? 'بنات' : male ? 'ولاد' : ''));
    const p = POOL[key];
    return p && AVATAR_FILES[p] && AVATAR_FILES[p].length ? p : null;
}

export function poolSize(pool: string | null): number {
    return pool && AVATAR_FILES[pool] ? AVATAR_FILES[pool].length : 0;
}

/** Stable pseudo-random index: the same person always lands on the same avatar. */
export function defaultIndex(seed: string, pool: string | null): number {
    const n = poolSize(pool);
    if (!n) return 0;
    let h = 2166136261;
    const s = String(seed || '');
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return Math.abs(h) % n;
}

/** File name for a pool + index + size, or null when that size was not generated. */
export function avatarFile(pool: string | null, idx: number, size: AvatarSize): string | null {
    if (!pool || !AVATAR_FILES[pool] || !AVATAR_FILES[pool].length) return null;
    const list = AVATAR_FILES[pool];
    const item = list[Math.max(0, Math.min(list.length - 1, idx))];
    return item ? (item[size] || item['96'] || item['512'] || item['40'] || null) : null;
}

/** Public URL for an avatar file. Files live next to the app under avatars/<pool>/. */
export function avatarUrl(pool: string | null, idx: number, size: AvatarSize): string | null {
    const f = avatarFile(pool, idx, size);
    return f ? 'avatars/' + pool + '/' + f : null;
}

/** Index a stored choice should use: the stored one when valid, else the derived default. */
export function resolveIndex(pool: string | null, seed: string, chosen?: number | null): number {
    const n = poolSize(pool);
    if (!n) return 0;
    const c = typeof chosen === 'number' && isFinite(chosen) ? Math.floor(chosen) : -1;
    return c >= 0 && c < n ? c : defaultIndex(seed, pool);
}

/** Which pool a staff row belongs to, from the fields the user list already carries. */
export function staffRole(u: any): AvatarRole {
    if (!u) return 'teacher';
    if (u.role === 'admin') return 'admin';
    if (u.priest) return 'priest';
    if (u.role === 'parent') return 'parent';
    if (u.leader) return 'servant';
    return 'teacher';
}
export function staffSex(u: any): string {
    return String((u && (u.sex || u.leaderSex)) || '');
}
