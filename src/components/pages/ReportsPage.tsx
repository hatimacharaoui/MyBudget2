import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ThemeTokens } from '../../themes/themes';
import {
  Category,
  CategoryBudget,
  DebtItem,
  MonthlyBudget,
  SavingsGoal,
  Transaction,
  UserProfile,
} from '../../types/budget';
import {
  calculateDebtSummary,
  calculateExpenseBreakdown,
  calculateMonthlySummary,
  calculateYearlySeries,
} from '../../utils/calculations';
import { useI18n } from '../../i18n/I18nContext';
import { isEnhancedTheme } from '../themes/ThemeBackdrop';
import { MonthYearPicker } from '../ui/MonthYearPicker';

type ReportTabId = 'overview' | 'transactions' | 'budgets' | 'savings-debt';

interface ReportsPageProps {
  profile: UserProfile;
  themeTokens: ThemeTokens;
  activeMonthKey: string;
  onChangeMonth: (monthKey: string) => void;
  transactions: Transaction[];
  categories: Category[];
  monthlyBudgets: MonthlyBudget[];
  categoryBudgets: CategoryBudget[];
  savingsGoals: SavingsGoal[];
  debts: DebtItem[];
}

export const ReportsPage: React.FC<ReportsPageProps> = ({
  profile,
  themeTokens,
  activeMonthKey,
  onChangeMonth,
  transactions,
  categories,
  monthlyBudgets,
  categoryBudgets,
  savingsGoals,
  debts,
}) => {
  const {
    t,
    language,
    formatCurrency,
    formatDate,
    formatMonth,
    getCategoryName,
    getPaymentMethodName,
  } = useI18n();
  const [activeTab, setActiveTab] = useState<ReportTabId>('overview');
  const [overviewCompareMode, setOverviewCompareMode] = useState<'yearly' | 'monthly'>('yearly');

  // Transactions Report Filters
  const [txSearch, setTxSearch] = useState('');
  const [txFromDate, setTxFromDate] = useState('');
  const [txToDate, setTxToDate] = useState('');
  const [txCategoryFilter, setTxCategoryFilter] = useState('all');
  const [txPaymentFilter, setTxPaymentFilter] = useState('all');

  const selectedYear = Number(activeMonthKey.split('-')[0]) || new Date().getFullYear();

  const monthlySummary = useMemo(
    () => calculateMonthlySummary(activeMonthKey, transactions, monthlyBudgets, profile),
    [activeMonthKey, transactions, monthlyBudgets, profile]
  );

  const yearlySeries = useMemo(
    () => calculateYearlySeries(selectedYear, transactions, language),
    [selectedYear, transactions, language]
  );

  const yearlyTotals = useMemo(() => {
    const income = yearlySeries.reduce((s, m) => s + m.income, 0);
    const expenses = yearlySeries.reduce((s, m) => s + m.expenses, 0);
    return {
      income,
      expenses,
      net: income - expenses,
      savingsRate:
        income > 0 ? Math.max(0, Math.round(((income - expenses) / income) * 100)) : 0,
    };
  }, [yearlySeries]);

  const allTimeTotals = useMemo(() => {
    const income = transactions.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
    const expenses = transactions
      .filter((t) => t.type === 'expense')
      .reduce((s, t) => s + t.amount, 0);
    return { income, expenses, balance: income - expenses };
  }, [transactions]);

  const monthBreakdown = useMemo(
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

  // Transactions Report Filtered Set
  const reportTransactions = useMemo(() => {
    const q = txSearch.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (txFromDate && tx.date < txFromDate) return false;
      if (txToDate && tx.date > txToDate) return false;
      if (txCategoryFilter !== 'all' && tx.categoryId !== txCategoryFilter) return false;
      if (txPaymentFilter !== 'all') {
        const pm = tx.paymentMethod || 'Unspecified';
        if (pm !== txPaymentFilter) return false;
      }
      if (q) {
        const localizedCat = getCategoryName(tx.categoryId, tx.categoryName).toLowerCase();
        const localizedPm = getPaymentMethodName(tx.paymentMethod).toLowerCase();
        const match =
          tx.title.toLowerCase().includes(q) ||
          tx.categoryName.toLowerCase().includes(q) ||
          localizedCat.includes(q) ||
          (tx.notes || '').toLowerCase().includes(q) ||
          (tx.paymentMethod || '').toLowerCase().includes(q) ||
          localizedPm.includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [
    transactions,
    txSearch,
    txFromDate,
    txToDate,
    txCategoryFilter,
    txPaymentFilter,
    getCategoryName,
    getPaymentMethodName,
  ]);

  const txIncomeBreakdown = useMemo(() => {
    const incTx = reportTransactions.filter((t) => t.type === 'income');
    const total = incTx.reduce((s, t) => s + t.amount, 0);
    const map = new Map<string, { name: string; amount: number; count: number }>();
    for (const tx of incTx) {
      const curr = map.get(tx.categoryId) || {
        name: getCategoryName(tx.categoryId, tx.categoryName),
        amount: 0,
        count: 0,
      };
      curr.amount += tx.amount;
      curr.count += 1;
      map.set(tx.categoryId, curr);
    }
    return Array.from(map.entries())
      .map(([id, item], idx) => ({
        id,
        ...item,
        percentage: total > 0 ? Math.round((item.amount / total) * 100) : 0,
        color: themeTokens.chartPalette[idx % themeTokens.chartPalette.length],
      }))
      .sort((a, b) => b.amount - a.amount);
  }, [reportTransactions, themeTokens.chartPalette, getCategoryName]);

  const txExpenseBreakdown = useMemo(() => {
    const expTx = reportTransactions.filter((t) => t.type === 'expense');
    const total = expTx.reduce((s, t) => s + t.amount, 0);
    const map = new Map<string, { name: string; amount: number; count: number }>();
    for (const tx of expTx) {
      const curr = map.get(tx.categoryId) || {
        name: getCategoryName(tx.categoryId, tx.categoryName),
        amount: 0,
        count: 0,
      };
      curr.amount += tx.amount;
      curr.count += 1;
      map.set(tx.categoryId, curr);
    }
    return Array.from(map.entries())
      .map(([id, item], idx) => ({
        id,
        ...item,
        percentage: total > 0 ? Math.round((item.amount / total) * 100) : 0,
        color: themeTokens.chartPalette[idx % themeTokens.chartPalette.length],
      }))
      .sort((a, b) => b.amount - a.amount);
  }, [reportTransactions, themeTokens.chartPalette, getCategoryName]);

  const paymentMethodSummary = useMemo(() => {
    const map = new Map<string, { count: number; total: number }>();
    for (const tx of reportTransactions) {
      const key = tx.paymentMethod || 'Unspecified';
      const curr = map.get(key) || { count: 0, total: 0 };
      curr.count += 1;
      curr.total += tx.amount;
      map.set(key, curr);
    }
    return Array.from(map.entries())
      .map(([method, stats]) => ({ method, ...stats }))
      .sort((a, b) => b.total - a.total);
  }, [reportTransactions]);

  const dailySummaryRows = useMemo(() => {
    const map = new Map<string, { date: string; income: number; expenses: number; count: number }>();
    for (const tx of reportTransactions) {
      const curr = map.get(tx.date) || { date: tx.date, income: 0, expenses: 0, count: 0 };
      if (tx.type === 'income') curr.income += tx.amount;
      else curr.expenses += tx.amount;
      curr.count += 1;
      map.set(tx.date, curr);
    }
    return Array.from(map.values())
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 12);
  }, [reportTransactions]);

  const availablePaymentMethods = useMemo(() => {
    const set = new Set<string>();
    for (const tx of transactions) {
      set.add(tx.paymentMethod || 'Unspecified');
    }
    return Array.from(set).sort();
  }, [transactions]);

  const monthlyComparisonBar = [
    {
      monthKey: activeMonthKey,
      label: formatMonth(activeMonthKey),
      income: monthlySummary.totalIncome,
      expenses: monthlySummary.totalExpenses,
      net: monthlySummary.availableBalance,
    },
  ];

  const budgetChartData = useMemo(
    () =>
      monthBreakdown.map((item) => ({
        name: item.name.length > 14 ? `${item.name.slice(0, 12)}…` : item.name,
        fullName: item.name,
        budget: item.budgetLimit,
        spent: item.amount,
      })),
    [monthBreakdown]
  );

  const debtSummary = useMemo(() => calculateDebtSummary(debts), [debts]);

  const handleYearShift = (delta: number) => {
    const monthPart = activeMonthKey.split('-')[1] || '01';
    onChangeMonth(`${selectedYear + delta}-${monthPart}`);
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
      {/* Header & Period Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-medium tracking-tight themed-backdrop-heading">
            {t('reports.title')}
          </h1>
          <p className="text-xs mt-1 themed-backdrop-subtext">
            {t('reports.subtitle')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <MonthYearPicker monthKey={activeMonthKey} onChange={onChangeMonth} />
          <div
            className="inline-flex items-center gap-1 rounded-2xl p-1 border themed-card theme-surface-transition"
            style={{
              borderColor: 'var(--border-color)',
            }}
          >
            <button
              type="button"
              onClick={() => handleYearShift(-1)}
              className="px-2.5 h-9 rounded-xl text-xs font-medium cursor-pointer"
              style={{ color: 'var(--text-secondary)' }}
            >
              ← {selectedYear - 1}
            </button>
            <span className="px-2 text-xs sm:text-sm font-semibold tabular-nums">
              {selectedYear}
            </span>
            <button
              type="button"
              onClick={() => handleYearShift(1)}
              className="px-2.5 h-9 rounded-xl text-xs font-medium cursor-pointer"
              style={{ color: 'var(--text-secondary)' }}
            >
              {selectedYear + 1} →
            </button>
          </div>
        </div>
      </div>

      {/* Organized Section Tabs */}
      <div
        className="flex items-center gap-1.5 p-1.5 rounded-2xl overflow-x-auto"
        style={{ backgroundColor: 'var(--bg-subtle)' }}
        role="tablist"
        aria-label={t('reports.title')}
      >
        {(
          [
            { id: 'overview', label: t('reports.tabOverview') },
            { id: 'transactions', label: t('reports.tabTransactions') },
            { id: 'budgets', label: t('reports.tabBudgets') },
            { id: 'savings-debt', label: t('reports.tabSavingsDebt') },
          ] as const
        ).map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className="px-4 py-2 rounded-xl text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer"
              style={{
                backgroundColor: active ? 'var(--bg-surface)' : 'transparent',
                color: active ? 'var(--text-primary)' : 'var(--text-muted)',
              }}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB A: OVERVIEW REPORTS */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Top KPI Row */}
          <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <div
              className="rounded-3xl p-6 border themed-card theme-surface-transition"
              style={{ borderColor: 'var(--border-color)' }}
            >
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                {t('reports.totalIncomeAll')}
              </p>
              <p
                className="font-display text-2xl sm:text-3xl font-medium tabular-nums mt-1.5"
                style={{ color: 'var(--income)' }}
              >
                {formatCurrency(allTimeTotals.income, profile.currency)}
              </p>
            </div>

            <div
              className="rounded-3xl p-6 border themed-card theme-surface-transition"
              style={{ borderColor: 'var(--border-color)' }}
            >
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                {t('reports.totalExpensesAll')}
              </p>
              <p
                className="font-display text-2xl sm:text-3xl font-medium tabular-nums mt-1.5"
                style={{ color: 'var(--expense)' }}
              >
                {formatCurrency(allTimeTotals.expenses, profile.currency)}
              </p>
            </div>

            <div
              className="rounded-3xl p-6 border themed-hero theme-surface-transition"
              style={{ borderColor: 'var(--border-color)' }}
            >
              <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                {t('reports.availableBalance')}
              </p>
              <p className="font-display text-2xl sm:text-3xl font-medium tabular-nums mt-1.5">
                {formatCurrency(allTimeTotals.balance, profile.currency, { signed: true })}
              </p>
            </div>

            <div
              className="rounded-3xl p-6 border themed-accent-card theme-surface-transition"
              style={{ borderColor: 'var(--border-color)' }}
            >
              <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                {t('reports.yearSavingsRate', { year: selectedYear })}
              </p>
              <p className="font-display text-2xl sm:text-3xl font-medium tabular-nums mt-1.5">
                {yearlyTotals.savingsRate}%
              </p>
            </div>
          </section>

          {/* Monthly vs Yearly Financial Summaries */}
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div
              className="rounded-3xl p-6 border themed-card theme-surface-transition"
              style={{ borderColor: 'var(--border-color)' }}
            >
              <h2 className="font-display text-xl font-medium">
                {t('reports.monthlySummary', { month: formatMonth(activeMonthKey) })}
              </h2>
              <div className="mt-4 grid grid-cols-3 gap-4 pt-4 border-t" style={{ borderColor: 'var(--border-color)' }}>
                <div>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{t('common.income')}</p>
                  <p className="text-lg font-semibold tabular-nums mt-1" style={{ color: 'var(--income)' }}>
                    {formatCurrency(monthlySummary.totalIncome, profile.currency)}
                  </p>
                </div>
                <div>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{t('common.expenses')}</p>
                  <p className="text-lg font-semibold tabular-nums mt-1" style={{ color: 'var(--expense)' }}>
                    {formatCurrency(monthlySummary.totalExpenses, profile.currency)}
                  </p>
                </div>
                <div>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{t('reports.balance')}</p>
                  <p className="text-lg font-semibold tabular-nums mt-1">
                    {formatCurrency(monthlySummary.availableBalance, profile.currency, { signed: true })}
                  </p>
                </div>
              </div>
            </div>

            <div
              className="rounded-3xl p-6 border themed-card theme-surface-transition"
              style={{ borderColor: 'var(--border-color)' }}
            >
              <h2 className="font-display text-xl font-medium">
                {t('reports.yearlySummary', { year: selectedYear })}
              </h2>
              <div className="mt-4 grid grid-cols-3 gap-4 pt-4 border-t" style={{ borderColor: 'var(--border-color)' }}>
                <div>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{t('common.income')}</p>
                  <p className="text-lg font-semibold tabular-nums mt-1" style={{ color: 'var(--income)' }}>
                    {formatCurrency(yearlyTotals.income, profile.currency)}
                  </p>
                </div>
                <div>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{t('common.expenses')}</p>
                  <p className="text-lg font-semibold tabular-nums mt-1" style={{ color: 'var(--expense)' }}>
                    {formatCurrency(yearlyTotals.expenses, profile.currency)}
                  </p>
                </div>
                <div>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{t('reports.net')}</p>
                  <p className="text-lg font-semibold tabular-nums mt-1">
                    {formatCurrency(yearlyTotals.net, profile.currency, { signed: true })}
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* Income vs Expenses Comparison + Monthly Balance Trends */}
          <section className="grid grid-cols-1 xl:grid-cols-12 gap-5">
            <div
              className="xl:col-span-7 rounded-3xl p-6 sm:p-7 border themed-card theme-surface-transition"
              style={{ borderColor: 'var(--border-color)' }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
                <div>
                  <h2 className="font-display text-xl font-medium">{t('reports.comparisonTitle')}</h2>
                  <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                    {overviewCompareMode === 'yearly'
                      ? t('reports.comparisonYearlySub', { year: selectedYear })
                      : t('reports.comparisonMonthlySub', { month: formatMonth(activeMonthKey) })}
                  </p>
                </div>

                <div
                  className="flex items-center gap-1 p-1 rounded-2xl"
                  style={{ backgroundColor: 'var(--bg-subtle)' }}
                >
                  {(['yearly', 'monthly'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setOverviewCompareMode(m)}
                      className="px-3 py-1 rounded-xl text-xs font-medium cursor-pointer"
                      style={{
                        backgroundColor:
                          overviewCompareMode === m ? 'var(--bg-surface)' : 'transparent',
                        color:
                          overviewCompareMode === m ? 'var(--text-primary)' : 'var(--text-muted)',
                      }}
                    >
                      {m === 'yearly' ? t('reports.yearly') : t('reports.monthly')}
                    </button>
                  ))}
                </div>
              </div>

              <div className="h-[265px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={overviewCompareMode === 'yearly' ? yearlySeries : monthlyComparisonBar}
                    margin={{ top: 10, right: 12, left: 0, bottom: 0 }}
                  >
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
                      tickFormatter={(v) =>
                        formatCurrency(Number(v), profile.currency, { compact: true })
                      }
                    />
                    <Tooltip
                      contentStyle={tooltipStyle}
                      formatter={(value) => formatCurrency(Number(value), profile.currency)}
                    />
                    <Legend />
                    <Bar
                      dataKey="income"
                      name={t('common.income')}
                      fill={themeTokens.incomeColor}
                      radius={[8, 8, 0, 0]}
                    />
                    <Bar
                      dataKey="expenses"
                      name={t('common.expenses')}
                      fill={themeTokens.expenseColor}
                      radius={[8, 8, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div
              className="xl:col-span-5 rounded-3xl p-6 sm:p-7 border themed-card theme-surface-transition"
              style={{ borderColor: 'var(--border-color)' }}
            >
              <div className="mb-5">
                <h2 className="font-display text-xl font-medium">{t('reports.trendsTitle')}</h2>
                <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                  {t('reports.trendsSub', { year: selectedYear })}
                </p>
              </div>

              <div className="h-[265px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={yearlySeries} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="reportNetGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={themeTokens.accent} stopOpacity={0.3} />
                        <stop offset="95%" stopColor={themeTokens.accent} stopOpacity={0.02} />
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
                      tickFormatter={(v) =>
                        formatCurrency(Number(v), profile.currency, { compact: true })
                      }
                    />
                    <Tooltip
                      contentStyle={{
                        ...tooltipStyle,
                        borderRadius: '14px',
                      }}
                      formatter={(value) => formatCurrency(Number(value), profile.currency)}
                    />
                    <Area
                      type="monotone"
                      dataKey="net"
                      name={t('reports.netBalance')}
                      stroke={themeTokens.accent}
                      strokeWidth={2.5}
                      activeDot={{ r: 5, strokeWidth: 2, stroke: themeTokens.bgSurface }}
                      fill="url(#reportNetGrad)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* TAB B: TRANSACTIONS REPORTS */}
      {activeTab === 'transactions' && (
        <div className="space-y-6">
          {/* Search & Date Filters */}
          <div
            className="rounded-3xl p-5 border space-y-4 themed-card theme-surface-transition"
            style={{ borderColor: 'var(--border-color)' }}
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <div className="lg:col-span-2 relative">
                <Search
                  className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2"
                  style={{ color: 'var(--text-muted)' }}
                />
                <input
                  type="text"
                  value={txSearch}
                  onChange={(e) => setTxSearch(e.target.value)}
                  placeholder={t('reports.searchPlaceholder')}
                  className="w-full h-11 pl-10 pr-3.5 rounded-2xl border text-sm focus:outline-none"
                  style={{
                    backgroundColor: 'var(--bg-input)',
                    borderColor: 'var(--border-color)',
                    color: 'var(--text-primary)',
                  }}
                />
              </div>

              <div>
                <input
                  type="date"
                  value={txFromDate}
                  onChange={(e) => setTxFromDate(e.target.value)}
                  aria-label={t('reports.fromDateAria')}
                  className="w-full h-11 px-3 rounded-2xl border text-xs focus:outline-none"
                  style={{
                    backgroundColor: 'var(--bg-input)',
                    borderColor: 'var(--border-color)',
                    color: 'var(--text-primary)',
                  }}
                />
              </div>

              <div>
                <input
                  type="date"
                  value={txToDate}
                  onChange={(e) => setTxToDate(e.target.value)}
                  aria-label={t('reports.toDateAria')}
                  className="w-full h-11 px-3 rounded-2xl border text-xs focus:outline-none"
                  style={{
                    backgroundColor: 'var(--bg-input)',
                    borderColor: 'var(--border-color)',
                    color: 'var(--text-primary)',
                  }}
                />
              </div>

              <div>
                <select
                  value={txCategoryFilter}
                  onChange={(e) => setTxCategoryFilter(e.target.value)}
                  aria-label={t('reports.categoryFilterAria')}
                  className="w-full h-11 px-3 rounded-2xl border text-xs focus:outline-none"
                  style={{
                    backgroundColor: 'var(--bg-input)',
                    borderColor: 'var(--border-color)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <option value="all">{t('tx.allCategories')}</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {getCategoryName(c.id, c.name)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <label className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  {t('reports.paymentMethodLabel')}
                </label>
                <select
                  value={txPaymentFilter}
                  onChange={(e) => setTxPaymentFilter(e.target.value)}
                  className="h-9 px-3 rounded-xl border text-xs focus:outline-none"
                  style={{
                    backgroundColor: 'var(--bg-input)',
                    borderColor: 'var(--border-color)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <option value="all">{t('reports.allMethods')}</option>
                  {availablePaymentMethods.map((pm) => (
                    <option key={pm} value={pm}>
                      {getPaymentMethodName(pm)}
                    </option>
                  ))}
                </select>
              </div>

              {(txSearch || txFromDate || txToDate || txCategoryFilter !== 'all' || txPaymentFilter !== 'all') && (
                <button
                  type="button"
                  onClick={() => {
                    setTxSearch('');
                    setTxFromDate('');
                    setTxToDate('');
                    setTxCategoryFilter('all');
                    setTxPaymentFilter('all');
                  }}
                  className="text-xs font-medium underline cursor-pointer"
                  style={{ color: 'var(--accent)' }}
                >
                  {t('reports.clearFilters')}
                </button>
              )}
            </div>
          </div>

          {/* Daily / Monthly / Yearly Report Snapshot */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div
              className="rounded-3xl p-5 border themed-card theme-surface-transition"
              style={{ borderColor: 'var(--border-color)' }}
            >
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                {t('reports.filteredTxTitle')}
              </p>
              <p className="font-display text-2xl font-medium tabular-nums mt-1">
                {t('reports.entriesCount', { count: reportTransactions.length })}
              </p>
              <p className="text-xs mt-1 tabular-nums" style={{ color: 'var(--text-secondary)' }}>
                {t('reports.activeDays', { count: dailySummaryRows.length })}
              </p>
            </div>
            <div
              className="rounded-3xl p-5 border themed-card theme-surface-transition"
              style={{ borderColor: 'var(--border-color)' }}
            >
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                {t('reports.monthlyTxTitle', { month: formatMonth(activeMonthKey) })}
              </p>
              <p className="font-display text-2xl font-medium tabular-nums mt-1">
                {t('reports.entriesCount', {
                  count: transactions.filter((txItem) => txItem.monthKey === activeMonthKey).length,
                })}
              </p>
              <p className="text-xs mt-1 tabular-nums" style={{ color: 'var(--text-secondary)' }}>
                {t('reports.netAmount', {
                  amount: formatCurrency(monthlySummary.availableBalance, profile.currency, {
                    signed: true,
                  }),
                })}
              </p>
            </div>
            <div
              className="rounded-3xl p-5 border themed-card theme-surface-transition"
              style={{ borderColor: 'var(--border-color)' }}
            >
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                {t('reports.yearlyTxTitle', { year: selectedYear })}
              </p>
              <p className="font-display text-2xl font-medium tabular-nums mt-1">
                {t('reports.entriesCount', {
                  count: transactions.filter((txItem) => txItem.monthKey.startsWith(`${selectedYear}-`))
                    .length,
                })}
              </p>
              <p className="text-xs mt-1 tabular-nums" style={{ color: 'var(--text-secondary)' }}>
                {t('reports.netAmount', {
                  amount: formatCurrency(yearlyTotals.net, profile.currency, { signed: true }),
                })}
              </p>
            </div>
          </div>

          {/* Income Breakdown & Expense Breakdown */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div
              className="rounded-3xl p-6 border themed-card theme-surface-transition"
              style={{ borderColor: 'var(--border-color)' }}
            >
              <h2 className="font-display text-xl font-medium mb-4">{t('reports.incomeBreakdown')}</h2>
              {txIncomeBreakdown.length === 0 ? (
                <p className="text-sm py-8 text-center" style={{ color: 'var(--text-muted)' }}>
                  {t('reports.noIncomeMatch')}
                </p>
              ) : (
                <>
                  <div className="h-[180px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={txIncomeBreakdown}
                          dataKey="amount"
                          nameKey="name"
                          innerRadius={45}
                          outerRadius={72}
                          paddingAngle={3}
                          stroke="none"
                        >
                          {txIncomeBreakdown.map((item) => (
                            <Cell key={item.id} fill={item.color} />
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
                  <div className="space-y-2 mt-2">
                    {txIncomeBreakdown.map((item) => (
                      <div key={item.id} className="flex items-center justify-between text-xs">
                        <span className="inline-flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                          {item.name} ({item.count})
                        </span>
                        <span className="font-semibold tabular-nums">
                          {formatCurrency(item.amount, profile.currency)} · {item.percentage}%
                        </span>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>

            <div
              className="rounded-3xl p-6 border themed-card theme-surface-transition"
              style={{ borderColor: 'var(--border-color)' }}
            >
              <h2 className="font-display text-xl font-medium mb-4">{t('reports.expenseBreakdown')}</h2>
              {txExpenseBreakdown.length === 0 ? (
                <p className="text-sm py-8 text-center" style={{ color: 'var(--text-muted)' }}>
                  {t('reports.noExpenseMatch')}
                </p>
              ) : (
                <>
                  <div className="h-[180px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={txExpenseBreakdown}
                          dataKey="amount"
                          nameKey="name"
                          innerRadius={45}
                          outerRadius={72}
                          paddingAngle={3}
                          stroke="none"
                        >
                          {txExpenseBreakdown.map((item) => (
                            <Cell key={item.id} fill={item.color} />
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
                  <div className="space-y-2 mt-2">
                    {txExpenseBreakdown.map((item) => (
                      <div key={item.id} className="flex items-center justify-between text-xs">
                        <span className="inline-flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                          {item.name} ({item.count})
                        </span>
                        <span className="font-semibold tabular-nums">
                          {formatCurrency(item.amount, profile.currency)} · {item.percentage}%
                        </span>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Daily Report + Payment Method Report */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div
              className="lg:col-span-7 rounded-3xl p-6 border themed-card theme-surface-transition"
              style={{ borderColor: 'var(--border-color)' }}
            >
              <h2 className="font-display text-xl font-medium mb-4">{t('reports.dailyReportTitle')}</h2>
              {dailySummaryRows.length === 0 ? (
                <p className="text-sm py-8 text-center" style={{ color: 'var(--text-muted)' }}>
                  {t('reports.noDailyMatch')}
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b" style={{ borderColor: 'var(--border-color)', color: 'var(--text-muted)' }}>
                        <th className="py-2.5 pr-3">{t('reports.colDate')}</th>
                        <th className="py-2.5 px-3">{t('reports.colEntries')}</th>
                        <th className="py-2.5 px-3 text-right">{t('common.income')}</th>
                        <th className="py-2.5 pl-3 text-right">{t('common.expenses')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y" style={{ borderColor: 'var(--border-color)' }}>
                      {dailySummaryRows.map((row) => (
                        <tr key={row.date}>
                          <td className="py-3 pr-3 font-medium">{formatDate(row.date)}</td>
                          <td className="py-3 px-3 tabular-nums" style={{ color: 'var(--text-muted)' }}>
                            {row.count}
                          </td>
                          <td className="py-3 px-3 text-right tabular-nums" style={{ color: 'var(--income)' }}>
                            {formatCurrency(row.income, profile.currency)}
                          </td>
                          <td className="py-3 pl-3 text-right tabular-nums" style={{ color: 'var(--expense)' }}>
                            {formatCurrency(row.expenses, profile.currency)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div
              className="lg:col-span-5 rounded-3xl p-6 border themed-card theme-surface-transition"
              style={{ borderColor: 'var(--border-color)' }}
            >
              <h2 className="font-display text-xl font-medium mb-4">{t('reports.byPaymentMethod')}</h2>
              {paymentMethodSummary.length === 0 ? (
                <p className="text-sm py-8 text-center" style={{ color: 'var(--text-muted)' }}>
                  {t('reports.noPaymentMethodData')}
                </p>
              ) : (
                <div className="space-y-3">
                  {paymentMethodSummary.map((pm) => (
                    <div
                      key={pm.method}
                      className="rounded-2xl p-3.5 flex items-center justify-between text-xs"
                      style={{ backgroundColor: 'var(--bg-subtle)' }}
                    >
                      <div>
                        <p className="font-semibold">{getPaymentMethodName(pm.method)}</p>
                        <p style={{ color: 'var(--text-muted)' }}>
                          {t('reports.txCount', { count: pm.count })}
                        </p>
                      </div>
                      <span className="text-sm font-semibold tabular-nums">
                        {formatCurrency(pm.total, profile.currency)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB C: BUDGET REPORTS */}
      {activeTab === 'budgets' && (
        <div className="space-y-6">
          <div
            className="rounded-3xl p-6 sm:p-7 border themed-hero theme-surface-transition"
            style={{ borderColor: 'var(--border-color)' }}
          >
            <h2 className="font-display text-xl font-medium">
              {t('reports.monthlyBudgetUsage', { month: formatMonth(activeMonthKey) })}
            </h2>
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-4 gap-4">
              <div>
                <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>{t('reports.budgetLimit')}</p>
                <p className="font-display text-2xl font-medium tabular-nums mt-1">
                  {formatCurrency(monthlySummary.monthlyBudget, profile.currency)}
                </p>
              </div>
              <div>
                <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>{t('reports.actualSpent')}</p>
                <p className="font-display text-2xl font-medium tabular-nums mt-1">
                  {formatCurrency(monthlySummary.totalExpenses, profile.currency)}
                </p>
              </div>
              <div>
                <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>{t('dash.remaining')}</p>
                <p
                  className="font-display text-2xl font-medium tabular-nums mt-1"
                  style={{
                    color:
                      monthlySummary.totalExpenses > monthlySummary.monthlyBudget
                        ? 'var(--danger)'
                        : 'var(--income)',
                  }}
                >
                  {formatCurrency(
                    monthlySummary.monthlyBudget - monthlySummary.totalExpenses,
                    profile.currency
                  )}
                </p>
              </div>
              <div>
                <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>{t('reports.usage')}</p>
                <p className="font-display text-2xl font-medium tabular-nums mt-1">
                  {monthlySummary.budgetUsedPct}%
                </p>
              </div>
            </div>
          </div>

          {/* Category Budget Performance Chart */}
          <div
            className="rounded-3xl p-6 sm:p-7 border themed-card theme-surface-transition"
            style={{ borderColor: 'var(--border-color)' }}
          >
            <div className="mb-5">
              <h2 className="font-display text-xl font-medium">{t('reports.categoryBudgetPerf')}</h2>
              <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                {t('reports.categoryBudgetPerfSub', { month: formatMonth(activeMonthKey) })}
              </p>
            </div>

            <div className="h-[260px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={budgetChartData} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={themeTokens.border} vertical={false} />
                  <XAxis
                    dataKey="name"
                    tick={{ fill: themeTokens.textMuted, fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: themeTokens.textMuted, fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    width={54}
                    tickFormatter={(v) =>
                      formatCurrency(Number(v), profile.currency, { compact: true })
                    }
                  />
                  <Tooltip
                    contentStyle={{
                      ...tooltipStyle,
                      borderRadius: '14px',
                    }}
                    formatter={(value) => formatCurrency(Number(value), profile.currency)}
                  />
                  <Legend />
                  <Bar
                    dataKey="budget"
                    name={t('reports.budgetCap')}
                    fill={themeTokens.accent}
                    radius={[6, 6, 0, 0]}
                  />
                  <Bar
                    dataKey="spent"
                    name={t('reports.actualSpent')}
                    fill={themeTokens.expenseColor}
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="mt-6 overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b" style={{ borderColor: 'var(--border-color)', color: 'var(--text-muted)' }}>
                    <th className="py-2.5 pr-3">{t('reports.colCategory')}</th>
                    <th className="py-2.5 px-3 text-right">{t('reports.budgetCap')}</th>
                    <th className="py-2.5 px-3 text-right">{t('reports.actualSpent')}</th>
                    <th className="py-2.5 px-3 text-right">{t('reports.usage')}</th>
                    <th className="py-2.5 pl-3 text-right">{t('reports.colStatus')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y" style={{ borderColor: 'var(--border-color)' }}>
                  {monthBreakdown.map((cat) => {
                    const hasCap = cat.budgetLimit > 0;
                    const statusLabel = !hasCap
                      ? t('reports.statusNoLimit')
                      : cat.amount > cat.budgetLimit
                      ? t('reports.statusOver')
                      : cat.budgetUsedPct >= 80
                      ? t('reports.statusNear')
                      : t('reports.statusOnTrack');
                    const statusColor = !hasCap
                      ? 'var(--text-muted)'
                      : cat.amount > cat.budgetLimit
                      ? 'var(--danger)'
                      : cat.budgetUsedPct >= 80
                      ? 'var(--warning)'
                      : 'var(--income)';
                    return (
                      <tr key={cat.categoryId}>
                        <td className="py-3 pr-3 font-medium">{cat.name}</td>
                        <td className="py-3 px-3 text-right tabular-nums">
                          {hasCap ? formatCurrency(cat.budgetLimit, profile.currency) : '—'}
                        </td>
                        <td className="py-3 px-3 text-right tabular-nums font-medium">
                          {formatCurrency(cat.amount, profile.currency)}
                        </td>
                        <td className="py-3 px-3 text-right tabular-nums">
                          {hasCap ? `${cat.budgetUsedPct}%` : '—'}
                        </td>
                        <td className="py-3 pl-3 text-right font-semibold" style={{ color: statusColor }}>
                          {statusLabel}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB D: SAVINGS & DEBT REPORTS */}
      {activeTab === 'savings-debt' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Savings Report */}
          <div
            className="rounded-3xl p-6 sm:p-7 border space-y-5 themed-card theme-surface-transition"
            style={{ borderColor: 'var(--border-color)' }}
          >
            <div>
              <h2 className="font-display text-xl font-medium">{t('reports.savingsReportTitle')}</h2>
              <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                {savingsGoals.length === 1
                  ? t('reports.activeGoalsOne')
                  : t('reports.activeGoalsMany', { count: savingsGoals.length })}
              </p>
            </div>

            {savingsGoals.length === 0 ? (
              <p className="text-sm py-8 text-center" style={{ color: 'var(--text-muted)' }}>
                {t('reports.noGoalsRecorded')}
              </p>
            ) : (
              <div className="space-y-3.5">
                {savingsGoals.map((goal) => {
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
                      <div className="flex items-center justify-between text-xs font-semibold">
                        <span>{goal.name}</span>
                        <span className="tabular-nums">{pct}%</span>
                      </div>
                      <div
                        className="w-full h-2 rounded-full overflow-hidden mt-2"
                        style={{ backgroundColor: 'var(--bg-surface)' }}
                      >
                        <div
                          className="h-full rounded-full themed-progress"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <div
                        className="flex items-center justify-between text-[11px] tabular-nums mt-1.5"
                        style={{ color: 'var(--text-muted)' }}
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

          {/* Debt Report */}
          <div
            className="rounded-3xl p-6 sm:p-7 border space-y-5 themed-card theme-surface-transition"
            style={{ borderColor: 'var(--border-color)' }}
          >
            <div>
              <h2 className="font-display text-xl font-medium">{t('reports.debtReportTitle')}</h2>
              <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                {t('reports.debtTotalPaidSub', {
                  paid: formatCurrency(debtSummary.totalAmountPaid, profile.currency),
                  total: formatCurrency(debtSummary.totalOriginalDebt, profile.currency),
                })}
              </p>
            </div>

            {debts.length === 0 ? (
              <p className="text-sm py-8 text-center" style={{ color: 'var(--text-muted)' }}>
                {t('reports.noDebtsRecorded')}
              </p>
            ) : (
              <div className="space-y-3.5">
                {debts.map((debt) => {
                  const paid = Math.max(0, debt.originalAmount - debt.remainingAmount);
                  const pct =
                    debt.originalAmount > 0
                      ? Math.min(100, Math.round((paid / debt.originalAmount) * 100))
                      : 0;
                  return (
                    <div
                      key={debt.id}
                      className="rounded-2xl p-4"
                      style={{ backgroundColor: 'var(--bg-subtle)' }}
                    >
                      <div className="flex items-center justify-between text-xs font-semibold">
                        <span>{debt.name}</span>
                        <span className="tabular-nums">{t('reports.pctPaid', { pct })}</span>
                      </div>
                      <div
                        className="w-full h-2 rounded-full overflow-hidden mt-2"
                        style={{ backgroundColor: 'var(--bg-surface)' }}
                      >
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${pct}%`, backgroundColor: 'var(--income)' }}
                        />
                      </div>
                      <div
                        className="flex items-center justify-between text-[11px] tabular-nums mt-1.5"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        <span>
                          {t('reports.paidAmount', {
                            amount: formatCurrency(paid, profile.currency),
                          })}
                        </span>
                        <span>
                          {t('reports.remainingAmount', {
                            amount: formatCurrency(debt.remainingAmount, profile.currency),
                          })}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
