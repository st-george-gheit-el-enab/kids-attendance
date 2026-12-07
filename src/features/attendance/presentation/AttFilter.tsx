import React from 'react';
import type { Lang } from '../../auth/domain/session';
import type { FSec } from '../domain/attendance';
import { FilterBlock } from '../../../core/ui/FilterBlock';

// One filter surface for every screen: the users-screen shape (a row of multi-select dropdowns,
// one removable chip per choice). The layout lives in core/ui/FilterBlock, so screens never
// carry their own filter markup.
export function AttFilter({ lang, secs, testid }: { lang: Lang; secs: FSec[]; testid: string }) {
    return <FilterBlock lang={lang} secs={secs} testid={testid} />;
}
