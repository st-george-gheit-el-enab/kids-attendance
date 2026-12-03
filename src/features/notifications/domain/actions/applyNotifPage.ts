import { sortNotes } from '../notes';

/** Handler "applyNotifPage". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeApplyNotifPageDeps {
    setNotifs: (value: React.SetStateAction<{ items: { id: string; type: string; title: string; body: string; at: string; read: boolean; }[]; unread: number; more?: boolean; }>) => void;
}

export function makeApplyNotifPage(s: makeApplyNotifPageDeps) {
    const { setNotifs } = s;
    return (r: any) => setNotifs(prev => { const have: Record<string, boolean> = {}; prev.items.forEach(x => { have[x.id] = true; }); return { items: sortNotes([...prev.items, ...(r.items || []).filter((x: any) => !have[x.id])]), unread: r.unread || 0, more: !!r.more }; });
}
