// A task: { id, title, repeat: 'daily' | 'once', start_date, end_date, doneDays: string[] }

export const isOnDay = (task, day) =>
  task.start_date <= day && (task.end_date === null || task.end_date >= day);

export const isDone = (task, day) => task.doneDays.includes(day);

export function progress(tasks, day) {
  const onDay = tasks.filter((task) => isOnDay(task, day));
  return { total: onDay.length, done: onDay.filter((task) => isDone(task, day)).length };
}

export function withDone(tasks, id, day, done) {
  return tasks.map((task) => {
    if (task.id !== id) return task;
    const others = task.doneDays.filter((d) => d !== day);
    return { ...task, doneDays: done ? [...others, day] : others };
  });
}
