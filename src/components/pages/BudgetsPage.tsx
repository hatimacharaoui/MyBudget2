import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Plus, Save } from 'lucide-react';
import { useI18n } from '../../i18n/I18nContext';
import { ThemeTokens } from '../../themes/themes';
import {
  Category,
  CategoryBudget,
  MonthlyBudget,
  Transaction,
  UserProfile,
} from '../../types/budget';
import {
  calculateBudgetAlerts,
  calculateExpenseBreakdown,
  calculateMonthlySummary,
} from '../../utils/calculations';
import { getCurrencySymbol } from '../../utils/formatters';
import { MonthYearPicker } from '../ui/MonthYearPicker';

interface BudgetsPageProps {
  profile: UserProfile;
  themeTokens: ThemeTokens;
  activeMonthKey: string;
  onChangeMonth: (monthKey: string) => void;
  transactions: Transaction[];
  categories: Category[];
  monthlyBudgets: MonthlyBudget[];
  categoryBudgets: CategoryBudget[];
  onSaveMonthlyBudget: (monthKey: string, amount: number) => Promise<void>;
  onSaveCategoryBudget: (monthKey: string, categoryId: string, amount: number) => Promise<void>;
  onAddCategory: (name: string, type: 'expense' | 'income') => Promise<void>;
}

