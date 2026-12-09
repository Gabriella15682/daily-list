import { AppData, Checkin, Habit, RangeStat, RepeatRule } from '@/types';
import { addDays, fromKey, toKey, today, uid } from '@/utils/date';

export function hasCheckin(data: AppData, habitId: string, date: string) {
  return data.checkins.some(item => item.habitId === habitId && item.date === date);
}

export function checkinOf(data: AppData, habitId: string, date: string): Checkin | undefined {
  return data.checkins.find(item => item.habitId === habitId && item.date === date);
}

export function habitDueOn(habit: Habit, date: string) {
  if (date < habit.startDate) return false;
  if (!habit.freq || habit.freq.type === 'daily') return true;
  return (habit.freq.weekdays || []).includes(fromKey(date).getDay());
}

export function frequencyLabel(habit: Habit) {
  if (habit.freq.type === 'daily') return '每天';
  const days = [...habit.freq.weekdays].sort((a, b) => a - b);
  return `每周${days.map(day => '日一二三四五六'[day]).join('、')}`;
}

export function repeatLabel(rule: RepeatRule) {
  if (!rule || rule.type === 'none') return '';
  if (rule.type === 'daily') return '每天重复';
  if (rule.type === 'weekday') return '工作日重复';
  if (rule.type === 'monthly') return `每月 ${rule.dayOfMonth || 1} 日`;
  const days = [...(rule.weekdays || [])].sort((a, b) => a - b);
  return days.length ? `每周${days.map(day => '日一二三四五六'[day]).join('、')}` : '每周重复';
}

function repeatMatches(rule: RepeatRule, date: Date) {
  const weekday = date.getDay();
  if (rule.type === 'daily') return true;
  if (rule.type === 'weekday') return weekday >= 1 && weekday <= 5;
  if (rule.type === 'weekly') return (rule.weekdays || []).includes(weekday);
  if (rule.type === 'monthly') return date.getDate() === (rule.dayOfMonth || 1);
  return false;
}

export function materialize(data: AppData, date: string) {
  const target = fromKey(date);
  const templates: Record<string, AppData['todos'][number]> = {};
  data.todos.forEach(todo => {
    if (!todo.repeat || todo.repeat.type === 'none' || !todo.seriesId) return;
    if (data.skips[`${todo.seriesId}|${date}`]) return;
    if (date < (todo.seriesStart || todo.date)) return;
    const current = templates[todo.seriesId];
    if (!current || todo.date < current.date) templates[todo.seriesId] = todo;
  });

  let added = 0;
  Object.keys(templates).forEach(seriesId => {
    const template = templates[seriesId];
    if (!repeatMatches(template.repeat, target)) return;
    if (data.todos.some(todo => todo.seriesId === seriesId && todo.date === date)) return;
    data.todos.push({
      id: uid(),
      title: template.title,
      note: template.note,
      date,
      time: template.time,
      priority: template.priority,
      status: 0,
      repeat: { ...template.repeat, weekdays: [...template.repeat.weekdays] },
      seriesId,
      seriesStart: template.seriesStart || template.date,
      carried: false,
      createdAt: Date.now(),
      completedAt: null
    });
    added++;
  });
  return added;
}

export function rollover(data: AppData) {
  const todayKey = today();
  if (data.meta.lastRollover === todayKey) return 0;
  let count = 0;
  data.todos.forEach(todo => {
    const repeating = todo.repeat && todo.repeat.type !== 'none';
    if (todo.date < todayKey && todo.status !== 1 && !repeating) {
      todo.date = todayKey;
      todo.carried = true;
      count++;
    }
  });
  data.meta.lastRollover = todayKey;
  return count;
}

export function habitStreak(data: AppData, habit: Habit) {
  const todayKey = today();
  if (todayKey < habit.startDate) return 0;
  const checkedDates = new Set(
    data.checkins.filter(item => item.habitId === habit.id).map(item => item.date)
  );
  let count = 0;
  let cursor = fromKey(todayKey);
  for (let i = 0; i < 1200; i++) {
    const key = toKey(cursor);
    if (key < habit.startDate) break;
    if (habitDueOn(habit, key)) {
      if (checkedDates.has(key)) count++;
      else if (key !== todayKey) break;
    }
    cursor = addDays(cursor, -1);
  }
  return count;
}

export function latestCheckinDate(data: AppData, habitId: string) {
  const dates = data.checkins.filter(item => item.habitId === habitId).map(item => item.date).sort();
  return dates.length ? dates[dates.length - 1] : null;
}

export function rangeStats(data: AppData, start: string, end: string): RangeStat {
  const list = data.todos.filter(todo => todo.date >= start && todo.date <= end);
  const done = list.filter(todo => todo.status === 1).length;
  return { total: list.length, done, rate: list.length ? Math.round(done / list.length * 100) : 0 };
}

export function dayHeat(data: AppData, date: string, habitId: string): 0 | 1 | 2 | null {
  if (date > today()) return null;
  const habits = data.habits.filter(habit =>
    habit.startDate <= date &&
    (habitId === 'all' || habit.id === habitId) &&
    habitDueOn(habit, date)
  );
  if (!habits.length) return null;
  const done = habits.filter(habit => hasCheckin(data, habit.id, date)).length;
  if (done === 0) return 0;
  return done === habits.length ? 2 : 1;
}
