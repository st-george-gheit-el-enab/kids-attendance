

export type Lang = 'ar' | 'en';

export type Role = 'servant' | 'admin' | 'parent' | 'priest';

export interface Session { token: string; username: string; name: string; nameEn?: string; role: Role; cls: string | null; perms: Record<string, boolean>; mustChange: boolean; leader?: boolean; leaderStage?: string; leaderSex?: string; priest?: boolean }

// Owner account: no other admin may edit, delete, block or change it (enforced on the server too).
export const OWNER_USERNAME = 'beshoy.atwan@gmail.com';

export const ownerLockedFor = (targetId: string, me: string | undefined): boolean => String(targetId || '').trim().toLowerCase() === OWNER_USERNAME && String(me || '').trim().toLowerCase() !== OWNER_USERNAME;
