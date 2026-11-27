/**
 * This Month (FR-4 to FR-7): the latest rebalance (O3: Jun 2024).
 *
 * The <Suspense> boundary shows <Loading /> while index.json loads; once it has,
 * <LatestMonth> renders with the data already there.
 */
import { Suspense } from 'react';

import { Loading } from '../../components/Loading';
import { MonthView } from '../../components/MonthView';
import { useIndex } from '../../data/hooks';

// If anything below throws (e.g. a data error), Expo Router shows its error
// screen with a "Retry" button instead of crashing the app.
export { ErrorBoundary } from 'expo-router';

export default function ThisMonthScreen() {
  return (
    <Suspense fallback={<Loading />}>
      <LatestMonth />
    </Suspense>
  );
}

function LatestMonth() {
  const index = useIndex();
  return <MonthView asOf={index.latest} isLatest />;
}
