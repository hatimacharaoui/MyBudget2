import React, { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  Category,
  DebtItem,
  Transaction,
  TransactionType,
  UpcomingItem,
  UpcomingKind,
  UserProfile,
} from '../../types/budget';
import {
  getCurrencySymbol,
  getTodayISO,
  shiftDateISO,
  shiftMonthKey,
} from '../../utils/formatters';
import { useI18n } from '../../i18n/I18nContext';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { MonthYearPicker } from '../ui/MonthYearPicker';

interface TransactionsPageProps {
  profile: UserProfile;
  activeMonthKey: string;
  onChangeMonth: (monthKey: string) => void;
  transactions: Transaction[];
  categories: Category[];
  upcomingItems: UpcomingItem[];
  debts: DebtItem[];
  onOpenAdd: (type: TransactionType, defaultDate?: string) => void;
  onOpenEdit: (tx: Transaction) => void;
  onDelete: (id: string) => Promise<void>;
  onSaveUpcoming: (item: {
    id?: string;
    description: string;
    kind: UpcomingKind;
    type: TransactionType;
    amount: number;
    dueDate: string;
    categoryId?: string;
    categoryName?: string;
    notes?: string;
  }) => Promise<void>;
  onDeleteUpcoming: (id: string) => Promise<void>;
  onCompleteUpcoming: (item: UpcomingItem) => Promise<void>;
  onNavigateToDebt: () => void;
}

