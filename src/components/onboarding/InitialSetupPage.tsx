import React, { useState } from 'react';
import { ArrowLeft, Check } from 'lucide-react';
import { useI18n } from '../../i18n/I18nContext';
import { CurrencyCode, ThemeId } from '../../types/budget';
import { getCurrencySymbol } from '../../utils/formatters';
import { MyBudgetLogo } from '../brand/MyBudgetLogo';
import { isEnhancedTheme, ThemeBackdrop } from '../themes/ThemeBackdrop';

interface InitialSetupValues {
  currency: CurrencyCode;
  monthlyIncome: number;
  monthlyBudget: number;
  startingMonth: string;
  savingsGoalAmount: number | null;
}

interface InitialSetupPageProps {
  displayName: string;
  themeId?: ThemeId;
  isDark?: boolean;
  initialValues: InitialSetupValues;
  onDraftChange: (values: InitialSetupValues) => void;
  onBack: () => void;
  onComplete: (values: InitialSetupValues) => Promise<void>;
}

export const InitialSetupPage: React.FC<InitialSetupPageProps> = ({
  displayName,
  themeId = 'sage-green',
  isDark = false,
  initialValues,
  onDraftChange,
  onBack,
  onComplete,
}) => {
  const { t, currencyOptions } = useI18n();
  const enhanced = isEnhancedTheme(themeId);
  const [currency, setCurrency] = useState<CurrencyCode>(initialValues.currency);
  const [incomeStr, setIncomeStr] = useState(
    initialValues.monthlyIncome > 0 ? String(initialValues.monthlyIncome) : ''
  );
  const [budgetStr, setBudgetStr] = useState(
    initialValues.monthlyBudget > 0 ? String(initialValues.monthlyBudget) : ''
  );
  const [startingMonth, setStartingMonth] = useState(initialValues.startingMonth);
  const [savingsStr, setSavingsStr] = useState(
    initialValues.savingsGoalAmount && initialValues.savingsGoalAmount > 0
      ? String(initialValues.savingsGoalAmount)
      : ''
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const symbol = getCurrencySymbol(currency);

  const syncDraft = (next: Partial<InitialSetupValues>) => {
    const parsedIncome = parseFloat(incomeStr);
    const parsedBudget = parseFloat(budgetStr);
    const parsedSavings = parseFloat(savingsStr);
    onDraftChange({
      currency,
      monthlyIncome: Number.isFinite(parsedIncome) && parsedIncome >= 0 ? parsedIncome : 0,
      monthlyBudget: Number.isFinite(parsedBudget) && parsedBudget >= 0 ? parsedBudget : 0,
      startingMonth,
      savingsGoalAmount:
        savingsStr.trim() !== '' && Number.isFinite(parsedSavings) && parsedSavings > 0
          ? parsedSavings
          : null,
      ...next,
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};

    const incomeVal = parseFloat(incomeStr);
    if (incomeStr.trim() === '' || !Number.isFinite(incomeVal) || incomeVal < 0) {
      nextErrors.income = t('setup.errIncome');
    }

    const budgetVal = parseFloat(budgetStr);
    if (budgetStr.trim() === '' || !Number.isFinite(budgetVal) || budgetVal < 0) {
      nextErrors.budget = t('setup.errBudget');
    }

    if (!startingMonth || !/^\d{4}-\d{2}$/.test(startingMonth)) {
      nextErrors.startingMonth = t('setup.errMonth');
    }

    let savingsVal: number | null = null;
    if (savingsStr.trim() !== '') {
      const parsed = parseFloat(savingsStr);
      if (!Number.isFinite(parsed) || parsed < 0) {
        nextErrors.savings = t('setup.errSavings');
      } else if (parsed > 0) {
        savingsVal = parsed;
      }
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setIsSubmitting(true);
    try {
      await onComplete({
        currency,
        monthlyIncome: incomeVal,
        monthlyBudget: budgetVal,
        startingMonth,
        savingsGoalAmount: savingsVal,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="relative min-h-screen flex items-center justify-center px-4 py-10 sm:px-8 overflow-x-clip theme-surface-transition"
      style={{
        backgroundColor: 'var(--bg-app)',
        backgroundImage: enhanced ? 'var(--bg-app-gradient)' : undefined,
        backgroundAttachment: enhanced ? 'fixed' : undefined,
        color: 'var(--text-primary)',
      }}
    >
      <ThemeBackdrop themeId={themeId} isDark={isDark} />

      <div className="relative z-10 w-full max-w-2xl">
        {/* Header Bar with Logo & Step 2 of 2 Progress */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <MyBudgetLogo size="md" onBackdrop />
          <div className="flex items-center gap-3">
            <span className="text-xs font-medium themed-backdrop-subtext">
              {t('setup.step')}
            </span>
            <div
              className="w-24 h-2 rounded-full overflow-hidden"
              style={{ backgroundColor: 'var(--bg-subtle)' }}
            >
              <div
                className="h-full rounded-full"
                style={{
                  width: '100%',
                  backgroundColor: 'var(--accent)',
                  backgroundImage: enhanced ? 'var(--progress-gradient)' : undefined,
                }}
              />
            </div>
          </div>
        </div>

        <div
          className="rounded-3xl p-7 sm:p-10 border shadow-xs theme-surface-transition"
          style={{
            backgroundColor: enhanced ? 'var(--card-surface)' : 'var(--bg-surface)',
            borderColor: 'var(--border-color)',
            boxShadow: enhanced ? 'var(--card-shadow)' : undefined,
            backdropFilter: enhanced ? 'blur(12px)' : undefined,
          }}
        >
          <div className="pb-6 border-b" style={{ borderColor: 'var(--border-color)' }}>
            <h1 className="font-display text-3xl sm:text-4xl font-medium tracking-tight text-balance">
              {t('setup.title', { name: displayName })}
            </h1>
            <p className="mt-2 text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              {t('setup.subtitle')}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            {/* Currency */}
            <div>
              <label
                htmlFor="setup-currency"
                className="block text-xs font-medium mb-2"
                style={{ color: 'var(--text-secondary)' }}
              >
                {t('setup.currencyLabel')}
              </label>
              <select
                id="setup-currency"
                value={currency}
                onChange={(e) => {
                  const next = e.target.value as CurrencyCode;
                  setCurrency(next);
                  syncDraft({ currency: next });
                }}
                className="w-full h-12 px-4 rounded-2xl border text-sm focus:outline-none"
                style={{
                  backgroundColor: 'var(--bg-input)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--text-primary)',
                }}
              >
                {currencyOptions.map((opt) => (
                  <option key={opt.code} value={opt.code}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Monthly Income & Monthly Budget */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label
                  htmlFor="setup-income"
                  className="block text-xs font-medium mb-2"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {t('setup.incomeLabel', { symbol })}
                </label>
                <input
                  id="setup-income"
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="0.00"
                  value={incomeStr}
                  onChange={(e) => {
                    setIncomeStr(e.target.value);
                    if (errors.income) setErrors((prev) => ({ ...prev, income: '' }));
                    const val = parseFloat(e.target.value);
                    syncDraft({ monthlyIncome: Number.isFinite(val) && val >= 0 ? val : 0 });
                  }}
                  className="w-full h-12 px-4 rounded-2xl border text-sm tabular-nums focus:outline-none"
                  style={{
                    backgroundColor: 'var(--bg-input)',
                    borderColor: errors.income ? 'var(--danger)' : 'var(--border-strong)',
                    color: 'var(--text-primary)',
                  }}
                />
                {errors.income && (
                  <p className="mt-1.5 text-xs font-medium" style={{ color: 'var(--danger)' }}>
                    {errors.income}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="setup-budget"
                  className="block text-xs font-medium mb-2"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {t('setup.budgetLabel', { symbol })}
                </label>
                <input
                  id="setup-budget"
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="0.00"
                  value={budgetStr}
                  onChange={(e) => {
                    setBudgetStr(e.target.value);
                    if (errors.budget) setErrors((prev) => ({ ...prev, budget: '' }));
                    const val = parseFloat(e.target.value);
                    syncDraft({ monthlyBudget: Number.isFinite(val) && val >= 0 ? val : 0 });
                  }}
                  className="w-full h-12 px-4 rounded-2xl border text-sm tabular-nums focus:outline-none"
                  style={{
                    backgroundColor: 'var(--bg-input)',
                    borderColor: errors.budget ? 'var(--danger)' : 'var(--border-strong)',
                    color: 'var(--text-primary)',
                  }}
                />
                {errors.budget && (
                  <p className="mt-1.5 text-xs font-medium" style={{ color: 'var(--danger)' }}>
                    {errors.budget}
                  </p>
                )}
              </div>
            </div>

            {/* Starting Month & Optional Savings Goal */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label
                  htmlFor="setup-starting-month"
                  className="block text-xs font-medium mb-2"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {t('setup.startingMonthLabel')}
                </label>
                <input
                  id="setup-starting-month"
                  type="month"
                  value={startingMonth}
                  onChange={(e) => {
                    setStartingMonth(e.target.value);
                    if (errors.startingMonth) setErrors((prev) => ({ ...prev, startingMonth: '' }));
                    syncDraft({ startingMonth: e.target.value });
                  }}
                  className="w-full h-12 px-4 rounded-2xl border text-sm focus:outline-none"
                  style={{
                    backgroundColor: 'var(--bg-input)',
                    borderColor: errors.startingMonth ? 'var(--danger)' : 'var(--border-strong)',
                    color: 'var(--text-primary)',
                  }}
                />
                {errors.startingMonth && (
                  <p className="mt-1.5 text-xs font-medium" style={{ color: 'var(--danger)' }}>
                    {errors.startingMonth}
                  </p>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label
                    htmlFor="setup-savings-goal"
                    className="block text-xs font-medium"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    {t('setup.savingsLabel', { symbol })}
                  </label>
                  {savingsStr && (
                    <button
                      type="button"
                      onClick={() => {
                        setSavingsStr('');
                        syncDraft({ savingsGoalAmount: null });
                      }}
                      className="text-xs underline cursor-pointer"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      {t('common.skip')}
                    </button>
                  )}
                </div>
                <input
                  id="setup-savings-goal"
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder={t('setup.savingsPlaceholder')}
                  value={savingsStr}
                  onChange={(e) => {
                    setSavingsStr(e.target.value);
                    if (errors.savings) setErrors((prev) => ({ ...prev, savings: '' }));
                    const val = parseFloat(e.target.value);
                    syncDraft({
                      savingsGoalAmount:
                        e.target.value.trim() !== '' && Number.isFinite(val) && val > 0 ? val : null,
                    });
                  }}
                  className="w-full h-12 px-4 rounded-2xl border text-sm tabular-nums focus:outline-none"
                  style={{
                    backgroundColor: 'var(--bg-input)',
                    borderColor: errors.savings ? 'var(--danger)' : 'var(--border-strong)',
                    color: 'var(--text-primary)',
                  }}
                />
                {errors.savings && (
                  <p className="mt-1.5 text-xs font-medium" style={{ color: 'var(--danger)' }}>
                    {errors.savings}
                  </p>
                )}
              </div>
            </div>

            {/* Footer Navigation */}
            <div
              className="pt-6 mt-6 border-t flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3"
              style={{ borderColor: 'var(--border-color)' }}
            >
              <button
                type="button"
                onClick={onBack}
                className="h-12 px-5 rounded-2xl text-sm font-medium inline-flex items-center justify-center gap-2 border transition-colors cursor-pointer"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  borderColor: 'var(--border-color)',
                  color: 'var(--text-primary)',
                }}
              >
                <ArrowLeft className="w-4 h-4" />
                {t('common.back')}
              </button>

              <button
                type="submit"
                disabled={isSubmitting}
                className="h-12 px-7 rounded-2xl text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all hover:opacity-95 cursor-pointer disabled:opacity-60"
                style={{
                  backgroundColor: 'var(--accent)',
                  backgroundImage: enhanced ? 'var(--accent-gradient)' : undefined,
                  boxShadow: enhanced ? 'var(--accent-glow)' : undefined,
                  color: 'var(--accent-contrast)',
                }}
              >
                <Check className="w-4 h-4" />
                <span>{isSubmitting ? t('common.saving') : t('setup.complete')}</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
