import { addDays } from './dates.js';
import { withDone } from './tasks.js';

const KEY = 'daily-tasks-preview';

/**
 * Same functions as the Supabase store, but saves in this browser only.
 * Used while developing, before src/config.js is filled in.
 */
export function createPreviewStore(storage = window.localStorage) {
  const read = () => JSON.parse(storage.getItem(KEY) ?? '[]');
  const write = (tasks) => storage.setItem(KEY, JSON.stringify(tasks));
  const change = (id, fields) =>
    write(read().map((task) => (task.id === id ? { ...task, ...fields } : task)));

  return {
    async load(from, to) {
      return read().filter(
        (task) => task.start_date <= to && (task.end_date === null || task.end_date >= from)
      );
    },
    async add({ title, repeat, day }) {
      write([
        ...read(),
        {
          id: crypto.randomUUID(),
          title,
          repeat,
          start_date: day,
          end_date: repeat === 'once' ? day : null,
          doneDays: [],
        },
      ]);
    },
    async rename(id, title) {
      change(id, { title });
    },
    async setDone(id, day, done) {
      write(withDone(read(), id, day, done));
    },
    async stopFrom(id, day) {
      change(id, { end_date: addDays(day, -1) });
    },
    async remove(id) {
      write(read().filter((task) => task.id !== id));
    },
  };
}
