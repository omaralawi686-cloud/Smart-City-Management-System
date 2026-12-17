# SmartCity Frontend

Vite + React frontend for the Smart City Management System.

## Getting started

```bash
npm install
npm run dev
```

Default dev URL: `http://localhost:5173`.

## Scripts

| Script | Description |
|---|---|
| `npm run dev` | Start the Vite dev server |
| `npm run build` | Create a production build in `dist/` |
| `npm run preview` | Preview the production build locally |

## Environment

Copy `.env.example` to `.env` and set:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`

Never place the Supabase `service_role`/secret key in this folder.

## Database access (RLS)

Apply the database owner's `auth_integration.sql` and `application_rls_policies.sql` scripts in the Supabase SQL editor after `schema.sql`. Access is granted per authenticated role, so empty pages or permission errors for a role are handled by the UI.

## Authentication

The login screen signs in with **Supabase Auth** (email + password). `src/context/AuthContext.jsx` restores the session on load, fetches the user's profile from `users` + `roles` by `auth_user_id`, loads the linked employee/citizen record, and signs out with `supabase.auth.signOut()`. All service queries use the authenticated Supabase session; sensitive columns such as password hashes, salaries and national IDs are never selected.

## Structure

- `src/lib` — Supabase client, error normalization, formatters, constants
- `src/services` — data-access functions (all return `{ data, error: string|null }`)
- `src/context` — auth context
- `src/hooks` — async data loader
- `src/components` — shared UI
- `src/pages` — role-aware pages
