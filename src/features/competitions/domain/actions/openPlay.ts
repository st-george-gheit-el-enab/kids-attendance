
import type { Question } from '../competitions';

/** Handler "openPlay". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeOpenPlayDeps {
    setCompTab: (value: React.SetStateAction<"board" | "subs" | "bank" | "play">) => void;
    setOpenComp: (value: React.SetStateAction<string | null>) => void;
    setQuizCat: (value: React.SetStateAction<string>) => void;
    setQuizCur: (value: React.SetStateAction<Question | null>) => void;
    setQuizDiff: (value: React.SetStateAction<number>) => void;
    setQuizFailed: (value: React.SetStateAction<boolean>) => void;
    setQuizQueue: (value: React.SetStateAction<Question[]>) => void;
    setQuizRevealed: (value: React.SetStateAction<boolean>) => void;
    setQuizShown: (value: React.SetStateAction<number>) => void;
    setQuizTotal: (value: React.SetStateAction<number>) => void;
}

export function makeOpenPlay(s: makeOpenPlayDeps) {
    const { setCompTab, setOpenComp, setQuizCat, setQuizCur, setQuizDiff, setQuizFailed, setQuizQueue, setQuizRevealed, setQuizShown, setQuizTotal } = s;
    return (cid: string) => { setOpenComp(cid); setCompTab('play'); setQuizCat(''); setQuizDiff(0); setQuizQueue([]); setQuizCur(null); setQuizShown(0); setQuizTotal(0); setQuizRevealed(false); setQuizFailed(false); };
}
