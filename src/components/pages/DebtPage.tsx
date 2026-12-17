import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  History,
  Pencil,
  Plus,
  Receipt,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import { DebtItem, DebtPayment, UserProfile } from '../../types/budget';
import { calculateDebtSummary } from '../../utils/calculations';
import { getCurrencySymbol, getTodayISO } from '../../utils/formatters';
import { useI18n } from '../../i18n/I18nContext';
import { ConfirmDialog } from '../ui/ConfirmDialog';

interface DebtPageProps {
  profile: UserProfile;
  debts: DebtItem[];
  debtPayments: DebtPayment[];
  onSaveDebt: (debt: {
    id?: string;
    name: string;
    originalAmount: number;
    remainingAmount: number;
    startDate: string;
    dueDate?: string;
    plannedPaymentAmount?: number;
    notes?: string;
  }) => Promise<void>;
  onDeleteDebt: (id: string) => Promise<void>;
  onRecordPayment: (payload: {
    debt: DebtItem;
    amount: number;
    date: string;
    notes?: string;
  }) => Promise<void>;
  onDeletePayment: (payment: DebtPayment) => Promise<void>;
}

export const DebtPage: React.FC<DebtPageProps> = ({
  profile,
  debts,
  debtPayments,
  onSaveDebt,
  onDeleteDebt,
  onRecordPayment,
  onDeletePayment,
}) => {
  const { t, formatCurrency, formatDate } = useI18n();
  const [debtModalOpen, setDebtModalOpen] = useState(false);
  const [editingDebt, setEditingDebt] = useState<DebtItem | null>(null);
  const [deleteDebtTarget, setDeleteDebtTarget] = useState<DebtItem | null>(null);
  const [deletePaymentTarget, setDeletePaymentTarget] = useState<DebtPayment | null>(null);

  // Payment modal
  const [paymentDebt, setPaymentDebt] = useState<DebtItem | null>(null);
  const [payAmountStr, setPayAmountStr] = useState('');
  const [payDate, setPayDate] = useState(getTodayISO());
  const [payNotes, setPayNotes] = useState('');
  const [payError, setPayError] = useState('');

  // Expanded payment history IDs
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  // Debt Form Fields
  const [name, setName] = useState('');
  const [originalStr, setOriginalStr] = useState('');
  const [remainingStr, setRemainingStr] = useState('');
  const [remainingTouched, setRemainingTouched] = useState(false);
  const [startDate, setStartDate] = useState(getTodayISO());
  const [dueDate, setDueDate] = useState('');
  const [plannedPayStr, setPlannedPayStr] = useState('');
  const [notes, setNotes] = useState('');
  const [debtError, setDebtError] = useState('');

  const symbol = getCurrencySymbol(profile.currency);
  const summary = useMemo(() => calculateDebtSummary(debts), [debts]);

  const openNewDebt = () => {
    setEditingDebt(null);
    setName('');
    setOriginalStr('');
    setRemainingStr('');
    setRemainingTouched(false);
    setStartDate(getTodayISO());
    setDueDate('');
    setPlannedPayStr('');
    setNotes('');
    setDebtError('');
    setDebtModalOpen(true);
  };

  const openEditDebt = (debt: DebtItem) => {
    setEditingDebt(debt);
    setName(debt.name);
    setOriginalStr(String(debt.originalAmount));
    setRemainingStr(String(debt.remainingAmount));
    setRemainingTouched(true);
    setStartDate(debt.startDate);
    setDueDate(debt.dueDate || '');
    setPlannedPayStr(debt.plannedPaymentAmount ? String(debt.plannedPaymentAmount) : '');
    setNotes(debt.notes || '');
    setDebtError('');
    setDebtModalOpen(true);
  };

  const openPaymentModal = (debt: DebtItem) => {
    setPaymentDebt(debt);
    const suggested =
      debt.plannedPaymentAmount && debt.plannedPaymentAmount > 0
        ? Math.min(debt.plannedPaymentAmount, debt.remainingAmount)
        : '';
    setPayAmountStr(suggested ? String(suggested) : '');
    setPayDate(getTodayISO());
    setPayNotes('');
    setPayError('');
  };

  const handleDebtSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    const origVal = parseFloat(originalStr);
    const remVal = remainingStr.trim() === '' ? origVal : parseFloat(remainingStr);
    const plannedVal = plannedPayStr.trim() === '' ? undefined : parseFloat(plannedPayStr);

    if (!trimmed) {
      setDebtError(t('debt.errName'));
      return;
    }
    if (!Number.isFinite(origVal) || origVal <= 0) {
      setDebtError(t('debt.errOriginal'));
      return;
    }
    if (!Number.isFinite(remVal) || remVal < 0) {
      setDebtError(t('debt.errRemainingNeg'));
      return;
    }
    if (remVal > origVal) {
      setDebtError(t('debt.errRemainingExceeds'));
      return;
    }
    if (!startDate) {
      setDebtError(t('debt.errStartDate'));
      return;
    }
    if (plannedVal !== undefined && (!Number.isFinite(plannedVal) || plannedVal < 0)) {
      setDebtError(t('debt.errPlanned'));
      return;
    }

    await onSaveDebt({
      id: editingDebt?.id,
      name: trimmed,
      originalAmount: Math.round(origVal * 100) / 100,
      remainingAmount: Math.round(remVal * 100) / 100,
      startDate,
      dueDate: dueDate || undefined,
      plannedPaymentAmount:
        plannedVal !== undefined && plannedVal > 0
          ? Math.round(plannedVal * 100) / 100
          : undefined,
      notes: notes.trim() || undefined,
    });
    setDebtModalOpen(false);
  };

  const handlePaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentDebt) return;
    const val = parseFloat(payAmountStr);
    if (!Number.isFinite(val) || val <= 0) {
      setPayError(t('debt.errPayAmount'));
      return;
    }
    if (!payDate) {
      setPayError(t('debt.errPayDate'));
      return;
    }

    await onRecordPayment({
      debt: paymentDebt,
      amount: Math.round(val * 100) / 100,
      date: payDate,
      notes: payNotes.trim() || undefined,
    });
    setPaymentDebt(null);
  };

  return (
    <div className="page-stack space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-medium tracking-tight themed-backdrop-heading">
            {t('debt.title')}
          </h1>
          <p className="text-xs mt-1 themed-backdrop-subtext">
            {t('debt.subtitle')}
          </p>
        </div>

        <button
          type="button"
          onClick={openNewDebt}
          className="h-11 px-5 rounded-2xl text-sm font-semibold inline-flex items-center gap-2 cursor-pointer themed-btn-primary"
        >
          <Plus className="w-4 h-4" />
          {t('debt.addDebt')}
        </button>
      </div>

      {/* Debt Totals Summary */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div
          className="rounded-3xl p-6 border themed-card theme-surface-transition"
          style={{
            borderColor: 'var(--border-color)',
          }}
        >
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            {t('debt.totalOriginal')}
          </p>
          <p className="font-display text-2xl sm:text-3xl font-medium tabular-nums mt-1.5">
            {formatCurrency(summary.totalOriginalDebt, profile.currency, { decimals: true })}
          </p>
          <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
            {debts.length === 1
              ? t('debt.acrossOne')
              : t('debt.acrossMany', { count: debts.length })}
          </p>
        </div>

        <div
          className="rounded-3xl p-6 border themed-hero theme-surface-transition"
          style={{
            borderColor: 'var(--border-color)',
          }}
        >
          <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
            {t('debt.totalPaid')}
          </p>
          <p
            className="font-display text-2xl sm:text-3xl font-medium tabular-nums mt-1.5"
            style={{ color: 'var(--income)' }}
          >
            {formatCurrency(summary.totalAmountPaid, profile.currency, { decimals: true })}
          </p>
          <p className="text-xs mt-1 tabular-nums" style={{ color: 'var(--text-secondary)' }}>
            {t('debt.paidOffOverall', { pct: summary.overallProgressPct })}
          </p>
        </div>

        <div
          className="rounded-3xl p-6 border themed-accent-card theme-surface-transition"
          style={{
            borderColor: 'var(--border-color)',
          }}
        >
          <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
            {t('debt.totalRemaining')}
          </p>
          <p
            className="font-display text-2xl sm:text-3xl font-medium tabular-nums mt-1.5"
            style={{ color: summary.totalRemainingDebt > 0 ? 'var(--expense)' : 'var(--income)' }}
          >
            {formatCurrency(summary.totalRemainingDebt, profile.currency, { decimals: true })}
          </p>
          <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
            {t('debt.paidActiveSummary', {
              paid: summary.paidOffCount,
              active: summary.activeDebtCount,
            })}
          </p>
        </div>
      </section>

      {/* Overall Payoff Bar */}
      {debts.length > 0 && (
        <div
          className="rounded-3xl p-6 border themed-card theme-surface-transition"
          style={{
            borderColor: 'var(--border-color)',
          }}
        >
          <div className="flex items-baseline justify-between gap-2 mb-2.5">
            <span className="text-sm font-semibold">{t('debt.overallPayoff')}</span>
            <span className="text-sm font-semibold tabular-nums" style={{ color: 'var(--income)' }}>
              {summary.overallProgressPct}%
            </span>
          </div>
          <div
            className="w-full h-3 rounded-full overflow-hidden"
            style={{ backgroundColor: 'var(--bg-subtle)' }}
          >
            <div
              className="h-full rounded-full transition-all duration-300 themed-progress"
              style={{
                width: `${summary.overallProgressPct}%`,
              }}
            />
          </div>
        </div>
      )}

      {/* Debt List */}
      {debts.length === 0 ? (
        <div
          className="rounded-3xl p-12 border text-center themed-card theme-surface-transition"
          style={{
            borderColor: 'var(--border-color)',
          }}
        >
          <div
            className="w-14 h-14 rounded-2xl mx-auto flex items-center justify-center mb-4"
            style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
          >
            <Receipt className="w-6 h-6" />
          </div>
          <h2 className="font-display text-xl font-medium">{t('debt.emptyTitle')}</h2>
          <p className="text-sm mt-1.5 max-w-md mx-auto" style={{ color: 'var(--text-secondary)' }}>
            {t('debt.emptyDesc')}
          </p>
          <button
            type="button"
            onClick={openNewDebt}
            className="mt-5 h-11 px-5 rounded-2xl text-sm font-semibold inline-flex items-center gap-2 cursor-pointer themed-btn-primary"
          >
            <Plus className="w-4 h-4" />
            {t('debt.addFirst')}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {debts.map((debt) => {
            const paid = Math.max(0, debt.originalAmount - debt.remainingAmount);
            const pct =
              debt.originalAmount > 0
                ? Math.min(100, Math.round((paid / debt.originalAmount) * 100))
                : 0;
            const isPaidOff = debt.remainingAmount <= 0;
            const history = debtPayments.filter((p) => p.debtId === debt.id);
            const isExpanded = !!expandedIds[debt.id];

            return (
              <div
                key={debt.id}
                className="rounded-3xl p-6 border flex flex-col justify-between gap-5 themed-card theme-surface-transition"
                style={{
                  borderColor: 'var(--border-color)',
                }}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="font-display text-xl font-medium truncate">{debt.name}</h3>
                      <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                        {t('debt.startedDate', { date: formatDate(debt.startDate) })}
                        {debt.dueDate
                          ? ` · ${t('debt.dueDate', { date: formatDate(debt.dueDate) })}`
                          : ''}
                      </p>
                      {debt.notes && (
                        <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
                          {debt.notes}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditDebt(debt)}
                        aria-label={`${t('common.edit')} ${debt.name}`}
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
                        onClick={() => setDeleteDebtTarget(debt)}
                        aria-label={`${t('common.delete')} ${debt.name}`}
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

                  {/* Balances */}
                  <div
                    className="mt-5 grid grid-cols-3 gap-3 rounded-2xl p-4"
                    style={{ backgroundColor: 'var(--bg-subtle)' }}
                  >
                    <div>
                      <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                        {t('debt.original')}
                      </p>
                      <p className="text-sm font-semibold tabular-nums mt-0.5">
                        {formatCurrency(debt.originalAmount, profile.currency)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                        {t('debt.paid')}
                      </p>
                      <p
                        className="text-sm font-semibold tabular-nums mt-0.5"
                        style={{ color: 'var(--income)' }}
                      >
                        {formatCurrency(paid, profile.currency)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                        {t('debt.remaining')}
                      </p>
                      <p
                        className="text-sm font-semibold tabular-nums mt-0.5"
                        style={{ color: isPaidOff ? 'var(--income)' : 'var(--expense)' }}
                      >
                        {formatCurrency(debt.remainingAmount, profile.currency)}
                      </p>
                    </div>
                  </div>

                  {/* Progress Bar */}
                  <div className="mt-4">
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span style={{ color: 'var(--text-secondary)' }}>
                        {isPaidOff ? t('debt.paidInFull') : t('debt.repaymentProgress')}
                      </span>
                      <span
                        className="font-semibold tabular-nums inline-flex items-center gap-1"
                        style={{ color: isPaidOff ? 'var(--income)' : 'var(--accent)' }}
                      >
                        {isPaidOff && <CheckCircle2 className="w-3.5 h-3.5" />}
                        {pct}%
                      </span>
                    </div>
                    <div
                      className="w-full h-2.5 rounded-full overflow-hidden"
                      style={{ backgroundColor: 'var(--bg-subtle)' }}
                    >
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          !isPaidOff ? 'themed-progress' : ''
                        }`}
                        style={{
                          width: `${pct}%`,
                          backgroundColor: isPaidOff ? 'var(--income)' : undefined,
                        }}
                      />
                    </div>
                  </div>
                </div>

                {/* Actions + Payment History Toggle */}
                <div className="space-y-3 pt-2 border-t" style={{ borderColor: 'var(--border-color)' }}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedIds((prev) => ({ ...prev, [debt.id]: !prev[debt.id] }))
                      }
                      className="inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      <History className="w-3.5 h-3.5" />
                      <span>{t('debt.paymentHistory', { count: history.length })}</span>
                      {isExpanded ? (
                        <ChevronUp className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" />
                      )}
                    </button>

                    {!isPaidOff && (
                      <button
                        type="button"
                        onClick={() => openPaymentModal(debt)}
                        className="h-9 px-4 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer themed-btn-primary"
                      >
                        <Wallet className="w-3.5 h-3.5" />
                        {t('debt.recordPayment')}
                      </button>
                    )}
                  </div>

                  {isExpanded && (
                    <div
                      className="rounded-2xl p-3.5 space-y-2"
                      style={{ backgroundColor: 'var(--bg-subtle)' }}
                    >
                      {history.length === 0 ? (
                        <p className="text-xs text-center py-2" style={{ color: 'var(--text-muted)' }}>
                          {t('debt.noPaymentsYet')}
                        </p>
                      ) : (
                        history.map((pmt) => (
                          <div
                            key={pmt.id}
                            className="flex items-center justify-between gap-2 text-xs py-1.5 border-b last:border-b-0"
                            style={{ borderColor: 'var(--border-color)' }}
                          >
                            <div className="min-w-0">
                              <p className="font-medium">{formatDate(pmt.date)}</p>
                              {pmt.notes && (
                                <p className="truncate" style={{ color: 'var(--text-muted)' }}>
                                  {pmt.notes}
                                </p>
                              )}
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <span
                                className="font-semibold tabular-nums"
                                style={{ color: 'var(--income)' }}
                              >
                                {formatCurrency(pmt.amount, profile.currency, { decimals: true })}
                              </span>
                              <button
                                type="button"
                                onClick={() => setDeletePaymentTarget(pmt)}
                                aria-label={t('debt.removePaymentAria')}
                                className="p-1 rounded-lg hover:opacity-80 cursor-pointer"
                                style={{ color: 'var(--danger)' }}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Debt Modal */}
      {debtModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div
            className="w-full max-w-lg rounded-3xl p-6 border shadow-xl max-h-[92vh] overflow-y-auto themed-card theme-surface-transition"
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
                {editingDebt ? t('debt.editTitle') : t('debt.newTitle')}
              </h2>
              <button
                type="button"
                onClick={() => setDebtModalOpen(false)}
                aria-label={t('common.close')}
                className="w-9 h-9 rounded-full flex items-center justify-center cursor-pointer"
                style={{ backgroundColor: 'var(--bg-subtle)' }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleDebtSubmit} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                  {t('debt.nameLabel')}
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t('debt.namePlaceholder')}
                  className="w-full h-11 px-3.5 rounded-2xl border text-sm focus:outline-none"
                  style={{
                    backgroundColor: 'var(--bg-input)',
                    borderColor: 'var(--border-strong)',
                    color: 'var(--text-primary)',
                  }}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                    {t('debt.originalLabel', { symbol })}
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={originalStr}
                    onChange={(e) => {
                      setOriginalStr(e.target.value);
                      if (!remainingTouched) {
                        setRemainingStr(e.target.value);
                      }
                    }}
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
                    {t('debt.remainingLabel', { symbol })}
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={remainingStr}
                    onChange={(e) => {
                      setRemainingTouched(true);
                      setRemainingStr(e.target.value);
                    }}
                    placeholder="0.00"
                    className="w-full h-11 px-3.5 rounded-2xl border text-sm tabular-nums focus:outline-none"
                    style={{
                      backgroundColor: 'var(--bg-input)',
                      borderColor: 'var(--border-strong)',
                      color: 'var(--text-primary)',
                    }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                    {t('debt.startDateLabel')}
                  </label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-2xl border text-sm focus:outline-none"
                    style={{
                      backgroundColor: 'var(--bg-input)',
                      borderColor: 'var(--border-strong)',
                      color: 'var(--text-primary)',
                    }}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                    {t('debt.dueDateLabel')}
                  </label>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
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
                  {t('debt.plannedLabel', { symbol })}
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={plannedPayStr}
                  onChange={(e) => setPlannedPayStr(e.target.value)}
                  placeholder={t('debt.plannedPlaceholder')}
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
                  {t('common.notesOptional')}
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder={t('debt.notesPlaceholder')}
                  className="w-full h-11 px-3.5 rounded-2xl border text-sm focus:outline-none"
                  style={{
                    backgroundColor: 'var(--bg-input)',
                    borderColor: 'var(--border-strong)',
                    color: 'var(--text-primary)',
                  }}
                />
              </div>

              {debtError && (
                <p className="text-xs font-medium" style={{ color: 'var(--danger)' }}>
                  {debtError}
                </p>
              )}

              <div className="pt-2 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setDebtModalOpen(false)}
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
                  {editingDebt ? t('common.saveChanges') : t('debt.saveDebt')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Record Partial Payment Modal */}
      {paymentDebt && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div
            className="w-full max-w-md rounded-3xl p-6 border shadow-xl themed-card theme-surface-transition"
            style={{
              borderColor: 'var(--border-color)',
              color: 'var(--text-primary)',
            }}
          >
            <div
              className="flex items-center justify-between pb-4 border-b"
              style={{ borderColor: 'var(--border-color)' }}
            >
              <div>
                <h2 className="font-display text-xl font-medium">{t('debt.paymentModalTitle')}</h2>
                <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                  {t('debt.paymentRemainingSub', {
                    name: paymentDebt.name,
                    amount: formatCurrency(paymentDebt.remainingAmount, profile.currency, {
                      decimals: true,
                    }),
                  })}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPaymentDebt(null)}
                aria-label={t('common.close')}
                className="w-9 h-9 rounded-full flex items-center justify-center cursor-pointer"
                style={{ backgroundColor: 'var(--bg-subtle)' }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handlePaymentSubmit} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                  {t('debt.paymentAmountLabel', { symbol })}
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  max={paymentDebt.remainingAmount}
                  value={payAmountStr}
                  onChange={(e) => setPayAmountStr(e.target.value)}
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
                  {t('debt.paymentDateLabel')}
                </label>
                <input
                  type="date"
                  value={payDate}
                  onChange={(e) => setPayDate(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-2xl border text-sm focus:outline-none"
                  style={{
                    backgroundColor: 'var(--bg-input)',
                    borderColor: 'var(--border-strong)',
                    color: 'var(--text-primary)',
                  }}
                />
              </div>

              <div>
                <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                  {t('common.notesOptional')}
                </label>
                <input
                  type="text"
                  value={payNotes}
                  onChange={(e) => setPayNotes(e.target.value)}
                  placeholder={t('debt.paymentNotesPlaceholder')}
                  className="w-full h-11 px-3.5 rounded-2xl border text-sm focus:outline-none"
                  style={{
                    backgroundColor: 'var(--bg-input)',
                    borderColor: 'var(--border-strong)',
                    color: 'var(--text-primary)',
                  }}
                />
              </div>

              {payError && (
                <p className="text-xs font-medium" style={{ color: 'var(--danger)' }}>
                  {payError}
                </p>
              )}

              <div className="pt-2 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setPaymentDebt(null)}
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
                  {t('debt.applyPayment')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirm Delete Debt */}
      <ConfirmDialog
        open={!!deleteDebtTarget}
        title={t('debt.deleteTitle')}
        description={
          deleteDebtTarget ? t('debt.deleteDesc', { name: deleteDebtTarget.name }) : ''
        }
        confirmLabel={t('debt.deleteConfirm')}
        destructive
        onCancel={() => setDeleteDebtTarget(null)}
        onConfirm={async () => {
          if (deleteDebtTarget) {
            await onDeleteDebt(deleteDebtTarget.id);
            setDeleteDebtTarget(null);
          }
        }}
      />

      {/* Confirm Delete Payment */}
      <ConfirmDialog
        open={!!deletePaymentTarget}
        title={t('debt.removePayTitle')}
        description={
          deletePaymentTarget
            ? t('debt.removePayDesc', {
                amount: formatCurrency(deletePaymentTarget.amount, profile.currency),
              })
            : ''
        }
        confirmLabel={t('debt.removePayConfirm')}
        destructive
        onCancel={() => setDeletePaymentTarget(null)}
        onConfirm={async () => {
          if (deletePaymentTarget) {
            await onDeletePayment(deletePaymentTarget);
            setDeletePaymentTarget(null);
          }
        }}
      />
    </div>
  );
};
