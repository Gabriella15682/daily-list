import { create } from 'zustand';
import { AppData, AppSettings, HabitInput, TodoInput } from '@/types';
import { MAX_HABITS } from '@/data/habitOptions';
import { emptyState } from '@/data/seed';
import { loadPreparedState, saveAppState } from '@/services/storage';
import { addDaysToKey, today, uid } from '@/utils/date';
import { habitStreak, materialize } from '@/utils/business';

interface PostponeResult {
  oldDate: string;
  oldCarried: boolean;
  target: string;
}

interface CheckinResult {
  checked: boolean;
  streak: number;
}

interface AppStore extends AppData {
  viewDate: string;
  showCompleted: boolean;
  rolloverCount: number;
  reload: () => void;
  clearRolloverNotice: () => void;
  setViewDate: (date: string) => void;
  setShowCompleted: (show: boolean) => void;
  toggleTodo: (id: string) => void;
  saveTodo: (id: string | null, input: TodoInput) => string;
  removeTodo: (id: string, scope?: 'one' | 'all') => void;
  postponeTodo: (id: string) => PostponeResult | null;
  restoreTodoDate: (id: string, date: string, carried: boolean) => void;
  saveHabit: (id: string | null, input: HabitInput) => boolean;
  removeHabit: (id: string) => void;
  toggleCheckin: (habitId: string, date: string) => CheckinResult | null;
  updateSettings: (settings: Partial<AppSettings>) => void;
  clearData: () => void;
}

const initial = loadPreparedState();

function dataSnapshot(state: AppStore): AppData {
  return {
    todos: [...state.todos],
    habits: [...state.habits],
    checkins: [...state.checkins],
    skips: { ...state.skips },
    settings: { ...state.settings },
    meta: { ...state.meta }
  };
}

export const useAppStore = create<AppStore>()((set, get) => {
  const update = (mutator: (data: AppData) => void) => {
    const data = dataSnapshot(get());
    mutator(data);
    set(data);
    saveAppState(data);
  };

  return {
    ...initial.data,
    viewDate: today(),
    showCompleted: false,
    rolloverCount: initial.carried,

    reload: () => {
      const prepared = loadPreparedState();
      set({
        ...prepared.data,
        rolloverCount: prepared.carried || get().rolloverCount
      });
    },

    clearRolloverNotice: () => set({ rolloverCount: 0 }),

    setViewDate: viewDate => {
      update(data => { materialize(data, viewDate); });
      set({ viewDate, showCompleted: false });
    },

    setShowCompleted: showCompleted => set({ showCompleted }),

    toggleTodo: id => {
      update(data => {
        const todo = data.todos.find(item => item.id === id);
        if (!todo) return;
        todo.status = todo.status === 1 ? 0 : 1;
        todo.completedAt = todo.status === 1 ? Date.now() : null;
      });
    },

    saveTodo: (id, input) => {
      const todoId = id || uid();
      update(data => {
        if (id) {
          const todo = data.todos.find(item => item.id === id);
          if (!todo) return;
          const wasSeries = todo.seriesId;
          Object.assign(todo, input);
          if (input.repeat.type !== 'none') {
            if (!todo.seriesId) {
              todo.seriesId = wasSeries || uid();
              todo.seriesStart = input.date;
            }
          } else {
            todo.seriesId = null;
            todo.seriesStart = null;
          }
        } else {
          const repeating = input.repeat.type !== 'none';
          data.todos.push({
            id: todoId,
            ...input,
            status: 0,
            seriesId: repeating ? uid() : null,
            seriesStart: repeating ? input.date : null,
            carried: false,
            createdAt: Date.now(),
            completedAt: null
          });
        }
        materialize(data, input.date);
      });
      set({ viewDate: input.date });
      return todoId;
    },

    removeTodo: (id, scope = 'one') => {
      update(data => {
        const todo = data.todos.find(item => item.id === id);
        if (!todo) return;
        if (todo.seriesId && todo.repeat.type !== 'none' && scope === 'all') {
          data.todos = data.todos.filter(item => item.seriesId !== todo.seriesId);
        } else {
          if (todo.seriesId && todo.repeat.type !== 'none') {
            data.skips[`${todo.seriesId}|${todo.date}`] = true;
          }
          data.todos = data.todos.filter(item => item.id !== id);
        }
      });
    },

    postponeTodo: id => {
      const current = get().todos.find(item => item.id === id);
      if (!current || current.repeat.type !== 'none') return null;
      const oldDate = current.date;
      const nextDate = addDaysToKey(oldDate, 1);
      const target = nextDate < today() ? today() : nextDate;
      const result = { oldDate, oldCarried: current.carried, target };
      update(data => {
        const todo = data.todos.find(item => item.id === id);
        if (!todo) return;
        todo.date = target;
        todo.carried = target === today() && oldDate < today();
      });
      return result;
    },

    restoreTodoDate: (id, date, carried) => {
      update(data => {
        const todo = data.todos.find(item => item.id === id);
        if (todo) {
          todo.date = date;
          todo.carried = carried;
        }
      });
    },

    saveHabit: (id, input) => {
      if (!id && get().habits.length >= MAX_HABITS) return false;
      update(data => {
        if (id) {
          const habit = data.habits.find(item => item.id === id);
          if (habit) Object.assign(habit, input);
        } else {
          data.habits.push({
            id: uid(),
            ...input,
            tone: data.habits.length % 6,
            createdAt: Date.now()
          });
        }
      });
      set({ viewDate: today() });
      return true;
    },

    removeHabit: id => {
      update(data => {
        data.habits = data.habits.filter(item => item.id !== id);
        data.checkins = data.checkins.filter(item => item.habitId !== id);
      });
    },

    toggleCheckin: (habitId, date) => {
      const habit = get().habits.find(item => item.id === habitId);
      if (!habit) return null;
      const checked = !get().checkins.some(item => item.habitId === habitId && item.date === date);
      update(data => {
        if (checked) {
          data.checkins.push({
            id: uid(), habitId, date, isMakeup: date !== today(), at: Date.now()
          });
        } else {
          data.checkins = data.checkins.filter(item => !(item.habitId === habitId && item.date === date));
        }
      });
      return { checked, streak: habitStreak(get(), habit) };
    },

    updateSettings: settings => {
      update(data => { Object.assign(data.settings, settings); });
    },

    clearData: () => {
      const data = emptyState(get().settings);
      set({ ...data, viewDate: today(), showCompleted: false, rolloverCount: 0 });
      saveAppState(data);
    }
  };
});
