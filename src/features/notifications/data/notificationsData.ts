import { apiCall } from '../../../core/api/client';

// Server calls for the "notifications" feature. Each entry is one Apps Script action; the payload is passed through unchanged.
const call = (action: string) => (payload?: Record<string, unknown>) => apiCall(action, payload);

export const notificationsData = {
    notifList: call('notifList'),
    notifRead: call('notifRead'),
};
