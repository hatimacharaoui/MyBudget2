# MyBudget — Client Experience Refresh

## Scope

This update reorganizes the experience from Dashboard through Settings while retaining the existing MyBudget identity, theme definitions, local-first architecture, and existing feature flows.

## What changed

### Navigation and application shell
- Grouped navigation into Overview, Manage Money, Plan Ahead, Insights, and Preferences.
- Added localized group labels for English, French, and Spanish.
- Added a compact page breadcrumb and a privacy/local-storage indicator with the selected currency.
- Increased the content canvas width and refined responsive page spacing.

### Shared interface quality
- Added a consistent page-stack treatment across Dashboard, Transactions, Budgets, Planner, Savings Goals, Debt, Reports, and Settings.
- Improved focus visibility for keyboard users, form control sizing, disabled states, card interaction, and reduced-motion handling.
- Kept existing theme IDs and theme token definitions unchanged; styling additions consume the existing CSS variables.

### Dashboard
- Added a monthly snapshot for net cash flow, savings rate, and total upcoming items.
- Added a next-payments preview with dates, amounts, income/expense distinction, and a direct link to Planner.

### Planner
- Added an at-a-glance summary for active recurring schedules, bills due in the next 30 days, and scheduled expense amount.

### Smart Insights
- Kept insights local-only and corrected the positive-state color to use the existing income theme token.

## Preserved
- MyBudget branding.
- All 10 existing theme definitions and their IDs.
- EN / FR / ES translations, with new labels added to all three.
- IndexedDB database name `MyBudgetLocalDB` and existing schema version 3.
- Existing transaction, budget, savings, debt, recurring, reminder, backup/restore, and PWA flows.
- Vercel configuration.

## Verification
- Parsed all 35 TypeScript / TSX source files: no syntax parse errors.
- Verified EN / FR / ES translation key parity: no missing or extra keys.
- Verified `package.json` and `vercel.json` JSON syntax.
- A dependency-backed `npm run lint` and `npm run build` could not be completed in this environment because `npm install` timed out. Run these locally before deploying.

## Important behaviour note
- Recurring transactions are generated when the app is opened, not by a background server while it is closed.
- Browser reminders require notification permission and the app to be open.
