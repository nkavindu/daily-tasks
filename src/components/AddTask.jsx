import { useRef, useState } from 'react';

export default function AddTask({ onAdd }) {
  const [title, setTitle] = useState('');
  const [repeat, setRepeat] = useState('daily');
  const [busy, setBusy] = useState(false);
  const input = useRef(null);

  async function submit(event) {
    event.preventDefault();
    if (!title.trim() || busy) return;
    setBusy(true);
    const saved = await onAdd({ title: title.trim(), repeat });
    setBusy(false);
    if (saved) setTitle('');
    input.current?.focus();
  }

  return (
    <form className="add" onSubmit={submit}>
      <input
        ref={input}
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        aria-label="New task"
        placeholder="New task"
        maxLength={200}
      />
      <div className="actions">
        <fieldset>
          <legend className="visually-hidden">Show this task</legend>
          {[
            ['daily', 'Every day'],
            ['once', 'This day only'],
          ].map(([value, label]) => (
            <label key={value}>
              <input
                type="radio"
                name="repeat"
                checked={repeat === value}
                onChange={() => setRepeat(value)}
              />
              <span>{label}</span>
            </label>
          ))}
        </fieldset>
        <button className="primary" disabled={busy || !title.trim()}>
          Add task
        </button>
      </div>
    </form>
  );
}
