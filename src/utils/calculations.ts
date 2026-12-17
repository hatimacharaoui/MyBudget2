import {
  BackupPayload,
  BudgetAlert,
  Category,
  CategoryBudget,
  LanguageCode,
  MonthlyBudget,
  Transaction,
  UserProfile,
} from '../types/budget';
import { getCategoryLabel, translate } from '../i18n/translations';
import { formatCurrency, formatShortMonth, getTrailingMonthKeys } from './formatters';

export interface MonthlySummary {
  totalIncome: number;
  totalExpenses: number;
  availableBalance: number;
  monthlyBudget: number;
  budgetRemaining: number;
  budgetUsedPct: number;
  savingsRatePct: number;
}

export function getEffectiveMonthlyBudget(
  monthKey: string,
  monthlyBudgets: MonthlyBudget[],
  fallbackBudget: number
): number {
  const override = monthlyBudgets.find((b) => b.monthKey === monthKey);
  return override ? override.amount : fallbackBudget;
}

export function calculateMonthlySummary(
  monthKey: string,
  transactions: Transaction[],
  monthlyBudgets: MonthlyBudget[],
  profile: UserProfile
): MonthlySummary {
  const monthTx = transactions.filter((t) => t.monthKey === monthKey);
  const totalIncome = monthTx
    .filter((t) => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);
  const totalExpenses = monthTx
    .filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);

  const availableBalance = totalIncome - totalExpenses;
  const monthlyBudget = getEffectiveMonthlyBudget(monthKey, monthlyBudgets, profile.monthlyBudget);
  const budgetRemaining = Math.max(0, monthlyBudget - totalExpenses);
  const budgetUsedPct =
    monthlyBudget > 0 ? Math.round((totalExpenses / monthlyBudget) * 100) : 0;
  const savingsRatePct =
    totalIncome > 0 ? Math.max(0, Math.round(((totalIncome - totalExpenses) / totalIncome) * 100)) : 0;

  return {
    totalIncome,
    totalExpenses,
    availableBalance,
    monthlyBudget,
    budgetRemaining,
    budgetUsedPct,
    savingsRatePct,
  };
}

export interface CategoryBreakdownItem {
  categoryId: string;
  name: string;
  amount: number;
  percentage: number;
  color: string;
  budgetLimit: number;
  budgetUsedPct: number;
}

export function calculateExpenseBreakdown(
  monthKey: string,
  transactions: Transaction[],
  categories: Category[],
  categoryBudgets: CategoryBudget[],
  chartPalette: string[],
  language: LanguageCode = 'en'
): CategoryBreakdownItem[] {
  const expenseCategories = categories.filter((c) => c.type === 'expense');
  const monthExpenses = transactions.filter(
    (t) => t.monthKey === monthKey && t.type === 'expense'
  );
  const totalSpent = monthExpenses.reduce((sum, t) => sum + t.amount, 0);

  const totalsMap = new Map<string, number>();
  for (const tx of monthExpenses) {
    totalsMap.set(tx.categoryId, (totalsMap.get(tx.categoryId) || 0) + tx.amount);
  }

  return expenseCategories
    .map((cat, idx) => {
      const amount = totalsMap.get(cat.id) || 0;
      const limitObj = categoryBudgets.find(
        (cb) => cb.monthKey === monthKey && cb.categoryId === cat.id
      );
      const budgetLimit = limitObj?.amount || 0;
      const budgetUsedPct =
        budgetLimit > 0 ? Math.round((amount / budgetLimit) * 100) : 0;
      const percentage = totalSpent > 0 ? Math.round((amount / totalSpent) * 100) : 0;

      return {
        categoryId: cat.id,
        name: getCategoryLabel(cat.id, cat.name, language),
        amount,
        percentage,
        color: chartPalette[idx % chartPalette.length] || cat.color,
        budgetLimit,
        budgetUsedPct,
      };
    })
    .sort((a, b) => b.amount - a.amount || a.name.localeCompare(b.name));
}

