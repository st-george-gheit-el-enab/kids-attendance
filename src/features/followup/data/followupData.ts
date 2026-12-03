import { apiCall } from '../../../core/api/client';

// Server calls for the "followup" feature. Each entry is one Apps Script action; the payload is passed through unchanged.
const call = (action: string) => (payload?: Record<string, unknown>) => apiCall(action, payload);

export const followupData = {
    addrSet: call('addrSet'),
    addrStatus: call('addrStatus'),
    alertDecide: call('alertDecide'),
    followAdd: call('followAdd'),
    followDel: call('followDel'),
    followEdit: call('followEdit'),
    followLoad: call('followLoad'),
    followSet: call('followSet'),
};
