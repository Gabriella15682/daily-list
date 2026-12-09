import { AppData, Checkin, Habit, RepeatRule, Todo } from '@/types';
import { addDays, DAY_MS, diffDays, toKey, today, uid } from '@/utils/date';

const noRepeat = (): RepeatRule => ({ type: 'none', weekdays: [], dayOfMonth: 0 });
const dailyRepeat = (): RepeatRule => ({ type: 'daily', weekdays: [], dayOfMonth: 0 });

export function createSeedState(): AppData {
  const now = new Date();
  const nowMs = Date.now();
  const todayKey = toKey(now);
  const historyDays = 14;
  const seriesStart = toKey(addDays(now, -historyDays));
  const todos: Todo[] = [];

  for (let i = historyDays; i >= 1; i--) {
    const key = toKey(addDays(now, -i));
    const done = i % 4 !== 0;
    todos.push({
      id: `seed-report-${key}`,
      title: '提交周报',
      note: '',
      date: key,
      time: '09:30',
      priority: 'medium',
      status: done ? 1 : 0,
      repeat: dailyRepeat(),
      seriesId: 'seed-report',
      seriesStart,
      carried: false,
      createdAt: nowMs - i * DAY_MS,
      completedAt: done ? nowMs - i * DAY_MS + 7200000 : null
    });
    if (i % 2 === 0) {
      todos.push({
        id: uid(),
        title: i % 4 === 0 ? '整理待办' : '阅读 30 分钟',
        note: '',
        date: key,
        time: '',
        priority: 'low',
        status: 1,
        repeat: noRepeat(),
        seriesId: null,
        seriesStart: null,
        carried: false,
        createdAt: nowMs - i * DAY_MS + 3600000,
        completedAt: nowMs - i * DAY_MS + 7200000
      });
    }
  }

  todos.push(
    {
      id: uid(), title: '买牛奶', note: '', date: todayKey, time: '', priority: 'high', status: 0,
      repeat: noRepeat(), seriesId: null, seriesStart: null, carried: false,
      createdAt: nowMs - 4000, completedAt: null
    },
    {
      id: 'seed-report-today', title: '提交周报', note: '', date: todayKey, time: '09:30', priority: 'medium', status: 0,
      repeat: dailyRepeat(), seriesId: 'seed-report', seriesStart, carried: false,
      createdAt: nowMs - 3000, completedAt: null
    },
    {
      id: uid(), title: '预约体检', note: '记得带医保卡', date: todayKey, time: '', priority: 'low', status: 0,
      repeat: noRepeat(), seriesId: null, seriesStart: null, carried: false,
      createdAt: nowMs - 2000, completedAt: null
    },
    {
      id: uid(), title: '回复邮件', note: '', date: todayKey, time: '', priority: 'medium', status: 1,
      repeat: noRepeat(), seriesId: null, seriesStart: null, carried: false,
      createdAt: nowMs - 1000, completedAt: nowMs - 600
    },
    {
      id: uid(), title: '整理书桌', note: '', date: toKey(addDays(now, -1)), time: '', priority: 'medium', status: 0,
      repeat: noRepeat(), seriesId: null, seriesStart: null, carried: false,
      createdAt: nowMs - DAY_MS, completedAt: null
    }
  );

  const habits: Habit[] = [
    {
      id: 'h-read', name: '阅读 30 分钟', icon: 'book', freq: { type: 'daily', weekdays: [] },
      startDate: toKey(addDays(now, -30)), tone: 0, createdAt: nowMs - 30 * DAY_MS
    },
    {
      id: 'h-run', name: '运动 30 分钟', icon: 'activity', freq: { type: 'weekly', weekdays: [1, 3, 5] },
      startDate: toKey(addDays(now, -30)), tone: 1, createdAt: nowMs - 30 * DAY_MS
    },
    {
      id: 'h-wake', name: '早起', icon: 'sunrise', freq: { type: 'daily', weekdays: [] },
      startDate: toKey(addDays(now, -6)), tone: 2, createdAt: nowMs - 6 * DAY_MS
    }
  ];

  const checkins: Checkin[] = [];
  const addCheckin = (habitId: string, date: string, isMakeup = false) => {
    checkins.push({
      id: uid(), habitId, date, isMakeup,
      at: nowMs - Math.abs(diffDays(todayKey, date)) * DAY_MS
    });
  };
  for (let i = 1; i <= 12; i++) addCheckin('h-read', toKey(addDays(now, -i)));
  [15, 17, 20, 23, 25].forEach(i => addCheckin('h-read', toKey(addDays(now, -i)), i > 20));
  for (let i = 1; i <= 14; i++) {
    const date = addDays(now, -i);
    if ([1, 3, 5].includes(date.getDay())) addCheckin('h-run', toKey(date));
  }
  for (let i = 2; i <= 5; i++) addCheckin('h-wake', toKey(addDays(now, -i)));

  return {
    todos,
    habits,
    checkins,
    skips: {},
    settings: { reminderEnabled: false, remindTime: '21:00', vibrate: true },
    meta: { lastRollover: '', seeded: true }
  };
}

export function emptyState(settings: AppData['settings']): AppData {
  return {
    todos: [], habits: [], checkins: [], skips: {}, settings,
    meta: { lastRollover: today(), cleared: true }
  };
}
