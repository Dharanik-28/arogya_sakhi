# Arogya Sakhi — Women & Child Welfare Assistance System

A mobile-first, bilingual (**Telugu & English**) full-stack web platform connecting women, pregnant women, lactating mothers, adolescent girls, guardians, and frontline health workers (**ASHA, Anganwadi, ANM**) with verified health awareness, antenatal follow-ups, child growth tracking, rule-based risk flags, government scheme checklists, emergency referrals, and a guardrailed AI information assistant.

> **Prototype & Clinical Safety Notice:** This prototype uses strictly synthetic demonstration records (`Demo ASHA 1`, `Demo Mother A`, `Demo Child B`) and is not a medical device. Risk-flag thresholds are configurable placeholders requiring clinical review by a qualified health adviser. Never load real beneficiary personal data into a demo database.

---

## Technology Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, `react-i18next` (`te` / `en`), Recharts, Lucide Icons
- **Backend:** Node.js, Express.js REST API, Zod validation, `bcryptjs` password hashing, signed JWT authentication, Helmet, strict CORS, rate limiting
- **Database:** Local PostgreSQL 16 (`arogya_sakhi` on `localhost:5432`) for development and Render PostgreSQL via `DATABASE_URL` in production, using **`pg` (`node-postgres`)** and **Drizzle ORM**
- **Account hierarchy:** Admin creates Supervisors; each Supervisor creates and manages only their assigned ASHA / ANM / AWW accounts. Managed accounts use unique usernames, bcrypt-hashed passwords, and the existing `profiles` table.
- **Human-readable record codes:** Beneficiaries and consents retain UUID primary/foreign keys internally and expose additional sequence-generated `BEN00001` / `CON00001` codes for people-facing views
- **Role-specific AI:** Separate server-side `@google/genai` (`gemini-4-hydrogen`) experiences for beneficiaries and assigned-record ASHA/ANM workers; `GEMINI_API_KEY` stays on the server
- **AI privacy:** Personal record summaries and follow-ups are built from authorized PostgreSQL data on the server and are never sent to Gemini. Only general, identifier-checked questions and verified scheme information are sent to Gemini; chat history stays in the browser.

---

## All 14 Implemented Modules

1. **Women Health Assistance** — Verified bilingual maternal & health awareness topic cards
2. **Pregnancy Tracking** — EDD auto-calculation, 4-visit ANC schedule, vitals table (Hb, BP, weight, IFA), danger signs & human-review flags
3. **Child Growth Monitoring** — Guardian-protected child records (no child login accounts), Recharts weight/height growth chart, MUAC/faltering alerts
4. **Nutrition & Anaemia Awareness** — Telugu-first locally relevant Andhra Pradesh iron-rich food guidance
5. **Menstrual Health Awareness** — Age-appropriate menstrual hygiene basics and care guidance
6. **Adolescent Girls Support** — Adolescent anaemia prevention awareness and confidential support helplines
7. **Welfare Schemes** — Searchable register of the 7 documented central schemes (PMMVY, Saksham Anganwadi & Poshan 2.0, JSY, JSSK, PMSMA, Anaemia Mukt Bharat, Mission Shakti) with interactive document checklists, official source URLs, and `last_verified_on` dates
8. **Anganwadi Services** — Service directory and synthetic demo centre information
9. **Emergency Help & Referral** — 24×7 helplines (`108`, `104`, `181`, `1098`, `112`) displayed first, facility guidance, consent-backed referral requests, and live status tracking
10. **Women Safety Support** — Confidential safety information and helplines (information-only per specification)
11. **Role-specific AI** — Beneficiary health chatbot and ASHA/ANM worker assistant with Telugu/English guidance, authorized record context, and clinical safety guardrails
12. **Community Health Dashboard** — Anonymised area KPI counts & Recharts breakdowns (zero beneficiary PII exposed)
13. **Field Worker Monitoring** — Prioritised daily follow-up queue sorted by urgency, consent-backed beneficiary registration, quick ANC/growth entry & escalation
14. **Language Support** — Persistent Telugu (`te`, default) and English (`en`) switcher across every screen

---

## Local PostgreSQL Setup on Windows (Zero Cloud Cost)

### 1. Install Prerequisites
- **Node.js 20 LTS+**
- **PostgreSQL 16** (with **pgAdmin 4** and `psql` command-line tools included in the Windows installer)

### 2. Create the `arogya_sakhi` Database
Open **Command Prompt / PowerShell** (or **SQL Shell (psql)**):
```powershell
psql -U postgres -c "CREATE DATABASE arogya_sakhi;"
```

