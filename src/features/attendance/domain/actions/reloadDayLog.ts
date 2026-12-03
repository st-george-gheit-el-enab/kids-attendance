import { attendanceData } from '../../data/attendanceData';
import type { Session } from '../../../auth/domain/session';

/** Handler "reloadDayLog". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeReloadDayLogDeps {
    dayLogDate: string;
    flashErr: (key: string) => void;
    session: Session | null;
    setDlData: (r: any) => void;
}

export function makeReloadDayLog(s: makeReloadDayLogDeps) {
    const { dayLogDate, flashErr, session, setDlData } = s;
    return () => { if (session && session.role !== 'parent') attendanceData.dayLog({ token: session.token, date: dayLogDate }).then(r => { if (r && r.ok) setDlData(r); else flashErr('connErr'); }).catch(() => { flashErr('connErr'); }); };
}