export const BudgetsPage: React.FC<BudgetsPageProps> = ({
  profile,
  themeTokens,
  activeMonthKey,
  onChangeMonth,
  transactions,
  categories,
  monthlyBudgets,
  categoryBudgets,
  onSaveMonthlyBudget,
  onSaveCategoryBudget,
  onAddCategory,
}) => {
  const { t, language, formatCurrency, formatMonth } = useI18n();

  const summary = useMemo(
    () => calculateMonthlySummary(activeMonthKey, transactions, monthlyBudgets, profile),
    [activeMonthKey, transactions, monthlyBudgets, profile]
  );

  const breakdown = useMemo(
    () =>
      calculateExpenseBreakdown(
        activeMonthKey,
        transactions,
        categories,
        categoryBudgets,
        themeTokens.chartPalette,
        language
      ),
    [activeMonthKey, transactions, categories, categoryBudgets, themeTokens.chartPalette, language]
  );

  const alerts = useMemo(
    () => calculateBudgetAlerts(summary, breakdown, profile, language),
    [summary, breakdown, profile, language]
  );

  const [monthlyInput, setMonthlyInput] = useState(String(summary.monthlyBudget));
  const [catDrafts, setCatDrafts] = useState<Record<string, string>>({});
  const [newCatName, setNewCatName] = useState('');

  useEffect(() => {
    setMonthlyInput(String(summary.monthlyBudget));
  }, [summary.monthlyBudget, activeMonthKey]);

  useEffect(() => {
    const next: Record<string, string> = {};
    for (const item of breakdown) {
      next[item.categoryId] = item.budgetLimit > 0 ? String(item.budgetLimit) : '';
    }
    setCatDrafts(next);
  }, [breakdown, activeMonthKey]);

  const symbol = getCurrencySymbol(profile.currency);
  const totalAllocated = breakdown.reduce((s, item) => s + item.budgetLimit, 0);
  const activeMonthLabel = formatMonth(activeMonthKey);

  const handleSaveMonthly = async (e: React.FormEvent) => {
    e.preventDefault();
    const val = parseFloat(monthlyInput);
    if (!Number.isFinite(val) || val < 0) return;
    await onSaveMonthlyBudget(activeMonthKey, Math.round(val * 100) / 100);
  };

  const handleSaveCategory = async (categoryId: string) => {
    const raw = catDrafts[categoryId] ?? '';
    const val = raw.trim() === '' ? 0 : parseFloat(raw);
    if (!Number.isFinite(val) || val < 0) return;
    await onSaveCategoryBudget(activeMonthKey, categoryId, Math.round(val * 100) / 100);
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    await onAddCategory(newCatName.trim(), 'expense');
    setNewCatName('');
  };

  const overallOver = summary.monthlyBudget > 0 && summary.totalExpenses > summary.monthlyBudget;
  const overallWarn = !overallOver && summary.budgetUsedPct >= 85;

  return (
    <div className="page-stack space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-medium tracking-tight themed-backdrop-heading">
            {t('budgets.title')}
          </h1>
          <p className="text-xs mt-1 themed-backdrop-subtext">
            {t('budgets.subtitle')}
          </p>
        </div>

        <MonthYearPicker monthKey={activeMonthKey} onChange={onChangeMonth} />
      </div>

      {/* Budget Alerts Section */}
      {alerts.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {alerts.map((alert) => (
            <div
              key={alert.id}
              className="rounded-2xl p-4 border flex items-start gap-3"
              style={{
                backgroundColor:
                  alert.level === 'danger' ? 'var(--danger-soft)' : 'var(--warning-soft)',
                borderColor: alert.level === 'danger' ? 'var(--danger)' : 'var(--warning)',
                color: alert.level === 'danger' ? 'var(--danger)' : 'var(--warning)',
              }}
            >
              <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold">{alert.title}</p>
                <p className="text-xs mt-0.5 opacity-90">{alert.description}</p>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div
          className="rounded-2xl p-4 border flex items-center gap-3"
          style={{
            backgroundColor: 'var(--income-soft)',
            borderColor: 'var(--border-color)',
            color: 'var(--income)',
          }}
        >
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <p className="text-xs sm:text-sm font-medium">
            {t('budgets.allHealthy', { month: activeMonthLabel })}
          </p>
        </div>
      )}

      {/* Overall Monthly Budget Card */}
      <div
        className="rounded-3xl p-6 sm:p-7 border themed-card theme-surface-transition"
        style={{
          borderColor: 'var(--border-color)',
        }}
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-7 space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <h2 className="font-display text-xl font-medium">
                  {t('budgets.overallTitle', { month: activeMonthLabel })}
                </h2>
                <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                  {t('budgets.capsTotal', {
                    amount: formatCurrency(totalAllocated, profile.currency),
                  })}
                </p>
              </div>
              <span
                className="text-sm font-semibold tabular-nums"
                style={{
                  color: overallOver
                    ? 'var(--danger)'
                    : overallWarn
                    ? 'var(--warning)'
                    : 'var(--income)',
                }}
              >
                {t('budgets.pctUsed', { pct: summary.budgetUsedPct })}
              </span>
            </div>

            <div
              className="w-full h-3 rounded-full overflow-hidden"
              style={{ backgroundColor: 'var(--bg-subtle)' }}
            >
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  !overallOver && !overallWarn ? 'themed-progress' : ''
                }`}
                style={{
                  width: `${Math.min(100, summary.budgetUsedPct)}%`,
                  backgroundColor: overallOver
                    ? 'var(--danger)'
                    : overallWarn
                    ? 'var(--warning)'
                    : undefined,
                }}
              />
            </div>

            <div
              className="flex flex-wrap items-center justify-between text-xs tabular-nums"
              style={{ color: 'var(--text-secondary)' }}
            >
              <span>
                {t('budgets.spent')} {formatCurrency(summary.totalExpenses, profile.currency)}
              </span>
              <span>
                {overallOver
                  ? t('budgets.overBy', {
                      amount: formatCurrency(
                        summary.totalExpenses - summary.monthlyBudget,
                        profile.currency
                      ),
                    })
                  : t('budgets.remainingVal', {
                      amount: formatCurrency(summary.budgetRemaining, profile.currency),
                    })}
              </span>
            </div>
          </div>

          <form onSubmit={handleSaveMonthly} className="lg:col-span-5 flex items-end gap-2.5">
            <div className="flex-1">
              <label
                htmlFor="monthly-budget-cap"
                className="block text-xs font-medium mb-1.5"
                style={{ color: 'var(--text-secondary)' }}
              >
                {t('budgets.monthlyLimit', { symbol })}
              </label>
              <input
                id="monthly-budget-cap"
                type="number"
                step="0.01"
                min="0"
                value={monthlyInput}
                onChange={(e) => setMonthlyInput(e.target.value)}
                className="w-full h-11 px-3.5 rounded-2xl border text-sm tabular-nums focus:outline-none themed-input"
                style={{
                  backgroundColor: 'var(--bg-input)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--text-primary)',
                }}
              />
            </div>
            <button
              type="submit"
              className="h-11 px-4 rounded-2xl text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer themed-btn-primary"
            >
              <Save className="w-3.5 h-3.5" />
              {t('budgets.saveCap')}
            </button>
          </form>
        </div>
      </div>

      {/* Category Budgets Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {breakdown.map((cat) => {
          const hasCap = cat.budgetLimit > 0;
          const isOver = hasCap && cat.amount > cat.budgetLimit;
          const isWarn = hasCap && !isOver && cat.budgetUsedPct >= 80;
          const barWidth = hasCap ? Math.min(100, cat.budgetUsedPct) : 0;

          return (
            <div
              key={cat.categoryId}
              className="rounded-3xl p-6 border flex flex-col justify-between gap-4 themed-card theme-surface-transition"
              style={{
                borderColor: 'var(--border-color)',
              }}
            >
              <div>
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-3 h-3 rounded-full shrink-0"
                      style={{ backgroundColor: cat.color }}
                    />
                    <h3 className="text-base font-semibold truncate">{cat.name}</h3>
                  </div>
                  <span
                    className="text-xs font-semibold tabular-nums shrink-0"
                    style={{
                      color: isOver
                        ? 'var(--danger)'
                        : isWarn
                        ? 'var(--warning)'
                        : 'var(--text-secondary)',
                    }}
                  >
                    {hasCap ? `${cat.budgetUsedPct}%` : t('budgets.noLimitSet')}
                  </span>
                </div>

                <div className="mt-3 flex items-baseline justify-between text-xs tabular-nums">
                  <span style={{ color: 'var(--text-secondary)' }}>
                    {t('budgets.spent')}{' '}
                    <strong style={{ color: 'var(--text-primary)' }}>
                      {formatCurrency(cat.amount, profile.currency)}
                    </strong>
                  </span>
                  {hasCap && (
                    <span style={{ color: isOver ? 'var(--danger)' : 'var(--text-muted)' }}>
                      {isOver
                        ? t('budgets.catOver', {
                            amount: formatCurrency(cat.amount - cat.budgetLimit, profile.currency),
                          })
                        : t('budgets.catLeft', {
                            amount: formatCurrency(cat.budgetLimit - cat.amount, profile.currency),
                          })}
                    </span>
                  )}
                </div>

                <div
                  className="w-full h-2.5 rounded-full overflow-hidden mt-2.5"
                  style={{ backgroundColor: 'var(--bg-subtle)' }}
                >
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${barWidth}%`,
                      backgroundColor: isOver
                        ? 'var(--danger)'
                        : isWarn
                        ? 'var(--warning)'
                        : cat.color,
                    }}
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2 border-t" style={{ borderColor: 'var(--border-color)' }}>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder={t('budgets.setCapPlaceholder', { symbol })}
                  value={catDrafts[cat.categoryId] ?? ''}
                  onChange={(e) =>
                    setCatDrafts((prev) => ({ ...prev, [cat.categoryId]: e.target.value }))
                  }
                  aria-label={t('budgets.catBudgetAria', { name: cat.name })}
                  className="flex-1 h-10 px-3 rounded-xl border text-xs tabular-nums focus:outline-none themed-input"
                  style={{
                    backgroundColor: 'var(--bg-input)',
                    borderColor: 'var(--border-color)',
                    color: 'var(--text-primary)',
                  }}
                />
                <button
                  type="button"
                  onClick={() => handleSaveCategory(cat.categoryId)}
                  className="h-10 px-3.5 rounded-xl text-xs font-medium cursor-pointer"
                  style={{
                    backgroundColor: 'var(--accent-soft)',
                    color: 'var(--text-primary)',
                  }}
                >
                  {t('common.update')}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add Custom Expense Category */}
      <form
        onSubmit={handleCreateCategory}
        className="rounded-3xl p-5 border flex flex-wrap items-center gap-3 themed-card theme-surface-transition"
        style={{
          borderColor: 'var(--border-color)',
        }}
      >
        <input
          type="text"
          value={newCatName}
          onChange={(e) => setNewCatName(e.target.value)}
          placeholder={t('budgets.newCatPlaceholder')}
          className="flex-1 min-w-[220px] h-11 px-4 rounded-2xl border text-sm focus:outline-none themed-input"
          style={{
            backgroundColor: 'var(--bg-input)',
            borderColor: 'var(--border-color)',
            color: 'var(--text-primary)',
          }}
        />
        <button
          type="submit"
          className="h-11 px-5 rounded-2xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer themed-btn-primary"
        >
          <Plus className="w-4 h-4" />
          {t('budgets.addCategory')}
        </button>
      </form>
    </div>
  );
};
