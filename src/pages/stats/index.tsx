import React, { useEffect, useMemo, useState } from 'react';
import { ScrollView, Text, View } from '@tarojs/components';
import { useDidShow } from '@tarojs/taro';
import HabitIcon from '@/components/HabitIcon';
import { TONES } from '@/data/habitOptions';
import { useAppStore } from '@/store/useAppStore';
import { AppData, RangeStat } from '@/types';
import { checkinOf, dayHeat, habitDueOn, habitStreak, rangeStats } from '@/utils/business';
import { clamp, diffDays, formatMonthDay, fromKey, startOfWeek, today, toKey, WEEKDAYS } from '@/utils/date';
import styles from './index.module.scss';

interface CalendarCell {
  key: string;
  day: number;
  heat: 0 | 1 | 2 | null;
  future: boolean;
}

const RateCard: React.FC<{ title: string; stat: RangeStat; previous: RangeStat; deltaLabel: string }> = ({
  title, stat, previous, deltaLabel
}) => {
  const delta = stat.rate - previous.rate;
  return (
    <View className={styles.rateCard}>
      <Text className={styles.rateTitle}>{title}</Text>
      <View className={styles.ring} style={{ background: `conic-gradient(#4772FA ${stat.rate * 3.6}deg, #EBF0FF 0deg)` }}>
        <View className={styles.ringInner}>
          <Text className={styles.ringValue}>{stat.rate}<Text className={styles.ringPercent}>%</Text></Text>
          <Text className={styles.ringLabel}>完成率</Text>
        </View>
      </View>
      <Text className={`${styles.delta} ${delta > 0 ? styles.deltaUp : delta < 0 ? styles.deltaDown : ''}`}>
        {delta > 0 ? `↑ ${delta}%` : delta < 0 ? `↓ ${Math.abs(delta)}%` : '持平'} · {deltaLabel}
      </Text>
      <Text className={styles.rateSub}>{stat.done}/{stat.total} 项 · 截至今日</Text>
    </View>
  );
};

