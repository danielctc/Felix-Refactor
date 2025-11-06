/**
 * US Locale Formatting Utilities
 * All currency, date, and number formatting for US English
 */

const UK_LOCALE = 'en-GB';

/**
 * Format currency in GBP (£)
 */
export function formatCurrency(amount: number | string, options?: {
  minimumFractionDigits?: number;
  maximumFractionDigits?: number;
}): string {
  const numAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
  
  if (isNaN(numAmount)) return '£0.00';
  
  return new Intl.NumberFormat(UK_LOCALE, {
    style: 'currency',
    currency: 'GBP',
    minimumFractionDigits: options?.minimumFractionDigits ?? 2,
    maximumFractionDigits: options?.maximumFractionDigits ?? 2,
  }).format(numAmount);
}

/**
 * Format date in UK format (DD/MM/YYYY)
 */
export function formatDate(date: Date | string, options?: Intl.DateTimeFormatOptions): string {
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  
  if (isNaN(dateObj.getTime())) return '';
  
  return new Intl.DateTimeFormat(UK_LOCALE, {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    ...options,
  }).format(dateObj);
}

/**
 * Format number with UK conventions (commas for thousands)
 */
export function formatNumber(num: number | string, options?: Intl.NumberFormatOptions): string {
  const numValue = typeof num === 'string' ? parseFloat(num) : num;
  
  if (isNaN(numValue)) return '0';
  
  return new Intl.NumberFormat(UK_LOCALE, options).format(numValue);
}

/**
 * Parse currency amount (handles both $ and £)
 */
export function parseCurrencyAmount(value: string): number {
  // Remove currency symbols and commas, then parse
  const cleaned = value.replace(/[£$,]/g, '').trim();
  const parsed = parseFloat(cleaned);
  return isNaN(parsed) ? 0 : parsed;
}

/**
 * Format any currency string to GBP format
 */
export function convertToGBPCurrency(price: string): string {
  const amount = parseCurrencyAmount(price);
  return formatCurrency(amount);
}

// Legacy alias for backwards compatibility
export const convertToUSCurrency = convertToGBPCurrency;
