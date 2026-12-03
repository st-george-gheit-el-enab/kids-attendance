
import type { T } from '../../../../core/i18n/strings';
import type { Session } from '../../../auth/domain/session';
import type { Question } from '../competitions';

/** Handler "saveQuestion". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeSaveQuestionDeps {
    chainMut: <T>(fn: () => Promise<T>) => Promise<T>;
    qForm: { id: string | null; cat: string; q: string; choices: string[]; answer: number; round: number; pts: number; diff: number; } | null;
    runMut: (action: string, payload: Record<string, unknown>, resyncOnFail?: boolean) => Promise<any | null>;
    session: Session | null;
    setQForm: (value: React.SetStateAction<{ id: string | null; cat: string; q: string; choices: string[]; answer: number; round: number; pts: number; diff: number; } | null>) => void;
    setQuestions: (value: React.SetStateAction<Question[]>) => void;
}

export function makeSaveQuestion(s: makeSaveQuestionDeps) {
    const { chainMut, qForm, runMut, session, setQForm, setQuestions } = s;
    return async () => {
        if (!qForm || !qForm.q.trim()) return;
        // The system picks where the correct answer sits: shuffle the
        // choices, then record where the marked one landed.
        const pairs = qForm.choices.map((text, ci) => ({ text, correct: ci === qForm.answer }));
        for (let i = pairs.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const tmp = pairs[i]; pairs[i] = pairs[j]; pairs[j] = tmp; }
        const choices = pairs.map(x => x.text);
        const answer = pairs.findIndex(x => x.correct);
        // Numbers are system-assigned: a new question gets a random one,
        // an edited question keeps the number it already had.
        const round = qForm.id ? (qForm.round || 1) : 1 + Math.floor(Math.random() * 99);
        const pts = Math.max(1, Math.min(1000, qForm.pts || 5));
        const diff = Math.max(1, Math.min(3, qForm.diff || 1));
        const qid = qForm.id, qcat = qForm.cat, qtext = qForm.q.trim();
        if (qid) {
            setQuestions(qs => qs.map(x => x.id === qid ? { ...x, cat: qcat, q: qtext, choices, answer, round, pts, diff } : x));
            setQForm(null);
            if (session) { const r = await chainMut(() => runMut('questionEdit', { id: qid, cat: qcat, q: qtext, choices, answer, round, pts, diff })); if (!r) return; }
            return;
        } else if (session) {
            const r = await runMut('questionAdd', { cat: qcat, q: qtext, choices, answer, round, pts, diff });
            if (!r) return;
            setQuestions(qs => [...qs, { id: r.id || 'q' + Date.now().toString(36), cat: qcat, q: qtext, choices, answer, round, pts, diff }]);
        } else {
            const id = 'q' + Date.now().toString(36);
            setQuestions(qs => [...qs, { id, cat: qcat, q: qtext, choices, answer, round, pts, diff }]);
        }
        setQForm(null);
    };
}
