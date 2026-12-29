import { expect, test } from 'vitest';
import { addDays, dayFromHash, toKey, weekOf } from '../src/lib/dates.js';
import { isOnDay, progress, withDone } from '../src/lib/tasks.js';

test('days use the local calendar, even just after midnight', () => {
  expect(toKey(new Date(2026, 0, 5, 0, 1))).toBe('2026-01-05');
  expect(toKey(new Date(2026, 11, 31, 23, 59))).toBe('2026-12-31');
});

test('addDays crosses months, years and leap days', () => {
  expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
  expect(addDays('2028-03-01', -1)).toBe('2028-02-29');
});

test('a week runs Monday to Sunday', () => {
  const week = weekOf('2026-12-29');
  expect(week[0]).toBe('2026-12-28');
  expect(week[6]).toBe('2027-01-03');
  expect(weekOf('2027-01-03')).toEqual(week);
});

test('the address gives a day only when it holds a real one', () => {
  expect(dayFromHash('#2026-12-30')).toBe('2026-12-30');
  expect(dayFromHash('')).toBe(null);
  expect(dayFromHash('#2026-02-31')).toBe(null);
  expect(dayFromHash('#access_token=abc')).toBe(null);
});

const daily = { id: 'a', repeat: 'daily', start_date: '2026-12-28', end_date: null, doneDays: [] };
const once = {
  id: 'b',
  repeat: 'once',
  start_date: '2026-12-29',
  end_date: '2026-12-29',
  doneDays: ['2026-12-29'],
};

test('tasks show only on their days', () => {
  expect(isOnDay(daily, '2026-12-27')).toBe(false);
  expect(isOnDay(daily, '2027-06-01')).toBe(true);
  expect(isOnDay(once, '2026-12-29')).toBe(true);
  expect(isOnDay(once, '2026-12-30')).toBe(false);
});

test('marks belong to one day', () => {
  const tasks = withDone([daily, once], 'a', '2026-12-30', true);
  expect(progress(tasks, '2026-12-29')).toEqual({ total: 2, done: 1 });
  expect(progress(tasks, '2026-12-30')).toEqual({ total: 1, done: 1 });
  expect(progress(withDone(tasks, 'a', '2026-12-30', false), '2026-12-30').done).toBe(0);
});
