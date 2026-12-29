import { useCallback, useEffect, useRef, useState } from 'react';
import { dayAndMonth, todayKey, weekOf, weekdayLong } from '../lib/dates.js';
import { isOnDay, progress, withDone } from '../lib/tasks.js';
import { useDay } from '../lib/useDay.js';
import WeekStrip from './WeekStrip.jsx';
import TaskRow from './TaskRow.jsx';
import AddTask from './AddTask.jsx';

const SAVE_ERROR = "Couldn't save that change. Check your connection and try again.";
const LOAD_ERROR = "Couldn't load your tasks. Check your connection and try again.";

export default function Register({ store, notice, onLogOut }) {
  const [today, setToday] = useState(todayKey);
  const [day, goTo] = useDay(today);
  const [tasks, setTasks] = useState([]);
  const [loadedWeek, setLoadedWeek] = useState(null);
  const [error, setError] = useState('');

  const week = weekOf(day);
  const [from, to] = [week[0], week[6]];
  const ready = loadedWeek === from;

  // A reply that started before a newer load or change must not overwrite it.
  const version = useRef(0);
  const saving = useRef(0);

  const load = useCallback(async () => {
    const mine = ++version.current;
    try {
      const loaded = await store.load(from, to);
      if (mine !== version.current) return;
      setTasks(loaded);
      setLoadedWeek(from);
      setError((current) => (current === LOAD_ERROR ? '' : current));
    } catch {
      if (mine === version.current) setError(LOAD_ERROR);
    }
  }, [store, from, to]);

  const latestLoad = useRef(load);
  useEffect(() => {
    latestLoad.current = load;
    load();
  }, [load]);

  // Coming back to the app: pick up changes from other devices, and a new day.
  useEffect(() => {
    function refresh() {
      if (document.visibilityState !== 'visible') return;
      setToday(todayKey());
      if (saving.current === 0) latestLoad.current();
    }
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('focus', refresh);
    return () => {
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener('focus', refresh);
    };
  }, []);

  /** Saves a change, then reloads. Returns whether it was saved. */
  async function save(change) {
    version.current++;
    saving.current++;
    setError('');
    let saved = true;
    try {
      await change();
    } catch {
      saved = false;
      setError(SAVE_ERROR);
    }
    saving.current--;
    if (saving.current === 0) await latestLoad.current();
    return saved;
  }

  async function mark(task, done) {
    setTasks((current) => withDone(current, task.id, day, done));
    const saved = await save(() => store.setDone(task.id, day, done));
    if (!saved) setTasks((current) => withDone(current, task.id, day, !done));
  }

  const dayTasks = ready ? tasks.filter((task) => isOnDay(task, day)) : [];
  const { done, total } = progress(dayTasks, day);

  let summary = `${done} of ${total} done`;
  if (!ready) summary = error ? '' : 'Loading your tasks';
  else if (total === 0) summary = 'No tasks for this day. Add the first one below.';
  else if (done === total) summary = `All ${total} done`;

  return (
    <main className="page">
      {notice && <p className="notice">{notice}</p>}

      <header className="heading">
        <div>
          <h1>{day === today ? 'Today' : weekdayLong(day)}</h1>
          <p>
            {day === today && `${weekdayLong(day)}, `}
            {dayAndMonth(day)}
          </p>
        </div>
        {day !== today && (
          <button className="quiet" onClick={() => goTo(today)}>
            Back to today
          </button>
        )}
      </header>

      <WeekStrip week={week} day={day} today={today} tasks={ready ? tasks : []} onPick={goTo} />

      {error && (
        <div className="error" role="alert">
          <p>{error}</p>
          {error === LOAD_ERROR && (
            <button className="quiet" onClick={load}>
              Try again
            </button>
          )}
        </div>
      )}

      <section className="sheet" aria-label="Tasks" aria-busy={!ready}>
        <p className="count" aria-live="polite">
          {summary}
        </p>
        <ul>
          {dayTasks.map((task) => (
            <TaskRow
              key={`${task.id} ${day}`}
              task={task}
              day={day}
              isFuture={day > today}
              onMark={(value) => mark(task, value)}
              onRename={(title) => save(() => store.rename(task.id, title))}
              onStop={() => save(() => store.stopFrom(task.id, day))}
              onDelete={() => save(() => store.remove(task.id))}
            />
          ))}
        </ul>
        <AddTask onAdd={(fields) => save(() => store.add({ ...fields, day }))} />
      </section>

      {onLogOut && (
        <footer>
          <button className="quiet" onClick={onLogOut}>
            Log out
          </button>
        </footer>
      )}
    </main>
  );
}