### 3. Configure `.env`
Copy `.env.example` to `.env` and fill in your local PostgreSQL password, a long random `JWT_SECRET`, and your server-side `GEMINI_API_KEY`:
```powershell
copy .env.example .env
```
Ensure `ALLOW_SYNTHETIC_FALLBACK=false` when running against your local Windows PostgreSQL server. **Never commit `.env` to GitHub.**

### 4. Run Non-Destructive Migrations & Seed Synthetic Data

#### Option A — Using npm scripts (Node.js + `pg` + Drizzle ORM)
```powershell
npm install
npm run db:migrate
npm run db:seed
```
- `npm run db:migrate` executes SQL files in `backend/src/db/migrations/` sequentially inside transactions and tracks applied files in `schema_migrations`. It uses `CREATE TABLE IF NOT EXISTS` and `CREATE INDEX IF NOT EXISTS`, so **existing records are never deleted**.
- Migration `0002_human_readable_record_codes.sql` backfills unique beneficiary and consent codes for existing records, then PostgreSQL sequence-backed defaults generate codes for new records. UUID keys and the consent-to-beneficiary foreign key remain unchanged.
- Migration `0003_profile_login_and_supervisor_assignments.sql` adds nullable profile usernames and supervisor ownership links without removing or rewriting existing records.
- `npm run db:seed` loads `database/seed.sql` using `ON CONFLICT DO NOTHING`, preserving existing rows.
- To generate new Drizzle migrations after editing `backend/src/db/schema.ts`:
  ```powershell
  npm run db:generate
  ```

#### Option B — Using `psql` directly
```powershell
psql -U postgres -d arogya_sakhi -f database/schema.sql
psql -U postgres -d arogya_sakhi -f database/seed.sql
```

### 5. Run the Application
```powershell
npm run dev
```
Open `http://localhost:3000`.

To run the Express backend standalone on port `5000`:
```powershell
npm run backend:dev
```
When running Vite separately, its `/api` proxy forwards to the backend port (default `5000`). Set `BACKEND_PORT` or `VITE_API_PROXY_TARGET` if the backend is listening elsewhere.

### Render production settings

For the full-stack Render web service, use `npm ci && npm run build` as the build command and `npm start` as the start command. `npm start` runs `npm run db:migrate` before starting the server; the migration runner tracks applied migrations and skips them on later starts. Set `NODE_ENV=production` and set `DATABASE_URL` to the Render PostgreSQL database's internal connection string in the service environment. Keep the connection string secret. Production requires `DATABASE_URL`, does not connect to localhost, and does not use synthetic fallback data. The server serves the Vite build from the root `dist/` directory.

To manually seed only the four synthetic demo login profiles, run `npm run db:seed:demo-accounts` from a trusted local machine with Render PostgreSQL's external connection URL set as `DATABASE_URL`. The command requires an interactive confirmation, inserts only missing profiles, and never updates existing ones. Login does not require a linked beneficiary record; this command does not create one or any other demo health records. Do not add this command to the Render build, start, or migration commands.

Configure `CLIENT_ORIGINS` on the backend as a comma-separated list of exact frontend origins (scheme and host, no paths), for example `https://your-frontend.onrender.com`. Localhost origins are enabled only outside production. Do not use a wildcard.

If the frontend is hosted separately from the backend, set `VITE_API_BASE_URL` on the frontend Render service to the API root, for example `https://arogya-sakhi-backend.onrender.com/api`. This is a Vite build-time setting; rebuild/redeploy the frontend after changing it. When frontend and API share an origin, the default `/api` base is sufficient.

---

## Managing `arogya_sakhi` with pgAdmin 4 & VS Code

### Using pgAdmin 4 (Windows GUI)
1. Open **pgAdmin 4** and connect to **Servers → PostgreSQL 16** (`localhost`, port `5432`, user `postgres`).
2. Right-click **Databases → Create → Database…** and name it `arogya_sakhi` (if not already created via `psql`).
3. Expand **arogya_sakhi → Schemas → public → Tables** to inspect all 10 tables (`profiles`, `beneficiaries`, `pregnancies`, `anc_visits`, `children`, `growth_records`, `schemes`, `referrals`, `consents`, `audit_logs`).
4. To run `database/schema.sql` or `database/seed.sql` inside pgAdmin: right-click `arogya_sakhi` → **Query Tool** → **Open File** → select `database/schema.sql` → click **Execute (F5)**, then repeat for `database/seed.sql`.
5. Right-click any table → **View/Edit Data → All Rows** or **Properties → Constraints / Indexes** to inspect UUID primary keys, foreign keys, and indexes.

