// Days are plain 'YYYY-MM-DD' strings in the person's own time zone.
// They sort and compare correctly as text, and match Postgres `date` values.

export function toKey(date) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export function fromKey(key) {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(year, month - 1, day);
}

export const todayKey = () => toKey(new Date());

export function addDays(key, count) {
  const date = fromKey(key);
  date.setDate(date.getDate() + count);
  return toKey(date);
}

/** '#2026-12-30' gives '2026-12-30'; anything that is not a real day gives null. */
export function dayFromHash(hash) {
  const key = hash.slice(1);
  return /^\d{4}-\d{2}-\d{2}$/.test(key) && toKey(fromKey(key)) === key ? key : null;
}

/** The seven days, Monday to Sunday, of the week containing `key`. */
export function weekOf(key) {
  const mondayOffset = (fromKey(key).getDay() + 6) % 7;
  const monday = addDays(key, -mondayOffset);
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
}

const format = (options) => {
  const formatter = new Intl.DateTimeFormat('en-GB', options);
  return (key) => formatter.format(fromKey(key));
};

export const weekdayLong = format({ weekday: 'long' });
export const weekdayShort = format({ weekday: 'short' });
export const dayAndMonth = format({ day: 'numeric', month: 'long' });
export const fullDate = format({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
