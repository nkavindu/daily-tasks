import { addDays, fromKey, fullDate, weekdayShort } from '../lib/dates.js';
import { progress } from '../lib/tasks.js';

export default function WeekStrip({ week, day, today, tasks, onPick }) {
  return (
    <nav className="week" aria-label="Choose a day">
      <button className="step" aria-label="Previous week" onClick={() => onPick(addDays(day, -7))}>
        <Chevron path="M10 3 5 8l5 5" />
      </button>
      <ol>
        {week.map((key) => {
          const { done, total } = progress(tasks, key);
          const label = `${fullDate(key)}${total ? `, ${done} of ${total} done` : ''}`;
          return (
            <li key={key}>
              <button
                className={key === today ? 'day is-today' : 'day'}
                aria-label={label}
                aria-current={key === day ? 'date' : undefined}
                onClick={() => onPick(key)}
              >
                <span>{weekdayShort(key)}</span>
                <strong>{fromKey(key).getDate()}</strong>
                <span className="ink">
                  <span style={{ width: `${total ? (done / total) * 100 : 0}%` }} />
                </span>
              </button>
            </li>
          );
        })}
      </ol>
      <button className="step" aria-label="Next week" onClick={() => onPick(addDays(day, 7))}>
        <Chevron path="m6 3 5 5-5 5" />
      </button>
    </nav>
  );
}

function Chevron({ path }) {
  return (
    <svg viewBox="0 0 16 16" width="18" height="18" aria-hidden="true">
      <path d={path} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
