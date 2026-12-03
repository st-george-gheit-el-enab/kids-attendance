import { Kid } from '../../../kids/domain/kid';
import { competitionsData } from '../../data/competitionsData';
import type { Session } from '../../../auth/domain/session';

/** Handler "clearCoins". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeClearCoinsDeps {
    coinBusy: boolean;
    flashErr: (key: string) => void;
    session: Session | null;
    setCoinBusy: (value: React.SetStateAction<boolean>) => void;
    setKids: (value: React.SetStateAction<Kid[]>) => void;
    setSelectedKid: (value: React.SetStateAction<Kid | null>) => void;
    refresh: (bg?: boolean) => void;
}

export function makeClearCoins(s: makeClearCoinsDeps) {
    const { coinBusy, flashErr, session, setCoinBusy, setKids, setSelectedKid } = s;
    return async (kid: Kid, reason: string): Promise<'ok' | 'changed' | 'fail'> => {
        if (coinBusy) return 'fail';
        setCoinBusy(true);
        try {
            if (session) {
                const shown = kid.coins || 0;
                const r = await competitionsData.addCoins({ token: session.token, code: kid.id, delta: -shown, reason, expected: shown }).catch(() => null);
                if (r && !r.ok && r.error === 'balance_changed') {
                    const fb = Number(r.coins || 0);
                    setKids(ks => ks.map(x => x.id === kid.id ? { ...x, coins: fb } : x));
                    setSelectedKid(k => k && k.id === kid.id ? { ...k, coins: fb } : k);
                    return 'changed';
                }
                if (!r || !r.ok) { flashErr(r && String(r.error).indexOf('no_perm') === 0 ? 'noPermGen' : r && r.error === 'insufficient_coins' ? 'coinsNoFunds' : 'connErr'); s.refresh(true); return 'fail'; }
                setKids(ks => ks.map(x => x.id === kid.id ? { ...x, coins: r.coins } : x));
                setSelectedKid(k => k && k.id === kid.id ? { ...k, coins: r.coins } : k);
                return 'ok';
            }
            setKids(ks => ks.map(x => x.id === kid.id ? { ...x, coins: 0 } : x));
            setSelectedKid(k => k && k.id === kid.id ? { ...k, coins: 0 } : k);
            return 'ok';
        } finally { setCoinBusy(false); }
    };
}
