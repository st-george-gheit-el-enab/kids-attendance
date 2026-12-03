import { apiCall } from '../../../core/api/client';

// Server calls for the "staff" feature. Each entry is one Apps Script action; the payload is passed through unchanged.
const call = (action: string) => (payload?: Record<string, unknown>) => apiCall(action, payload);

export const staffData = {
    addUser: call('addUser'),
    setAlertThreshold: call('setAlertThreshold'),
    setLeader: call('setLeader'),
};
