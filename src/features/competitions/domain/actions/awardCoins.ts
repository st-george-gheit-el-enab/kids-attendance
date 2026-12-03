import { Kid } from '../../../kids/domain/kid';
import type { Session } from '../../../auth/domain/session';

/** Handler "awardCoins". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeAwardCoinsDeps {
    coinBusy: boolean;
    runMut: (action: string, payload: Record<string, unknown>, resyncOnFail?: boolean) => Promise<any | null>;
    session: Session | null;
    setCoinBusy: (value: React.SetStateAction<boolean>) => void;
    setKids: (value: React.SetStateAction<Kid[]>) => void;
    setSelectedKid: (value: React.SetStateAction<Kid | null>) => void;
}

export function makeAwardCoins(s: makeAwardCoinsDeps) {
    const { coinBusy, runMut, session, setCoinBusy, setKids, setSelectedKid } = s;
    return async (kid: Kid, delta: number, reason: string): Promise<boolean> => {
        if (coinBusy) return false;
        setCoinBusy(true);
        try {
            if (session) {
                const r = await runMut('addCoins', { code: kid.id, delta, reason });
                if (!r) return false;
                setKids(ks => ks.map(x => x.id === kid.id ? { ...x, coins: r.coins } : x));
                setSelectedKid(k => k && k.id === kid.id ? { ...k, coins: r.coins } : k);
                return true;
            }
            const nv = Math.max(0, (kid.coins || 0) + delta);
            setKids(ks => ks.map(x => x.id === kid.id ? { ...x, coins: nv } : x));
            setSelectedKid(k => k && k.id === kid.id ? { ...k, coins: nv } : k);
            return true;
        } finally { setCoinBusy(false); }
    };
}
