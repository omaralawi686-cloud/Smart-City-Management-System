# Smart City Management System

A Smart City Database Management System designed to organize and manage urban services and infrastructure efficiently. The project includes a PostgreSQL/Supabase database layer, a JavaScript data-access layer, and a React frontend.

## Repository structure

```text
.
├── schema.sql                       # Tables, constraints, sample data (11 tables)
├── triggers.sql                     # Audit trigger + sensor reading validation trigger
├── functions.sql                    # average_sensor_reading(), district_maintenance_cost()
├── procedures.sql                   # (currently empty)
├── indexes.sql                      # Performance indexes
├── roles_privileges.sql             # Database roles and table privileges
├── execute_privileges.sql           # Function/procedure execution privileges
├── transactions.sql                 # Transaction examples
├── student2_dml_joins_transactions.sql
├── rls_policies.sql                 # Row Level Security policies (run after schema.sql)
├── smart-city-integration/          # Reusable Supabase service layer + Node examples
└── frontend/                        # Vite + React user interface
    ├── src/
    │   ├── components/              # Layout, modal, badges, tables, empty/loading states
    │   ├── context/AuthContext.jsx  # Supabase Auth session + role profile
    │   ├── hooks/useAsyncData.js    # Loading / error / reload helper
    │   ├── lib/                     # Supabase client, error normalizer, formatters, constants
    │   ├── pages/                   # Login, Dashboard, Requests, Devices, Maintenance, ...
    │   └── services/                # Full frontend data-access layer
    ├── .env.example
    └── package.json
```

## 1. Database setup

In the Supabase Dashboard → SQL Editor, run in this order:

1. `schema.sql` — creates tables and sample data.
2. `triggers.sql`, `functions.sql`, `indexes.sql` — optional database objects.
3. `auth_integration.sql` and `application_rls_policies.sql` — Supabase Auth integration and role-based Row Level Security. These are provided by the database owner and are required for the authenticated frontend.

> The older `rls_policies.sql` file contains demo policies for an unauthenticated setup and does not match the current authenticated role model.

## 2. Run the frontend

```bash
cd frontend
npm install
npm run dev
```

Open the URL printed by Vite (default `http://localhost:5173`).

Production build:

```bash
npm run build
npm run preview
```

### Environment variables

`frontend/.env` (copy from `frontend/.env.example`) holds:

```env
VITE_SUPABASE_URL=...
VITE_SUPABASE_PUBLISHABLE_KEY=...
```

Only the **publishable/anon** key belongs in frontend code. The client falls back to the project values already present in `smart-city-integration/config/supabaseClient.js` if `.env` is missing.

## 3. Authentication and accounts

The login page uses **Supabase Auth** (`supabase.auth.signInWithPassword`). After sign-in, the frontend loads the application profile from `users` (matched by `auth_user_id`) and its role from `roles`, then loads the linked employee or citizen record when needed. The authenticated Supabase session is attached to all database requests, so the role-based RLS policies apply.

Test accounts created by the database owner:

| Email | Role |
|---|---|
| `admin@smartcity.example` | Administrator |
| `employee@smartcity.example` | Employee |
| `technical@smartcity.example` | Technical Staff |
| `citizen@smartcity.example` | Citizen |

Passwords are shared separately. Never expose the service-role key in the frontend.

## 4. Frontend features

- **Dashboard** — role-aware stat cards, charts (requests by status/priority/district, devices by type/status, maintenance spend), recent requests and upcoming maintenance.
- **Service Requests** — search/filter, detail view, create requests, update status, assign employees.
- **IoT Devices** — device cards, filters, detail modal with sensor reading chart, stats, status updates, add device and add reading (blocked for INACTIVE/FAULTY devices by the database trigger).
- **Maintenance** — summary cards, filters, add task, mark complete/reopen, delete.
- **Districts / Departments / Citizens / Employees / Audit Log** — read-only insight pages for the appropriate roles.

## 5. smart-city-integration (Node examples)

```bash
cd smart-city-integration
npm install
npm run test:connection
npm test
```
