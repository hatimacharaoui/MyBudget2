import { CurrencyCode, LanguageCode } from '../types/budget';

export const LOCALE_MAP: Record<LanguageCode, string> = {
  en: 'en-US',
  fr: 'fr-FR',
  es: 'es-ES',
};

export const CURRENCY_OPTIONS: {
  code: CurrencyCode;
  label: string;
  symbol: string;
}[] = [
  { code: 'USD', label: 'USD ($) — US Dollar', symbol: '$' },
  { code: 'EUR', label: 'EUR (€) — Euro', symbol: '€' },
  { code: 'GBP', label: 'GBP (£) — British Pound', symbol: '£' },
  { code: 'MAD', label: 'MAD (د.م.) — Moroccan Dirham', symbol: 'د.م.' },
  { code: 'CAD', label: 'CAD ($) — Canadian Dollar', symbol: 'CA$' },
  { code: 'AUD', label: 'AUD (A$) — Australian Dollar', symbol: 'A$' },
  { code: 'JPY', label: 'JPY (¥) — Japanese Yen', symbol: '¥' },
  { code: 'CHF', label: 'CHF (Fr.) — Swiss Franc', symbol: 'Fr.' },
];

const CURRENCY_NAMES: Record<LanguageCode, Record<CurrencyCode, string>> = {
  en: {
    USD: 'USD ($) — US Dollar',
    EUR: 'EUR (€) — Euro',
    GBP: 'GBP (£) — British Pound',
    MAD: 'MAD (د.م.) — Moroccan Dirham',
    CAD: 'CAD ($) — Canadian Dollar',
    AUD: 'AUD (A$) — Australian Dollar',
    JPY: 'JPY (¥) — Japanese Yen',
    CHF: 'CHF (Fr.) — Swiss Franc',
  },
  fr: {
    USD: 'USD ($) — Dollar américain',
    EUR: 'EUR (€) — Euro',
    GBP: 'GBP (£) — Livre sterling',
    MAD: 'MAD (د.م.) — Dirham marocain',
    CAD: 'CAD ($) — Dollar canadien',
    AUD: 'AUD (A$) — Dollar australien',
    JPY: 'JPY (¥) — Yen japonais',
    CHF: 'CHF (Fr.) — Franc suisse',
  },
  es: {
    USD: 'USD ($) — Dólar estadounidense',
    EUR: 'EUR (€) — Euro',
    GBP: 'GBP (£) — Libra esterlina',
    MAD: 'MAD (د.م.) — Dírham marroquí',
    CAD: 'CAD ($) — Dólar canadiense',
    AUD: 'AUD (A$) — Dólar australiano',
    JPY: 'JPY (¥) — Yen japonés',
    CHF: 'CHF (Fr.) — Franco suizo',
  },
};

export function getCurrencyOptions(language: LanguageCode = 'en') {
  return CURRENCY_OPTIONS.map((opt) => ({
    ...opt,
    label: CURRENCY_NAMES[language]?.[opt.code] || opt.label,
  }));
}

export function getCurrencySymbol(currency: CurrencyCode): string {
  return CURRENCY_OPTIONS.find((c) => c.code === currency)?.symbol || '$';
}

export function formatCurrency(
  amount: number,
  currency: CurrencyCode,
  options?: { compact?: boolean; signed?: boolean; decimals?: boolean },
  language: LanguageCode = 'en'
): string {
  const safeVal = Number.isFinite(amount) ? amount : 0;
  const abs = Math.abs(safeVal);
  const isZeroDec = currency === 'JPY';
  const showDecimals = options?.decimals ?? (!isZeroDec && abs % 1 !== 0);
  const locale = LOCALE_MAP[language] || 'en-US';

  if (currency === 'MAD') {
    const formattedNum = new Intl.NumberFormat(locale, {
      minimumFractionDigits: showDecimals ? 2 : 0,
      maximumFractionDigits: options?.compact ? 1 : showDecimals ? 2 : 0,
      notation: options?.compact ? 'compact' : 'standard',
    }).format(abs);
    const prefix = safeVal < 0 ? '-' : options?.signed && safeVal > 0 ? '+' : '';
    return `${prefix}${formattedNum} د.م.`;
  }

  const formatted = new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    notation: options?.compact ? 'compact' : 'standard',
    minimumFractionDigits: isZeroDec ? 0 : showDecimals ? 2 : 0,
    maximumFractionDigits: isZeroDec ? 0 : options?.compact ? 1 : showDecimals ? 2 : 0,
  }).format(abs);

  if (safeVal < 0) return `-${formatted}`;
  if (options?.signed && safeVal > 0) return `+${formatted}`;
  return formatted;
}

function capitalizeFirst(str: string): string {
  if (!str) return str;
  return str.charAt(0).toUpperCase() + str.slice(1);
}

export function formatMonthLabel(monthKey: string, language: LanguageCode = 'en'): string {
  const [yStr, mStr] = monthKey.split('-');
  const y = Number(yStr);
  const m = Number(mStr);
  if (!y || !m || m < 1 || m > 12) return monthKey;
  const dt = new Date(y, m - 1, 1);
  const formatted = new Intl.DateTimeFormat(LOCALE_MAP[language] || 'en-US', {
    month: 'long',
    year: 'numeric',
  }).format(dt);
  return capitalizeFirst(formatted);
}

export function formatShortMonth(monthKey: string, language: LanguageCode = 'en'): string {
  const [yStr, mStr] = monthKey.split('-');
  const y = Number(yStr) || new Date().getFullYear();
  const m = Number(mStr);
  if (!m || m < 1 || m > 12) return monthKey;
  const dt = new Date(y, m - 1, 1);
  const formatted = new Intl.DateTimeFormat(LOCALE_MAP[language] || 'en-US', {
    month: 'short',
  })
    .format(dt)
    .replace(/\.$/, '');
  return capitalizeFirst(formatted);
}

export function shiftMonthKey(monthKey: string, deltaMonths: number): string {
  const [yStr, mStr] = monthKey.split('-');
  const y = Number(yStr) || new Date().getFullYear();
  const m = (Number(mStr) || 1) - 1;
  const d = new Date(y, m + deltaMonths, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function getTrailingMonthKeys(endMonthKey: string, count: number): string[] {
  const keys: string[] = [];
  for (let i = count - 1; i >= 0; i--) {
    keys.push(shiftMonthKey(endMonthKey, -i));
  }
  return keys;
}

export function formatDateDisplay(dateStr: string, language: LanguageCode = 'en'): string {
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  const y = Number(parts[0]);
  const m = Number(parts[1]);
  const d = Number(parts[2]);
  if (!y || !m || !d) return dateStr;
  const dt = new Date(y, m - 1, d);
  return new Intl.DateTimeFormat(LOCALE_MAP[language] || 'en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
  }).format(dt);
}

export function getCalendarWeekdays(language: LanguageCode = 'en'): string[] {
  if (language === 'fr') return ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];
  if (language === 'es') return ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
}

export function getTodayISO(): string {
  const today = new Date();
  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(
    today.getDate()
  ).padStart(2, '0')}`;
}

export function shiftDateISO(dateStr: string, deltaDays: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y || new Date().getFullYear(), (m || 1) - 1, (d || 1) + deltaDays);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(
    dt.getDate()
  ).padStart(2, '0')}`;
}

export function getTodayISOForMonth(monthKey: string): string {
  const today = new Date();
  const currentKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
  if (currentKey === monthKey) {
    return `${currentKey}-${String(today.getDate()).padStart(2, '0')}`;
  }
  return `${monthKey}-01`;
}
