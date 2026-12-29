import { useState } from 'react';
import { dayAndMonth } from '../lib/dates.js';
import { isDone } from '../lib/tasks.js';

export default function TaskRow({ task, day, isFuture, onMark, onRename, onStop, onDelete }) {
  const [editing, setEditing] = useState(false);

  if (editing) {
    return (
      <li className="row editing">
        <EditTask
          task={task}
          day={day}
          onClose={() => setEditing(false)}
          onRename={onRename}
          onStop={onStop}
          onDelete={onDelete}
        />
      </li>
    );
  }

  const done = isDone(task, day);
  return (
    <li className={done ? 'row is-done' : 'row'}>
      <label title={isFuture ? 'You can mark this on the day' : undefined}>
        <span className="box">
          <input
            type="checkbox"
            checked={done}
            disabled={isFuture}
            onChange={(event) => onMark(event.target.checked)}
          />
          <svg viewBox="0 0 32 32" aria-hidden="true">
            <path d="M6 17l7 8L28 5" pathLength="1" />
          </svg>
        </span>
        <span className="title">{task.title}</span>
      </label>
      {task.repeat === 'daily' && <span className="repeat">Every day</span>}
      <button className="quiet" aria-label={`Edit ${task.title}`} onClick={() => setEditing(true)}>
        Edit
      </button>
    </li>
  );
}

function EditTask({ task, day, onClose, onRename, onStop, onDelete }) {
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const canStop = task.repeat === 'daily' && task.start_date < day;

  async function run(action) {
    setBusy(true);
    const saved = await action();
    setBusy(false);
    if (saved) onClose();
  }

  function submit(event) {
    event.preventDefault();
    const title = new FormData(event.currentTarget).get('title').trim();
    if (!title) return;
    if (title === task.title) onClose();
    else run(() => onRename(title));
  }

  return (
    <form onSubmit={submit} onKeyDown={(event) => event.key === 'Escape' && onClose()}>
      <input
        name="title"
        aria-label="Task name"
        defaultValue={task.title}
        maxLength={200}
        required
        autoFocus
      />
      <div className="actions">
        <button className="primary" disabled={busy}>
          Save
        </button>
        <button type="button" className="quiet" onClick={onClose}>
          Cancel
        </button>
      </div>
      <div className="actions">
        {confirming ? (
          <>
            <p>
              {task.repeat === 'daily'
                ? 'Delete this task from every day, with all its marks?'
                : 'Delete this task?'}
            </p>
            <button type="button" className="danger" disabled={busy} onClick={() => run(onDelete)}>
              Delete
            </button>
            <button type="button" className="quiet" onClick={() => setConfirming(false)}>
              Keep
            </button>
          </>
        ) : (
          <>
            {canStop && (
              <button type="button" className="quiet" disabled={busy} onClick={() => run(onStop)}>
                Stop from {dayAndMonth(day)}
              </button>
            )}
            <button type="button" className="danger" onClick={() => setConfirming(true)}>
              {task.repeat === 'daily' ? 'Delete from every day' : 'Delete'}
            </button>
          </>
        )}
      </div>
    </form>
  );
}
