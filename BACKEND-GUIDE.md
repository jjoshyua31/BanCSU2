# BanCSU Backend (NestJS + PostgreSQL)

## 1. Setup
1. Install PostgreSQL and create the database: `CREATE DATABASE bancsu;`
2. Copy `server/.env.example` to `server/.env`; set your Postgres password in `DATABASE_URL`, plus `JWT_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`. Never commit `.env`.
3. In the project root: `npm install` (also installs `server/`), then `npm run dev`.
   API: http://localhost:3001/api  |  Frontend: http://localhost:5173
Tables are created on first start and the admin account is seeded automatically.

## 2. Structure (server/src)
- `main.ts` – bootstrap, `/api` prefix, CORS, global validation
- `database/` – PostgreSQL service (transactions, balance ledger, settings, audit)
- `auth/` – register/login/JWT, global `AuthGuard`, decorators `@Public @Roles @ActiveOnly @CurrentUser`
- `bank/` – member/organization features (account, transfers, deposits, withdrawals, history, loans, profile)
- `admin/` – admin features (overview, organizations, loans, queues, users, reports, analytics, settings, audit)
- `sql/schema.sql` – database tables

## 3. Endpoints (send `Authorization: Bearer <token>`)
Public: POST /auth/register, POST /auth/login
Member/Org: GET /auth/me, POST /auth/change-password, PATCH /profile, GET /account,
GET /accounts/lookup/:accountNumber, GET /transactions?q&type&from&to, POST /transfers,
POST /deposits, POST /withdrawals, GET /requests, GET /loans, POST /loans, POST /loans/:id/repay
Admin (/admin/...): overview, organizations (+POST :id/decision), loans (+POST :id/decision),
requests (+POST :id/decision), users (+PATCH :id), reports/transactions|loans|early-payers (?format=csv),
analytics/early-payers, settings (GET/PUT), audit

## 4. Rules enforced by the server
- bcrypt passwords, JWT (8h), roles checked server-side, suspended users blocked instantly.
- Members are active immediately; organizations are `pending` until an admin approves.
- Balance can never go negative; transfers lock both accounts inside a DB transaction.
- Deposits/withdrawals are requests; balance changes only when an admin approves.
- Loans use simple interest at the admin-set rate; approval releases the money; full repayment before the due date = early payer.