### Using VS Code
1. Open the project folder in **VS Code** (`code .`).
2. Install the **PostgreSQL** extension (by Microsoft or Chris Kolkman / Database Client) in VS Code.
3. Add a local connection (`localhost`, port `5432`, database `arogya_sakhi`, user `postgres`) using your local password (stored only in VS Code's local secret storage, never in repo files).
4. Use the integrated VS Code terminal (`Ctrl + ~`) to run `npm run db:migrate`, `npm run db:seed`, `npm run dev`, and `npm run lint`.

---

## Synthetic Demo Accounts

All seeded synthetic accounts share the prototype test password **`ArogyaDemo@2026`** (hashed via `bcrypt` in `database/seed.sql`):

| Role | Email | Area Code |
| :--- | :--- | :--- |
| **Beneficiary** (`Demo Mother A`) | `mothera@arogyasakhi.demo` | `AP-ASR-01` |
| **Field Worker — ASHA** (`Demo ASHA 1`) | `asha1@arogyasakhi.demo` | `AP-ASR-01` |
| **Field Worker — ANM** (`Demo ANM 1`) | `anm1@arogyasakhi.demo` | `AP-ASR-01` |
| **Supervisor / CDPO** | `supervisor@arogyasakhi.demo` | `AP-ASR-01` |
| **Administrator** | `admin@arogyasakhi.demo` | `AP-ALL` |

---

## REST API Documentation

All protected endpoints require `Authorization: Bearer <jwt>` and enforce role & area access on the backend.

| Method | Endpoint | Access / Purpose |
| :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public registration (`beneficiary` requires explicit consent) |
| `POST` | `/api/auth/login` | Authenticate with email, phone, or username + password (`bcrypt`) and issue JWT |
| `GET` | `/api/auth/me` | Return signed-in profile, linked beneficiary & consent history |
| `POST` | `/api/auth/logout` | Revoke active access token and log audit event |
| `GET` | `/api/beneficiaries` | Scoped list (beneficiary own, worker/supervisor area, admin anonymised) |
| `POST` | `/api/beneficiaries` | Field worker/supervisor/admin registers beneficiary with consent in transaction |
| `GET` | `/api/beneficiaries/:id` | Permitted beneficiary detail + audit log |
| `PATCH` | `/api/consents/:id/withdraw` | Record consent withdrawal timestamp + audit log |
| `GET / POST` | `/api/pregnancies` | List/create pregnancy records (auto-generates 4 ANC visit schedules) |
| `PATCH` | `/api/pregnancies/:id/review-flag` | Authorised human worker closes/updates a review flag |
| `GET / POST` | `/api/anc-visits` | List/record ANC visits (runs deterministic Hb/BP/missed-visit risk engine) |
| `GET / POST` | `/api/children` | List/create guardian-controlled child records |
| `GET / POST` | `/api/growth-records` | List/record child weight/height/MUAC (runs deterministic growth alert rules) |
| `GET / POST / PATCH / DELETE` | `/api/schemes` | Public search/filter; Admin CRUD for verified schemes |
| `GET / POST / PATCH` | `/api/referrals` | Consent-backed emergency/worker referrals & escalation/closure workflow |
| `GET` | `/api/worker/follow-ups` | Prioritised worker follow-up queue sorted by risk severity |
| `POST` | `/api/chat/beneficiary` | Beneficiary-only health chatbot, personalized only from the logged-in beneficiary's linked records |
| `GET` | `/api/chat/worker/beneficiaries` | ASHA/ANM-only list of beneficiary records assigned to the authenticated worker |
| `POST` | `/api/chat/worker` | ASHA/ANM-only assistant using only the selected assigned record or that worker's follow-ups |
| `GET` | `/api/admin/summary` | Anonymised aggregated counts & mandal/category breakdowns |
| `GET / PATCH` | `/api/admin/users` | Admin-only user list, account activation/deactivation & role/area assignment |
| `POST` | `/api/admin/supervisors` | Admin-only Supervisor account creation |
| `GET / POST / PATCH` | `/api/supervisor/workers` | Supervisor-only list, creation, and activation/deactivation of assigned Health Workers |
| `GET` | `/api/audit-logs` | Admin-only audit trail |
| `GET` | `/api/worker/beneficiaries` | Authenticated worker's beneficiary registrations, filtered by `registered_by` |

---

## Pushing to GitHub

```powershell
git init
git add .
git commit -m "Initial commit: Arogya Sakhi full-stack application with local PostgreSQL"
git branch -M main
git remote add origin https://github.com/<your-username>/arogya-sakhi.git
git push -u origin main
```
Ensure `.env` and `node_modules/` remain listed in `.gitignore` and are never committed.
