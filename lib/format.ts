/**
 * Format price in Ethiopian Birr.
 * Matches currency_formatter.dart: 'Br ${amount.toStringAsFixed(2)}'
 * No thousands separator (Flutter app doesn't use one).
 */
export function formatPrice(amount: number, currency: 'ETB' = 'ETB'): string {
  // Currency parameter for future expansion (currently only ETB supported)
  void currency
  return `Br ${amount.toFixed(2)}`
}

/**
 * Format date in Africa/Addis_Ababa timezone.
 */
export function formatDate(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date
  return new Intl.DateTimeFormat('en-ET', {
    timeZone: 'Africa/Addis_Ababa',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(d)
}

/**
 * Format datetime with time in Africa/Addis_Ababa timezone.
 */
export function formatDateTime(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date
  return new Intl.DateTimeFormat('en-ET', {
    timeZone: 'Africa/Addis_Ababa',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d)
}
