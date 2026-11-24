/**
 * Date/time helpers for the carrier Create Trip form.
 * Kept separate so unit tests can cover them without mounting the screen.
 */

export function combineDateTime(date: string, time: string): string {
  if (date.trim() === '' || time.trim() === '') {
    return ''
  }
  return `${date.trim()} ${time.trim()}`
}

export function formatPickedDate(date: Date): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Riyadh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date)
  const read = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value ?? ''
  return `${read('year')}-${read('month')}-${read('day')}`
}

export function formatPickedTime(date: Date): string {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Riyadh',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date)
  const read = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value ?? ''
  return `${read('hour')}:${read('minute')}`
}
