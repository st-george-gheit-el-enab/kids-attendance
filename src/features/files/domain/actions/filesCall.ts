import { apiCall } from '../../../../core/api/client';
import type { Session } from '../../../auth/domain/session';

/** Handler "filesCall". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeFilesCallDeps {
    session: Session | null;
}

export function makeFilesCall(s: makeFilesCallDeps) {
    const { session } = s;
    return (a: string, p?: Record<string, unknown>) => apiCall(a, { token: session ? session.token : '', ...((a === 'fileList' || a === 'fileDays') ? { _bg: true } : {}), ...(p || {}) });
}
