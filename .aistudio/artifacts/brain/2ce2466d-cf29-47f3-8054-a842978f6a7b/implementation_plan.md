# Arogya Sakhi — Updated Architecture (Local PostgreSQL Edition)

Arogya Sakhi is a mobile-first, bilingual (**Telugu & English**) full-stack Women & Child Welfare Assistance System built with **React.js + TypeScript + Tailwind CSS**, **Node.js + Express.js**, and **Local PostgreSQL (`arogya_sakhi`)** using **`pg`** and **Drizzle ORM**—with **zero Cloud SQL, zero Google Cloud billing requirements, and zero paid cloud database resources**.

---

## User Review & Updated Architectural Decisions

> [!IMPORTANT]
> **Cloud SQL Removed — Local PostgreSQL Configured:** Per your instruction, no Google Cloud SQL instance or paid cloud database will be provisioned. The entire backend, Drizzle ORM schema, and SQL migration/seed scripts target a **local PostgreSQL (`arogya_sakhi`)** database running on `localhost:5432` (fully compatible with PostgreSQL on Windows). Click **Proceed** to generate the complete working application.

- **Database:** Local **PostgreSQL** (`arogya_sakhi` on `localhost:5432`) connected via **`pg` (`node-postgres` Pool)** and **Drizzle ORM** using server-side `.env` variables only (`PGHOST`, `PGPORT`, `PGUSER`, `PGPASSWORD`, `PGDATABASE` / `DATABASE_URL`) — never hardcoded.
- **Authentication & RBAC:** Native **JWT access tokens + `bcryptjs` password hashing** (Section 11 of your documentation) with Express middleware (`authenticateToken`, `requireRole`, `requireAreaAccess`) across `beneficiary`, `field_worker` (`ASHA` / `AWW` / `ANM`), `supervisor`, and `admin`. No Firebase Auth or paid cloud auth required.
- **Standalone SQL Scripts:** Complete `database/schema.sql` (all 10 tables, UUID PKs, FKs, constraints, and indexes) and `database/seed.sql` (synthetic demo users, mothers, pregnancies, ANC visits, children, growth records, referrals, consents, audit logs, and the 7 verified central schemes).
- **Live Preview + Windows Local Portability:** In local Windows development, the Express backend connects directly to your local PostgreSQL `arogya_sakhi` instance. In isolated preview environments where a local PostgreSQL service is not running, a strict synthetic-data repository fallback (clearly isolated behind the same repository contract, as noted in Section 6 Availability) keeps the live preview interactive without altering or mocking the real PostgreSQL code path.
- **All 14 Documented Modules Preserved:** All 11 MVP modules + 3 Phase 2 content/service modules (`Menstrual Health Awareness`, `Adolescent Girls Support`, `Anganwadi Services`), default **Telugu (`te`)** with one-tap **English (`en`)** toggle, and the documented **yellow, white, blue, and red** accessible visual theme.

---

## 1. Updated System Architecture Diagram (Local PostgreSQL)

