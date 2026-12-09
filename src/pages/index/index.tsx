import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Input, Picker, Text, Textarea, View } from '@tarojs/components';
import Taro, { useDidShow, usePageScroll } from '@tarojs/taro';
import BottomSheet from '@/components/BottomSheet';
import HabitIcon from '@/components/HabitIcon';
import { HABIT_ICON_OPTIONS, MAX_HABITS } from '@/data/habitOptions';
import { useAppStore } from '@/store/useAppStore';
import { AppData, Habit, HabitFrequencyType, HabitInput, Priority, RepeatType, Todo, TodoInput } from '@/types';
import {
  checkinOf,
  frequencyLabel,
  habitDueOn,
  habitStreak,
  hasCheckin,
  latestCheckinDate,
  repeatLabel
} from '@/utils/business';
import {
  addDays,
  addDaysToKey,
  clamp,
  diffDays,
  formatDateTitle,
  formatMonthDay,
  today,
  toKey
} from '@/utils/date';
import styles from './index.module.scss';

const REPEAT_OPTIONS: { value: RepeatType; label: string }[] = [
  { value: 'none', label: '不重复' },
  { value: 'daily', label: '每天' },
  { value: 'weekday', label: '工作日' },
  { value: 'weekly', label: '每周' },
  { value: 'monthly', label: '每月' }
];
const PRIORITY_OPTIONS: { value: Priority; label: string }[] = [
  { value: 'high', label: '高' },
  { value: 'medium', label: '中' },
  { value: 'low', label: '低' }
];
const WEEKDAY_ORDER = [1, 2, 3, 4, 5, 6, 0];

interface NoticeState {
  id: number;
  text: string;
  undo?: () => void;
}

interface DragState {
  id: string;
  x: number;
}

interface GestureState {
  id: string;
  startX: number;
  startY: number;
  base: number;
  dx: number;
  horizontal: boolean;
  long: boolean;
  timer: ReturnType<typeof setTimeout> | null;
}

function blankTodo(): TodoInput {
  return {
    title: '',
    note: '',
    date: today(),
    time: '',
    priority: 'medium',
    repeat: { type: 'none', weekdays: [], dayOfMonth: new Date().getDate() }
  };
}

function blankHabit(): HabitInput {
  return {
    name: '',
    icon: HABIT_ICON_OPTIONS[0].key,
    freq: { type: 'daily', weekdays: [] },
    startDate: today()
  };
}

