# BanCSU Feature File Guide

This project keeps the existing BanCSU UI, routes, and feature behavior while separating the large member/admin templates into smaller feature components.

## Admin features

Feature UI files are in `src/views/admin/features/`:

- `AdminOverviewFeature.vue` — overview metrics, recent transactions, quick actions
- `AdminOrganizationsFeature.vue` — organization approvals and organization list
- `AdminLoansFeature.vue` — loan review and loan decisions
- `AdminQueuesFeature.vue` — deposit/withdrawal/request approval queues
- `AdminUsersFeature.vue` — user and role management
- `AdminReportsFeature.vue` — transaction/loan reporting, CSV export, and early-payer summary
- `AdminAnalyticsFeature.vue` — early-payer analytics and trends
- `AdminSettingsFeature.vue` — system settings
- `AdminAuditFeature.vue` — audit log

The admin page shell and shared calculations/actions remain in `src/views/AdminView.vue`. Shared state/actions are provided to the feature components through `adminFeatureContext`. If adding a new admin feature, create a component in the folder, import it into `AdminView.vue`, add it to the section switch, and add its data/actions to the provided context if it needs them.

**Early payers are available in both Reports and Analytics:** Reports shows an early-payer summary and CSV export; Analytics contains the detailed early-payer view and trend information.

## Member / organization features

Member service UI files are in `src/views/member/features/`:

- `MemberMoneyFeature.vue` — transfers, deposits, and withdrawals
- `MemberHistoryFeature.vue` — transaction history
- `MemberQrFeature.vue` — personal payment QR and save action
- `MemberScanFeature.vue` — QR scanner
- `MemberLoanFeature.vue` — loan application
- `MemberProfileFeature.vue` — profile editing

`src/views/BankingView.vue` remains the shared member-services shell and owns the service actions/scanner lifecycle. It provides shared state through `bankingFeatureContext`. The dashboard is in `src/views/DashboardView.vue`; login, registration, and account-type selection are separate files in `src/views/`.

## Where to change common behavior

- Shared account data, transactions, loans, and decisions: `src/stores/bank.ts`
- Routes and role guards: `src/router/index.ts`
- Global visual styles/tokens: `src/styles.css`
- Admin feature calculations, report filtering, CSV exports, and early-payer qualification: `src/views/AdminView.vue`
- Member service actions and QR scanner lifecycle: `src/views/BankingView.vue`

## Run locally

After extracting the project, open its project folder in a terminal and run:

```powershell
npm install
npm run dev
```

Keep the terminal open. Open the Local URL printed by Vite. The project uses JSON Server on port 3001 and Vite on port 5173 by default.