```text
┌──────────────────────────────────────────────────────────────────────────────┐
│                FRONTEND (React.js + TypeScript + Vite + Tailwind CSS)        │
│   react-i18next (Telugu/English) · Recharts · Yellow / White / Blue / Red    │
│                                                                              │
│  ┌────────────────┐  ┌─────────────────────┐  ┌───────────────────────────┐  │
│  │ Public & Info  │  │ Beneficiary & Care  │  │ Field & Oversight         │  │
│  │ · Home         │  │ · Register/Consent  │  │ · Field Worker Dashboard  │  │
│  │ · Women Health │  │ · Beneficiary Home  │  │ · Priority Follow-up List │  │
│  │ · Nutrition    │  │ · Pregnancy & ANC   │  │ · Register Beneficiary    │  │
│  │ · Menstrual/   │  │ · Child Growth      │  │ · Escalations & Referrals │  │
│  │   Adolescent/  │  │ · Welfare Schemes   │  │ · Admin / Supervisor      │  │
│  │   Anganwadi    │  │ · AI Info Chatbot   │  │   Aggregated Dashboard    │  │
│  │ · Safety Info  │  │ · Emergency Help    │  │ · Audit Log Viewer        │  │
│  └───────┬────────┘  └──────────┬──────────┘  └─────────────┬─────────────┘  │
└──────────┼──────────────────────┼───────────────────────────┼────────────────┘
           │                      │ REST JSON + Bearer JWT    │
           ▼                      ▼                           ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│            BACKEND (Node.js + Express.js — backend/src/server.ts)            │
│  Helmet · Strict CORS · Rate Limiting · Zod Validation · Central Error JSON  │
│  Security Middleware: authenticateToken ──▶ requireRole ──▶ requireAreaAccess│
│                                                                              │
│  ┌────────────────┐ ┌────────────────────┐ ┌──────────────┐ ┌─────────────┐  │
│  │ Auth & Consent │ │ Clinical & Schemes │ │ Risk & Audit │ │ Guardrailed │  │
│  │ · bcrypt hash  │ │ · Beneficiaries    │ │ · Rule-Based │ │ AI Service  │  │
│  │ · Signed JWT   │ │ · Pregnancies/ANC  │ │   Risk Flags │ │ · POST      │  │
│  │ · Consent CRUD │ │ · Children/Growth  │ │   (Hb, BP,   │ │   /api/chat │  │
│  │ · User/Role    │ │ · Verified Schemes │ │   Missed ANC,│ │ · @google/  │  │
│  │   Admin APIs   │ │ · Referrals        │ │   MUAC/Wt)   │ │   genai     │  │
│  └───────┬────────┘ └──────────┬─────────┘ └──────┬───────┘ │   (server   │  │
│          │                     │                  │         │    only)    │  │
│          └─────────────────────┼──────────────────┘         └──────┬──────┘  │
│                                ▼                                   │         │
│         Drizzle ORM + pg.Pool (backend/src/config/db.ts)           │         │
└────────────────────────────────┬───────────────────────────────────┼─────────┘
                                 │ TCP localhost:5432 (.env vars)    │
                                 ▼                                   ▼
┌────────────────────────────────────────────────────────┐  ┌──────────────────┐
│       LOCAL POSTGRESQL (arogya_sakhi on Windows)       │  │ Server-Side LLM  │
│  10 Tables · UUID PKs · FKs · Constraints · Indexes    │  │ (GEMINI_API_KEY) │
│  Initialized via database/schema.sql + seed.sql        │  │ Grounded in      │
│  or Drizzle Kit push (zero cloud cost / zero billing)  │  │ verified schemes │
└────────────────────────────────────────────────────────┘  └──────────────────┘
```

---

## 2. Complete Project Folder Structure

This layout satisfies every file path you requested (`backend/src/*`, `database/*`, `.env.example`, `README.md`), runs directly on port `3000` in preview via the root `server.ts` bridge + Vite frontend, and can be exported straight to VS Code and pushed to GitHub:

