/**
 * Shares the PM's feedback with every screen, the same way ProfileContext
 * shares the profile. Each change is saved to the device first, then shown.
 */
import { createContext, use, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';

import type { ISODate, Ticker } from '../data/types';
import {
  clearAllFeedback,
  feedbackKey,
  loadFeedback,
  storeFeedback,
  type Feedback,
  type FeedbackMap,
} from './feedback';

interface FeedbackContextValue {
  all: FeedbackMap;
  get: (asOf: ISODate, ticker: Ticker) => Feedback | null;
  save: (feedback: Feedback) => Promise<void>;
  remove: (asOf: ISODate, ticker: Ticker) => Promise<void>;
  clearAll: () => Promise<void>;
}

const FeedbackContext = createContext<FeedbackContextValue | null>(null);

export function FeedbackProvider({ children }: { children: ReactNode }) {
  const [all, setAll] = useState<FeedbackMap>({});

  useEffect(() => {
    let cancelled = false;
    loadFeedback()
      .catch((error) => {
        console.warn('Could not read saved feedback.', error);
        return {};
      })
      .then((saved) => {
        if (!cancelled) setAll(saved);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const get = useCallback(
    (asOf: ISODate, ticker: Ticker) => all[feedbackKey(asOf, ticker)] ?? null,
    [all],
  );

  const save = useCallback(
    async (feedback: Feedback) => {
      const next = { ...all, [feedbackKey(feedback.as_of, feedback.ticker)]: feedback };
      await storeFeedback(next);
      setAll(next);
    },
    [all],
  );

  const remove = useCallback(
    async (asOf: ISODate, ticker: Ticker) => {
      const next = { ...all };
      delete next[feedbackKey(asOf, ticker)];
      await storeFeedback(next);
      setAll(next);
    },
    [all],
  );

  const clearAll = useCallback(async () => {
    await clearAllFeedback();
    setAll({});
  }, []);

  const value = useMemo(() => ({ all, get, save, remove, clearAll }), [all, get, save, remove, clearAll]);
  return <FeedbackContext value={value}>{children}</FeedbackContext>;
}

export function useFeedback(): FeedbackContextValue {
  const value = use(FeedbackContext);
  if (!value) throw new Error('useFeedback() must be used inside <FeedbackProvider>.');
  return value;
}
