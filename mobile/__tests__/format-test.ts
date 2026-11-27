import { capitalize, dayLabel, monthLabel, plural } from '../src/format';

it('formats dates without time-zone surprises', () => {
  expect(monthLabel('2024-06-30')).toBe('Jun 2024');
  expect(monthLabel('2024-07-01')).toBe('Jul 2024'); // new Date() would say June in US time zones
  expect(dayLabel('2024-07-31')).toBe('31 Jul 2024');
  expect(() => monthLabel('June 2024')).toThrow();
});

it('capitalizes and pluralizes', () => {
  expect(capitalize('tightening')).toBe('Tightening');
  expect(plural(1, 'round')).toBe('1 round');
  expect(plural(3, 'round')).toBe('3 rounds');
});
