

/** Handler "closeAlertDetail". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeCloseAlertDetailDeps {
    alertFromBell: boolean;
    setAlertFromBell: (value: React.SetStateAction<boolean>) => void;
    setAlertOpenKey: (value: React.SetStateAction<string>) => void;
    setNotifOpen: (value: React.SetStateAction<boolean>) => void;
}

export function makeCloseAlertDetail(s: makeCloseAlertDetailDeps) {
    const { alertFromBell, setAlertFromBell, setAlertOpenKey, setNotifOpen } = s;
    return () => { setAlertOpenKey(''); if (alertFromBell) { setAlertFromBell(false); setNotifOpen(true); } };
}
