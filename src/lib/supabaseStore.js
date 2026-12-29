import { addDays } from './dates.js';

const check = ({ data, error }) => {
  if (error) throw error;
  return data;
};

/** Reads and writes tasks in Supabase. The database rules limit it to the logged-in person. */
export function createSupabaseStore(client) {
  const tasks = () => client.from('tasks');
  const completions = () => client.from('completions');

  return {
    async load(from, to) {
      const rows = check(
        await tasks()
          .select('id, title, repeat, start_date, end_date, completions(day)')
          .lte('start_date', to)
          .or(`end_date.is.null,end_date.gte.${from}`)
          .gte('completions.day', from)
          .lte('completions.day', to)
          .order('created_at')
      );
      return rows.map(({ completions: marks, ...task }) => ({
        ...task,
        doneDays: marks.map((mark) => mark.day),
      }));
    },

    async add({ title, repeat, day }) {
      check(
        await tasks().insert({
          title,
          repeat,
          start_date: day,
          end_date: repeat === 'once' ? day : null,
        })
      );
    },

    async rename(id, title) {
      check(await tasks().update({ title }).eq('id', id));
    },

    async setDone(id, day, done) {
      check(
        done
          ? await completions().upsert(
              { task_id: id, day },
              { onConflict: 'task_id,day', ignoreDuplicates: true }
            )
          : await completions().delete().eq('task_id', id).eq('day', day)
      );
    },

    /** Stops a daily task: it no longer shows on `day` or later, earlier days stay. */
    async stopFrom(id, day) {
      check(await tasks().update({ end_date: addDays(day, -1) }).eq('id', id));
    },

    async remove(id) {
      check(await tasks().delete().eq('id', id));
    },
  };
}
