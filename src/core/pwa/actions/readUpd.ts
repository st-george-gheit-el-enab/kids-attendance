

/** Handler "readUpd". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeReadUpdDeps {
    setUpdNote: (value: React.SetStateAction<boolean>) => void;
}

export function makeReadUpd(s: makeReadUpdDeps) {
    const { setUpdNote } = s;
    return () => { setUpdNote(false); try { localStorage.removeItem('att.upd.unread'); } catch { /* ignore */ } };
}
