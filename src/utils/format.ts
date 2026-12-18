export function formatTimerHMS(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  return [hrs, mins, secs].map((v) => String(v).padStart(2, '0')).join(':');
}

export function formatMoney(amount: number, currency = 'ج.م'): string {
  const rounded = Math.round((amount + Number.EPSILON) * 100) / 100;
  const formatted = Number.isInteger(rounded)
    ? rounded.toLocaleString('en-US')
    : rounded.toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2});
  return `${formatted} ${currency}`;
}

export function formatNumber(amount: number): string {
  const rounded = Math.round((amount + Number.EPSILON) * 100) / 100;
  return Number.isInteger(rounded)
    ? rounded.toLocaleString('en-US')
    : rounded.toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2});
}

export function formatArabicClock12(date: Date): {time: string; period: string; dateStr: string} {
  const hours24 = date.getHours();
  const period = hours24 >= 12 ? 'م' : 'ص';
  const hours12 = hours24 % 12 || 12;
  const mins = String(date.getMinutes()).padStart(2, '0');
  const secs = String(date.getSeconds()).padStart(2, '0');

  const dateStr = new Intl.DateTimeFormat('ar-EG', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);

  return {
    time: `${String(hours12).padStart(2, '0')}:${mins}:${secs}`,
    period,
    dateStr,
  };
}

export function formatShortTime(ts: number): string {
  const d = new Date(ts);
  const hours24 = d.getHours();
  const period = hours24 >= 12 ? 'م' : 'ص';
  const hours12 = hours24 % 12 || 12;
  const mins = String(d.getMinutes()).padStart(2, '0');
  return `${hours12}:${mins} ${period}`;
}

export function formatDateTimeAr(ts: number): string {
  return new Intl.DateTimeFormat('ar-EG', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(ts));
}

export function formatDurationAr(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  if (hrs > 0 && mins > 0) return `${hrs} س ${mins} د`;
  if (hrs > 0) return `${hrs} ساعة`;
  if (mins > 0) return `${mins} دقيقة`;
  return `${safe} ثانية`;
}
