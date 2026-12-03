import { apiCall } from '../../../core/api/client';

// Server calls for the "auth" feature. Each entry is one Apps Script action; the payload is passed through unchanged.
const call = (action: string) => (payload?: Record<string, unknown>) => apiCall(action, payload);

export const authData = {
    changeLoginEmail: call('changeLoginEmail'),
    changePassword: call('changePassword'),
    guardianEmailCheck: call('guardianEmailCheck'),
    login: call('login'),
    logout: call('logout'),
    ownerForgot: call('ownerForgot'),
    ownerReset: call('ownerReset'),
    resetPassword: call('resetPassword'),
    selfDelete: call('selfDelete'),
    session: call('session'),
};
