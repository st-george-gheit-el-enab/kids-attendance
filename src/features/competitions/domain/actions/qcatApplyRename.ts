
import type { Question } from '../competitions';

/** Handler "qcatApplyRename". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeQcatApplyRenameDeps {
    bankCat: string;
    setBankCat: (value: React.SetStateAction<string>) => void;
    setQcatEditName: (value: React.SetStateAction<string | null>) => void;
    setQcats: (value: React.SetStateAction<string[]>) => void;
    setQuestions: (value: React.SetStateAction<Question[]>) => void;
}

export function makeQcatApplyRename(s: makeQcatApplyRenameDeps) {
    const { bankCat, setBankCat, setQcatEditName, setQcats, setQuestions } = s;
    return (oldN: string, name: string) => {
        setQcats(cs => cs.map(x => x === oldN ? name : x));
        setQuestions(qs => qs.map(q => q.cat === oldN ? { ...q, cat: name } : q));
        if (bankCat === oldN) setBankCat(name);
        setQcatEditName(null);
    };
}
