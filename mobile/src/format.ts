/**
 * Formatting helpers.
 *
 * Dates are parsed by hand on purpose: `new Date('2024-07-01')` means midnight UTC,
 * which in US time zones is still June 30, so the month would display wrong.
 */
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function parts(isoDate: string): { year: number; month: number; day: number } {
  const [year, month, day] = isoDate.split('-').map(Number);
  if (!year || !month || !day) throw new Error(`Not a YYYY-MM-DD date: ${isoDate}`);
  return { year, month, day };
}

/** "2024-06-30" → "Jun 2024" */
export function monthLabel(isoDate: string): string {
  const { year, month } = parts(isoDate);
  return `${MONTHS[month - 1]} ${year}`;
}

/** "2024-06-30" → "30 Jun 2024" */
export function dayLabel(isoDate: string): string {
  const { year, month, day } = parts(isoDate);
  return `${day} ${MONTHS[month - 1]} ${year}`;
}

/** "tightening" → "Tightening" */
export function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** 1 → "1 round", 3 → "3 rounds" */
export function plural(n: number, word: string): string {
  return `${n} ${word}${n === 1 ? '' : 's'}`;
}
