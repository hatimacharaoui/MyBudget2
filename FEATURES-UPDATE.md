# MyBudget feature update

## What's new

- Planner & Bills page combines recurring schedules and bill reminders in one clear place.
- Recurring income and expenses support daily, weekly, monthly and yearly intervals, optional end dates, pause/resume and delete.
- Due recurring entries are generated locally when the app starts. Stable occurrence IDs prevent duplicate transaction creation.
- Calendar view displays upcoming reminders and the next date for active recurring schedules.
- Optional browser notifications show due-today and due-tomorrow reminders while the app is open and permission is granted.
- Smart Insights on the dashboard show rule-based observations using local transactions and upcoming items. This is not a connected AI service.
- Dexie database upgraded to version 3; existing version 2 records are retained. Recurring schedules are included in JSON backup/restore.
- Existing themes, theme artwork, PWA configuration and page styling system were preserved.

## Important behavior

Recurring entries are created when MyBudget is opened, not by a background server. Browser notifications are not guaranteed when the app/browser is closed. All schedules and financial records remain local in IndexedDB.


## Client experience and navigation refresh

- Reorganized the sidebar into clear navigation groups: Overview, Manage Money, Plan Ahead, Insights, and Preferences.
- Added a compact page breadcrumb and a local-privacy / currency indicator.
- Standardized page spacing, input sizing, focus states, subtle card interactions, and reduced-motion behaviour without changing the ten theme definitions.
- Expanded Dashboard with monthly net cash flow, savings rate, upcoming count, and next scheduled payments preview.
- Expanded Planner with active recurring schedule count, bills due within 30 days, and scheduled expense total.
- Corrected Smart Insights success styling to use the existing income theme token.
- Added English, French, and Spanish copy for the new UI labels.
