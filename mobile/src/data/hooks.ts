/**
 * React hooks that screens use to read data (approved style: React 19 `use()` + Suspense).
 *
 * How it works:
 * - `use(promise)` returns the promise's value if it has already resolved.
 * - If it hasn't, React pauses ("suspends") this component and shows the
 *   `fallback` of the nearest <Suspense> above it (e.g. a spinner). When the
 *   promise resolves, React renders the component again and `use()` returns the data.
 * - If the promise rejects, the error goes to the nearest error boundary
 *   (in Expo Router, a route file can export an `ErrorBoundary` component).
 *
 * So a screen can be written as if the data were always there:
 *
 *   function MonthScreen({ asOf }) {
 *     const month = useMonth(asOf);   // no loading/error checks needed here
 *     return <Text>{month.as_of}</Text>;
 *   }
 *
 * and its parent decides what loading looks like:
 *
 *   <Suspense fallback={<ActivityIndicator />}>
 *     <MonthScreen asOf="2024-06-30" />
 *   </Suspense>
 *
 * This only works because repository.ts returns the SAME promise for the same
 * request every time (it caches the promise itself).
 */
import { use } from 'react';

import { getIndex, getMonth } from './repository';
import type { IndexFile, ISODate, MonthFile, MonthSummary } from './types';

export function useIndex(): IndexFile {
  return use(getIndex());
}

export function useMonth(asOf: ISODate): MonthFile {
  return use(getMonth(asOf));
}

/** The summary of one month from the index (no month file needed). */
export function useMonthSummary(asOf: ISODate): MonthSummary {
  const index = useIndex();
  const summary = index.months.find((m) => m.as_of === asOf);
  if (!summary) throw new Error(`Month ${asOf} is not in index.json`);
  return summary;
}
