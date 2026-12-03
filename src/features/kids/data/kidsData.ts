import { apiCall } from '../../../core/api/client';

// Server calls for the "kids" feature. Each entry is one Apps Script action; the payload is passed through unchanged.
const call = (action: string) => (payload?: Record<string, unknown>) => apiCall(action, payload);

export const kidsData = {
    addKid: call('addKid'),
    bulkDelete: call('bulkDelete'),
    deleteKid: call('deleteKid'),
    editKid: call('editKid'),
    greqAdminAdd: call('greqAdminAdd'),
    greqAnswer: call('greqAnswer'),
    greqList: call('greqList'),
    guardianClaimKid: call('guardianClaimKid'),
    guardianKidSearch: call('guardianKidSearch'),
    guardianSibMatch: call('guardianSibMatch'),
    unlinkSibling: call('unlinkSibling'),
};
