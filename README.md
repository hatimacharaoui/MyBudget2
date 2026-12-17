# MyBudget — Personal Budget Planner

A local-first personal budgeting Progressive Web App. Your financial data stays in your browser using IndexedDB; no account or bank connection is required.

## Features

- Dashboard with budget progress, cash flow and locally generated Smart Insights.
- Transactions, categories, monthly budgets, savings goals and debt tracking.
- Planner for recurring income/expenses, bill reminders and a monthly due-date calendar.
- Recurring transactions are generated idempotently when the app is opened.
- JSON backup and restore, ten visual themes, and English/French/Spanish interface.
- Installable PWA with offline support.

## Run locally

Requirements: Node.js 20.19+ or 22.12+.

```bash
npm install
npm run dev
```

## Build

```bash
npm run lint
npm run build
```

The production build is generated in `dist/`.

## Data and privacy

Data is stored locally in IndexedDB (`MyBudgetLocalDB`). Recurring schedules, upcoming reminders and existing financial records are included in JSON backups. Smart Insights are deterministic calculations performed locally; no AI API or bank connection is used. Browser notifications are optional and are shown when the app is open and a reminder is due today or tomorrow.

## Database migration

Database version 3 adds the recurring transaction table and a recurring-rule reference index. Existing version 2 records are retained by Dexie migration.


## Client experience refresh

The application navigation is organized into Overview, Manage Money, Plan Ahead, Insights, and Preferences. All existing theme IDs and visual theme tokens are retained. Shared page styling now provides consistent spacing, keyboard focus visibility, responsive form controls, and reduced-motion support.

The Dashboard includes a compact monthly snapshot (net cash flow, savings rate, and upcoming count) plus a preview of the next scheduled payments. Planner includes a payment overview for active recurring schedules, bills due within 30 days, and their scheduled expense total.

Smart Insights remain on-device and use saved transaction/reminder data only. They do not connect to a bank or external AI service. Recurring transactions are generated when the application is opened; browser reminders require permission and the application to be open.

### Verification note

The source files were syntax-transpiled and checked for translation-key parity. A full dependency-backed TypeScript check and production build still need to be run in an environment where npm dependencies can be installed (`npm install`, `npm run lint`, `npm run build`).
