export function formatDateTime(ms: number): string {
  return new Intl.DateTimeFormat(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(ms));
}

export function formatTimeOnly(ms: number): string {
  return new Intl.DateTimeFormat(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(ms));
}

export function formatTimeRange(startMs: number, endMs: number): string {
  return `${formatDateTime(startMs)} – ${formatTimeOnly(endMs)}`;
}

export function formatRelativeTime(targetMs: number, now: number = Date.now()): string {
  const diff = targetMs - now;
  const abs = Math.abs(diff);
  const mins = Math.round(abs / (60 * 1000));
  if (mins < 60) {
    return diff >= 0 ? `in ${mins}m` : `${mins}m ago`;
  }
  const hours = Math.round(abs / (60 * 60 * 1000));
  if (hours < 24) {
    return diff >= 0 ? `in ${hours}h` : `${hours}h ago`;
  }
  const days = Math.round(abs / (24 * 60 * 60 * 1000));
  return diff >= 0 ? `in ${days}d` : `${days}d ago`;
}

export function getInitials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');
}

export function toLocalDateTimeInputValue(ms: number): string {
  const d = new Date(ms);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
