/**
 * Display formatting helpers. Dates are formatted in UTC so ISO calendar dates
 * (YYYY-MM-DD) never drift to the previous day in negative-offset timezones.
 */
export function formatEventDate(isoDate: string | null): string {
  if (isoDate === null || isoDate === '') {
    return 'Date to be announced';
  }
  const date = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) {
    return isoDate;
  }
  return new Intl.DateTimeFormat('en-US', {
    dateStyle: 'long',
    timeZone: 'UTC',
  }).format(date);
}

/** Formats a server-generated UTC timestamp for feedback receipts and review items. */
export function formatSubmittedAt(utcTimestamp: string): string {
  const date = new Date(utcTimestamp);
  if (Number.isNaN(date.getTime())) {
    return utcTimestamp;
  }
  const formatted = new Intl.DateTimeFormat('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'UTC',
  }).format(date);
  return `${formatted} UTC`;
}