export function calculateCashflowSeries(
  endMonthKey: string,
  monthCount: number,
  transactions: Transaction[],
  language: LanguageCode = 'en'
): { monthKey: string; label: string; income: number; expenses: number; net: number }[] {
  const keys = getTrailingMonthKeys(endMonthKey, monthCount);
  return keys.map((key) => {
    const monthTx = transactions.filter((t) => t.monthKey === key);
    const income = monthTx
      .filter((t) => t.type === 'income')
      .reduce((s, t) => s + t.amount, 0);
    const expenses = monthTx
      .filter((t) => t.type === 'expense')
      .reduce((s, t) => s + t.amount, 0);
    return {
      monthKey: key,
      label: formatShortMonth(key, language),
      income,
      expenses,
      net: income - expenses,
    };
  });
}

export function calculateYearlySeries(
  year: number,
  transactions: Transaction[],
  language: LanguageCode = 'en'
): { monthKey: string; label: string; income: number; expenses: number; net: number }[] {
  const keys = Array.from({ length: 12 }, (_, i) => `${year}-${String(i + 1).padStart(2, '0')}`);
  return keys.map((key) => {
    const monthTx = transactions.filter((t) => t.monthKey === key);
    const income = monthTx
      .filter((t) => t.type === 'income')
      .reduce((s, t) => s + t.amount, 0);
    const expenses = monthTx
      .filter((t) => t.type === 'expense')
      .reduce((s, t) => s + t.amount, 0);
    return {
      monthKey: key,
      label: formatShortMonth(key, language),
      income,
      expenses,
      net: income - expenses,
    };
  });
}

export function calculateBudgetAlerts(
  summary: MonthlySummary,
  breakdown: CategoryBreakdownItem[],
  profile: UserProfile,
  language: LanguageCode = 'en'
): BudgetAlert[] {
  const alerts: BudgetAlert[] = [];

  if (summary.monthlyBudget > 0) {
    if (summary.totalExpenses > summary.monthlyBudget) {
      alerts.push({
        id: 'alert-monthly-over',
        level: 'danger',
        title: translate(language, 'alert.monthlyOverTitle'),
        description: translate(language, 'alert.monthlyOverDesc', {
          over: formatCurrency(
            summary.totalExpenses - summary.monthlyBudget,
            profile.currency,
            undefined,
            language
          ),
          limit: formatCurrency(summary.monthlyBudget, profile.currency, undefined, language),
        }),
        pct: summary.budgetUsedPct,
      });
    } else if (summary.budgetUsedPct >= 85) {
      alerts.push({
        id: 'alert-monthly-warn',
        level: 'warning',
        title: translate(language, 'alert.monthlyWarnTitle'),
        description: translate(language, 'alert.monthlyWarnDesc', {
          pct: summary.budgetUsedPct,
          remaining: formatCurrency(summary.budgetRemaining, profile.currency, undefined, language),
        }),
        pct: summary.budgetUsedPct,
      });
    }
  }

  for (const cat of breakdown) {
    if (cat.budgetLimit > 0) {
      if (cat.amount > cat.budgetLimit) {
        alerts.push({
          id: `alert-cat-${cat.categoryId}`,
          level: 'danger',
          title: translate(language, 'alert.catOverTitle', { name: cat.name }),
          description: translate(language, 'alert.catOverDesc', {
            spent: formatCurrency(cat.amount, profile.currency, undefined, language),
            limit: formatCurrency(cat.budgetLimit, profile.currency, undefined, language),
          }),
          pct: cat.budgetUsedPct,
        });
      } else if (cat.budgetUsedPct >= 80) {
        alerts.push({
          id: `alert-cat-${cat.categoryId}`,
          level: 'warning',
          title: translate(language, 'alert.catWarnTitle', { name: cat.name }),
          description: translate(language, 'alert.catWarnDesc', {
            pct: cat.budgetUsedPct,
            limit: formatCurrency(cat.budgetLimit, profile.currency, undefined, language),
          }),
          pct: cat.budgetUsedPct,
        });
      }
    }
  }

  return alerts;
}

export function isDuplicateTransaction(
  candidate: {
    type: 'income' | 'expense';
    title: string;
    amount: number;
    date: string;
    categoryId: string;
  },
  existing: Transaction[],
  excludeId?: string
): boolean {
  const normalizedTitle = candidate.title.trim().toLowerCase();
  return existing.some(
    (t) =>
      t.id !== excludeId &&
      t.type === candidate.type &&
      t.date === candidate.date &&
      t.categoryId === candidate.categoryId &&
      Math.abs(t.amount - candidate.amount) < 0.005 &&
      t.title.trim().toLowerCase() === normalizedTitle
  );
}

