import React, { useState } from 'react';
import { CheckCircle2, Pencil, Plus, Target, Trash2, X } from 'lucide-react';
import { useI18n } from '../../i18n/I18nContext';
import { SavingsGoal, UserProfile } from '../../types/budget';
import { getCurrencySymbol } from '../../utils/formatters';
import { ConfirmDialog } from '../ui/ConfirmDialog';

interface SavingsGoalsPageProps {
  profile: UserProfile;
  goals: SavingsGoal[];
  onSaveGoal: (goal: {
    id?: string;
    name: string;
    targetAmount: number;
    currentAmount: number;
    targetDate?: string;
    notes?: string;
  }) => Promise<void>;
  onDeleteGoal: (id: string) => Promise<void>;
  onAdjustGoalBalance: (goal: SavingsGoal, delta: number) => Promise<void>;
}

export const SavingsGoalsPage: React.FC<SavingsGoalsPageProps> = ({
  profile,
  goals,
  onSaveGoal,
  onDeleteGoal,
  onAdjustGoalBalance,
}) => {
  const { t, formatCurrency } = useI18n();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<SavingsGoal | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SavingsGoal | null>(null);
  const [depositDrafts, setDepositDrafts] = useState<Record<string, string>>({});

  // Modal fields
  const [name, setName] = useState('');
  const [targetStr, setTargetStr] = useState('');
  const [currentStr, setCurrentStr] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  const symbol = getCurrencySymbol(profile.currency);

  const openNewModal = () => {
    setEditingGoal(null);
    setName('');
    setTargetStr('');
    setCurrentStr('0');
    setTargetDate('');
    setNotes('');
    setError('');
    setModalOpen(true);
  };

  const openEditModal = (goal: SavingsGoal) => {
    setEditingGoal(goal);
    setName(goal.name);
    setTargetStr(String(goal.targetAmount));
    setCurrentStr(String(goal.currentAmount));
    setTargetDate(goal.targetDate || '');
    setNotes(goal.notes || '');
    setError('');
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    const targetVal = parseFloat(targetStr);
    const currentVal = currentStr.trim() === '' ? 0 : parseFloat(currentStr);

    if (!trimmed) {
      setError(t('goals.errName'));
      return;
    }
    if (!Number.isFinite(targetVal) || targetVal <= 0) {
      setError(t('goals.errTarget'));
      return;
    }
    if (!Number.isFinite(currentVal) || currentVal < 0) {
      setError(t('goals.errCurrent'));
      return;
    }

    await onSaveGoal({
      id: editingGoal?.id,
      name: trimmed,
      targetAmount: Math.round(targetVal * 100) / 100,
      currentAmount: Math.round(currentVal * 100) / 100,
      targetDate: targetDate.trim() || undefined,
      notes: notes.trim() || undefined,
    });
    setModalOpen(false);
  };

  const totalSaved = goals.reduce((s, g) => s + g.currentAmount, 0);
  const totalTarget = goals.reduce((s, g) => s + g.targetAmount, 0);
  const overallPct = totalTarget > 0 ? Math.min(100, Math.round((totalSaved / totalTarget) * 100)) : 0;

  return (
    <div className="page-stack space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-medium tracking-tight themed-backdrop-heading">
            {t('goals.title')}
          </h1>
          <p className="text-xs mt-1 themed-backdrop-subtext">
            {t('goals.subtitle')}
          </p>
        </div>

        <button
          type="button"
          onClick={openNewModal}
          className="h-11 px-5 rounded-2xl text-sm font-semibold inline-flex items-center gap-2 cursor-pointer themed-btn-primary"
        >
          <Plus className="w-4 h-4" />
          {t('goals.newGoal')}
        </button>
      </div>

      {/* Summary Banner */}
      {goals.length > 0 && (
        <div
          className="rounded-3xl p-6 sm:p-7 border grid grid-cols-1 sm:grid-cols-3 gap-6 themed-hero theme-surface-transition"
          style={{
            borderColor: 'var(--border-color)',
          }}
        >
          <div>
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              {t('goals.totalSaved')}
            </p>
            <p className="font-display text-3xl font-medium tabular-nums mt-1">
              {formatCurrency(totalSaved, profile.currency)}
            </p>
          </div>
          <div>
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              {t('goals.combinedTarget')}
            </p>
            <p className="font-display text-3xl font-medium tabular-nums mt-1">
              {formatCurrency(totalTarget, profile.currency)}
            </p>
          </div>
          <div>
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              {t('goals.overallCompletion')}
            </p>
            <p
              className="font-display text-3xl font-medium tabular-nums mt-1"
              style={{ color: 'var(--income)' }}
            >
              {overallPct}%
            </p>
          </div>
        </div>
      )}

      {/* Goals Grid */}
      {goals.length === 0 ? (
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
            <Target className="w-6 h-6" />
          </div>
          <h2 className="font-display text-xl font-medium">{t('goals.emptyTitle')}</h2>
          <p className="text-sm mt-1.5 max-w-md mx-auto" style={{ color: 'var(--text-secondary)' }}>
            {t('goals.emptyDesc')}
          </p>
          <button
            type="button"
            onClick={openNewModal}
            className="mt-5 h-11 px-5 rounded-2xl text-sm font-semibold inline-flex items-center gap-2 cursor-pointer themed-btn-primary"
          >
            <Plus className="w-4 h-4" />
            {t('goals.createFirst')}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {goals.map((goal) => {
            const pct =
              goal.targetAmount > 0
                ? Math.min(100, Math.round((goal.currentAmount / goal.targetAmount) * 100))
                : 0;
            const remaining = Math.max(0, goal.targetAmount - goal.currentAmount);
            const completed = goal.currentAmount >= goal.targetAmount;
            const draftVal = depositDrafts[goal.id] ?? '';

            return (
              <div
                key={goal.id}
                className="rounded-3xl p-6 border flex flex-col justify-between gap-5 themed-card theme-surface-transition"
                style={{
                  borderColor: 'var(--border-color)',
                }}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="font-display text-xl font-medium truncate">{goal.name}</h3>
                      <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                        {goal.notes || t('goals.defaultNote')}
                        {goal.targetDate ? ` · ${t('goals.targetDatePrefix', { date: goal.targetDate })}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditModal(goal)}
                        aria-label={`${t('common.edit')} ${goal.name}`}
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
                        onClick={() => setDeleteTarget(goal)}
                        aria-label={`${t('common.delete')} ${goal.name}`}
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

                  <div className="mt-5">
                    <div className="flex items-baseline justify-between text-xs mb-2">
                      <span className="font-semibold tabular-nums">
                        {t('dash.savedAmount', {
                          amount: formatCurrency(goal.currentAmount, profile.currency),
                        })}
                      </span>
                      <span
                        className="font-semibold tabular-nums inline-flex items-center gap-1"
                        style={{ color: completed ? 'var(--income)' : 'var(--accent)' }}
                      >
                        {completed && <CheckCircle2 className="w-3.5 h-3.5" />}
                        {pct}%
                      </span>
                    </div>
                    <div
                      className="w-full h-3 rounded-full overflow-hidden"
                      style={{ backgroundColor: 'var(--bg-subtle)' }}
                    >
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          !completed ? 'themed-progress' : ''
                        }`}
                        style={{
                          width: `${pct}%`,
                          backgroundColor: completed ? 'var(--income)' : undefined,
                        }}
                      />
                    </div>
                    <div
                      className="flex items-center justify-between text-xs tabular-nums mt-2"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      <span>
                        {completed
                          ? t('goals.goalReached')
                          : t('goals.remainingAmount', {
                              amount: formatCurrency(remaining, profile.currency),
                            })}
                      </span>
                      <span>
                        {t('goals.targetAmount', {
                          amount: formatCurrency(goal.targetAmount, profile.currency),
                        })}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Quick Deposit / Withdraw */}
                <div
                  className="pt-4 border-t flex items-center gap-2"
                  style={{ borderColor: 'var(--border-color)' }}
                >
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder={t('goals.amountPlaceholder', { symbol })}
                    value={draftVal}
                    onChange={(e) =>
                      setDepositDrafts((prev) => ({ ...prev, [goal.id]: e.target.value }))
                    }
                    aria-label={t('goals.depositAria', { name: goal.name })}
                    className="flex-1 min-w-0 h-10 px-3 rounded-xl border text-xs tabular-nums focus:outline-none themed-input"
                    style={{
                      backgroundColor: 'var(--bg-input)',
                      borderColor: 'var(--border-color)',
                      color: 'var(--text-primary)',
                    }}
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      const val = parseFloat(draftVal);
                      if (!Number.isFinite(val) || val <= 0) return;
                      await onAdjustGoalBalance(goal, val);
                      setDepositDrafts((prev) => ({ ...prev, [goal.id]: '' }));
                    }}
                    className="h-10 px-3.5 rounded-xl text-xs font-semibold cursor-pointer whitespace-nowrap themed-btn-primary"
                  >
                    {t('goals.depositBtn')}
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      const val = parseFloat(draftVal);
                      if (!Number.isFinite(val) || val <= 0) return;
                      await onAdjustGoalBalance(goal, -val);
                      setDepositDrafts((prev) => ({ ...prev, [goal.id]: '' }));
                    }}
                    className="h-10 px-3 rounded-xl text-xs font-medium border cursor-pointer"
                    style={{
                      backgroundColor: 'var(--bg-subtle)',
                      borderColor: 'var(--border-color)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    {t('goals.withdrawBtn')}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add/Edit Goal Modal */}
      {modalOpen && (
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
              <h2 className="font-display text-xl font-medium">
                {editingGoal ? t('goals.editModalTitle') : t('goals.newModalTitle')}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label={t('common.close')}
                className="w-9 h-9 rounded-full flex items-center justify-center cursor-pointer"
                style={{ backgroundColor: 'var(--bg-subtle)' }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                  {t('goals.nameLabel')}
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t('goals.namePlaceholder')}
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
                    {t('goals.targetLabel', { symbol })}
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="1"
                    value={targetStr}
                    onChange={(e) => setTargetStr(e.target.value)}
                    placeholder="5000"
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
                    {t('goals.currentLabel', { symbol })}
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={currentStr}
                    onChange={(e) => setCurrentStr(e.target.value)}
                    placeholder="0"
                    className="w-full h-11 px-3.5 rounded-2xl border text-sm tabular-nums focus:outline-none"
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
                  {t('goals.targetMonthLabel')}
                </label>
                <input
                  type="month"
                  value={targetDate}
                  onChange={(e) => setTargetDate(e.target.value)}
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
                  {t('goals.noteLabel')}
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder={t('goals.notePlaceholder')}
                  className="w-full h-11 px-3.5 rounded-2xl border text-sm focus:outline-none"
                  style={{
                    backgroundColor: 'var(--bg-input)',
                    borderColor: 'var(--border-strong)',
                    color: 'var(--text-primary)',
                  }}
                />
              </div>

              {error && (
                <p className="text-xs font-medium" style={{ color: 'var(--danger)' }}>
                  {error}
                </p>
              )}

              <div className="pt-2 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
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
                  {editingGoal ? t('common.saveChanges') : t('goals.createBtn')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        title={t('goals.deleteTitle')}
        description={deleteTarget ? t('goals.deleteDesc', { name: deleteTarget.name }) : ''}
        confirmLabel={t('goals.deleteConfirm')}
        destructive
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget) {
            await onDeleteGoal(deleteTarget.id);
            setDeleteTarget(null);
          }
        }}
      />
    </div>
  );
};
