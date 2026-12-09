export type Priority = 'high' | 'medium' | 'low';
export type RepeatType = 'none' | 'daily' | 'weekday' | 'weekly' | 'monthly';
export type HabitFrequencyType = 'daily' | 'weekly';

export interface RepeatRule {
  type: RepeatType;
  weekdays: number[];
  dayOfMonth: number;
}

export interface Todo {
  id: string;
  title: string;
  note: string;
  date: string;
  time: string;
  priority: Priority;
  status: 0 | 1;
  repeat: RepeatRule;
  seriesId: string | null;
  seriesStart: string | null;
  carried: boolean;
  createdAt: number;
  completedAt: number | null;
}

export interface HabitFrequency {
  type: HabitFrequencyType;
  weekdays: number[];
}

export interface Habit {
  id: string;
  name: string;
  icon: string;
  freq: HabitFrequency;
  startDate: string;
  tone: number;
  createdAt: number;
}

export interface Checkin {
  id: string;
  habitId: string;
  date: string;
  isMakeup: boolean;
  at: number;
}

export interface AppSettings {
  reminderEnabled: boolean;
  remindTime: string;
  vibrate: boolean;
}

export interface AppMeta {
  lastRollover: string;
  seeded?: boolean;
  cleared?: boolean;
}

export interface AppData {
  todos: Todo[];
  habits: Habit[];
  checkins: Checkin[];
  skips: Record<string, boolean>;
  settings: AppSettings;
  meta: AppMeta;
}

export interface TodoInput {
  title: string;
  note: string;
  date: string;
  time: string;
  priority: Priority;
  repeat: RepeatRule;
}

export interface HabitInput {
  name: string;
  icon: string;
  freq: HabitFrequency;
  startDate: string;
}

export interface RangeStat {
  total: number;
  done: number;
  rate: number;
}