```text
arogya-sakhi/
├── index.html                           # HTML entry point (Telugu Noto Sans + Plus Jakarta Sans fonts)
├── package.json                         # Unified scripts: dev, start, build, lint, db:push, db:seed
├── tsconfig.json                        # TypeScript compiler configuration
├── vite.config.ts                       # Vite + React + Tailwind v4 configuration
├── server.ts                            # Root full-stack dev/prod server bridge (Express + Vite on port 3000)
├── .env.example                         # Environment template (PGHOST, PGPORT, PGUSER, PGPASSWORD, PGDATABASE, JWT_SECRET, GEMINI_API_KEY)
├── .gitignore                           # Excludes node_modules, dist, .env, logs, IDE temp files
├── README.md                            # Complete Windows PostgreSQL setup, API reference & GitHub guide
│
├── database/
│   ├── schema.sql                       # Complete PostgreSQL DDL: all 10 tables, UUID PKs, FKs, constraints & indexes
│   ├── seed.sql                         # Synthetic demo records (Demo ASHA 1, Demo Mother A, Demo Child B) & 7 verified central schemes
│   └── migrations/
│       └── 0001_initial_schema.sql      # Initial reproducible SQL migration matching schema.sql
│
├── backend/
│   └── src/
│       ├── server.ts                    # Standalone Express.js API application & server entry point
│       ├── config/
│       │   ├── env.ts                   # Validated environment variable loader (never hardcodes secrets)
│       │   └── db.ts                    # PostgreSQL pg.Pool + Drizzle ORM instance (localhost & .env config)
│       ├── db/
│       │   ├── schema.ts                # Drizzle ORM pgTable definitions & relations for all 10 tables
│       │   └── drizzle.config.ts        # Drizzle Kit configuration targeting local PostgreSQL
│       ├── middleware/
│       │   ├── auth.ts                  # authenticateToken (JWT verification), requireRole, requireAreaAccess
│       │   ├── audit.ts                 # Sensitive read/write audit logging helper into audit_logs
│       │   ├── validate.ts              # Zod request body/query validation middleware
│       │   └── errorHandler.ts          # Consistent JSON error responses & sanitized DB error handler
│       ├── validators/
│       │   └── schemas.ts               # Zod validation schemas for auth, beneficiaries, ANC, growth, referrals, chat, admin
│       ├── services/
│       │   ├── riskEngine.ts            # Deterministic configurable rules (missed ANC, Hb < 11, BP >= 140/90, MUAC < 12.5, faltering weight)
│       │   ├── aiAssistant.ts           # Guardrailed Telugu/English chatbot via @google/genai (gemini-4-hydrogen) grounded in verified schemes
│       │   └── demoStore.ts             # Synthetic local fallback repository (used only if localhost PostgreSQL is unavailable in sandbox)
│       ├── repositories/
│       │   └── healthRepository.ts      # Parameterized Drizzle/pg data access layer for all 10 tables + transactional registration
│       ├── controllers/
│       │   ├── authController.ts        # Register (with consent), Login (bcrypt + JWT), Me, Logout
│       │   ├── beneficiaryController.ts # Scoped list, transactional create with consent, detail read, consent withdrawal
│       │   ├── pregnancyController.ts   # Pregnancy records, ANC visits, deterministic risk flags & human flag review
│       │   ├── childController.ts       # Child records, growth measurements & configured growth alert flags
│       │   ├── schemeController.ts      # Search/filter verified schemes + Admin CRUD
│       │   ├── referralController.ts    # Emergency/worker referral creation, assignment, escalation & closure
│       │   ├── workerController.ts      # Prioritised daily follow-up queue sorted by risk/overdue severity
│       │   ├── chatController.ts        # Guardrailed POST /api/chat returning { reply, disclaimer, escalate }
│       │   └── adminController.ts       # Anonymised aggregated summary, user management, status/role updates, audit logs
│       └── routes/
│           ├── index.ts                 # Mounts all /api/* sub-routers + /api/health
│           ├── authRoutes.ts            # /api/auth/register, /login, /me, /logout
│           ├── beneficiaryRoutes.ts     # /api/beneficiaries, /api/beneficiaries/:id, /api/consents/:id/withdraw
│           ├── pregnancyRoutes.ts       # /api/pregnancies, /api/anc-visits
│           ├── childRoutes.ts           # /api/children, /api/growth-records
│           ├── schemeRoutes.ts          # /api/schemes
│           ├── referralRoutes.ts        # /api/referrals, /api/referrals/:id
│           ├── workerRoutes.ts          # /api/worker/follow-ups
│           ├── chatRoutes.ts            # /api/chat
│           └── adminRoutes.ts           # /api/admin/summary, /api/admin/users, /api/audit-logs
│
└── src/                                 # React + TypeScript Frontend (Vite SPA)
    ├── main.tsx                         # React entry point + i18n initialization
    ├── App.tsx                          # Role-aware routing, AuthProvider & responsive Layout shell
    ├── index.css                        # Tailwind CSS v4 + Yellow/White/Blue/Red theme tokens + Telugu typography
    ├── types/
    │   └── index.ts                     # Shared TypeScript interfaces for all 10 entities & API contracts
    ├── i18n/
    │   ├── index.ts                     # react-i18next setup (default 'te', instant toggle to 'en')
    │   ├── te.json                      # Complete Telugu translation resources for all 14 modules
    │   └── en.json                      # Complete English translation resources for all 14 modules
    ├── context/
    │   └── AuthContext.tsx              # In-memory JWT token & user profile state (never stores JWT in localStorage)
    ├── services/
    │   └── api.ts                       # Typed REST client sending Authorization: Bearer token to /api/*
    ├── data/
    │   └── healthContent.ts             # Verified bilingual content for Women Health, Nutrition/Anaemia, Menstrual, Adolescent, Anganwadi & Safety
    ├── components/
    │   ├── Layout.tsx                   # Mobile thumb bottom nav (<=15% height) + 1440px desktop sidebar + top bar with Telugu/English toggle
    │   ├── ConsentModal.tsx             # Plain-language Telugu/English informed consent acceptance/decline screen
    │   └── StatusBanner.tsx             # Accessible semantic warning/risk/disclaimer banners (color + icon + text)
    └── pages/
        ├── HomePage.tsx                 # Service tiles (Pregnancy, Child, Schemes, Women Health, AI Chat) + urgent Emergency action
        ├── AuthPage.tsx                 # Email/phone Login & Beneficiary Registration with explicit Consent + Demo credential helper
        ├── BeneficiaryDashboard.tsx     # Next visit date, health status, Telugu nutrition tips, consent withdrawal & chatbot shortcut
        ├── WomenHealthPage.tsx          # Tabs: Women Health, Nutrition & Anaemia, Menstrual Health, Adolescent Support, Anganwadi Services, Women Safety
        ├── PregnancyPage.tsx            # EDD/gravida overview, ANC timeline, vitals table (Hb/BP/weight/IFA), danger signs & review flags
        ├── ChildGrowthPage.tsx          # Child selector, Recharts weight/height growth chart, MUAC & faltering alerts, nutrition guidance
        ├── SchemesPage.tsx              # Search/filter 7 verified central schemes, official source URL, last_verified_on & interactive document checklist
        ├── ChatbotPage.tsx              # Guardrailed Telugu/English AI Assistant with visible disclaimer & danger-sign escalation banner
        ├── EmergencyPage.tsx            # Prominent helplines (108, 104, 181, 1098, 112), consent-backed referral request & live referral tracker
        ├── FieldWorkerDashboard.tsx     # Prioritised follow-up queue, Register Beneficiary modal, quick ANC/growth entry & escalation actions
        └── AdminDashboard.tsx           # Anonymised KPI counts & Recharts charts, User/Role/Status admin, Scheme CRUD & Audit Log viewer
```

