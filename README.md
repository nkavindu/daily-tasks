# Daily tasks

Mark off your tasks, day by day, from any device. React + Vite, Supabase for login and data,
published on GitHub Pages.

## Connect the database (once)

1. In a new Supabase project, open **SQL Editor**, paste all of [`supabase/schema.sql`](supabase/schema.sql) and run it.
2. **Authentication > Users > Add user**: create your login and choose to auto-confirm it.
3. **Authentication > Sign In / Providers**: turn off new sign-ups, so nobody else can create an account.
4. Copy the project URL and the **publishable** key into `src/config.js`.

The publishable key is safe in a public repository: the rules in `schema.sql` let a logged-in
person reach only their own rows. Never put a secret (`sb_secret_...` or `service_role`) key in this repository.

## Work on it

```
npm install
npm run dev     # with an empty config.js, tasks are saved in the browser only
npm test        # date logic, and the database rules run in a real Postgres
npm run build
```

## Publish

In the GitHub repository, set **Settings > Pages > Source** to **GitHub Actions**.
Every push to `main` then tests, builds and publishes the site.

## How it is organised

- `src/components/Register.jsx`: the main screen; loads one week at a time
- `src/lib/supabaseStore.js`: every read and write to the database
- `src/lib/previewStore.js`: the same functions, saved in the browser, for development
- `supabase/schema.sql`: tables and security rules
