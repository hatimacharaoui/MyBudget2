import Dexie, { Table } from 'dexie';
import {
  BackupPayload,
  Category,
  CategoryBudget,
  DebtItem,
  DebtPayment,
  MonthlyBudget,
  SavingsGoal,
  Transaction,
  UpcomingItem,
  UserProfile,
  RecurringTransaction,
} from '../types/budget';

export const DEFAULT_CATEGORIES: Category[] = [
  { id: 'cat-housing', name: 'Housing & Rent', type: 'expense', color: '#6B8B73', isDefault: true },
  { id: 'cat-groceries', name: 'Groceries & Dining', type: 'expense', color: '#D7A396', isDefault: true },
  { id: 'cat-transport', name: 'Transportation', type: 'expense', color: '#98B49E', isDefault: true },
  { id: 'cat-utilities', name: 'Utilities & Bills', type: 'expense', color: '#DFC08E', isDefault: true },
  { id: 'cat-wellness', name: 'Personal & Wellness', type: 'expense', color: '#A8A3C7', isDefault: true },
  { id: 'cat-leisure', name: 'Shopping & Leisure', type: 'expense', color: '#89A7B1', isDefault: true },
  { id: 'cat-debt', name: 'Debt Repayment', type: 'expense', color: '#C47B6B', isDefault: true },
  { id: 'cat-salary', name: 'Primary Income', type: 'income', color: '#487559', isDefault: true },
  { id: 'cat-freelance', name: 'Freelance & Bonus', type: 'income', color: '#7D9B84', isDefault: true },
  { id: 'cat-other-inc', name: 'Other Income', type: 'income', color: '#A4BEA8', isDefault: true },
];

export function getCurrentMonthKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function createDefaultProfile(): UserProfile {
  const now = new Date().toISOString();
  return {
    id: 'primary',
    displayName: '',
    currency: 'USD',
    language: 'en',
    monthlyIncome: 0,
    monthlyBudget: 0,
    startingMonth: getCurrentMonthKey(),
    onboardingStep: 1,
    onboardingCompleted: false,
    themeId: 'sage-green',
    appearanceMode: 'light',
    sidebarCollapsed: false,
    updatedAt: now,
  };
}

class MyBudgetDatabase extends Dexie {
  profile!: Table<UserProfile, string>;
  categories!: Table<Category, string>;
  transactions!: Table<Transaction, string>;
  monthlyBudgets!: Table<MonthlyBudget, string>;
  categoryBudgets!: Table<CategoryBudget, string>;
  savingsGoals!: Table<SavingsGoal, string>;
  debts!: Table<DebtItem, string>;
  debtPayments!: Table<DebtPayment, string>;
  upcomingItems!: Table<UpcomingItem, string>;
  recurringTransactions!: Table<RecurringTransaction, string>;

  constructor() {
    super('MyBudgetLocalDB');
    this.version(1).stores({
      profile: 'id',
      categories: 'id, type, name',
      transactions: 'id, type, categoryId, monthKey, date, createdAt',
      monthlyBudgets: 'monthKey',
      categoryBudgets: 'id, monthKey, categoryId',
      savingsGoals: 'id, createdAt',
    });

    this.version(2).stores({
      profile: 'id',
      categories: 'id, type, name',
      transactions: 'id, type, categoryId, monthKey, date, createdAt',
      monthlyBudgets: 'monthKey',
      categoryBudgets: 'id, monthKey, categoryId',
      savingsGoals: 'id, createdAt',
      debts: 'id, dueDate, createdAt',
      debtPayments: 'id, debtId, date, createdAt',
      upcomingItems: 'id, dueDate, kind, createdAt',
    });

    this.version(3).stores({
      profile: 'id',
      categories: 'id, type, name',
      transactions: 'id, type, categoryId, monthKey, date, createdAt, recurringRuleId',
      monthlyBudgets: 'monthKey',
      categoryBudgets: 'id, monthKey, categoryId',
      savingsGoals: 'id, createdAt',
      debts: 'id, dueDate, createdAt',
      debtPayments: 'id, debtId, date, createdAt',
      upcomingItems: 'id, dueDate, kind, createdAt',
      recurringTransactions: 'id, isActive, nextRunDate, type',
    });
  }
}

export const db = new MyBudgetDatabase();

