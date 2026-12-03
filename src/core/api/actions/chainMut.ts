import { T } from '../../i18n/strings';

/** Handler "chainMut". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeChainMutDeps {
    mutChainRef: React.RefObject<Promise<any>>;
}

export function makeChainMut(s: makeChainMutDeps) {
    const { mutChainRef } = s;
    return <T,>(fn: () => Promise<T>): Promise<T> => { const p = mutChainRef.current.then(fn, fn); mutChainRef.current = p.catch(() => null); return p; };
}
