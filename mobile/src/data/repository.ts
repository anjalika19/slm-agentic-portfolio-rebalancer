/**
 * The app's only way to get data (PRD TR-5).
 *
 * Every function returns a Promise, exactly as if it were calling a server.
 * Today the data is bundled inside the app; if a real backend ever exists, only
 * this file changes (e.g. `fetch('/api/months/' + asOf)`), not the screens.
 *
 * Two important properties:
 *
 * 1. Lazy: a month file is only turned into a JavaScript object the first time
 *    someone asks for that month (see month-loaders.generated.ts).
 *
 * 2. Cached as Promises: asking twice for the same month returns the SAME Promise
 *    object, not just equal data. React's `use()` (see hooks.ts) needs this; if it
 *    received a new Promise on every render it would suspend forever.
 */
import { monthLoaders } from './month-loaders.generated';
import type { IndexFile, ISODate, MonthFile } from './types';

/** Must match SCHEMA_VERSION in scripts/mobile/build_mobile_data.py. */
export const SCHEMA_VERSION = 1;

let indexPromise: Promise<IndexFile> | null = null;
const monthPromises = new Map<ISODate, Promise<MonthFile>>();

/** Fail loudly if the data was built by a different version of the script. */
function checkSchema<T extends { schema_version: number }>(data: T, file: string): T {
  if (data.schema_version !== SCHEMA_VERSION) {
    throw new Error(
      `${file} has schema_version ${data.schema_version}, but the app expects ${SCHEMA_VERSION}. ` +
        'Re-run scripts/mobile/build_mobile_data.py or update src/data/types.ts.',
    );
  }
  return data;
}

/** The small summary file: every month's labels, why-lines and scorecard. */
export function getIndex(): Promise<IndexFile> {
  // `??=` means "assign only if it's still null", so the file is loaded once.
  // Promise.resolve().then(...) runs the require on the next tick, like a real
  // request would, instead of blocking the caller.
  indexPromise ??= Promise.resolve().then(() =>
    checkSchema(require('../../assets/data/index.json') as IndexFile, 'index.json'),
  );
  return indexPromise;
}

/** One month's full detail: debate threads, Phase-1 views, evidence, raw events. */
export function getMonth(asOf: ISODate): Promise<MonthFile> {
  const cached = monthPromises.get(asOf);
  if (cached) return cached;

  const load = monthLoaders[asOf];
  if (!load) {
    // Not cached, so a typo in a date doesn't get remembered as a failure.
    return Promise.reject(new Error(`No data for month ${asOf}`));
  }
  const promise = Promise.resolve().then(() => checkSchema(load(), `months/${asOf}.json`));
  monthPromises.set(asOf, promise);
  return promise;
}

/** Every month that has a detail file, oldest first. */
export function availableMonths(): ISODate[] {
  return Object.keys(monthLoaders).sort();
}
