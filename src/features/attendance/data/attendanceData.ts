import { apiCall } from '../../../core/api/client';

// Server calls for the "attendance" feature. Each entry is one Apps Script action; the payload is passed through unchanged.
const call = (action: string) => (payload?: Record<string, unknown>) => apiCall(action, payload);

export const attendanceData = {
    ackAbsence: call('ackAbsence'),
    bootstrap: call('bootstrap'),
    dayLog: call('dayLog'),
    exportReport: call('exportReport'),
    kidDay: call('kidDay'),
    retentionPreview: call('retentionPreview'),
    saveAttendance: call('saveAttendance'),
    schedSet: call('schedSet'),
    setHymnAtt: call('setHymnAtt'),
    setHymnGroup: call('setHymnGroup'),
    srvAttList: call('srvAttList'),
};
