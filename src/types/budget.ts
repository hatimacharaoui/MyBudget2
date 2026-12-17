export type CurrencyCode =
  | 'USD'
  | 'EUR'
  | 'GBP'
  | 'MAD'
  | 'CAD'
  | 'AUD'
  | 'JPY'
  | 'CHF';

export type ThemeId =
  | 'blush-pink'
  | 'ocean-blue'
  | 'sage-green'
  | 'lavender-dream'
  | 'warm-neutral'
  | 'midnight'
  | 'rose-bloom'
  | 'purple-dream'
  | 'dreamy-mint'
  | 'sky-blue';

export type AppearanceMode = 'light' | 'dark' | 'system';

export type LanguageCode = 'en' | 'fr' | 'es';

export type AppPageId =
  | 'dashboard'
  | 'transactions'
  | 'budgets'
  | 'goals'
  | 'debt'
  | 'reports'
  | 'planner'
  | 'settings';

export type TransactionType = 'income' | 'expense';

export type PaymentMethod =
  | 'Cash'
  | 'Debit Card'
  | 'Credit Card'
  | 'Bank Transfer'
  | 'Digital Wallet';

export type UpcomingKind =
  | 'bill'
  | 'planned-expense'
  | 'scheduled-payment'
  | 'debt-payment';

export interface UserProfile {
  id: string; // singleton 'primary'
  displayName: string;
  currency: CurrencyCode;
  language: LanguageCode;
  monthlyIncome: number;
  monthlyBudget: number;
  startingMonth: string; // YYYY-MM
  onboardingStep: 1 | 2;
  onboardingCompleted: boolean;
  themeId: ThemeId;
  appearanceMode: AppearanceMode;
  sidebarCollapsed: boolean;
  updatedAt: string;
}

export interface Category {
  id: string;
  name: string;
  type: TransactionType;
  color: string;
  isDefault: boolean;
}

export type RecurrenceFrequency = 'daily' | 'weekly' | 'monthly' | 'yearly';

export interface RecurringTransaction {
  id: string;
  title: string;
  type: TransactionType;
  amount: number;
  categoryId: string;
  categoryName: string;
  frequency: RecurrenceFrequency;
  interval: number;
  startDate: string;
  nextRunDate: string;
  endDate?: string;
  paymentMethod?: PaymentMethod | string;
  notes?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Transaction {
  id: string;
  type: TransactionType;
  title: string;
  amount: number;
  categoryId: string;
  categoryName: string;
  date: string; // YYYY-MM-DD
  monthKey: string; // YYYY-MM
  paymentMethod?: PaymentMethod | string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
  recurringRuleId?: string;
}

export interface MonthlyBudget {
  monthKey: string; // YYYY-MM (primary key)
  amount: number;
  updatedAt: string;
}

export interface CategoryBudget {
  id: string; // `${monthKey}__${categoryId}`
  monthKey: string; // YYYY-MM
  categoryId: string;
  amount: number;
  updatedAt: string;
}

export interface SavingsGoal {
  id: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  targetDate?: string; // YYYY-MM or YYYY-MM-DD
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DebtItem {
  id: string;
  name: string; // Debt or creditor name
  originalAmount: number;
  remainingAmount: number;
  startDate: string; // YYYY-MM-DD
  dueDate?: string; // YYYY-MM-DD (optional)
  plannedPaymentAmount?: number; // optional scheduled payment amount
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DebtPayment {
  id: string;
  debtId: string;
  amount: number;
  date: string; // YYYY-MM-DD
  notes?: string;
  createdAt: string;
}

export interface UpcomingItem {
  id: string;
  description: string;
  kind: UpcomingKind;
  type: TransactionType;
  amount: number;
  dueDate: string; // YYYY-MM-DD
  categoryId?: string;
  categoryName?: string;
  debtId?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface BackupPayload {
  version: number;
  exportedAt: string;
  appName: string;
  profile: UserProfile;
  categories: Category[];
  transactions: Transaction[];
  monthlyBudgets: MonthlyBudget[];
  categoryBudgets: CategoryBudget[];
  savingsGoals: SavingsGoal[];
  debts?: DebtItem[];
  debtPayments?: DebtPayment[];
  upcomingItems?: UpcomingItem[];
  recurringTransactions?: RecurringTransaction[];
}

export interface BudgetAlert {
  id: string;
  level: 'warning' | 'danger';
  title: string;
  description: string;
  pct: number;
}
