import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  CalendarClock,
  Plus,
  Target,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useI18n } from '../../i18n/I18nContext';
import { ThemeTokens } from '../../themes/themes';
import {
  AppPageId,
  Category,
  CategoryBudget,
  MonthlyBudget,
  SavingsGoal,
  Transaction,
  UpcomingItem,
  TransactionType,
  UserProfile,
} from '../../types/budget';
import {
  calculateBudgetAlerts,
  calculateCashflowSeries,
  calculateExpenseBreakdown,
  calculateMonthlySummary,
} from '../../utils/calculations';
import { isEnhancedTheme } from '../themes/ThemeBackdrop';
import { MonthYearPicker } from '../ui/MonthYearPicker';
import { SmartInsights } from '../ui/SmartInsights';

interface DashboardPageProps {
  profile: UserProfile;
  themeTokens: ThemeTokens;
  activeMonthKey: string;
  onChangeMonth: (monthKey: string) => void;
  transactions: Transaction[];
  upcomingItems: UpcomingItem[];
  categories: Category[];
  monthlyBudgets: MonthlyBudget[];
  categoryBudgets: CategoryBudget[];
  savingsGoals: SavingsGoal[];
  onOpenAddTransaction: (type?: TransactionType) => void;
  onNavigate: (page: AppPageId) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  profile,
  themeTokens,
  activeMonthKey,
  onChangeMonth,
  transactions,
  upcomingItems,
  categories,
  monthlyBudgets,
  categoryBudgets,
  savingsGoals,
  onOpenAddTransaction,
  onNavigate,
}) => {
  const { t, language, formatCurrency, formatDate, formatMonth, getCategoryName } = useI18n();
  const [recentFilter, setRecentFilter] = useState<'all' | 'income' | 'expense'>('all');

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

  const activeExpenses = useMemo(
    () => breakdown.filter((b) => b.amount > 0),
    [breakdown]
  );

  const cashflowSeries = useMemo(
    () => calculateCashflowSeries(activeMonthKey, 6, transactions, language),
    [activeMonthKey, transactions, language]
  );

  const alerts = useMemo(
    () => calculateBudgetAlerts(summary, breakdown, profile, language),
    [summary, breakdown, profile, language]
  );

  const monthTransactions = useMemo(() => {
    return transactions
      .filter((t) => t.monthKey === activeMonthKey)
      .filter((t) => (recentFilter === 'all' ? true : t.type === recentFilter))
      .slice(0, 6);
  }, [transactions, activeMonthKey, recentFilter]);

  const firstName = profile.displayName.trim().split(/\s+/)[0] || t('dash.defaultName');
  const activeMonthLabel = formatMonth(activeMonthKey);
  const localToday = new Date();
  const todayKey = `${localToday.getFullYear()}-${String(localToday.getMonth() + 1).padStart(2, '0')}-${String(localToday.getDate()).padStart(2, '0')}`;
  const upcomingTotal = upcomingItems.filter((item) => item.dueDate >= todayKey).length;
  const upcomingPreview = useMemo(
    () => upcomingItems.filter((item) => item.dueDate >= todayKey).sort((a, b) => a.dueDate.localeCompare(b.dueDate)).slice(0, 4),
    [upcomingItems, todayKey]
  );
  const monthEntryCount = transactions.filter((item) => item.monthKey === activeMonthKey).length;

  // Ring math for Budget Progress
  const ringPct = Math.min(100, Math.max(0, summary.budgetUsedPct));
  const ringRadius = 46;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference - (ringPct / 100) * ringCircumference;
  const isOverBudget = summary.monthlyBudget > 0 && summary.totalExpenses > summary.monthlyBudget;
  const isNearBudget = !isOverBudget && summary.budgetUsedPct >= 85;

  const filterLabels: Record<'all' | 'income' | 'expense', string> = {
    all: t('common.all'),
    income: t('common.income'),
    expense: t('common.expense'),
  };

  const enhanced = isEnhancedTheme(profile.themeId);
  const tooltipStyle = {
    backgroundColor: enhanced ? themeTokens.cardSurface || themeTokens.bgSurface : themeTokens.bgSurface,
    borderColor: themeTokens.borderStrong,
    borderRadius: '16px',
    color: themeTokens.textPrimary,
    fontSize: '12px',
    boxShadow: enhanced ? themeTokens.cardShadow : undefined,
  };

  return (
    <div className="page-stack space-y-6">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium themed-backdrop-subtext">
            {t('dash.overviewLabel', { month: activeMonthLabel })}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-medium tracking-tight mt-0.5 themed-backdrop-heading">
            {t('dash.greeting', { name: firstName })}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <MonthYearPicker monthKey={activeMonthKey} onChange={onChangeMonth} />
          <button
            type="button"
            onClick={() => onOpenAddTransaction('expense')}
            className="h-11 px-5 rounded-2xl text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap cursor-pointer themed-btn-primary"
          >
            <Plus className="w-4 h-4" />
            <span>{t('dash.addTransaction')}</span>
          </button>
        </div>
      </div>

      {/* Budget Alert Banner if Triggered */}
      {alerts.length > 0 && (
        <div
          className="rounded-2xl p-4 border flex flex-wrap items-center justify-between gap-3"
          style={{
            backgroundColor:
              alerts[0].level === 'danger' ? 'var(--danger-soft)' : 'var(--warning-soft)',
            borderColor:
              alerts[0].level === 'danger' ? 'var(--danger)' : 'var(--warning)',
            color: alerts[0].level === 'danger' ? 'var(--danger)' : 'var(--warning)',
          }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <AlertTriangle className="w-5 h-5 shrink-0" />
            <div className="min-w-0">
              <p className="text-sm font-semibold">{alerts[0].title}</p>
              <p className="text-xs opacity-90">{alerts[0].description}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('budgets')}
            className="text-xs font-semibold underline whitespace-nowrap cursor-pointer"
          >
            {t('dash.reviewBudgets')}
          </button>
        </div>
      )}

      {/* Hero Bento Row: Balance Card (7 cols) + Budget Progress Ring (5 cols) */}
      <SmartInsights transactions={transactions} upcoming={upcomingItems} profile={profile} monthKey={activeMonthKey} />

      <section className="grid grid-cols-1 sm:grid-cols-3 gap-3" aria-label="Monthly financial snapshot">
        <div className="rounded-2xl border p-4 sm:p-5 themed-card" style={{ borderColor: 'var(--border-color)' }}>
          <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>{t('dash.netCashflow')}</p>
          <p className="mt-2 text-xl font-semibold tabular-nums" style={{ color: summary.availableBalance >= 0 ? 'var(--income)' : 'var(--danger)' }}>{formatCurrency(summary.availableBalance, profile.currency)}</p>
          <p className="mt-1 text-[11px]" style={{ color: 'var(--text-muted)' }}>{t('dash.totalIncome')} − {t('dash.totalExpenses')}</p>
        </div>
        <div className="rounded-2xl border p-4 sm:p-5 themed-card" style={{ borderColor: 'var(--border-color)' }}>
          <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>{t('dash.savingsRate')}</p>
          <p className="mt-2 text-xl font-semibold tabular-nums">{summary.savingsRatePct}%</p>
          <p className="mt-1 text-[11px]" style={{ color: 'var(--text-muted)' }}>{t('dash.retainedPct', { pct: summary.savingsRatePct })}</p>
        </div>
        <div className="rounded-2xl border p-4 sm:p-5 themed-card" style={{ borderColor: 'var(--border-color)' }}>
          <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>{t('dash.upcomingCount')}</p>
          <p className="mt-2 text-xl font-semibold tabular-nums">{upcomingTotal}</p>
          <p className="mt-1 text-[11px]" style={{ color: 'var(--text-muted)' }}>{monthEntryCount} {t('dash.entriesRecordedIn', { month: activeMonthLabel })}</p>
        </div>
      </section>

      <section className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        <div
          className="xl:col-span-7 rounded-3xl p-7 sm:p-8 border flex flex-col justify-between themed-hero theme-surface-transition"
          style={{
            borderColor: 'var(--border-color)',
          }}
        >
          <div>
            <p className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
              {t('dash.availableBalance', { month: activeMonthLabel })}
            </p>
            <p className="font-display text-4xl sm:text-5xl font-medium tracking-tight tabular-nums mt-2">
              {formatCurrency(summary.availableBalance, profile.currency, { decimals: true })}
            </p>
          </div>

          <div
            className="mt-8 pt-6 border-t grid grid-cols-2 gap-6"
            style={{ borderColor: 'var(--border-strong)' }}
          >
            <div>
              <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                {t('dash.totalIncome')}
              </p>
              <p
                className="font-display text-2xl sm:text-3xl font-medium tabular-nums mt-1"
                style={{ color: 'var(--income)' }}
              >
                {formatCurrency(summary.totalIncome, profile.currency)}
              </p>
              <p className="text-xs mt-1 tabular-nums" style={{ color: 'var(--text-muted)' }}>
                {t('dash.retainedPct', { pct: summary.savingsRatePct })}
              </p>
            </div>

            <div>
              <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                {t('dash.totalExpenses')}
              </p>
              <p className="font-display text-2xl sm:text-3xl font-medium tabular-nums mt-1">
                {formatCurrency(summary.totalExpenses, profile.currency)}
              </p>
              <p className="text-xs mt-1 tabular-nums" style={{ color: 'var(--text-muted)' }}>
                {activeExpenses.length === 1
                  ? t('dash.activeCatsOne')
                  : t('dash.activeCatsMany', { count: activeExpenses.length })}
              </p>
            </div>
          </div>
        </div>

        {/* Budget Progress Card */}
        <div
          className="xl:col-span-5 rounded-3xl p-7 sm:p-8 border flex flex-col justify-between themed-accent-card theme-surface-transition"
          style={{
            borderColor: 'var(--border-color)',
          }}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-medium">{t('dash.budgetProgress')}</h2>
              <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
                {t('dash.monthlyVsLimit')}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('budgets')}
              className="text-xs font-medium underline whitespace-nowrap cursor-pointer"
              style={{ color: 'var(--text-secondary)' }}
            >
              {t('dash.adjust')}
            </button>
          </div>

          <div className="my-5 flex items-center gap-6">
            <div className="relative inline-flex items-center justify-center shrink-0 w-[112px] h-[112px]">
              <svg width="112" height="112" viewBox="0 0 112 112" className="-rotate-90">
                <defs>
                  <linearGradient id="dashBudgetRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor={themeTokens.decorPrimary || themeTokens.accent} />
                    <stop offset="100%" stopColor={themeTokens.accent} />
                  </linearGradient>
                </defs>
                <circle
                  cx="56"
                  cy="56"
                  r={ringRadius}
                  fill="none"
                  strokeWidth="11"
                  style={{ stroke: 'var(--border-strong)' }}
                />
                <circle
                  cx="56"
                  cy="56"
                  r={ringRadius}
                  fill="none"
                  strokeWidth="11"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  style={{
                    stroke: isOverBudget
                      ? 'var(--danger)'
                      : isNearBudget
                      ? 'var(--warning)'
                      : enhanced
                      ? 'url(#dashBudgetRingGrad)'
                      : 'var(--accent)',
                  }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-lg font-semibold tabular-nums leading-none">
                  {summary.budgetUsedPct}%
                </span>
                <span className="text-[10px] mt-1" style={{ color: 'var(--text-muted)' }}>
                  {t('dash.used')}
                </span>
              </div>
            </div>

            <div className="space-y-2.5 min-w-0">
              <div>
                <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                  {t('dash.spentThisMonth')}
                </p>
                <p className="text-lg font-semibold tabular-nums">
                  {formatCurrency(summary.totalExpenses, profile.currency)}
                </p>
              </div>
              <div>
                <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                  {isOverBudget ? t('dash.overBudgetBy') : t('dash.remaining')}
                </p>
                <p
                  className="text-sm font-semibold tabular-nums"
                  style={{
                    color: isOverBudget ? 'var(--danger)' : 'var(--income)',
                  }}
                >
                  {isOverBudget
                    ? formatCurrency(
                        summary.totalExpenses - summary.monthlyBudget,
                        profile.currency
                      )
                    : formatCurrency(summary.budgetRemaining, profile.currency)}{' '}
                  <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>
                    {t('dash.ofAmount', {
                      amount: formatCurrency(summary.monthlyBudget, profile.currency),
                    })}
                  </span>
                </p>
              </div>
            </div>
          </div>

          <p
            className="text-xs pt-4 border-t"
            style={{
              borderColor: 'var(--border-strong)',
              color: 'var(--text-secondary)',
            }}
          >
            {summary.monthlyBudget === 0
              ? t('dash.paceEmpty')
              : isOverBudget
              ? t('dash.paceOver')
              : isNearBudget
              ? t('dash.paceNear')
              : t('dash.paceGood')}
          </p>
        </div>
      </section>

      {/* Middle Row: Recharts Income vs Expenses + Recharts Expense Category Breakdown */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Income vs Expenses Area Chart */}
        <div
          className="xl:col-span-7 rounded-3xl p-6 sm:p-7 border themed-card theme-surface-transition"
          style={{
            borderColor: 'var(--border-color)',
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
            <div>
              <h2 className="font-display text-xl font-medium">{t('dash.incomeVsExpenses')}</h2>
              <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                {t('dash.cashflowTrend', { month: activeMonthLabel })}
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs">
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: themeTokens.incomeColor }}
                />
                {t('common.income')}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: themeTokens.expenseColor }}
                />
                {t('common.expenses')}
              </span>
            </div>
          </div>

          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={cashflowSeries} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="dashIncomeFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={themeTokens.incomeColor} stopOpacity={0.28} />
                    <stop offset="95%" stopColor={themeTokens.incomeColor} stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="dashExpenseFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={themeTokens.expenseColor} stopOpacity={0.26} />
                    <stop offset="95%" stopColor={themeTokens.expenseColor} stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={themeTokens.border} vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: themeTokens.textMuted, fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: themeTokens.textMuted, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  width={54}
                  tickFormatter={(v) => formatCurrency(Number(v), profile.currency, { compact: true })}
                />
                <Tooltip
                  contentStyle={tooltipStyle}
                  formatter={(value) => formatCurrency(Number(value), profile.currency)}
                />
                <Area
                  type="monotone"
                  dataKey="income"
                  name={t('common.income')}
                  stroke={themeTokens.incomeColor}
                  strokeWidth={2.5}
                  activeDot={{ r: 5, strokeWidth: 2, stroke: themeTokens.bgSurface }}
                  fillOpacity={1}
                  fill="url(#dashIncomeFill)"
                />
                <Area
                  type="monotone"
                  dataKey="expenses"
                  name={t('common.expenses')}
                  stroke={themeTokens.expenseColor}
                  strokeWidth={2.5}
                  activeDot={{ r: 5, strokeWidth: 2, stroke: themeTokens.bgSurface }}
                  fillOpacity={1}
                  fill="url(#dashExpenseFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Expense Category Chart */}
        <div
          className="xl:col-span-5 rounded-3xl p-6 sm:p-7 border flex flex-col justify-between themed-card theme-surface-transition"
          style={{
            borderColor: 'var(--border-color)',
          }}
        >
          <div>
            <div className="flex items-baseline justify-between gap-2 mb-4">
              <div>
                <h2 className="font-display text-xl font-medium">{t('dash.expenseCategories')}</h2>
                <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                  {t('dash.breakdownFor', { month: activeMonthLabel })}
                </p>
              </div>
              <span className="text-xs font-semibold tabular-nums">
                {formatCurrency(summary.totalExpenses, profile.currency)}
              </span>
            </div>

            {activeExpenses.length === 0 ? (
              <div className="py-12 text-center">
                <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                  {t('dash.noExpensesMonth', { month: activeMonthLabel })}
                </p>
                <button
                  type="button"
                  onClick={() => onOpenAddTransaction('expense')}
                  className="mt-4 h-10 px-4 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  style={{
                    backgroundColor: 'var(--accent-soft)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <Plus className="w-3.5 h-3.5" />
                  {t('dash.logFirstExpense')}
                </button>
              </div>
            ) : (
              <>
                <div className="h-[185px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={activeExpenses}
                        dataKey="amount"
                        nameKey="name"
                        innerRadius={52}
                        outerRadius={78}
                        paddingAngle={3}
                        stroke="none"
                      >
                        {activeExpenses.map((entry) => (
                          <Cell key={entry.categoryId} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          ...tooltipStyle,
                          borderRadius: '14px',
                        }}
                        formatter={(value) => formatCurrency(Number(value), profile.currency)}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                <div className="space-y-2.5 mt-2">
                  {activeExpenses.slice(0, 5).map((cat) => (
                    <div key={cat.categoryId} className="flex items-center justify-between text-xs gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: cat.color }}
                        />
                        <span className="truncate">{cat.name}</span>
                      </div>
                      <span className="tabular-nums font-medium shrink-0">
                        {formatCurrency(cat.amount, profile.currency)}{' '}
                        <span style={{ color: 'var(--text-muted)' }}>({cat.percentage}%)</span>
                      </span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Upcoming payments preview */}
      <section className="rounded-3xl border p-6 sm:p-7 themed-card theme-surface-transition" style={{ borderColor: 'var(--border-color)' }}>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl flex items-center justify-center" style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}><CalendarClock className="w-5 h-5" /></div>
            <div>
              <h2 className="font-display text-xl font-medium">{t('dash.nextPayments')}</h2>
              <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>{t('dash.nextPaymentsSub')}</p>
            </div>
          </div>
          <button type="button" onClick={() => onNavigate('planner')} className="text-xs font-semibold inline-flex items-center gap-1.5 rounded-xl px-3 py-2" style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}>{t('dash.openPlanner')} <ArrowRight className="w-3.5 h-3.5" /></button>
        </div>
        {upcomingPreview.length === 0 ? (
          <p className="rounded-2xl p-4 text-sm" style={{ background: 'var(--bg-subtle)', color: 'var(--text-secondary)' }}>{t('dash.noPayments')}</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
            {upcomingPreview.map((item) => (
              <div key={item.id} className="rounded-2xl p-4 border" style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-color)' }}>
                <div className="flex items-center justify-between gap-2"><span className="text-[10px] uppercase tracking-wider font-semibold" style={{ color: 'var(--text-muted)' }}>{formatDate(item.dueDate)}</span><span className="w-2 h-2 rounded-full" style={{ background: item.type === 'income' ? 'var(--income)' : 'var(--warning)' }} /></div>
                <p className="mt-2 text-sm font-semibold truncate">{item.description}</p>
                <p className="mt-1 text-sm font-semibold tabular-nums" style={{ color: item.type === 'income' ? 'var(--income)' : 'var(--text-primary)' }}>{formatCurrency(item.amount, profile.currency)}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Bottom Row: Savings Progress + Recent Transactions */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Savings Progress */}
        <div
          className="xl:col-span-5 rounded-3xl p-6 sm:p-7 border themed-card theme-surface-transition"
          style={{
            borderColor: 'var(--border-color)',
          }}
        >
          <div className="flex items-center justify-between gap-2 mb-5">
            <div>
              <h2 className="font-display text-xl font-medium">{t('dash.savingsProgress')}</h2>
              <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                {t('dash.activeGoalsMilestones')}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('goals')}
              className="text-xs font-medium inline-flex items-center gap-1 hover:underline cursor-pointer"
              style={{ color: 'var(--accent)' }}
            >
              {t('dash.manage')} <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {savingsGoals.length === 0 ? (
            <div className="py-10 text-center">
              <div
                className="w-11 h-11 rounded-2xl mx-auto flex items-center justify-center mb-3"
                style={{ backgroundColor: 'var(--bg-subtle)', color: 'var(--accent)' }}
              >
                <Target className="w-5 h-5" />
              </div>
              <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                {t('dash.noGoalsYet')}
              </p>
              <button
                type="button"
                onClick={() => onNavigate('goals')}
                className="mt-4 h-10 px-4 rounded-xl text-xs font-semibold cursor-pointer"
                style={{
                  backgroundColor: 'var(--accent-soft)',
                  color: 'var(--text-primary)',
                }}
              >
                {t('dash.createSavingsGoal')}
              </button>
            </div>
          ) : (
            <div className="space-y-3.5">
              {savingsGoals.slice(0, 3).map((goal) => {
                const pct =
                  goal.targetAmount > 0
                    ? Math.min(100, Math.round((goal.currentAmount / goal.targetAmount) * 100))
                    : 0;
                return (
                  <div
                    key={goal.id}
                    className="rounded-2xl p-4"
                    style={{ backgroundColor: 'var(--bg-subtle)' }}
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="text-sm font-semibold truncate">{goal.name}</p>
                      <span className="text-xs font-semibold tabular-nums">{pct}%</span>
                    </div>
                    <div
                      className="w-full h-2.5 rounded-full overflow-hidden mt-2.5"
                      style={{ backgroundColor: 'var(--bg-surface)' }}
                    >
                      <div
                        className="h-full rounded-full transition-all duration-300 themed-progress"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <div
                      className="flex items-center justify-between text-xs tabular-nums mt-2"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      <span>
                        {t('dash.savedAmount', {
                          amount: formatCurrency(goal.currentAmount, profile.currency),
                        })}
                      </span>
                      <span>
                        {t('dash.goalTarget', {
                          amount: formatCurrency(goal.targetAmount, profile.currency),
                        })}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Recent Transactions */}
        <div
          className="xl:col-span-7 rounded-3xl p-6 sm:p-7 border themed-card theme-surface-transition"
          style={{
            borderColor: 'var(--border-color)',
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div>
              <h2 className="font-display text-xl font-medium">{t('dash.recentTransactions')}</h2>
              <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                {t('dash.entriesRecordedIn', { month: activeMonthLabel })}
              </p>
            </div>

            <div className="flex items-center gap-3">
              <div
                className="flex items-center gap-1 p-1 rounded-full"
                style={{ backgroundColor: 'var(--bg-subtle)' }}
              >
                {(['all', 'income', 'expense'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setRecentFilter(tab)}
                    className="px-3 py-1 rounded-full text-xs font-medium transition-colors cursor-pointer"
                    style={{
                      backgroundColor:
                        recentFilter === tab ? 'var(--bg-surface)' : 'transparent',
                      color:
                        recentFilter === tab ? 'var(--text-primary)' : 'var(--text-muted)',
                    }}
                  >
                    {filterLabels[tab]}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => onNavigate('transactions')}
                className="text-xs font-medium inline-flex items-center gap-1 hover:underline cursor-pointer"
                style={{ color: 'var(--accent)' }}
              >
                {t('dash.viewAll')} <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {monthTransactions.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                {recentFilter === 'income'
                  ? t('dash.noRecentIncome', { month: activeMonthLabel })
                  : recentFilter === 'expense'
                  ? t('dash.noRecentExpense', { month: activeMonthLabel })
                  : t('dash.noRecentAll', { month: activeMonthLabel })}
              </p>
              <button
                type="button"
                onClick={() => onOpenAddTransaction(recentFilter === 'income' ? 'income' : 'expense')}
                className="mt-4 h-10 px-4 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                style={{
                  backgroundColor: 'var(--accent-soft)',
                  color: 'var(--text-primary)',
                }}
              >
                <Plus className="w-3.5 h-3.5" />
                {t('dash.addEntry')}
              </button>
            </div>
          ) : (
            <div className="divide-y" style={{ borderColor: 'var(--border-color)' }}>
              {monthTransactions.map((tx) => (
                <div
                  key={tx.id}
                  className="py-3.5 flex items-center justify-between gap-4"
                  style={{ borderColor: 'var(--border-color)' }}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span
                      className="w-10 h-10 rounded-2xl flex items-center justify-center shrink-0"
                      style={{
                        backgroundColor:
                          tx.type === 'income' ? 'var(--income-soft)' : 'var(--expense-soft)',
                        color: tx.type === 'income' ? 'var(--income)' : 'var(--expense)',
                      }}
                    >
                      {tx.type === 'income' ? (
                        <ArrowDownLeft className="w-4 h-4" />
                      ) : (
                        <ArrowUpRight className="w-4 h-4" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{tx.title}</p>
                      <p className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>
                        {getCategoryName(tx.categoryId, tx.categoryName)} · {formatDate(tx.date)}
                      </p>
                    </div>
                  </div>
                  <p
                    className="text-sm font-semibold tabular-nums whitespace-nowrap shrink-0"
                    style={{
                      color: tx.type === 'income' ? 'var(--income)' : 'var(--text-primary)',
                    }}
                  >
                    {tx.type === 'income' ? '+' : '-'}
                    {formatCurrency(tx.amount, profile.currency, { decimals: true })}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