const Index: React.FC = () => {
  const store = useAppStore();
  const {
    todos, habits, checkins, skips, settings, meta,
    viewDate, showCompleted, rolloverCount,
    reload, clearRolloverNotice, setViewDate, setShowCompleted,
    toggleTodo, saveTodo, removeTodo, postponeTodo, restoreTodoDate,
    saveHabit, removeHabit, toggleCheckin
  } = store;
  const todayKey = today();
  const canEdit = viewDate === todayKey;

  const [notice, setNotice] = useState<NoticeState | null>(null);
  const noticeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [offline, setOffline] = useState(false);
  const [fabHidden, setFabHidden] = useState(false);
  const lastScroll = useRef(0);
  const [openTodoId, setOpenTodoId] = useState<string | null>(null);
  const [openHabitId, setOpenHabitId] = useState<string | null>(null);
  const [dragTodo, setDragTodo] = useState<DragState | null>(null);
  const [dragHabit, setDragHabit] = useState<DragState | null>(null);
  const todoGesture = useRef<GestureState | null>(null);
  const habitGesture = useRef<GestureState | null>(null);
  const suppressClickUntil = useRef(0);
  const lastCheckinAt = useRef(0);
  const headerTouch = useRef<{ x: number; y: number } | null>(null);

  const [todoSheetOpen, setTodoSheetOpen] = useState(false);
  const [editingTodoId, setEditingTodoId] = useState<string | null>(null);
  const [todoForm, setTodoForm] = useState<TodoInput>(blankTodo);
  const [recentTodoId, setRecentTodoId] = useState<string | null>(null);
  const [habitSheetOpen, setHabitSheetOpen] = useState(false);
  const [editingHabitId, setEditingHabitId] = useState<string | null>(null);
  const [habitForm, setHabitForm] = useState<HabitInput>(blankHabit);
  const [habitStartMin, setHabitStartMin] = useState(todayKey);
  const [actionTodoId, setActionTodoId] = useState<string | null>(null);

  const notify = useCallback((text: string, undo?: () => void) => {
    if (noticeTimer.current) clearTimeout(noticeTimer.current);
    setNotice({ id: Date.now(), text, undo });
    noticeTimer.current = setTimeout(() => setNotice(null), undo ? 3200 : 1800);
  }, []);

  useEffect(() => () => {
    if (noticeTimer.current) clearTimeout(noticeTimer.current);
  }, []);

  useDidShow(() => {
    reload();
  });

  useEffect(() => {
    if (rolloverCount > 0 && !meta.cleared) {
      notify(`已自动顺延 ${rolloverCount} 项昨日待办`);
      clearRolloverNotice();
    }
  }, [rolloverCount, meta.cleared, notify, clearRolloverNotice]);

  useEffect(() => {
    Taro.getNetworkType({
      success: result => setOffline(result.networkType === 'none'),
      fail: () => {}
    });
    const handleNetwork = (result: { isConnected: boolean }) => {
      setOffline(!result.isConnected);
      if (result.isConnected) notify('网络已恢复');
    };
    Taro.onNetworkStatusChange(handleNetwork);
    return () => Taro.offNetworkStatusChange(handleNetwork);
  }, [notify]);

  usePageScroll(({ scrollTop }) => {
    if (!canEdit) {
      setFabHidden(true);
    } else if (scrollTop <= 24) {
      setFabHidden(false);
    } else if (scrollTop > lastScroll.current + 2) {
      setFabHidden(true);
    } else if (scrollTop < lastScroll.current - 2) {
      setFabHidden(false);
    }
    lastScroll.current = scrollTop;
  });

  const data = useMemo<AppData>(() => ({
    todos, habits, checkins, skips, settings, meta
  }), [todos, habits, checkins, skips, settings, meta]);

  const dayTodos = todos.filter(todo => todo.date === viewDate);
  const pendingTodos = dayTodos
    .filter(todo => todo.status !== 1)
    .sort((a, b) => (a.time || '99:99').localeCompare(b.time || '99:99') || a.createdAt - b.createdAt);
  const completedTodos = dayTodos
    .filter(todo => todo.status === 1)
    .sort((a, b) => (b.completedAt || 0) - (a.completedAt || 0));
  const shownHabits = habits.filter(habit => habit.startDate <= viewDate);
  const dueHabits = habits.filter(habit => habitDueOn(habit, viewDate));
  const doneHabits = dueHabits.filter(habit => hasCheckin(data, habit.id, viewDate));
  const todoRate = dayTodos.length ? Math.round(completedTodos.length / dayTodos.length * 100) : 0;
  const habitRate = dueHabits.length ? Math.round(doneHabits.length / dueHabits.length * 100) : 0;
  const unfinished = pendingTodos.length + dueHabits.length - doneHabits.length;
  const dateDifference = diffDays(viewDate, todayKey);
  const dateSub = dateDifference === 0
    ? '今天'
    : dateDifference < 0
      ? `${dateDifference === -1 ? '昨天' : `${-dateDifference} 天前`} · 仅可补卡`
      : `${dateDifference === 1 ? '明天' : `${dateDifference} 天后`} · 仅预览`;

  const shiftDay = (amount: number) => {
    const next = addDaysToKey(viewDate, amount);
    const min = toKey(addDays(new Date(), -60));
    const max = toKey(addDays(new Date(), 7));
    if (next < min || next > max) return;
    setOpenTodoId(null);
    setOpenHabitId(null);
    setViewDate(next);
  };

  const openTodoForm = (todo?: Todo) => {
    if (!canEdit) {
      notify(dateDifference < 0 ? '历史日期仅可查看' : '未来日期仅可预览');
      return;
    }
    setOpenTodoId(null);
    setEditingTodoId(todo?.id || null);
    setTodoForm(todo ? {
      title: todo.title,
      note: todo.note,
      date: todo.date,
      time: todo.time,
      priority: todo.priority,
      repeat: {
        type: todo.repeat.type,
        weekdays: [...todo.repeat.weekdays],
        dayOfMonth: todo.repeat.dayOfMonth || new Date().getDate()
      }
    } : blankTodo());
    setTodoSheetOpen(true);
  };

  const submitTodo = () => {
    const title = todoForm.title.trim();
    if (!title) {
      notify('请输入事项标题');
      return;
    }
    if (todoForm.repeat.type === 'weekly' && !todoForm.repeat.weekdays.length) {
      notify('请至少选择一天');
      return;
    }
    const id = saveTodo(editingTodoId, {
      ...todoForm,
      title,
      note: todoForm.note.trim(),
      repeat: {
        ...todoForm.repeat,
        dayOfMonth: todoForm.repeat.type === 'monthly' ? todoForm.repeat.dayOfMonth : 0
      }
    });
    setTodoSheetOpen(false);
    setRecentTodoId(id);
    setTimeout(() => setRecentTodoId(null), 450);
    notify(editingTodoId ? '已保存' : '已添加');
  };

  const handlePostpone = (id: string) => {
    setOpenTodoId(null);
    setActionTodoId(null);
    const result = postponeTodo(id);
    if (!result) {
      notify('重复事项会自动生成，无需顺延');
      return;
    }
    const tomorrow = addDaysToKey(todayKey, 1);
    notify(
      result.target === tomorrow ? '已顺延到明天' : `已顺延到${formatMonthDay(result.target)}`,
      () => restoreTodoDate(id, result.oldDate, result.oldCarried)
    );
  };

  const handleDeleteTodo = async (id: string) => {
    setOpenTodoId(null);
    setActionTodoId(null);
    const todo = todos.find(item => item.id === id);
    if (!todo) return;
    if (todo.seriesId && todo.repeat.type !== 'none') {
      try {
        const result = await Taro.showActionSheet({ itemList: ['仅删除本次', '删除全部'] });
        removeTodo(id, result.tapIndex === 1 ? 'all' : 'one');
        notify('已删除');
      } catch {
        // 用户取消删除。
      }
      return;
    }
    const result = await Taro.showModal({
      title: '删除事项',
      content: '删除后不可恢复，是否删除？',
      confirmText: '删除',
      confirmColor: '#FF3B30'
    });
    if (result.confirm) {
      removeTodo(id);
      notify('已删除');
    }
  };

  const handleTodoToggle = (id: string) => {
    if (!canEdit) {
      notify(dateDifference < 0 ? '历史日期仅可查看' : '未来日期不可完成待办');
      return;
    }
    toggleTodo(id);
    const todo = todos.find(item => item.id === id);
    if (todo?.status !== 1 && settings.vibrate) {
      try { Taro.vibrateShort({ type: 'light', fail: () => {} }); } catch { /* 不支持时忽略 */ }
    }
  };

  const openHabitForm = (habit?: Habit) => {
    if (!canEdit) {
      notify('请回到今天后管理习惯');
      return;
    }
    if (!habit && habits.length >= MAX_HABITS) {
      notify(`最多添加 ${MAX_HABITS} 个习惯`);
      return;
    }
    setOpenHabitId(null);
    setEditingHabitId(habit?.id || null);
    setHabitForm(habit ? {
      name: habit.name,
      icon: habit.icon,
      freq: { type: habit.freq.type, weekdays: [...habit.freq.weekdays] },
      startDate: habit.startDate
    } : blankHabit());
    setHabitStartMin(habit?.startDate || todayKey);
    setHabitSheetOpen(true);
  };

  const submitHabit = () => {
    const name = habitForm.name.trim();
    if (!name) {
      notify('请输入习惯名称');
      return;
    }
    if (habitForm.freq.type === 'weekly' && !habitForm.freq.weekdays.length) {
      notify('请至少选择一天');
      return;
    }
    const success = saveHabit(editingHabitId, { ...habitForm, name });
    if (!success) {
      notify(`最多添加 ${MAX_HABITS} 个习惯`);
      return;
    }
    setHabitSheetOpen(false);
    notify(editingHabitId ? '已保存习惯' : '已添加习惯');
  };

  const handleDeleteHabit = async (id: string) => {
    setOpenHabitId(null);
    if (!canEdit) {
      notify('请回到今天后管理习惯');
      return;
    }
    const habit = habits.find(item => item.id === id);
    if (!habit) return;
    const result = await Taro.showModal({
      title: '删除习惯',
      content: `删除“${habit.name}”后将同时删除其打卡记录，且不可恢复。`,
      confirmText: '删除',
      confirmColor: '#FF3B30'
    });
    if (result.confirm) {
      removeHabit(id);
      notify('已删除习惯');
    }
  };

  const handleCheckin = async (habit: Habit) => {
    const now = Date.now();
    if (now - lastCheckinAt.current < 300) return;
    lastCheckinAt.current = now;
    if (viewDate > todayKey) {
      notify('未来日期不可打卡');
      return;
    }
    if (viewDate < habit.startDate) {
      notify('习惯尚未开始');
      return;
    }
    if (!habitDueOn(habit, viewDate)) {
      notify('当日无需打卡');
      return;
    }
    if (viewDate < todayKey && diffDays(todayKey, viewDate) > 7) {
      notify('仅支持近 7 天内补卡');
      return;
    }

    const existing = checkinOf(data, habit.id, viewDate);
    if (existing) {
      const isLatest = latestCheckinDate(data, habit.id) === viewDate;
      const result = await Taro.showModal({
        title: '撤销打卡',
        content: isLatest
          ? '撤销后连续天数可能中断，确认撤销？'
          : `确认撤销${formatMonthDay(viewDate)}的${existing.isMakeup ? '补卡' : '打卡'}？`,
        confirmText: '确认撤销',
        confirmColor: '#FF3B30'
      });
      if (!result.confirm) return;
    }

    const result = toggleCheckin(habit.id, viewDate);
    if (!result) return;
    if (settings.vibrate) {
      try { Taro.vibrateShort({ type: 'light', fail: () => {} }); } catch { /* 不支持时忽略 */ }
    }
    if (!result.checked) {
      notify('已撤销打卡');
    } else if (viewDate === todayKey) {
      notify(`✓ ${habit.name} 已打卡`);
    } else {
      notify(`补卡成功 · 连续 ${result.streak} 天`);
    }
  };

  const startTodoGesture = (event: any, todo: Todo) => {
    if (event.touches[0].clientX == null) return;
    const base = openTodoId === todo.id ? -120 : 0;
    const gesture: GestureState = {
      id: todo.id,
      startX: event.touches[0].clientX,
      startY: event.touches[0].clientY,
      base,
      dx: 0,
      horizontal: false,
      long: false,
      timer: null
    };
    if (openTodoId && openTodoId !== todo.id) setOpenTodoId(null);
    gesture.timer = setTimeout(() => {
      if (todoGesture.current !== gesture || gesture.horizontal || Math.abs(gesture.dx) > 6) return;
      gesture.long = true;
      suppressClickUntil.current = Date.now() + 450;
      if (canEdit) setActionTodoId(todo.id);
      else notify('历史日期仅可查看');
    }, 550);
    todoGesture.current = gesture;
  };

  const moveTodoGesture = (event: any) => {
    const gesture = todoGesture.current;
    if (!gesture || gesture.long) return;
    const dx = event.touches[0].clientX - gesture.startX;
    const dy = event.touches[0].clientY - gesture.startY;
    gesture.dx = dx;
    if (!gesture.horizontal && Math.abs(dx) > 6 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      gesture.horizontal = true;
      if (gesture.timer) clearTimeout(gesture.timer);
    }
    if (gesture.horizontal) {
      setDragTodo({ id: gesture.id, x: clamp(gesture.base + dx, -140, 0) });
    }
  };

  const endTodoGesture = () => {
    const gesture = todoGesture.current;
    if (!gesture) return;
    if (gesture.timer) clearTimeout(gesture.timer);
    if (gesture.horizontal) {
      setOpenTodoId(gesture.base + gesture.dx < -45 ? gesture.id : null);
      suppressClickUntil.current = Date.now() + 180;
    }
    if (gesture.long) suppressClickUntil.current = Date.now() + 350;
    todoGesture.current = null;
    setDragTodo(null);
  };

  const startHabitGesture = (event: any, habit: Habit) => {
    if (event.touches[0].clientX == null) return;
    const gesture: GestureState = {
      id: habit.id,
      startX: event.touches[0].clientX,
      startY: event.touches[0].clientY,
      base: openHabitId === habit.id ? -60 : 0,
      dx: 0,
      horizontal: false,
      long: false,
      timer: null
    };
    if (openHabitId && openHabitId !== habit.id) setOpenHabitId(null);
    gesture.timer = setTimeout(() => {
      if (habitGesture.current !== gesture || gesture.horizontal || Math.abs(gesture.dx) > 6) return;
      gesture.long = true;
      suppressClickUntil.current = Date.now() + 450;
      handleDeleteHabit(habit.id);
    }, 550);
    habitGesture.current = gesture;
  };

  const moveHabitGesture = (event: any) => {
    const gesture = habitGesture.current;
    if (!gesture || gesture.long) return;
    const dx = event.touches[0].clientX - gesture.startX;
    const dy = event.touches[0].clientY - gesture.startY;
    gesture.dx = dx;
    if (!gesture.horizontal && Math.abs(dx) > 6 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      gesture.horizontal = true;
      if (gesture.timer) clearTimeout(gesture.timer);
    }
    if (gesture.horizontal) {
      setDragHabit({ id: gesture.id, x: clamp(gesture.base + dx, -70, 0) });
    }
  };

  const endHabitGesture = () => {
    const gesture = habitGesture.current;
    if (!gesture) return;
    if (gesture.timer) clearTimeout(gesture.timer);
    if (gesture.horizontal) {
      setOpenHabitId(gesture.base + gesture.dx < -30 ? gesture.id : null);
      suppressClickUntil.current = Date.now() + 180;
    }
    if (gesture.long) suppressClickUntil.current = Date.now() + 350;
    habitGesture.current = null;
    setDragHabit(null);
  };

  const toggleRepeatWeekday = (day: number) => {
    const weekdays = todoForm.repeat.weekdays.includes(day)
      ? todoForm.repeat.weekdays.filter(item => item !== day)
      : [...todoForm.repeat.weekdays, day];
    setTodoForm({ ...todoForm, repeat: { ...todoForm.repeat, weekdays } });
  };

  const toggleHabitWeekday = (day: number) => {
    const weekdays = habitForm.freq.weekdays.includes(day)
      ? habitForm.freq.weekdays.filter(item => item !== day)
      : [...habitForm.freq.weekdays, day];
    setHabitForm({ ...habitForm, freq: { ...habitForm.freq, weekdays } });
  };

  const renderTodo = (todo: Todo) => {
    const done = todo.status === 1;
    const offset = dragTodo?.id === todo.id ? dragTodo.x : openTodoId === todo.id ? -120 : 0;
    return (
      <View
        key={todo.id}
        className={`${styles.todoRow} ${styles[`priority${todo.priority.charAt(0).toUpperCase()}${todo.priority.slice(1)}`]} ${recentTodoId === todo.id ? styles.rowNew : ''}`}
      >
        <View className={styles.rowActions}>
          <View className={styles.postponeAction} onClick={() => handlePostpone(todo.id)}>顺延</View>
          <View className={styles.deleteAction} onClick={() => handleDeleteTodo(todo.id)}>删除</View>
        </View>
        <View
          className={`${styles.todoInner} ${done ? styles.todoDone : ''}`}
          style={{ transform: `translateX(${offset}px)` }}
          onTouchStart={event => startTodoGesture(event, todo)}
          onTouchMove={moveTodoGesture}
          onTouchEnd={endTodoGesture}
          onTouchCancel={endTodoGesture}
          onClick={() => {
            if (Date.now() < suppressClickUntil.current) return;
            if (openTodoId === todo.id) {
              setOpenTodoId(null);
              return;
            }
            openTodoForm(todo);
          }}
        >
          <View
            className={`${styles.checkbox} ${done ? styles.checkboxOn : ''}`}
            onClick={event => {
              event.stopPropagation();
              if (Date.now() >= suppressClickUntil.current) handleTodoToggle(todo.id);
            }}
          >
            {done && <Text>✓</Text>}
          </View>
          <View className={styles.todoContent}>
            <Text className={styles.todoTitle}>{todo.title}</Text>
            {(todo.carried || repeatLabel(todo.repeat)) && (
              <View className={styles.todoMeta}>
                {todo.carried && <Text className={styles.carryTag}>顺延</Text>}
                {repeatLabel(todo.repeat) && <Text className={styles.repeatText}>↻ {repeatLabel(todo.repeat)}</Text>}
              </View>
            )}
            {todo.note && <Text className={styles.todoNote}>{todo.note}</Text>}
          </View>
          <View className={styles.todoRight}>
            {todo.time && <Text className={styles.todoTime}>{todo.time}</Text>}
            <Text className={`${styles.priorityTag} ${styles[`priorityTag${todo.priority.charAt(0).toUpperCase()}${todo.priority.slice(1)}`]}`}>
              {PRIORITY_OPTIONS.find(item => item.value === todo.priority)?.label}
            </Text>
          </View>
        </View>
      </View>
    );
  };

  const renderHabit = (habit: Habit) => {
    const checked = hasCheckin(data, habit.id, viewDate);
    const checkin = checkinOf(data, habit.id, viewDate);
    const due = habitDueOn(habit, viewDate);
    const isPast = viewDate < todayKey;
    const isFuture = viewDate > todayKey;
    const makeupAllowed = isPast && diffDays(todayKey, viewDate) <= 7;
    const streak = habitStreak(data, habit);
    const offset = dragHabit?.id === habit.id ? dragHabit.x : openHabitId === habit.id ? -60 : 0;

    let actionText = '打卡';
    let actionClass = styles.checkinButton;
    let clickable = true;
    if (!due) {
      actionText = viewDate === todayKey ? '今日无需打卡' : '当天无需打卡';
      actionClass = `${styles.checkinButton} ${styles.checkinDisabled}`;
      clickable = false;
    } else if (isFuture) {
      actionText = '未来日期';
      actionClass = `${styles.checkinButton} ${styles.checkinDisabled}`;
      clickable = false;
    } else if (checked) {
      actionText = '✓ 已打卡';
      actionClass = `${styles.checkinButton} ${styles.checkinOn}`;
    } else if (isPast && !makeupAllowed) {
      actionText = '不支持补卡';
      actionClass = `${styles.checkinButton} ${styles.checkinDisabled}`;
      clickable = false;
    } else if (isPast) {
      actionText = '补卡';
      actionClass = `${styles.checkinButton} ${styles.checkinMakeup}`;
    }

    return (
      <View key={habit.id} className={styles.habitSwipe}>
        <View className={styles.habitActions}>
          <View className={styles.deleteAction} onClick={() => handleDeleteHabit(habit.id)}>删除</View>
        </View>
        <View
          className={styles.habitRow}
          style={{ transform: `translateX(${offset}px)` }}
          onTouchStart={event => startHabitGesture(event, habit)}
          onTouchMove={moveHabitGesture}
          onTouchEnd={endHabitGesture}
          onTouchCancel={endHabitGesture}
          onClick={() => {
            if (Date.now() < suppressClickUntil.current) return;
            if (openHabitId === habit.id) {
              setOpenHabitId(null);
              return;
            }
            openHabitForm(habit);
          }}
        >
          <HabitIcon icon={habit.icon} tone={habit.tone} />
          <View className={styles.habitContent}>
            <Text className={styles.habitName}>{habit.name}</Text>
            <Text className={styles.habitSub}>
              {frequencyLabel(habit)}{checkin?.isMakeup ? ' · 已补卡' : ''}
            </Text>
          </View>
          <Text className={`${styles.streak} ${streak >= 3 ? styles.streakWarm : ''}`}>
            {streak >= 3 ? '连续 ' : ''}{streak} 天
          </Text>
          <View
            className={actionClass}
            onTouchStart={event => event.stopPropagation()}
            onClick={event => {
              event.stopPropagation();
              if (clickable && Date.now() >= suppressClickUntil.current) handleCheckin(habit);
            }}
          >
            {actionText}
          </View>
        </View>
      </View>
    );
  };

  const actionTodo = todos.find(todo => todo.id === actionTodoId);

  return (
    <View className={styles.page}>
      {offline && <View className={styles.offlineBar}>当前网络不可用，数据已保存在本机</View>}
      {notice && (
        <View key={notice.id} className={styles.topNotice}>
          <Text className={styles.noticeText}>{notice.text}</Text>
          {notice.undo && (
            <View
              className={styles.noticeUndo}
              onClick={() => {
                notice.undo?.();
                setNotice(null);
              }}
            >撤销</View>
          )}
        </View>
      )}

      <View
        className={styles.dateHeader}
        onTouchStart={event => {
          headerTouch.current = { x: event.touches[0].clientX, y: event.touches[0].clientY };
        }}
        onTouchEnd={event => {
          const start = headerTouch.current;
          headerTouch.current = null;
          if (!start) return;
          const touch = event.changedTouches[0];
          const dx = touch.clientX - start.x;
          const dy = touch.clientY - start.y;
          if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) shiftDay(dx > 0 ? -1 : 1);
        }}
      >
        <View className={styles.dateRow}>
          <View className={styles.navButton} onClick={() => shiftDay(-1)}>‹</View>
          <View className={styles.dateMain}>
            <Text className={styles.dateTitle}>{formatDateTitle(viewDate)}</Text>
            <Text className={styles.dateSub}>{dateSub}</Text>
          </View>
          <View
            className={`${styles.navButton} ${viewDate >= toKey(addDays(new Date(), 7)) ? styles.navDisabled : ''}`}
            onClick={() => shiftDay(1)}
          >›</View>
        </View>
        {!canEdit && (
          <View className={styles.backTodayRow}>
            <View className={styles.todayPill} onClick={() => setViewDate(todayKey)}>回到今天</View>
          </View>
        )}
      </View>

      <View className={styles.pageBody}>
        <View className={styles.overview}>
          <View className={styles.overviewColumn}>
            <View className={styles.overviewNumber}>
              <Text>{completedTodos.length}</Text>
              <Text className={styles.overviewSlash}>/</Text>
              <Text className={styles.overviewTotal}>{dayTodos.length}</Text>
            </View>
            <View className={styles.overviewLabelRow}>
              <Text>待办</Text><Text className={styles.overviewPercent}>{todoRate}%</Text>
            </View>
            <View className={styles.progressTrack}><View className={styles.progressPrimary} style={{ width: `${todoRate}%` }} /></View>
          </View>
          <View className={styles.overviewDivider} />
          <View className={styles.overviewColumn}>
            <View className={styles.overviewNumber}>
              <Text>{doneHabits.length}</Text>
              <Text className={styles.overviewSlash}>/</Text>
              <Text className={styles.overviewTotal}>{dueHabits.length}</Text>
            </View>
            <View className={styles.overviewLabelRow}>
              <Text>打卡</Text><Text className={styles.overviewPercent}>{habitRate}%</Text>
            </View>
            <View className={styles.progressTrack}><View className={styles.progressSuccess} style={{ width: `${habitRate}%` }} /></View>
          </View>
          <View className={`${styles.overviewTip} ${unfinished === 0 && (dayTodos.length || dueHabits.length) ? styles.overviewTipDone : ''}`}>
            {!dayTodos.length && !dueHabits.length
              ? canEdit ? '今天还没有安排，点 + 添加吧' : '这天没有任何安排'
              : unfinished === 0
                ? canEdit ? '今日全部完成，厉害！' : '这天全部完成'
                : `还有 ${unfinished} 项待完成`}
          </View>
        </View>

        {canEdit && !settings.reminderEnabled && (
          <View className={styles.remindBanner}>
            <Text>开启每日提醒，不再忘记重要事项</Text>
            <View
              className={styles.remindButton}
              onClick={() => Taro.switchTab({ url: '/pages/me/index' })}
            >去开启</View>
          </View>
        )}

        <View className={styles.section}>
          <View className={styles.sectionHeader}>
            <Text className={styles.sectionTitle}>
              {canEdit ? '今日待办' : dateDifference < 0 ? '当日待办' : '未来待办'}
            </Text>
            {canEdit && <View className={styles.addButton} onClick={() => openTodoForm()}>＋</View>}
          </View>
          {dayTodos.length ? (
            <View className={styles.card}>
              {pendingTodos.map(renderTodo)}
              {completedTodos.length > 0 && (
                <View className={styles.completedHeader} onClick={() => setShowCompleted(!showCompleted)}>
                  <Text>已完成 {completedTodos.length} 项</Text>
                  <Text className={`${styles.completedChevron} ${showCompleted ? styles.completedOpen : ''}`}>⌄</Text>
                </View>
              )}
              {showCompleted && completedTodos.map(renderTodo)}
            </View>
          ) : (
            <View className={styles.empty}>
              <View className={styles.emptyCheck}>✓</View>
              <Text className={styles.emptyTitle}>{canEdit ? '今天还没有安排' : '这天没有待办'}</Text>
              <Text className={styles.emptySub}>{canEdit ? '点右下角 + 添加第一件事' : '切换日期查看其他安排'}</Text>
            </View>
          )}
        </View>

        <View className={styles.section}>
          <View className={styles.sectionHeader}>
            <Text className={styles.sectionTitle}>习惯打卡</Text>
            {canEdit && <View className={styles.addButton} onClick={() => openHabitForm()}>＋</View>}
          </View>
          {shownHabits.length ? (
            <View className={styles.card}>{shownHabits.map(renderHabit)}</View>
          ) : (
            <View className={styles.empty}>
              <View className={styles.emptyHabit}>习</View>
              <Text className={styles.emptyTitle}>{habits.length ? '这天还没有习惯' : '还没有习惯'}</Text>
              <Text className={styles.emptySub}>{habits.length ? '习惯尚未开始' : '添加一个想坚持的小事'}</Text>
            </View>
          )}
        </View>
        <View className={styles.todayFoot}>共 {dayTodos.length} 项待办 · 数据已保存在本机</View>
      </View>

      <View
        className={`${styles.fab} ${fabHidden || !canEdit ? styles.fabHidden : ''}`}
        onClick={() => openTodoForm()}
      >＋</View>

      <BottomSheet
        open={todoSheetOpen}
        title={editingTodoId ? '编辑待办' : '新建待办'}
        onClose={() => setTodoSheetOpen(false)}
        onSave={submitTodo}
        saveDisabled={!todoForm.title.trim()}
      >
        <View className={styles.formRow}>
          <Text className={styles.formLabel}>事项</Text>
          <Input
            className={styles.formInput}
            value={todoForm.title}
            maxlength={50}
            placeholder='输入待办事项…'
            onInput={event => setTodoForm({ ...todoForm, title: event.detail.value })}
          />
        </View>
        <View className={styles.formRow}>
          <Text className={styles.formLabel}>日期</Text>
          <Picker
            mode='date'
            value={todoForm.date}
            start={todayKey}
            end={toKey(addDays(new Date(), 365))}
            onChange={event => setTodoForm({ ...todoForm, date: String(event.detail.value) })}
          >
            <View className={styles.pickerValue}>{todoForm.date}<Text className={styles.pickerArrow}>›</Text></View>
          </Picker>
        </View>
        <View className={styles.formRow}>
          <Text className={styles.formLabel}>时间</Text>
          <Picker
            mode='time'
            value={todoForm.time || '12:00'}
            onChange={event => setTodoForm({ ...todoForm, time: String(event.detail.value) })}
          >
            <View className={styles.pickerValue}>{todoForm.time || '不设置时间'}<Text className={styles.pickerArrow}>›</Text></View>
          </Picker>
          {todoForm.time && <View className={styles.clearLink} onClick={() => setTodoForm({ ...todoForm, time: '' })}>清除</View>}
        </View>
        <View className={`${styles.formRow} ${styles.formRowAlignStart}`}>
          <Text className={styles.formLabel}>重复</Text>
          <View className={styles.chipGroup}>
            {REPEAT_OPTIONS.map(option => (
              <View
                key={option.value}
                className={`${styles.chip} ${todoForm.repeat.type === option.value ? styles.chipSelected : ''}`}
                onClick={() => setTodoForm({
                  ...todoForm,
                  repeat: {
                    ...todoForm.repeat,
                    type: option.value,
                    weekdays: option.value === 'weekly' && !todoForm.repeat.weekdays.length
                      ? [new Date().getDay()]
                      : todoForm.repeat.weekdays
                  }
                })}
              >{option.label}</View>
            ))}
          </View>
        </View>
        {todoForm.repeat.type === 'weekly' && (
          <View className={styles.formRow}>
            <Text className={styles.formLabel}>星期</Text>
            <View className={styles.weekdayGroup}>
              {WEEKDAY_ORDER.map(day => (
                <View
                  key={day}
                  className={`${styles.weekday} ${todoForm.repeat.weekdays.includes(day) ? styles.weekdaySelected : ''}`}
                  onClick={() => toggleRepeatWeekday(day)}
                >{'日一二三四五六'[day]}</View>
              ))}
            </View>
          </View>
        )}
        {todoForm.repeat.type === 'monthly' && (
          <View className={styles.formRow}>
            <Text className={styles.formLabel}>每月</Text>
            <Picker
              mode='selector'
              range={Array.from({ length: 31 }, (_, index) => `${index + 1} 日`)}
              value={todoForm.repeat.dayOfMonth - 1}
              onChange={event => setTodoForm({
                ...todoForm,
                repeat: { ...todoForm.repeat, dayOfMonth: Number(event.detail.value) + 1 }
              })}
            >
              <View className={styles.pickerValue}>{todoForm.repeat.dayOfMonth} 日<Text className={styles.pickerArrow}>›</Text></View>
            </Picker>
          </View>
        )}
        <View className={styles.formRow}>
          <Text className={styles.formLabel}>优先级</Text>
          <View className={styles.priorityOptions}>
            {PRIORITY_OPTIONS.map(option => (
              <View
                key={option.value}
                className={`${styles.priorityOption} ${todoForm.priority === option.value ? styles.priorityOptionSelected : ''}`}
                onClick={() => setTodoForm({ ...todoForm, priority: option.value })}
              >
                <View className={`${styles.priorityDot} ${styles[`priorityDot${option.value.charAt(0).toUpperCase()}${option.value.slice(1)}`]}`} />
                {option.label}
              </View>
            ))}
          </View>
        </View>
        <View className={`${styles.formRow} ${styles.formRowAlignStart}`}>
          <Text className={styles.formLabel}>备注</Text>
          <View className={styles.noteWrap}>
            <Textarea
              className={styles.noteInput}
              value={todoForm.note}
              maxlength={200}
              placeholder='补充说明（选填）'
              onInput={event => setTodoForm({ ...todoForm, note: event.detail.value })}
            />
            <Text className={styles.charCount}>{todoForm.note.length}/200</Text>
          </View>
        </View>
      </BottomSheet>

      <BottomSheet
        open={habitSheetOpen}
        title={editingHabitId ? '编辑习惯' : '新建习惯'}
        onClose={() => setHabitSheetOpen(false)}
        onSave={submitHabit}
        saveDisabled={!habitForm.name.trim()}
      >
        <View className={styles.formRow}>
          <Text className={styles.formLabel}>名称</Text>
          <Input
            className={styles.formInput}
            value={habitForm.name}
            maxlength={20}
            placeholder='如：阅读 30 分钟'
            onInput={event => setHabitForm({ ...habitForm, name: event.detail.value })}
          />
        </View>
        <View className={styles.formRow}>
          <Text className={styles.formLabel}>频率</Text>
          <View className={styles.chipGroup}>
            {(['daily', 'weekly'] as HabitFrequencyType[]).map(type => (
              <View
                key={type}
                className={`${styles.chip} ${habitForm.freq.type === type ? styles.chipSelected : ''}`}
                onClick={() => setHabitForm({
                  ...habitForm,
                  freq: {
                    type,
                    weekdays: type === 'weekly' && !habitForm.freq.weekdays.length
                      ? [new Date().getDay()]
                      : habitForm.freq.weekdays
                  }
                })}
              >{type === 'daily' ? '每天' : '每周指定'}</View>
            ))}
          </View>
        </View>
        {habitForm.freq.type === 'weekly' && (
          <View className={styles.formRow}>
            <Text className={styles.formLabel}>星期</Text>
            <View className={styles.weekdayGroup}>
              {WEEKDAY_ORDER.map(day => (
                <View
                  key={day}
                  className={`${styles.weekday} ${habitForm.freq.weekdays.includes(day) ? styles.weekdaySelected : ''}`}
                  onClick={() => toggleHabitWeekday(day)}
                >{'日一二三四五六'[day]}</View>
              ))}
            </View>
          </View>
        )}
        <View className={styles.formRow}>
          <Text className={styles.formLabel}>开始日期</Text>
          <Picker
            mode='date'
            value={habitForm.startDate}
            start={habitStartMin}
            onChange={event => setHabitForm({ ...habitForm, startDate: String(event.detail.value) })}
          >
            <View className={styles.pickerValue}>{habitForm.startDate}<Text className={styles.pickerArrow}>›</Text></View>
          </Picker>
        </View>
        <View className={styles.formSection}>
          <Text className={styles.formSectionTitle}>选择图标</Text>
          <View className={styles.iconGrid}>
            {HABIT_ICON_OPTIONS.map(option => (
              <View
                key={option.key}
                className={`${styles.iconOption} ${habitForm.icon === option.key ? styles.iconOptionSelected : ''}`}
                onClick={() => setHabitForm({ ...habitForm, icon: option.key })}
              >
                <Text>{option.label}</Text>
              </View>
            ))}
          </View>
        </View>
      </BottomSheet>

      <BottomSheet open={!!actionTodo} title={actionTodo?.title || '事项操作'} onClose={() => setActionTodoId(null)}>
        <View className={styles.actionList}>
          <View className={styles.actionItem} onClick={() => {
            const todo = todos.find(item => item.id === actionTodoId);
            setActionTodoId(null);
            if (todo) openTodoForm(todo);
          }}>编辑</View>
          <View className={styles.actionItem} onClick={() => actionTodoId && handlePostpone(actionTodoId)}>顺延到明天</View>
          <View className={`${styles.actionItem} ${styles.actionDanger}`} onClick={() => actionTodoId && handleDeleteTodo(actionTodoId)}>删除</View>
          <View className={styles.actionCancel} onClick={() => setActionTodoId(null)}>取消</View>
        </View>
      </BottomSheet>
    </View>
  );
};

export default Index;
