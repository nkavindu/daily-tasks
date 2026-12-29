// Runs supabase/schema.sql in a real Postgres (PGlite) and checks the security rules.
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { beforeAll, expect, test } from 'vitest';

const ANN = '00000000-0000-0000-0000-00000000000a';
const BEN = '00000000-0000-0000-0000-00000000000b';
let db;

/** Runs SQL the way Supabase does for a logged-in person (or a visitor when user is null). */
const as = (user, sql, params) =>
  db.transaction(async (tx) => {
    await tx.query("select set_config('test.uid', $1, true)", [user ?? '']);
    await tx.exec(`set local role ${user ? 'authenticated' : 'anon'}`);
    return tx.query(sql, params);
  });

const addDaily = async (user, title) =>
  (
    await as(
      user,
      "insert into tasks (title, repeat, start_date) values ($1, 'daily', '2026-12-28') returning id",
      [title]
    )
  ).rows[0].id;

beforeAll(async () => {
  db = new PGlite();
  // The parts of Supabase that the schema relies on.
  await db.exec(`
    create role anon; create role authenticated;
    create schema auth;
    create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable
      as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
    grant usage on schema auth, public to anon, authenticated;
    insert into auth.users values ('${ANN}'), ('${BEN}');
  `);
  await db.exec(readFileSync(new URL('../supabase/schema.sql', import.meta.url), 'utf8'));
});

test('a person sees and changes only their own tasks', async () => {
  const id = await addDaily(ANN, 'Read');
  expect((await as(ANN, 'select * from tasks where id = $1', [id])).rows).toHaveLength(1);
  expect((await as(BEN, 'select * from tasks where id = $1', [id])).rows).toHaveLength(0);
  expect((await as(BEN, "update tasks set title = 'x' where id = $1", [id])).affectedRows).toBe(0);
  expect((await as(BEN, 'delete from tasks where id = $1', [id])).affectedRows).toBe(0);
});

test('nobody can add a task for someone else', async () => {
  await expect(
    as(
      BEN,
      "insert into tasks (user_id, title, repeat, start_date) values ($1, 'x', 'daily', '2026-12-28')",
      [ANN]
    )
  ).rejects.toThrow(/row-level security/);
});

test('marks: repeat-safe for the owner, blocked for others', async () => {
  const id = await addDaily(ANN, 'Walk');
  const mark =
    "insert into completions (task_id, day) values ($1, '2026-12-29') on conflict (task_id, day) do nothing";
  expect((await as(ANN, mark, [id])).affectedRows).toBe(1);
  expect((await as(ANN, mark, [id])).affectedRows).toBe(0);
  await expect(
    as(BEN, "insert into completions (task_id, day) values ($1, '2026-12-30')", [id])
  ).rejects.toThrow(/row-level security/);
  expect((await as(BEN, 'select * from completions')).rows).toHaveLength(0);
  expect((await as(BEN, 'delete from completions where task_id = $1', [id])).affectedRows).toBe(0);
  expect((await as(ANN, 'delete from completions where task_id = $1', [id])).affectedRows).toBe(1);
});

test('deleting a task deletes its marks', async () => {
  const id = await addDaily(ANN, 'Water plants');
  await as(ANN, "insert into completions (task_id, day) values ($1, '2026-12-29')", [id]);
  await as(ANN, 'delete from tasks where id = $1', [id]);
  const left = await db.query('select * from completions where task_id = $1', [id]);
  expect(left.rows).toHaveLength(0);
});

test('visitors who are not logged in get nothing', async () => {
  await expect(as(null, 'select * from tasks')).rejects.toThrow(/permission denied/);
  await expect(as(null, 'select * from completions')).rejects.toThrow(/permission denied/);
});

test('bad tasks are refused', async () => {
  const add = (values) =>
    as(ANN, `insert into tasks (title, repeat, start_date, end_date) values (${values})`);
  await expect(add("'  ', 'daily', '2026-12-28', null")).rejects.toThrow(/check constraint/);
  await expect(add("'x', 'once', '2026-12-28', null")).rejects.toThrow(/check constraint/);
  await expect(add("'x', 'once', '2026-12-28', '2026-12-29'")).rejects.toThrow(/check constraint/);
  await expect(add("'x', 'daily', '2026-12-28', '2026-12-27'")).rejects.toThrow(/check constraint/);
});