const Stats: React.FC = () => {
  const store = useAppStore();
  const { todos, habits, checkins, skips, settings, meta, reload } = store;
  const now = new Date();
  const todayKey = today();
  const [calendarYear, setCalendarYear] = useState(now.getFullYear());
  const [calendarMonth, setCalendarMonth] = useState(now.getMonth());
  const [habitFilter, setHabitFilter] = useState('all');
  const [selectedDay, setSelectedDay] = useState(todayKey);

  useDidShow(() => {
    reload();
  });

  useEffect(() => {
    if (habitFilter !== 'all' && !habits.some(habit => habit.id === habitFilter)) setHabitFilter('all');
  }, [habits, habitFilter]);

  const data = useMemo<AppData>(() => ({
    todos, habits, checkins, skips, settings, meta
  }), [todos, habits, checkins, skips, settings, meta]);

  const weekStart = startOfWeek(now);
  const currentWeek = rangeStats(data, toKey(weekStart), todayKey);
  const previousWeek = rangeStats(data, toKey(new Date(weekStart.getFullYear(), weekStart.getMonth(), weekStart.getDate() - 7)), toKey(new Date(weekStart.getFullYear(), weekStart.getMonth(), weekStart.getDate() - 1)));
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const currentMonth = rangeStats(data, toKey(monthStart), todayKey);
  const previousMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const previousMonthLastDay = new Date(now.getFullYear(), now.getMonth(), 0).getDate();
  const previousMonthEnd = new Date(now.getFullYear(), now.getMonth() - 1, Math.min(now.getDate(), previousMonthLastDay));
  const previousMonth = rangeStats(data, toKey(previousMonthStart), toKey(previousMonthEnd));

  const firstDay = new Date(calendarYear, calendarMonth, 1);
  const leading = (firstDay.getDay() + 6) % 7;
  const daysInMonth = new Date(calendarYear, calendarMonth + 1, 0).getDate();
  const cells: (CalendarCell | null)[] = Array.from({ length: leading }, () => null);
  for (let day = 1; day <= daysInMonth; day++) {
    const key = `${calendarYear}-${String(calendarMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    cells.push({ key, day, heat: dayHeat(data, key, habitFilter), future: key > todayKey });
  }

  const selectedHabits = selectedDay ? habits.filter(habit =>
    habit.startDate <= selectedDay &&
    (habitFilter === 'all' || habit.id === habitFilter) &&
    habitDueOn(habit, selectedDay)
  ) : [];
  const streaks = habits.map(habit => ({ habit, value: habitStreak(data, habit) })).sort((a, b) => b.value - a.value);
  const maxStreak = Math.max(30, ...streaks.map(item => item.value));
  const nextDisabled = calendarYear > now.getFullYear() || (calendarYear === now.getFullYear() && calendarMonth >= now.getMonth());

  const shiftMonth = (amount: number) => {
    if (amount > 0 && nextDisabled) return;
    const next = new Date(calendarYear, calendarMonth + amount, 1);
    setCalendarYear(next.getFullYear());
    setCalendarMonth(next.getMonth());
    setSelectedDay('');
  };

  return (
    <View className={styles.page}>
      <View className={styles.pageHeader}>
        <Text className={styles.pageTitle}>统计</Text>
        <Text className={styles.pageSubtitle}>看见每一次坚持</Text>
      </View>
      <View className={styles.pageBody}>
        <View className={styles.rateGrid}>
          <RateCard title='本周完成率' stat={currentWeek} previous={previousWeek} deltaLabel='较上周' />
          <RateCard title='本月完成率' stat={currentMonth} previous={previousMonth} deltaLabel='较上月' />
        </View>

        <View className={styles.section}>
          <View className={styles.sectionHeader}>
            <Text className={styles.sectionTitle}>打卡日历</Text>
            <View className={styles.legend}>
              <View className={`${styles.legendDot} ${styles.heat0}`} />
              <View className={`${styles.legendDot} ${styles.heat1}`} />
              <View className={`${styles.legendDot} ${styles.heat2}`} />
            </View>
          </View>
          <View className={styles.calendarCard}>
            <View className={styles.calendarHeader}>
              <View className={styles.monthButton} onClick={() => shiftMonth(-1)}>‹</View>
              <Text className={styles.monthLabel}>{calendarYear}年{calendarMonth + 1}月</Text>
              <View className={`${styles.monthButton} ${nextDisabled ? styles.monthDisabled : ''}`} onClick={() => shiftMonth(1)}>›</View>
            </View>
            <ScrollView scrollX className={styles.filterScroll} showScrollbar={false}>
              <View className={styles.filterRow}>
                <View
                  className={`${styles.filterChip} ${habitFilter === 'all' ? styles.filterSelected : ''}`}
                  onClick={() => setHabitFilter('all')}
                >全部</View>
                {habits.map(habit => (
                  <View
                    key={habit.id}
                    className={`${styles.filterChip} ${habitFilter === habit.id ? styles.filterSelected : ''}`}
                    onClick={() => setHabitFilter(habit.id)}
                  >{habit.name}</View>
                ))}
              </View>
            </ScrollView>
            <View className={styles.weekHeader}>
              {['一', '二', '三', '四', '五', '六', '日'].map(day => <Text key={day}>{day}</Text>)}
            </View>
            <View className={styles.calendarGrid}>
              {cells.map((cell, index) => cell ? (
                <View
                  key={cell.key}
                  className={`${styles.calendarCell} ${selectedDay === cell.key ? styles.calendarCellSelected : ''} ${cell.key === todayKey ? styles.calendarCellToday : ''} ${cell.future ? styles.calendarCellFuture : ''}`}
                  onClick={() => setSelectedDay(cell.key)}
                >
                  <Text className={styles.calendarNumber}>{cell.day}</Text>
                  <View className={`${styles.heatDot} ${cell.heat === null ? styles.noHeat : styles[`heat${cell.heat}`]}`} />
                </View>
              ) : <View key={`blank-${index}`} className={styles.calendarBlank} />)}
            </View>
          </View>

          {selectedDay && (
            <View className={styles.dayDetail}>
              <View className={styles.dayDetailHeader}>
                <Text>{formatMonthDay(selectedDay)} 周{WEEKDAYS[fromKey(selectedDay).getDay()]}</Text>
                <Text className={styles.dayDetailCount}>{selectedHabits.length} 个习惯</Text>
              </View>
              {selectedHabits.length ? (
                <View className={styles.detailCard}>
                  {selectedHabits.map(habit => {
                    const checkin = checkinOf(data, habit.id, selectedDay);
                    let status = '未打卡';
                    let statusClass = styles.detailStatus;
                    if (checkin) {
                      status = checkin.isMakeup ? '补卡' : '已打卡';
                      statusClass = `${styles.detailStatus} ${styles.detailStatusOk}`;
                    } else if (selectedDay === todayKey) {
                      status = '待打卡';
                      statusClass = `${styles.detailStatus} ${styles.detailStatusMiss}`;
                    } else if (selectedDay < todayKey && diffDays(todayKey, selectedDay) <= 7) {
                      status = '可补卡';
                      statusClass = `${styles.detailStatus} ${styles.detailStatusMiss}`;
                    } else if (selectedDay > todayKey) {
                      status = '未来';
                    }
                    return (
                      <View key={habit.id} className={styles.detailRow}>
                        <HabitIcon icon={habit.icon} tone={habit.tone} />
                        <Text className={styles.detailName}>{habit.name}</Text>
                        <Text className={statusClass}>{status}</Text>
                      </View>
                    );
                  })}
                </View>
              ) : <View className={styles.detailEmpty}>当天没有习惯安排</View>}
            </View>
          )}
        </View>

        <View className={styles.section}>
          <View className={styles.sectionHeader}><Text className={styles.sectionTitle}>连续打卡</Text></View>
          {streaks.length ? (
            <View className={styles.streakCard}>
              {streaks.map(({ habit, value }) => (
                <View key={habit.id} className={styles.streakItem}>
                  <View className={styles.streakTop}>
                    <Text className={styles.streakName}>{habit.name}</Text>
                    <Text className={`${styles.streakValue} ${value === 0 ? styles.streakZero : ''}`}>{value > 30 ? '30+ 天' : `${value} 天`}</Text>
                  </View>
                  <View className={styles.streakTrack}>
                    <View
                      className={styles.streakBar}
                      style={{
                        width: `${clamp(value / maxStreak * 100, value > 0 ? 4 : 0, 100)}%`,
                        backgroundColor: TONES[habit.tone % TONES.length].color
                      }}
                    />
                  </View>
                </View>
              ))}
            </View>
          ) : <View className={styles.streakEmpty}>添加习惯后，这里会记录你的坚持</View>}
        </View>
      </View>
    </View>
  );
};

export default Stats;
