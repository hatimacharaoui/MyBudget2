import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { useI18n } from '../../i18n/I18nContext';
import { Category, CurrencyCode, PaymentMethod, Transaction, TransactionType } from '../../types/budget';
import { getCurrencySymbol, getTodayISOForMonth } from '../../utils/formatters';
import { isDuplicateTransaction } from '../../utils/calculations';

const PAYMENT_METHODS: PaymentMethod[] = [
  'Debit Card',
  'Credit Card',
  'Cash',
  'Bank Transfer',
  'Digital Wallet',
];

interface TransactionModalProps {
  open: boolean;
  currency: CurrencyCode;
  activeMonthKey: string;
  categories: Category[];
  existingTransactions: Transaction[];
  editingTransaction?: Transaction | null;
  defaultType?: TransactionType;
  defaultDate?: string;
  onSave: (payload: {
    id?: string;
    type: TransactionType;
    title: string;
    amount: number;
    categoryId: string;
    categoryName: string;
    date: string;
    paymentMethod?: string;
    notes: string;
  }) => Promise<void>;
  onClose: () => void;
}

export const TransactionModal: React.FC<TransactionModalProps> = ({
  open,
  currency,
  activeMonthKey,
  categories,
  existingTransactions,
  editingTransaction,
  defaultType = 'expense',
  defaultDate,
  onSave,
  onClose,
}) => {
  const { t, getCategoryName, getPaymentMethodName } = useI18n();
  const [type, setType] = useState<TransactionType>(defaultType);
  const [title, setTitle] = useState('');
  const [amountStr, setAmountStr] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [date, setDate] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (editingTransaction) {
      setType(editingTransaction.type);
      setTitle(editingTransaction.title);
      setAmountStr(String(editingTransaction.amount));
      setCategoryId(editingTransaction.categoryId);
      setDate(editingTransaction.date);
      setPaymentMethod(editingTransaction.paymentMethod || '');
      setNotes(editingTransaction.notes || '');
    } else {
      const initialType = defaultType;
      const firstCat = categories.find((c) => c.type === initialType);
      setType(initialType);
      setTitle('');
      setAmountStr('');
      setCategoryId(firstCat?.id || '');
      setDate(defaultDate || getTodayISOForMonth(activeMonthKey));
      setPaymentMethod('');
      setNotes('');
    }
    setError('');
  }, [open, editingTransaction, defaultType, defaultDate, activeMonthKey, categories]);

  if (!open) return null;

  const filteredCategories = categories.filter((c) => c.type === type);
  const symbol = getCurrencySymbol(currency);

  const handleTypeSwitch = (nextType: TransactionType) => {
    setType(nextType);
    const matchingCat = categories.find((c) => c.type === nextType);
    setCategoryId(matchingCat?.id || '');
    setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    const amountVal = parseFloat(amountStr);

    if (!trimmedTitle) {
      setError(t('txModal.errTitle'));
      return;
    }
    if (!Number.isFinite(amountVal) || amountVal <= 0) {
      setError(t('txModal.errAmount'));
      return;
    }
    if (!categoryId) {
      setError(t('txModal.errCategory'));
      return;
    }
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      setError(t('txModal.errDate'));
      return;
    }

    const duplicate = isDuplicateTransaction(
      {
        type,
        title: trimmedTitle,
        amount: amountVal,
        date,
        categoryId,
      },
      existingTransactions,
      editingTransaction?.id
    );

    if (duplicate) {
      setError(t('txModal.errDuplicate'));
      return;
    }

    const selectedCategory = categories.find((c) => c.id === categoryId);
    setSaving(true);
    try {
      await onSave({
        id: editingTransaction?.id,
        type,
        title: trimmedTitle,
        amount: Math.round(amountVal * 100) / 100,
        categoryId,
        categoryName: selectedCategory?.name || t('common.general'),
        date,
        paymentMethod: paymentMethod || undefined,
        notes: notes.trim(),
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tx-modal-title"
    >
      <div
        className="w-full max-w-lg rounded-3xl p-6 sm:p-7 border shadow-xl max-h-[92vh] overflow-y-auto themed-card theme-surface-transition"
        style={{
          borderColor: 'var(--border-color)',
          color: 'var(--text-primary)',
        }}
      >
        <div
          className="flex items-center justify-between pb-4 border-b"
          style={{ borderColor: 'var(--border-color)' }}
        >
          <h2 id="tx-modal-title" className="font-display text-xl font-medium">
            {editingTransaction ? t('txModal.editTitle') : t('txModal.newTitle')}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('txModal.closeAria')}
            className="w-9 h-9 rounded-full flex items-center justify-center cursor-pointer"
            style={{ backgroundColor: 'var(--bg-subtle)' }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div
            className="grid grid-cols-2 p-1 rounded-2xl"
            style={{ backgroundColor: 'var(--bg-subtle)' }}
          >
            {(['expense', 'income'] as const).map((tType) => (
              <button
                key={tType}
                type="button"
                onClick={() => handleTypeSwitch(tType)}
                className="h-10 rounded-xl text-sm font-medium transition-all cursor-pointer"
                style={{
                  backgroundColor: type === tType ? 'var(--bg-surface)' : 'transparent',
                  color: type === tType ? 'var(--text-primary)' : 'var(--text-muted)',
                }}
              >
                {tType === 'income' ? t('common.income') : t('common.expense')}
              </button>
            ))}
          </div>

          <div>
            <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
              {t('txModal.titleLabel')}
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                type === 'income' ? t('txModal.incomePlaceholder') : t('txModal.expensePlaceholder')
              }
              className="w-full h-11 px-3.5 rounded-2xl border text-sm focus:outline-none themed-input"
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
                {t('txModal.amountLabel', { symbol })}
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                value={amountStr}
                onChange={(e) => setAmountStr(e.target.value)}
                placeholder="0.00"
                className="w-full h-11 px-3.5 rounded-2xl border text-sm tabular-nums focus:outline-none themed-input"
                style={{
                  backgroundColor: 'var(--bg-input)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--text-primary)',
                }}
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                {t('txModal.dateLabel')}
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full h-11 px-3.5 rounded-2xl border text-sm focus:outline-none themed-input"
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
                {t('txModal.categoryLabel')}
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full h-11 px-3.5 rounded-2xl border text-sm focus:outline-none themed-input"
                style={{
                  backgroundColor: 'var(--bg-input)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--text-primary)',
                }}
              >
                {filteredCategories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {getCategoryName(cat.id, cat.name)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                {t('txModal.paymentMethodLabel')}
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="w-full h-11 px-3.5 rounded-2xl border text-sm focus:outline-none themed-input"
                style={{
                  backgroundColor: 'var(--bg-input)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--text-primary)',
                }}
              >
                <option value="">{t('txModal.notSpecified')}</option>
                {PAYMENT_METHODS.map((pm) => (
                  <option key={pm} value={pm}>
                    {getPaymentMethodName(pm)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
              {t('common.notesOptional')}
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={t('txModal.notesPlaceholder')}
              className="w-full h-11 px-3.5 rounded-2xl border text-sm focus:outline-none themed-input"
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

          <div className="pt-3 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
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
              disabled={saving}
              className="h-11 px-6 rounded-2xl text-sm font-semibold cursor-pointer disabled:opacity-60 themed-btn-primary"
            >
              {saving
                ? t('common.saving')
                : editingTransaction
                ? t('common.saveChanges')
                : t('txModal.addBtn')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
