import { Mark } from '../attendance';

/** Handler "mark". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeMarkDeps {
    isPast: boolean;
    marksDirtyRef: React.RefObject<boolean>;
    setMarks: (value: React.SetStateAction<Record<string, Mark>>) => void;
    setQueued: (value: React.SetStateAction<boolean>) => void;
    setSaved: (value: React.SetStateAction<boolean>) => void;
}

export function makeMark(s: makeMarkDeps) {
    const { isPast, marksDirtyRef, setMarks, setQueued, setSaved } = s;
    return (id: string, v: Mark) => { if (isPast) return; marksDirtyRef.current = true; setMarks(m => ({ ...m, [id]: m[id] === v ? null : v })); setSaved(false); setQueued(false); };
}