export function validateBackupPayload(
  raw: unknown,
  language: LanguageCode = 'en'
): {
  valid: boolean;
  error?: string;
  payload?: BackupPayload;
} {
  if (!raw || typeof raw !== 'object') {
    return { valid: false, error: translate(language, 'backup.errObject') };
  }

  const obj = raw as Record<string, unknown>;
  if (!obj.profile || typeof obj.profile !== 'object') {
    return { valid: false, error: translate(language, 'backup.errProfile') };
  }

  const prof = obj.profile as Record<string, unknown>;
  if (typeof prof.displayName !== 'string' || typeof prof.currency !== 'string') {
    return { valid: false, error: translate(language, 'backup.errProfileFields') };
  }

  if (!Array.isArray(obj.transactions) || !Array.isArray(obj.categories) || !Array.isArray(obj.savingsGoals)) {
    return { valid: false, error: translate(language, 'backup.errArrays') };
  }

  for (const tx of obj.transactions) {
    if (
      !tx ||
      typeof tx !== 'object' ||
      typeof (tx as Transaction).id !== 'string' ||
      typeof (tx as Transaction).amount !== 'number' ||
      (tx as Transaction).amount < 0 ||
      ((tx as Transaction).type !== 'income' && (tx as Transaction).type !== 'expense')
    ) {
      return { valid: false, error: translate(language, 'backup.errTx') };
    }
  }

  for (const goal of obj.savingsGoals) {
    if (
      !goal ||
      typeof goal !== 'object' ||
      typeof (goal as { id: unknown }).id !== 'string' ||
      typeof (goal as { targetAmount: unknown }).targetAmount !== 'number'
    ) {
      return { valid: false, error: translate(language, 'backup.errGoal') };
    }
  }

  if (obj.debts !== undefined && !Array.isArray(obj.debts)) {
    return { valid: false, error: translate(language, 'backup.errDebts') };
  }
  if (obj.debtPayments !== undefined && !Array.isArray(obj.debtPayments)) {
    return { valid: false, error: translate(language, 'backup.errDebtPayments') };
  }
  if (obj.upcomingItems !== undefined && !Array.isArray(obj.upcomingItems)) {
    return { valid: false, error: translate(language, 'backup.errUpcoming') };
  }
  if (obj.recurringTransactions !== undefined && (!Array.isArray(obj.recurringTransactions) || obj.recurringTransactions.some((item) => {
    if (!item || typeof item !== 'object') return true;
    const rule = item as Record<string, unknown>;
    return typeof rule.id !== 'string' || typeof rule.title !== 'string' || typeof rule.amount !== 'number' ||
      (rule.type !== 'income' && rule.type !== 'expense') ||
      !['daily', 'weekly', 'monthly', 'yearly'].includes(String(rule.frequency)) ||
      typeof rule.startDate !== 'string' || typeof rule.nextRunDate !== 'string' || typeof rule.isActive !== 'boolean';
  }))) {
    return { valid: false, error: translate(language, 'backup.errRecurring') };
  }

  return { valid: true, payload: raw as BackupPayload };
}

export interface DebtSummary {
  totalOriginalDebt: number;
  totalRemainingDebt: number;
  totalAmountPaid: number;
  overallProgressPct: number;
  activeDebtCount: number;
  paidOffCount: number;
}

export function calculateDebtSummary(
  debts: { originalAmount: number; remainingAmount: number }[]
): DebtSummary {
  const totalOriginalDebt = debts.reduce((sum, d) => sum + Math.max(0, d.originalAmount), 0);
  const totalRemainingDebt = debts.reduce((sum, d) => sum + Math.max(0, d.remainingAmount), 0);
  const totalAmountPaid = Math.max(0, totalOriginalDebt - totalRemainingDebt);
  const overallProgressPct =
    totalOriginalDebt > 0
      ? Math.min(100, Math.round((totalAmountPaid / totalOriginalDebt) * 100))
      : 0;
  const paidOffCount = debts.filter((d) => d.remainingAmount <= 0).length;
  const activeDebtCount = debts.length - paidOffCount;

  return {
    totalOriginalDebt,
    totalRemainingDebt,
    totalAmountPaid,
    overallProgressPct,
    activeDebtCount,
    paidOffCount,
  };
}
