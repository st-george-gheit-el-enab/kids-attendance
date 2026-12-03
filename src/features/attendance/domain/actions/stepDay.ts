

/** Handler "stepDay". It uses the feature's data calls; everything else it needs is passed in by the shell (app/App.tsx). */
export interface makeStepDayDeps {
    isPast: boolean;
    pastDates: string[];
    setViewDate: (value: React.SetStateAction<string>) => void;
    viewDate: string;
}

export function makeStepDay(s: makeStepDayDeps) {
    const { isPast, pastDates, setViewDate, viewDate } = s;
    return (dir: 1 | -1) => {
        if (!isPast) { if (dir === -1 && pastDates.length) setViewDate(pastDates[pastDates.length - 1]); return; }
        const i = pastDates.indexOf(viewDate);
        if (dir === -1 && i > 0) setViewDate(pastDates[i - 1]);
        if (dir === 1) { if (i < pastDates.length - 1) setViewDate(pastDates[i + 1]); else setViewDate(''); }
    };
}
