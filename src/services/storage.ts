import Taro from '@tarojs/taro';
import { AppData, Habit, Todo } from '@/types';
import { createSeedState } from '@/data/seed';
import { materialize, rollover } from '@/utils/business';
import { today } from '@/utils/date';

export const STORAGE_KEY = 'daily_list_v1';

function normalizeTodo(todo: Partial<Todo>): Todo {
  const repeat = todo.repeat || { type: 'none' as const, weekdays: [], dayOfMonth: 0 };
  return {
    id: todo.id || String(Date.now() + Math.random()),
    title: todo.title || '',
    note: todo.note || '',
    date: todo.date || today(),
    time: todo.time || '',
    priority: todo.priority || 'medium',
    status: todo.status === 1 ? 1 : 0,
    repeat: {
      type: repeat.type || 'none',
      weekdays: Array.isArray(repeat.weekdays) ? repeat.weekdays : [],
      dayOfMonth: repeat.dayOfMonth || 0
    },
    seriesId: todo.seriesId || null,
    seriesStart: todo.seriesStart || null,
    carried: !!todo.carried,
    createdAt: todo.createdAt || Date.now(),
    completedAt: todo.completedAt || null
  };
}

function normalizeHabit(habit: Partial<Habit>): Habit {
  return {
    id: habit.id || String(Date.now() + Math.random()),
    name: habit.name || '',
    icon: habit.icon || 'book',
    freq: {
      type: habit.freq?.type === 'weekly' ? 'weekly' : 'daily',
      weekdays: Array.isArray(habit.freq?.weekdays) ? habit.freq.weekdays : []
    },
    startDate: habit.startDate || today(),
    tone: habit.tone || 0,
    createdAt: habit.createdAt || Date.now()
  };
}

export function loadAppState(): AppData {
  try {
    const stored = Taro.getStorageSync(STORAGE_KEY);
    if (!stored) return createSeedState();
    const parsed = typeof stored === 'string' ? JSON.parse(stored) : stored;
    if (!parsed || !Array.isArray(parsed.todos) || !Array.isArray(parsed.habits)) return createSeedState();
    return {
      todos: parsed.todos.map(normalizeTodo),
      habits: parsed.habits.map(normalizeHabit),
      checkins: Array.isArray(parsed.checkins) ? parsed.checkins : [],
      skips: parsed.skips || {},
      settings: {
        reminderEnabled: false,
        remindTime: '21:00',
        vibrate: true,
        ...(parsed.settings || {})
      },
      meta: { lastRollover: '', ...(parsed.meta || {}) }
    };
  } catch {
    return createSeedState();
  }
}

export function saveAppState(data: AppData) {
  try {
    Taro.setStorageSync(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // 存储不可用时仍保留当前会话中的数据。
  }
}

export function loadPreparedState() {
  const data = loadAppState();
  const carried = rollover(data);
  materialize(data, today());
  saveAppState(data);
  return { data, carried };
}