export const TransactionsPage: React.FC<TransactionsPageProps> = ({
  profile,
  activeMonthKey,
  onChangeMonth,
  transactions,
  categories,
  upcomingItems,
  debts,
  onOpenAdd,
  onOpenEdit,
  onDelete,
  onSaveUpcoming,
  onDeleteUpcoming,
  onCompleteUpcoming,
  onNavigateToDebt,
}) => {
  const {
    t,
    formatCurrency,
    formatDate,
    formatMonth,
    getCategoryName,
    getPaymentMethodName,
    weekdays,
  } = useI18n();

  const kindLabels: Record<UpcomingKind, string> = {
    bill: t('tx.kindBill'),
    'planned-expense': t('tx.kindPlanned'),
    'scheduled-payment': t('tx.kindScheduled'),
    'debt-payment': t('tx.kindDebt'),
  };

  const todayISO = getTodayISO();
  const [selectedDate, setSelectedDate] = useState<string>(todayISO);
  const [calendarMonthKey, setCalendarMonthKey] = useState<string>(todayISO.slice(0, 7));

  // Existing Ledger Filters
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'income' | 'expense'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [scope, setScope] = useState<'month' | 'all'>('month');
  const [deleteTarget, setDeleteTarget] = useState<Transaction | null>(null);

  // Upcoming modal state
  const [upcomingModalOpen, setUpcomingModalOpen] = useState(false);
  const [editingUpcoming, setEditingUpcoming] = useState<UpcomingItem | null>(null);
  const [deleteUpcomingTarget, setDeleteUpcomingTarget] = useState<UpcomingItem | null>(null);
  const [upDesc, setUpDesc] = useState('');
  const [upKind, setUpKind] = useState<UpcomingKind>('bill');
  const [upType, setUpType] = useState<TransactionType>('expense');
  const [upAmountStr, setUpAmountStr] = useState('');
  const [upDueDate, setUpDueDate] = useState(shiftDateISO(todayISO, 3));
  const [upCategoryId, setUpCategoryId] = useState('');
  const [upNotes, setUpNotes] = useState('');
  const [upError, setUpError] = useState('');

  const symbol = getCurrencySymbol(profile.currency);

  // Calendar indicators: Map of YYYY-MM-DD -> { hasIncome, hasExpense }
  const txDayMap = useMemo(() => {
    const map = new Map<string, { hasIncome: boolean; hasExpense: boolean }>();
    for (const tx of transactions) {
      const curr = map.get(tx.date) || { hasIncome: false, hasExpense: false };
      if (tx.type === 'income') curr.hasIncome = true;
      else curr.hasExpense = true;
      map.set(tx.date, curr);
    }
    return map;
  }, [transactions]);

  // Calendar grid generation for calendarMonthKey
  const calendarCells = useMemo(() => {
    const [yStr, mStr] = calendarMonthKey.split('-');
    const year = Number(yStr) || new Date().getFullYear();
    const month = (Number(mStr) || 1) - 1;
    const firstDayOfWeek = new Date(year, month, 1).getDay(); // 0=Sun
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const cells: { day: number | null; iso: string | null }[] = [];
    for (let i = 0; i < firstDayOfWeek; i++) {
      cells.push({ day: null, iso: null });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({ day: d, iso });
    }
    return cells;
  }, [calendarMonthKey]);

  // Today / Selected Day Transactions & Totals
  const selectedDayTransactions = useMemo(() => {
    return transactions
      .filter((tx) => tx.date === selectedDate)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [transactions, selectedDate]);

  const dailyTotals = useMemo(() => {
    const inc = selectedDayTransactions
      .filter((t) => t.type === 'income')
      .reduce((s, t) => s + t.amount, 0);
    const exp = selectedDayTransactions
      .filter((t) => t.type === 'expense')
      .reduce((s, t) => s + t.amount, 0);
    return { inc, exp, balance: inc - exp };
  }, [selectedDayTransactions]);

  const handleSelectDate = (iso: string) => {
    setSelectedDate(iso);
    setCalendarMonthKey(iso.slice(0, 7));
  };

  // Existing Full Ledger Filtered List
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions
      .filter((tx) => (scope === 'month' ? tx.monthKey === activeMonthKey : true))
      .filter((tx) => (typeFilter === 'all' ? true : tx.type === typeFilter))
      .filter((tx) => (categoryFilter === 'all' ? true : tx.categoryId === categoryFilter))
      .filter((tx) => {
        if (!q) return true;
        const localizedCat = getCategoryName(tx.categoryId, tx.categoryName).toLowerCase();
        const localizedPm = getPaymentMethodName(tx.paymentMethod).toLowerCase();
        return (
          tx.title.toLowerCase().includes(q) ||
          tx.categoryName.toLowerCase().includes(q) ||
          localizedCat.includes(q) ||
          (tx.paymentMethod || '').toLowerCase().includes(q) ||
          localizedPm.includes(q) ||
          (tx.notes || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
  }, [transactions, scope, activeMonthKey, typeFilter, categoryFilter, search, getCategoryName, getPaymentMethodName]);

  const totals = useMemo(() => {
    const inc = filtered.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
    const exp = filtered.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
    return { inc, exp, net: inc - exp };
  }, [filtered]);

  // Scheduled Debt Due Items (active debts with a dueDate, surfaced cleanly without duplicating manual upcoming items)
  const scheduledDebtReminders = useMemo(() => {
    return debts
      .filter((d) => d.remainingAmount > 0 && d.dueDate)
      .map((d) => ({
        id: `debt-rem-${d.id}`,
        debtId: d.id,
        description: d.name,
        amount:
          d.plannedPaymentAmount && d.plannedPaymentAmount > 0
            ? Math.min(d.plannedPaymentAmount, d.remainingAmount)
            : d.remainingAmount,
        dueDate: d.dueDate as string,
      }))
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  }, [debts]);

  const openNewUpcoming = () => {
    setEditingUpcoming(null);
    setUpDesc('');
    setUpKind('bill');
    setUpType('expense');
    setUpAmountStr('');
    setUpDueDate(shiftDateISO(todayISO, 3));
    const firstExp = categories.find((c) => c.type === 'expense');
    setUpCategoryId(firstExp?.id || '');
    setUpNotes('');
    setUpError('');
    setUpcomingModalOpen(true);
  };

  const openEditUpcoming = (item: UpcomingItem) => {
    setEditingUpcoming(item);
    setUpDesc(item.description);
    setUpKind(item.kind);
    setUpType(item.type);
    setUpAmountStr(String(item.amount));
    setUpDueDate(item.dueDate);
    setUpCategoryId(item.categoryId || '');
    setUpNotes(item.notes || '');
    setUpError('');
    setUpcomingModalOpen(true);
  };

  const handleUpcomingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const desc = upDesc.trim();
    const amt = parseFloat(upAmountStr);
    if (!desc) {
      setUpError(t('tx.errDesc'));
      return;
    }
    if (!Number.isFinite(amt) || amt <= 0) {
      setUpError(t('tx.errAmount'));
      return;
    }
    if (!upDueDate) {
      setUpError(t('tx.errDueDate'));
      return;
    }

    const cat = categories.find((c) => c.id === upCategoryId);
    await onSaveUpcoming({
      id: editingUpcoming?.id,
      description: desc,
      kind: upKind,
      type: upType,
      amount: Math.round(amt * 100) / 100,
      dueDate: upDueDate,
      categoryId: cat?.id,
      categoryName: cat?.name,
      notes: upNotes.trim() || undefined,
    });
    setUpcomingModalOpen(false);
  };

  const isTodaySelected = selectedDate === todayISO;

  return (
    <div className="page-stack space-y-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-medium tracking-tight themed-backdrop-heading">
            {t('tx.title')}
          </h1>
          <p className="text-xs mt-1 themed-backdrop-subtext">
            {t('tx.subtitle')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => onOpenAdd('income', selectedDate)}
            className="h-10 px-4 rounded-2xl text-xs font-semibold inline-flex items-center gap-1.5 border cursor-pointer"
            style={{
              backgroundColor: 'var(--income-soft)',
              borderColor: 'var(--border-color)',
              color: 'var(--income)',
            }}
          >
            <Plus className="w-3.5 h-3.5" />
            {t('tx.addIncome')}
          </button>
          <button
            type="button"
            onClick={() => onOpenAdd('expense', selectedDate)}
            className="h-10 px-4 rounded-2xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer themed-btn-primary"
          >
            <Plus className="w-3.5 h-3.5" />
            {t('tx.addExpense')}
          </button>
        </div>
      </div>

      {/* SECTION 1: TODAY & INTERACTIVE CALENDAR */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        {/* Interactive Monthly Calendar */}
        <div
          className="xl:col-span-5 rounded-3xl p-6 border flex flex-col justify-between themed-card theme-surface-transition"
          style={{
            borderColor: 'var(--border-color)',
          }}
        >
          <div>
            <div className="flex items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2">
                <CalendarDays className="w-4 h-4" style={{ color: 'var(--accent)' }} />
                <h2 className="font-display text-lg font-medium">
                  {formatMonth(calendarMonthKey)}
                </h2>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setCalendarMonthKey(shiftMonthKey(calendarMonthKey, -1))}
                  aria-label={t('tx.prevCalMonth')}
                  className="w-8 h-8 rounded-xl flex items-center justify-center cursor-pointer"
                  style={{ backgroundColor: 'var(--bg-subtle)', color: 'var(--text-secondary)' }}
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectDate(todayISO)}
                  className="h-8 px-2.5 rounded-xl text-xs font-medium cursor-pointer"
                  style={{
                    backgroundColor: isTodaySelected ? 'var(--accent)' : 'var(--bg-subtle)',
                    color: isTodaySelected ? 'var(--accent-contrast)' : 'var(--text-primary)',
                  }}
                >
                  {t('common.today')}
                </button>
                <button
                  type="button"
                  onClick={() => setCalendarMonthKey(shiftMonthKey(calendarMonthKey, 1))}
                  aria-label={t('tx.nextCalMonth')}
                  className="w-8 h-8 rounded-xl flex items-center justify-center cursor-pointer"
                  style={{ backgroundColor: 'var(--bg-subtle)', color: 'var(--text-secondary)' }}
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Weekday Header */}
            <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-medium mb-2" style={{ color: 'var(--text-muted)' }}>
              {weekdays.map((d, idx) => (
                <div key={`${d}-${idx}`} className="py-1 capitalize">
                  {d}
                </div>
              ))}
            </div>

            {/* Day Grid */}
            <div className="grid grid-cols-7 gap-1">
              {calendarCells.map((cell, idx) => {
                if (!cell.day || !cell.iso) {
                  return <div key={`empty-${idx}`} className="h-10" />;
                }
                const iso = cell.iso;
                const isSelected = iso === selectedDate;
                const isToday = iso === todayISO;
                const meta = txDayMap.get(iso);

                return (
                  <button
                    key={iso}
                    type="button"
                    onClick={() => handleSelectDate(iso)}
                    className="h-10 rounded-xl flex flex-col items-center justify-center relative transition-colors cursor-pointer"
                    style={{
                      backgroundColor: isSelected
                        ? 'var(--accent)'
                        : isToday
                        ? 'var(--accent-soft)'
                        : 'transparent',
                      color: isSelected ? 'var(--accent-contrast)' : 'var(--text-primary)',
                      fontWeight: isSelected || isToday ? 600 : 400,
                    }}
                  >
                    <span className="text-xs tabular-nums leading-none">{cell.day}</span>
                    {meta && (
                      <span className="flex items-center gap-0.5 mt-1">
                        {meta.hasIncome && (
                          <span
                            className="w-1.5 h-1.5 rounded-full"
                            style={{
                              backgroundColor: isSelected
                                ? 'var(--accent-contrast)'
                                : 'var(--income)',
                            }}
                          />
                        )}
                        {meta.hasExpense && (
                          <span
                            className="w-1.5 h-1.5 rounded-full"
                            style={{
                              backgroundColor: isSelected
                                ? 'var(--accent-contrast)'
                                : 'var(--expense)',
                            }}
                          />
                        )}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div
            className="mt-4 pt-3 border-t flex items-center justify-between text-[11px]"
            style={{ borderColor: 'var(--border-color)', color: 'var(--text-muted)' }}
          >
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: 'var(--income)' }} />
              {t('tx.incomeDay')}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: 'var(--expense)' }} />
              {t('tx.expenseDay')}
            </span>
          </div>
        </div>

        {/* Today / Selected Day Section */}
        <div
          className="xl:col-span-7 rounded-3xl p-6 border flex flex-col justify-between themed-card theme-surface-transition"
          style={{
            borderColor: 'var(--border-color)',
          }}
        >
          <div>
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b" style={{ borderColor: 'var(--border-color)' }}>
              <div>
                <h2 className="font-display text-xl font-medium">
                  {isTodaySelected ? t('common.today') : formatDate(selectedDate)}
                </h2>
                <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                  {isTodaySelected
                    ? t('tx.dailyLedgerSub', { date: formatDate(selectedDate) })
                    : t('tx.selectedDaySub')}
                </p>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleSelectDate(shiftDateISO(selectedDate, -1))}
                  className="h-9 px-3 rounded-xl text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                  style={{ backgroundColor: 'var(--bg-subtle)', color: 'var(--text-secondary)' }}
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  {t('tx.prevDay')}
                </button>
                {!isTodaySelected && (
                  <button
                    type="button"
                    onClick={() => handleSelectDate(todayISO)}
                    className="h-9 px-3 rounded-xl text-xs font-medium cursor-pointer"
                    style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--text-primary)' }}
                  >
                    {t('common.today')}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleSelectDate(shiftDateISO(selectedDate, 1))}
                  className="h-9 px-3 rounded-xl text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                  style={{ backgroundColor: 'var(--bg-subtle)', color: 'var(--text-secondary)' }}
                >
                  {t('tx.nextDay')}
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Daily Summary Totals */}
            <div
              className="mt-4 grid grid-cols-3 gap-3 rounded-2xl p-4"
              style={{ backgroundColor: 'var(--bg-hero)' }}
            >
              <div>
                <p className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                  {t('tx.dayIncome')}
                </p>
                <p
                  className="text-base sm:text-lg font-semibold tabular-nums mt-0.5"
                  style={{ color: 'var(--income)' }}
                >
                  {formatCurrency(dailyTotals.inc, profile.currency, { decimals: true })}
                </p>
              </div>
              <div>
                <p className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                  {t('tx.dayExpenses')}
                </p>
                <p
                  className="text-base sm:text-lg font-semibold tabular-nums mt-0.5"
                  style={{ color: 'var(--expense)' }}
                >
                  {formatCurrency(dailyTotals.exp, profile.currency, { decimals: true })}
                </p>
              </div>
              <div>
                <p className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                  {t('tx.dailyBalance')}
                </p>
                <p className="text-base sm:text-lg font-semibold tabular-nums mt-0.5">
                  {formatCurrency(dailyTotals.balance, profile.currency, {
                    signed: true,
                    decimals: true,
                  })}
                </p>
              </div>
            </div>

            {/* Selected Day Transactions List */}
            <div className="mt-4">
              {selectedDayTransactions.length === 0 ? (
                <div className="py-8 text-center">
                  <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                    {t('tx.noDayTx', { date: formatDate(selectedDate) })}
                  </p>
                  <button
                    type="button"
                    onClick={() => onOpenAdd('expense', selectedDate)}
                    className="mt-3 h-9 px-4 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    style={{
                      backgroundColor: 'var(--accent-soft)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    {t('tx.logEntryFor', { date: formatDate(selectedDate) })}
                  </button>
                </div>
              ) : (
                <div className="divide-y max-h-[260px] overflow-y-auto pr-1" style={{ borderColor: 'var(--border-color)' }}>
                  {selectedDayTransactions.map((tx) => (
                    <div
                      key={tx.id}
                      className="py-3 flex items-center justify-between gap-3"
                      style={{ borderColor: 'var(--border-color)' }}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className="w-9 h-9 rounded-2xl flex items-center justify-center shrink-0"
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
                            {tx.type === 'income' ? t('common.income') : t('common.expense')} ·{' '}
                            {getCategoryName(tx.categoryId, tx.categoryName)} ·{' '}
                            {formatDate(tx.date)}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className="text-sm font-semibold tabular-nums"
                          style={{
                            color: tx.type === 'income' ? 'var(--income)' : 'var(--text-primary)',
                          }}
                        >
                          {tx.type === 'income' ? '+' : '-'}
                          {formatCurrency(tx.amount, profile.currency, { decimals: true })}
                        </span>
                        <button
                          type="button"
                          onClick={() => onOpenEdit(tx)}
                          aria-label={`${t('common.edit')} ${tx.title}`}
                          className="w-8 h-8 rounded-xl flex items-center justify-center cursor-pointer"
                          style={{
                            backgroundColor: 'var(--bg-subtle)',
                            color: 'var(--text-secondary)',
                          }}
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: UPCOMING SCHEDULED ITEMS */}
      <section
        className="rounded-3xl p-6 sm:p-7 border border-dashed themed-card theme-surface-transition"
        style={{
          borderColor: 'var(--border-strong)',
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b" style={{ borderColor: 'var(--border-color)' }}>
          <div className="flex items-center gap-2.5">
            <div
              className="w-9 h-9 rounded-2xl flex items-center justify-center shrink-0"
              style={{ backgroundColor: 'var(--bg-accent-card)', color: 'var(--accent)' }}
            >
              <Clock className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-display text-xl font-medium">{t('tx.upcoming')}</h2>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                {t('tx.upcomingSub')}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={openNewUpcoming}
            className="h-10 px-4 rounded-2xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            style={{
              backgroundColor: 'var(--accent-soft)',
              color: 'var(--text-primary)',
            }}
          >
            <Plus className="w-3.5 h-3.5" />
            {t('tx.scheduleUpcoming')}
          </button>
        </div>

        {upcomingItems.length === 0 && scheduledDebtReminders.length === 0 ? (
          <div className="py-8 text-center">
            <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
              {t('tx.noUpcoming')}
            </p>
          </div>
        ) : (
          <div className="mt-4 divide-y" style={{ borderColor: 'var(--border-color)' }}>
            {upcomingItems.map((item) => {
              const isPastDue = item.dueDate < todayISO;
              return (
                <div
                  key={item.id}
                  className="py-3.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3"
                  style={{ borderColor: 'var(--border-color)' }}
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold truncate">{item.description}</p>
                    <p className="text-xs truncate mt-0.5" style={{ color: 'var(--text-muted)' }}>
                      {kindLabels[item.kind]} · {t('tx.duePrefix')}{' '}
                      <span
                        style={{
                          color: isPastDue ? 'var(--danger)' : 'var(--text-secondary)',
                          fontWeight: isPastDue ? 600 : 400,
                        }}
                      >
                        {formatDate(item.dueDate)}
                        {isPastDue ? ` ${t('tx.overdueTag')}` : ''}
                      </span>
                      {item.categoryName
                        ? ` · ${getCategoryName(item.categoryId || '', item.categoryName)}`
                        : ''}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className="text-sm font-semibold tabular-nums mr-1"
                      style={{
                        color: item.type === 'income' ? 'var(--income)' : 'var(--text-primary)',
                      }}
                    >
                      {item.type === 'income' ? '+' : ''}
                      {formatCurrency(item.amount, profile.currency, { decimals: true })}
                    </span>
                    <button
                      type="button"
                      onClick={() => onCompleteUpcoming(item)}
                      title={t('tx.markPaidTitle')}
                      className="h-8 px-3 rounded-xl text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                      style={{
                        backgroundColor: 'var(--income-soft)',
                        color: 'var(--income)',
                      }}
                    >
                      <Check className="w-3.5 h-3.5" />
                      {t('tx.markPaid')}
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditUpcoming(item)}
                      aria-label={`${t('common.edit')} ${item.description}`}
                      className="w-8 h-8 rounded-xl flex items-center justify-center cursor-pointer"
                      style={{
                        backgroundColor: 'var(--bg-subtle)',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteUpcomingTarget(item)}
                      aria-label={`${t('common.delete')} ${item.description}`}
                      className="w-8 h-8 rounded-xl flex items-center justify-center cursor-pointer"
                      style={{
                        backgroundColor: 'var(--danger-soft)',
                        color: 'var(--danger)',
                      }}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}

            {scheduledDebtReminders.map((rem) => {
              const isPastDue = rem.dueDate < todayISO;
              return (
                <div
                  key={rem.id}
                  className="py-3.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3"
                  style={{ borderColor: 'var(--border-color)' }}
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold truncate">{rem.description}</p>
                    <p className="text-xs truncate mt-0.5" style={{ color: 'var(--text-muted)' }}>
                      {t('tx.upcomingDebtPayment')} · {t('tx.duePrefix')}{' '}
                      <span
                        style={{
                          color: isPastDue ? 'var(--danger)' : 'var(--text-secondary)',
                          fontWeight: isPastDue ? 600 : 400,
                        }}
                      >
                        {formatDate(rem.dueDate)}
                        {isPastDue ? ` ${t('tx.overdueTag')}` : ''}
                      </span>
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-sm font-semibold tabular-nums mr-1">
                      {formatCurrency(rem.amount, profile.currency, { decimals: true })}
                    </span>
                    <button
                      type="button"
                      onClick={onNavigateToDebt}
                      className="h-8 px-3 rounded-xl text-xs font-medium cursor-pointer"
                      style={{
                        backgroundColor: 'var(--bg-subtle)',
                        color: 'var(--text-primary)',
                      }}
                    >
                      {t('tx.payInDebt')}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* SECTION 3: FULL TRANSACTION LEDGER & FILTERS (Preserved Functionality) */}
      <div
        className="rounded-3xl p-5 border space-y-4 themed-card theme-surface-transition"
        style={{
          borderColor: 'var(--border-color)',
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <div
              className="flex items-center gap-1 p-1 rounded-2xl"
              style={{ backgroundColor: 'var(--bg-subtle)' }}
            >
              {(['month', 'all'] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setScope(s)}
                  className="px-3 py-1.5 rounded-xl text-xs font-medium cursor-pointer"
                  style={{
                    backgroundColor: scope === s ? 'var(--bg-surface)' : 'transparent',
                    color: scope === s ? 'var(--text-primary)' : 'var(--text-muted)',
                  }}
                >
                  {s === 'month' ? t('tx.thisMonth') : t('tx.allMonths')}
                </button>
              ))}
            </div>

            {scope === 'month' && (
              <MonthYearPicker monthKey={activeMonthKey} onChange={onChangeMonth} />
            )}
          </div>

          <div
            className="flex items-center gap-1 p-1 rounded-2xl"
            style={{ backgroundColor: 'var(--bg-subtle)' }}
          >
            {(['all', 'income', 'expense'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setTypeFilter(tab)}
                className="px-3 py-1.5 rounded-xl text-xs font-medium cursor-pointer"
                style={{
                  backgroundColor: typeFilter === tab ? 'var(--bg-surface)' : 'transparent',
                  color: typeFilter === tab ? 'var(--text-primary)' : 'var(--text-muted)',
                }}
              >
                {tab === 'all'
                  ? t('common.all')
                  : tab === 'income'
                  ? t('common.income')
                  : t('common.expense')}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-7 relative">
            <Search
              className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2"
              style={{ color: 'var(--text-muted)' }}
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('tx.searchPlaceholder')}
              className="w-full h-11 pl-10 pr-4 rounded-2xl border text-sm focus:outline-none themed-input"
              style={{
                backgroundColor: 'var(--bg-input)',
                borderColor: 'var(--border-color)',
                color: 'var(--text-primary)',
              }}
            />
          </div>

          <div className="sm:col-span-5">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label={t('tx.filterByCategory')}
              className="w-full h-11 px-3.5 rounded-2xl border text-sm focus:outline-none themed-input"
              style={{
                backgroundColor: 'var(--bg-input)',
                borderColor: 'var(--border-color)',
                color: 'var(--text-primary)',
              }}
            >
              <option value="all">{t('tx.allCategories')}</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {getCategoryName(cat.id, cat.name)} (
                  {cat.type === 'income' ? t('common.income') : t('common.expense')})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div
          className="pt-4 border-t grid grid-cols-3 gap-4 text-xs"
          style={{ borderColor: 'var(--border-color)' }}
        >
          <div>
            <span style={{ color: 'var(--text-muted)' }}>{t('tx.filteredIncome')}</span>
            <p className="text-sm font-semibold tabular-nums mt-0.5" style={{ color: 'var(--income)' }}>
              {formatCurrency(totals.inc, profile.currency)}
            </p>
          </div>
          <div>
            <span style={{ color: 'var(--text-muted)' }}>{t('tx.filteredExpenses')}</span>
            <p className="text-sm font-semibold tabular-nums mt-0.5" style={{ color: 'var(--expense)' }}>
              {formatCurrency(totals.exp, profile.currency)}
            </p>
          </div>
          <div>
            <span style={{ color: 'var(--text-muted)' }}>{t('tx.netTotal')}</span>
            <p className="text-sm font-semibold tabular-nums mt-0.5">
              {formatCurrency(totals.net, profile.currency, { signed: true })}
            </p>
          </div>
        </div>
      </div>

      {/* Completed Transactions List */}
      <div
        className="rounded-3xl p-5 sm:p-7 border themed-card theme-surface-transition"
        style={{
          borderColor: 'var(--border-color)',
        }}
      >
        <div className="mb-4">
          <h2 className="font-display text-xl font-medium">{t('tx.completedLedger')}</h2>
          <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
            {scope === 'month'
              ? t('tx.entriesInMonth', { month: formatMonth(activeMonthKey) })
              : t('tx.allRecordedMonths')}
          </p>
        </div>

        {filtered.length === 0 ? (
          <div className="py-12 text-center">
            <p className="text-base font-medium">{t('tx.noneFound')}</p>
            <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
              {transactions.length === 0 ? t('tx.noneEmptyHint') : t('tx.noneFilterHint')}
            </p>
            <button
              type="button"
              onClick={() => onOpenAdd('expense')}
              className="mt-5 h-10 px-5 rounded-2xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer themed-btn-primary"
            >
              <Plus className="w-3.5 h-3.5" />
              {t('dash.addTransaction')}
            </button>
          </div>
        ) : (
          <div className="divide-y" style={{ borderColor: 'var(--border-color)' }}>
            {filtered.map((tx) => (
              <div
                key={tx.id}
                className="py-4 flex flex-wrap sm:flex-nowrap items-center justify-between gap-4"
                style={{ borderColor: 'var(--border-color)' }}
              >
                <div className="flex items-center gap-3.5 min-w-0 flex-1">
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
                    <p className="text-sm font-semibold truncate">{tx.title}</p>
                    <p className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>
                      {getCategoryName(tx.categoryId, tx.categoryName)} · {formatDate(tx.date)}
                      {tx.paymentMethod ? ` · ${getPaymentMethodName(tx.paymentMethod)}` : ''}
                      {tx.notes ? ` · ${tx.notes}` : ''}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0 ml-auto">
                  <p
                    className="text-sm font-semibold tabular-nums whitespace-nowrap"
                    style={{
                      color: tx.type === 'income' ? 'var(--income)' : 'var(--text-primary)',
                    }}
                  >
                    {tx.type === 'income' ? '+' : '-'}
                    {formatCurrency(tx.amount, profile.currency, { decimals: true })}
                  </p>
                  <button
                    type="button"
                    onClick={() => onOpenEdit(tx)}
                    aria-label={`${t('common.edit')} ${tx.title}`}
                    className="w-9 h-9 rounded-xl flex items-center justify-center hover:opacity-80 cursor-pointer"
                    style={{
                      backgroundColor: 'var(--bg-subtle)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(tx)}
                    aria-label={`${t('common.delete')} ${tx.title}`}
                    className="w-9 h-9 rounded-xl flex items-center justify-center hover:opacity-80 cursor-pointer"
                    style={{
                      backgroundColor: 'var(--danger-soft)',
                      color: 'var(--danger)',
                    }}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add / Edit Upcoming Modal */}
      {upcomingModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div
            className="w-full max-w-md rounded-3xl p-6 border shadow-xl max-h-[92vh] overflow-y-auto themed-card theme-surface-transition"
            style={{
              borderColor: 'var(--border-color)',
              color: 'var(--text-primary)',
            }}
          >
            <div
              className="flex items-center justify-between pb-4 border-b"
              style={{ borderColor: 'var(--border-color)' }}
            >
              <h2 className="font-display text-xl font-medium">
                {editingUpcoming ? t('tx.editUpcomingTitle') : t('tx.newUpcomingTitle')}
              </h2>
              <button
                type="button"
                onClick={() => setUpcomingModalOpen(false)}
                aria-label={t('common.close')}
                className="w-9 h-9 rounded-full flex items-center justify-center cursor-pointer"
                style={{ backgroundColor: 'var(--bg-subtle)' }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleUpcomingSubmit} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                  {t('tx.description')}
                </label>
                <input
                  type="text"
                  value={upDesc}
                  onChange={(e) => setUpDesc(e.target.value)}
                  placeholder={t('tx.descriptionPlaceholder')}
                  className="w-full h-11 px-3.5 rounded-2xl border text-sm focus:outline-none"
                  style={{
                    backgroundColor: 'var(--bg-input)',
                    borderColor: 'var(--border-strong)',
                    color: 'var(--text-primary)',
                  }}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                    {t('tx.itemType')}
                  </label>
                  <select
                    value={upKind}
                    onChange={(e) => setUpKind(e.target.value as UpcomingKind)}
                    className="w-full h-11 px-3 rounded-2xl border text-sm focus:outline-none"
                    style={{
                      backgroundColor: 'var(--bg-input)',
                      borderColor: 'var(--border-strong)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    <option value="bill">{t('tx.kindBill')}</option>
                    <option value="planned-expense">{t('tx.kindPlanned')}</option>
                    <option value="scheduled-payment">{t('tx.kindScheduled')}</option>
                    <option value="debt-payment">{t('tx.kindDebt')}</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                    {t('tx.cashflowDirection')}
                  </label>
                  <select
                    value={upType}
                    onChange={(e) => {
                      const next = e.target.value as TransactionType;
                      setUpType(next);
                      const firstMatch = categories.find((c) => c.type === next);
                      setUpCategoryId(firstMatch?.id || '');
                    }}
                    className="w-full h-11 px-3 rounded-2xl border text-sm focus:outline-none"
                    style={{
                      backgroundColor: 'var(--bg-input)',
                      borderColor: 'var(--border-strong)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    <option value="expense">{t('common.expense')}</option>
                    <option value="income">{t('common.income')}</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                    {t('tx.amount', { symbol })}
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={upAmountStr}
                    onChange={(e) => setUpAmountStr(e.target.value)}
                    placeholder="0.00"
                    className="w-full h-11 px-3.5 rounded-2xl border text-sm tabular-nums focus:outline-none"
                    style={{
                      backgroundColor: 'var(--bg-input)',
                      borderColor: 'var(--border-strong)',
                      color: 'var(--text-primary)',
                    }}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                    {t('tx.dueDate')}
                  </label>
                  <input
                    type="date"
                    value={upDueDate}
                    onChange={(e) => setUpDueDate(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-2xl border text-sm focus:outline-none"
                    style={{
                      backgroundColor: 'var(--bg-input)',
                      borderColor: 'var(--border-strong)',
                      color: 'var(--text-primary)',
                    }}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                  {t('tx.category')}
                </label>
                <select
                  value={upCategoryId}
                  onChange={(e) => setUpCategoryId(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-2xl border text-sm focus:outline-none"
                  style={{
                    backgroundColor: 'var(--bg-input)',
                    borderColor: 'var(--border-strong)',
                    color: 'var(--text-primary)',
                  }}
                >
                  {categories
                    .filter((c) => c.type === upType)
                    .map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {getCategoryName(cat.id, cat.name)}
                      </option>
                    ))}
                </select>
              </div>

              {upError && (
                <p className="text-xs font-medium" style={{ color: 'var(--danger)' }}>
                  {upError}
                </p>
              )}

              <div className="pt-2 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setUpcomingModalOpen(false)}
                  className="h-11 px-5 rounded-2xl text-sm font-medium border cursor-pointer"
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    borderColor: 'var(--border-color)',
                    color: 'var(--text-primary)',
                  }}
                >
                  {t('common.cancel')}
                </button>
                <button
                  type="submit"
                  className="h-11 px-6 rounded-2xl text-sm font-semibold cursor-pointer themed-btn-primary"
                >
                  {editingUpcoming ? t('common.saveChanges') : t('tx.scheduleItem')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        title={t('tx.deleteTitle')}
        description={
          deleteTarget
            ? t('tx.deleteDesc', {
                title: deleteTarget.title,
                amount: formatCurrency(deleteTarget.amount, profile.currency),
              })
            : ''
        }
        confirmLabel={t('common.delete')}
        destructive
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget) {
            await onDelete(deleteTarget.id);
            setDeleteTarget(null);
          }
        }}
      />

      <ConfirmDialog
        open={!!deleteUpcomingTarget}
        title={t('tx.deleteUpcomingTitle')}
        description={
          deleteUpcomingTarget
            ? t('tx.deleteUpcomingDesc', { title: deleteUpcomingTarget.description })
            : ''
        }
        confirmLabel={t('common.remove')}
        destructive
        onCancel={() => setDeleteUpcomingTarget(null)}
        onConfirm={async () => {
          if (deleteUpcomingTarget) {
            await onDeleteUpcoming(deleteUpcomingTarget.id);
            setDeleteUpcomingTarget(null);
          }
        }}
      />
    </div>
  );
};
