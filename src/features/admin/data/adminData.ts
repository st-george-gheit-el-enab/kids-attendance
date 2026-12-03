import { apiCall } from '../../../core/api/client';

// Server calls for the "admin" feature. Each entry is one Apps Script action; the payload is passed through unchanged.
const call = (action: string) => (payload?: Record<string, unknown>) => apiCall(action, payload);

export const adminData = {
    archList: call('archList'),
    archPurge: call('archPurge'),
    archRestore: call('archRestore'),
    deleteServiceType: call('deleteServiceType'),
    editServiceType: call('editServiceType'),
};
