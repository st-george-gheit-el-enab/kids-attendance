

export type Lang = 'ar' | 'en';

export type Role = 'servant' | 'admin' | 'parent' | 'priest';

export interface Session { token: string; username: string; name: string; nameEn?: string; role: Role; cls: string | null; perms: Record<string, boolean>; mustChange: boolean; leader?: boolean; leaderStage?: string; leaderSex?: string; priest?: boolean }

// Owner account: no other admin may edit, delete, block or change it (enforced on the server too).
// WHO the owner is comes from the server (the users tab marks him), never from this repo.
let ownerName = '';
export const setOwnerUsername = (v: string | undefined | null) => { ownerName = String(v || '').trim().toLowerCase(); };
export const getOwnerUsername = () => ownerName;
export const isOwnerUsername = (v: string | undefined | null) => !!ownerName && String(v || '').trim().toLowerCase() === ownerName;
export const ownerLockedFor = (targetId: string, me: string | undefined): boolean => isOwnerUsername(targetId) && !isOwnerUsername(me);
