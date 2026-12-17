import React, { createContext, useContext, useEffect, useMemo } from 'react';
import { CurrencyCode, LanguageCode, ThemeId } from '../types/budget';
import {
  formatCurrency as rawFormatCurrency,
  formatDateDisplay as rawFormatDate,
  formatMonthLabel as rawFormatMonth,
  formatShortMonth as rawFormatShortMonth,
  getCalendarWeekdays,
  getCurrencyOptions,
} from '../utils/formatters';
import {
  getCategoryLabel,
  getLocalizedThemeText,
  getPaymentMethodLabel,
  translate,
  TranslationKey,
} from './translations';

interface I18nContextValue {
  language: LanguageCode;
  t: (key: TranslationKey, vars?: Record<string, string | number>) => string;
  formatCurrency: (
    amount: number,
    currency: CurrencyCode,
    options?: { compact?: boolean; signed?: boolean; decimals?: boolean }
  ) => string;
  formatMonth: (monthKey: string) => string;
  formatShortMonth: (monthKey: string) => string;
  formatDate: (dateStr: string) => string;
  getCategoryName: (categoryId: string, fallbackName: string) => string;
  getPaymentMethodName: (method: string | undefined) => string;
  getThemeText: (themeId: ThemeId) => { name: string; subtitle: string };
  currencyOptions: ReturnType<typeof getCurrencyOptions>;
  weekdays: string[];
}

const I18nContext = createContext<I18nContextValue | null>(null);

export const I18nProvider: React.FC<{
  language: LanguageCode;
  children: React.ReactNode;
}> = ({ language, children }) => {
  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = language;
    }
  }, [language]);

  const value = useMemo<I18nContextValue>(
    () => ({
      language,
      t: (key, vars) => translate(language, key, vars),
      formatCurrency: (amount, currency, options) =>
        rawFormatCurrency(amount, currency, options, language),
      formatMonth: (monthKey) => rawFormatMonth(monthKey, language),
      formatShortMonth: (monthKey) => rawFormatShortMonth(monthKey, language),
      formatDate: (dateStr) => rawFormatDate(dateStr, language),
      getCategoryName: (categoryId, fallbackName) =>
        getCategoryLabel(categoryId, fallbackName, language),
      getPaymentMethodName: (method) => getPaymentMethodLabel(method, language),
      getThemeText: (themeId) => getLocalizedThemeText(themeId, language),
      currencyOptions: getCurrencyOptions(language),
      weekdays: getCalendarWeekdays(language),
    }),
    [language]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
};

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error('useI18n must be used within an I18nProvider');
  }
  return ctx;
}
