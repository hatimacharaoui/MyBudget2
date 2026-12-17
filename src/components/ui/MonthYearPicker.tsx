import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useI18n } from '../../i18n/I18nContext';
import { shiftMonthKey } from '../../utils/formatters';

interface MonthYearPickerProps {
  monthKey: string;
  onChange: (nextMonthKey: string) => void;
}

export const MonthYearPicker: React.FC<MonthYearPickerProps> = ({ monthKey, onChange }) => {
  const { t, formatMonth } = useI18n();

  return (
    <div
      className="inline-flex items-center gap-1 rounded-2xl p-1 border themed-card theme-surface-transition"
      style={{
        borderColor: 'var(--border-color)',
      }}
    >
      <button
        type="button"
        onClick={() => onChange(shiftMonthKey(monthKey, -1))}
        aria-label={t('common.prevMonth')}
        className="w-9 h-9 rounded-xl flex items-center justify-center transition-colors hover:opacity-80 cursor-pointer"
        style={{ color: 'var(--text-secondary)' }}
      >
        <ChevronLeft className="w-4 h-4" />
      </button>
      <span
        className="px-2.5 sm:px-3 text-xs sm:text-sm font-medium whitespace-nowrap min-w-[116px] sm:min-w-[126px] text-center"
        style={{ color: 'var(--text-primary)' }}
      >
        {formatMonth(monthKey)}
      </span>
      <button
        type="button"
        onClick={() => onChange(shiftMonthKey(monthKey, 1))}
        aria-label={t('common.nextMonth')}
        className="w-9 h-9 rounded-xl flex items-center justify-center transition-colors hover:opacity-80 cursor-pointer"
        style={{ color: 'var(--text-secondary)' }}
      >
        <ChevronRight className="w-4 h-4" />
      </button>
    </div>
  );
};
