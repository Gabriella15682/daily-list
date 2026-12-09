export const DAY_MS = 86400000;
export const WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六'];

export const pad = (value: number) => String(value).padStart(2, '0');

export function toKey(date: Date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function fromKey(key: string) {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(year, month - 1, day);
}

export function addDays(date: Date, amount: number) {
  const next = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  next.setDate(next.getDate() + amount);
  return next;
}

export function addDaysToKey(key: string, amount: number) {
  return toKey(addDays(fromKey(key), amount));
}

export function diffDays(a: string, b: string) {
  return Math.round((fromKey(a).getTime() - fromKey(b).getTime()) / DAY_MS);
}

export function today() {
  return toKey(new Date());
}

export function startOfWeek(date: Date) {
  return addDays(date, -((date.getDay() + 6) % 7));
}

export function formatMonthDay(key: string) {
  const date = fromKey(key);
  return `${date.getMonth() + 1}月${date.getDate()}日`;
}

export function formatDateTitle(key: string) {
  const date = fromKey(key);
  return `${date.getMonth() + 1}月${date.getDate()}日 周${WEEKDAYS[date.getDay()]}`;
}

export function uid() {
  return Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-5);
}

export function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}