---

## 3. Database Schema Summary (All 10 Tables — `arogya_sakhi`)

1. **`profiles`** — `id (UUID PK)`, `full_name`, `email (UNIQUE)`, `phone (UNIQUE)`, `password_hash`, `role`, `worker_type`, `area_code (IDX)`, `language`, `status`, `created_at`
2. **`beneficiaries`** — `id (UUID PK)`, `profile_id (FK profiles, nullable)`, `registered_by (FK profiles)`, `assigned_worker_id (FK profiles, IDX)`, `name`, `dob`, `category`, `village`, `mandal`, `habitation_type`, `phone`, `created_at`
3. **`pregnancies`** — `id (UUID PK)`, `beneficiary_id (FK beneficiaries, IDX)`, `lmp_date`, `edd`, `gravida`, `status`, `risk_flag`, `risk_reason`, `created_at`
4. **`anc_visits`** — `id (UUID PK)`, `pregnancy_id (FK pregnancies, IDX)`, `due_date (IDX)`, `visit_date`, `status`, `hb_value`, `bp_systolic`, `bp_diastolic`, `weight_kg`, `ifa_given`, `recorded_by (FK profiles)`
5. **`children`** — `id (UUID PK)`, `mother_id (FK beneficiaries, IDX)`, `name`, `dob`, `sex`, `anganwadi_centre`
6. **`growth_records`** — `id (UUID PK)`, `child_id (FK children, IDX)`, `measured_on`, `weight_kg`, `height_cm`, `muac_cm`, `flag`, `recorded_by (FK profiles)`
7. **`schemes`** — `id (UUID PK)`, `name_en`, `name_te`, `category`, `summary_en`, `summary_te`, `eligibility_notes`, `documents_needed`, `official_source_url`, `last_verified_on`, `verified_by`
8. **`referrals`** — `id (UUID PK)`, `beneficiary_id (FK beneficiaries, IDX)`, `source`, `reason`, `assigned_to (FK profiles, IDX)`, `status`, `created_at`, `closed_at`
9. **`consents`** — `id (UUID PK)`, `beneficiary_id (FK beneficiaries, IDX)`, `purpose`, `given_by`, `language`, `given_at`, `withdrawn_at`
10. **`audit_logs`** — `id (UUID PK)`, `actor_id (FK profiles, IDX)`, `action`, `table_name`, `record_id`, `logged_at (IDX)`

---

## 4. Windows Local PostgreSQL Setup & Security Highlights
- **Zero Cloud Cost / Zero Billing:** Runs 100% on local PostgreSQL (`arogya_sakhi`) installed on Windows (`psql -U postgres -c "CREATE DATABASE arogya_sakhi;"`, followed by `database/schema.sql` and `database/seed.sql`).
- **Server-Side Security:** `bcryptjs` password hashing, signed short-lived JWTs stored strictly in React memory (never `localStorage`), parameterized Drizzle/`pg` queries, Zod validation, Helmet headers, restricted CORS, and automated audit logging on sensitive reads/writes.
- **Responsible AI:** `POST /api/chat` runs strictly on the Express server with `GEMINI_API_KEY` in `.env`, returns `{ reply, disclaimer, escalate }`, cites verified `schemes` rows, refuses diagnosis/prescriptions/eligibility rulings, and triggers emergency referral alerts for danger signs.