export async function ensureDatabaseInitialized(): Promise<{
  profile: UserProfile;
  categories: Category[];
  transactions: Transaction[];
  monthlyBudgets: MonthlyBudget[];
  categoryBudgets: CategoryBudget[];
  savingsGoals: SavingsGoal[];
  debts: DebtItem[];
  debtPayments: DebtPayment[];
  upcomingItems: UpcomingItem[];
  recurringTransactions: RecurringTransaction[];
}> {
  const existingCategories = await db.categories.count();
  if (existingCategories === 0) {
    await db.categories.bulkPut(DEFAULT_CATEGORIES);
  } else {
    const debtCat = await db.categories.get('cat-debt');
    if (!debtCat) {
      await db.categories.put({
        id: 'cat-debt',
        name: 'Debt Repayment',
        type: 'expense',
        color: '#C47B6B',
        isDefault: true,
      });
    }
  }

  let profile = await db.profile.get('primary');
  if (!profile) {
    profile = createDefaultProfile();
    await db.profile.put(profile);
  } else if (!profile.language) {
    profile = { ...profile, language: 'en' };
    await db.profile.put(profile);
  }

  const [
    categories,
    transactions,
    monthlyBudgets,
    categoryBudgets,
    savingsGoals,
    debts,
    debtPayments,
    upcomingItems,
    recurringTransactions,
  ] = await Promise.all([
    db.categories.toArray(),
    db.transactions.orderBy('date').reverse().toArray(),
    db.monthlyBudgets.toArray(),
    db.categoryBudgets.toArray(),
    db.savingsGoals.orderBy('createdAt').toArray(),
    db.debts.orderBy('createdAt').reverse().toArray(),
    db.debtPayments.orderBy('date').reverse().toArray(),
    db.upcomingItems.orderBy('dueDate').toArray(),
    db.recurringTransactions.orderBy('nextRunDate').toArray(),
  ]);

  return {
    profile,
    categories,
    transactions,
    monthlyBudgets,
    categoryBudgets,
    savingsGoals,
    debts,
    debtPayments,
    upcomingItems,
    recurringTransactions,
  };
}

export async function saveProfile(partial: Partial<UserProfile>): Promise<UserProfile> {
  const current = (await db.profile.get('primary')) || createDefaultProfile();
  const next: UserProfile = {
    ...current,
    ...partial,
    id: 'primary',
    updatedAt: new Date().toISOString(),
  };
  await db.profile.put(next);
  return next;
}

export async function exportDatabaseBackup(): Promise<BackupPayload> {
  const data = await ensureDatabaseInitialized();
  return {
    version: 3,
    exportedAt: new Date().toISOString(),
    appName: 'MyBudget',
    profile: data.profile,
    categories: data.categories,
    transactions: data.transactions,
    monthlyBudgets: data.monthlyBudgets,
    categoryBudgets: data.categoryBudgets,
    savingsGoals: data.savingsGoals,
    debts: data.debts,
    debtPayments: data.debtPayments,
    upcomingItems: data.upcomingItems,
    recurringTransactions: data.recurringTransactions,
  };
}

export async function restoreDatabaseBackup(payload: BackupPayload): Promise<void> {
  await db.transaction(
    'rw',
    [
      db.profile,
      db.categories,
      db.transactions,
      db.monthlyBudgets,
      db.categoryBudgets,
      db.savingsGoals,
      db.debts,
      db.debtPayments,
      db.upcomingItems,
      db.recurringTransactions,
    ],
    async () => {
      await Promise.all([
        db.profile.clear(),
        db.categories.clear(),
        db.transactions.clear(),
        db.monthlyBudgets.clear(),
        db.categoryBudgets.clear(),
        db.savingsGoals.clear(),
        db.debts.clear(),
        db.debtPayments.clear(),
        db.upcomingItems.clear(),
        db.recurringTransactions.clear(),
      ]);

      await db.profile.put({
        ...payload.profile,
        id: 'primary',
        language: payload.profile.language || 'en',
      });
      if (payload.categories.length > 0) {
        await db.categories.bulkPut(payload.categories);
      } else {
        await db.categories.bulkPut(DEFAULT_CATEGORIES);
      }
      if (payload.transactions.length > 0) {
        await db.transactions.bulkPut(payload.transactions);
      }
      if (payload.monthlyBudgets.length > 0) {
        await db.monthlyBudgets.bulkPut(payload.monthlyBudgets);
      }
      if (payload.categoryBudgets.length > 0) {
        await db.categoryBudgets.bulkPut(payload.categoryBudgets);
      }
      if (payload.savingsGoals.length > 0) {
        await db.savingsGoals.bulkPut(payload.savingsGoals);
      }
      if (payload.debts && payload.debts.length > 0) {
        await db.debts.bulkPut(payload.debts);
      }
      if (payload.debtPayments && payload.debtPayments.length > 0) {
        await db.debtPayments.bulkPut(payload.debtPayments);
      }
      if (payload.upcomingItems && payload.upcomingItems.length > 0) {
        await db.upcomingItems.bulkPut(payload.upcomingItems);
      }
      if (payload.recurringTransactions?.length) {
        await db.recurringTransactions.bulkPut(payload.recurringTransactions);
      }
    }
  );
}

export async function resetAllDatabaseData(): Promise<UserProfile> {
  const freshProfile = createDefaultProfile();
  await db.transaction(
    'rw',
    [
      db.profile,
      db.categories,
      db.transactions,
      db.monthlyBudgets,
      db.categoryBudgets,
      db.savingsGoals,
      db.debts,
      db.debtPayments,
      db.upcomingItems,
      db.recurringTransactions,
    ],
    async () => {
      await Promise.all([
        db.profile.clear(),
        db.categories.clear(),
        db.transactions.clear(),
        db.monthlyBudgets.clear(),
        db.categoryBudgets.clear(),
        db.savingsGoals.clear(),
        db.debts.clear(),
        db.debtPayments.clear(),
        db.upcomingItems.clear(),
        db.recurringTransactions.clear(),
      ]);
      await db.categories.bulkPut(DEFAULT_CATEGORIES);
      await db.profile.put(freshProfile);
    }
  );
  return freshProfile;
}
