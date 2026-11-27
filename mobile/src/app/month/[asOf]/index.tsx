/**
 * A past month, opened from History (FR-14): the same view as This Month.
 * The file path's [asOf] becomes a URL parameter, read with useLocalSearchParams().
 */
import { Stack, useLocalSearchParams } from 'expo-router';
import { Suspense } from 'react';

import { Loading } from '../../../components/Loading';
import { MonthView } from '../../../components/MonthView';
import { useIndex } from '../../../data/hooks';
import { monthLabel } from '../../../format';

export { ErrorBoundary } from 'expo-router';

export default function MonthScreen() {
  const { asOf } = useLocalSearchParams<{ asOf: string }>();
  return (
    <>
      {/* Sets this screen's header title from inside the screen. */}
      <Stack.Screen options={{ title: monthLabel(asOf) }} />
      <Suspense fallback={<Loading />}>
        <Month asOf={asOf} />
      </Suspense>
    </>
  );
}

function Month({ asOf }: { asOf: string }) {
  const index = useIndex();
  // Opened from History, so show each call's real-price result (FR-15).
  return <MonthView asOf={asOf} isLatest={asOf === index.latest} showOutcomes />;
}
