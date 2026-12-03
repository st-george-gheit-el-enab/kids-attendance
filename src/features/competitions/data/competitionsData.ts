import { apiCall } from '../../../core/api/client';

// Server calls for the "competitions" feature. Each entry is one Apps Script action; the payload is passed through unchanged.
const call = (action: string) => (payload?: Record<string, unknown>) => apiCall(action, payload);

export const competitionsData = {
    addCoins: call('addCoins'),
    compRestart: call('compRestart'),
    compRoundList: call('compRoundList'),
    compRoundResults: call('compRoundResults'),
    compRunDelete: call('compRunDelete'),
    compSubscribe: call('compSubscribe'),
    compUnsubscribe: call('compUnsubscribe'),
    qcatAdd: call('qcatAdd'),
    qcatDelete: call('qcatDelete'),
    qcatEdit: call('qcatEdit'),
    quizAnswer: call('quizAnswer'),
    quizClaim: call('quizClaim'),
    quizTimeout: call('quizTimeout'),
};
