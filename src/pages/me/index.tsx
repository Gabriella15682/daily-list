import React, { useMemo, useState } from 'react';
import { ScrollView, Switch, Text, Textarea, View } from '@tarojs/components';
import Taro, { useDidShow } from '@tarojs/taro';
import BottomSheet from '@/components/BottomSheet';
import { MAX_HABITS } from '@/data/habitOptions';
import { useAppStore } from '@/store/useAppStore';
import { habitDueOn, hasCheckin } from '@/utils/business';
import { today } from '@/utils/date';
import styles from './index.module.scss';

const TIME_OPTIONS = Array.from({ length: 17 }, (_, index) => index + 7)
  .flatMap(hour => [`${String(hour).padStart(2, '0')}:00`, `${String(hour).padStart(2, '0')}:30`]);

const Me: React.FC = () => {
  const store = useAppStore();
  const { todos, habits, checkins, skips, settings, meta, reload, updateSettings, clearData } = store;
  const [timeOpen, setTimeOpen] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [feedback, setFeedback] = useState('');

  useDidShow(() => {
    reload();
  });

  const data = useMemo(() => ({ todos, habits, checkins, skips, settings, meta }), [todos, habits, checkins, skips, settings, meta]);

  const toast = (title: string) => Taro.showToast({ title, icon: 'none', duration: 1800 });

  const toggleReminder = (enabled: boolean) => {
    updateSettings({ reminderEnabled: enabled });
    toast(enabled ? `已开启每日 ${settings.remindTime} 提醒` : '已关闭提醒');
  };

  const previewReminder = () => {
    const key = today();
    const todoCount = todos.filter(todo => todo.date === key && todo.status !== 1).length;
    const habitCount = habits.filter(habit => habitDueOn(habit, key) && !hasCheckin(data, habit.id, key)).length;
    let content = todoCount === 0 && habitCount === 0
      ? '今日事项已全部完成，不会发送提醒。'
      : `今日还有 ${todoCount} 项待办未完成、${habitCount} 个习惯未打卡。`;
    content += settings.reminderEnabled
      ? `\n提醒时间：每天 ${settings.remindTime}`
      : '\n（当前提醒为关闭状态）';
    Taro.showModal({ title: '提醒预览', content, showCancel: false, confirmText: '知道了' });
  };

  const confirmClear = async () => {
    const result = await Taro.showModal({
      title: '清空全部数据',
      content: '将删除所有待办、习惯与打卡记录，且不可恢复。',
      confirmText: '确认清空',
      confirmColor: '#FF3B30'
    });
    if (result.confirm) {
      clearData();
      toast('已清空全部数据');
    }
  };

  const showInfo = (type: 'about' | 'privacy' | 'agreement') => {
    const content = {
      about: {
        title: '关于每日清单',
        text: '每日清单 v1.0.0\n\n一款极简的每日事项管理与习惯打卡工具。\n\n待办与打卡一体，用最少操作完成记录，用可视化数据支撑坚持。'
      },
      privacy: {
        title: '隐私政策',
        text: '1. 本应用仅在本机保存你的待办、习惯与打卡数据，不会上传至任何服务器。\n\n2. 本应用不收集你的姓名、手机号、位置等敏感个人信息。\n\n3. 卸载应用或清除本地数据后，记录将被删除。\n\n4. 你可以在「我的 - 清空全部数据」中随时删除所有记录。'
      },
      agreement: {
        title: '用户协议',
        text: '1. 本应用为「每日清单」v1.0.0，提供待办管理与习惯打卡功能，数据仅保存在本机。\n\n2. 你可以自由创建、编辑、删除自己的待办与习惯记录，请自行做好数据备份。\n\n3. 请勿将本应用用于任何违法用途。\n\n4. 继续使用即表示你已阅读并同意本协议。'
      }
    }[type];
    Taro.showModal({
      title: content.title,
      content: content.text,
      showCancel: false,
      confirmText: '我知道了'
    });
  };

  const submitFeedback = () => {
    if (!feedback.trim()) {
      toast('请先填写反馈内容');
      return;
    }
    setFeedbackOpen(false);
    setFeedback('');
    toast('感谢反馈，我们会认真查看');
  };

  return (
    <View className={styles.page}>
      <View className={styles.pageHeader}>
        <Text className={styles.pageTitle}>我的</Text>
        <Text className={styles.pageSubtitle}>管理偏好与本地数据</Text>
      </View>
      <View className={styles.pageBody}>
        <View className={styles.profileCard}>
          <View className={styles.profileIcon}>每</View>
          <View className={styles.profileContent}>
            <Text className={styles.profileName}>每日清单</Text>
            <Text className={styles.profileSub}>简单记录，持续进步</Text>
          </View>
          <Text className={styles.localBadge}>本地存储</Text>
        </View>

        <Text className={styles.groupTitle}>提醒</Text>
        <View className={styles.card}>
          <View className={styles.meRow}>
            <View className={`${styles.rowIcon} ${styles.blueIcon}`}>提</View>
            <View className={styles.rowContent}>
              <Text className={styles.rowTitle}>每日提醒</Text>
              <Text className={styles.rowDescription}>{settings.reminderEnabled ? '已开启' : '已关闭'}</Text>
            </View>
            <Switch
              checked={settings.reminderEnabled}
              color='#4772FA'
              onChange={event => toggleReminder(event.detail.value)}
            />
          </View>
          <View className={styles.meRow} onClick={() => setTimeOpen(true)}>
            <View className={`${styles.rowIcon} ${styles.orangeIcon}`}>时</View>
            <View className={styles.rowContent}><Text className={styles.rowTitle}>提醒时间</Text></View>
            <Text className={styles.rowValue}>{settings.remindTime}</Text>
            <Text className={styles.chevron}>›</Text>
          </View>
          <View className={styles.meRow} onClick={previewReminder}>
            <View className={`${styles.rowIcon} ${styles.greenIcon}`}>览</View>
            <View className={styles.rowContent}><Text className={styles.rowTitle}>提醒预览</Text></View>
            <Text className={styles.chevron}>›</Text>
          </View>
        </View>

        <Text className={styles.groupTitle}>数据</Text>
        <View className={styles.card}>
          <View className={styles.meRow}>
            <View className={`${styles.rowIcon} ${styles.purpleIcon}`}>习</View>
            <View className={styles.rowContent}>
              <Text className={styles.rowTitle}>习惯数量</Text>
              <Text className={styles.rowDescription}>最多可创建 {MAX_HABITS} 个习惯</Text>
            </View>
            <Text className={styles.rowValue}>{habits.length} / {MAX_HABITS}</Text>
          </View>
          <View className={styles.meRow} onClick={confirmClear}>
            <View className={`${styles.rowIcon} ${styles.redIcon}`}>清</View>
            <View className={styles.rowContent}><Text className={`${styles.rowTitle} ${styles.dangerText}`}>清空全部数据</Text></View>
            <Text className={styles.chevron}>›</Text>
          </View>
        </View>

        <Text className={styles.groupTitle}>支持</Text>
        <View className={styles.card}>
          <View className={styles.meRow} onClick={() => setFeedbackOpen(true)}>
            <View className={`${styles.rowIcon} ${styles.blueIcon}`}>议</View>
            <View className={styles.rowContent}><Text className={styles.rowTitle}>意见反馈</Text></View>
            <Text className={styles.chevron}>›</Text>
          </View>
          <View className={styles.meRow} onClick={() => showInfo('about')}>
            <View className={`${styles.rowIcon} ${styles.grayIcon}`}>关</View>
            <View className={styles.rowContent}><Text className={styles.rowTitle}>关于每日清单</Text></View>
            <Text className={styles.chevron}>›</Text>
          </View>
          <View className={styles.meRow} onClick={() => showInfo('privacy')}>
            <View className={`${styles.rowIcon} ${styles.greenIcon}`}>隐</View>
            <View className={styles.rowContent}><Text className={styles.rowTitle}>隐私政策</Text></View>
            <Text className={styles.chevron}>›</Text>
          </View>
          <View className={styles.meRow} onClick={() => showInfo('agreement')}>
            <View className={`${styles.rowIcon} ${styles.grayIcon}`}>协</View>
            <View className={styles.rowContent}><Text className={styles.rowTitle}>用户协议</Text></View>
            <Text className={styles.chevron}>›</Text>
          </View>
        </View>

        <View className={styles.footer}>
          <Text>每日清单 v1.0.0</Text>
          <Text>你的数据只属于你</Text>
        </View>
      </View>

      <BottomSheet open={timeOpen} title='提醒时间' onClose={() => setTimeOpen(false)}>
        <ScrollView scrollY className={styles.timeList} showScrollbar={false}>
          {TIME_OPTIONS.map(time => (
            <View
              key={time}
              className={`${styles.timeItem} ${settings.remindTime === time ? styles.timeSelected : ''}`}
              onClick={() => {
                updateSettings({ remindTime: time, reminderEnabled: true });
                setTimeOpen(false);
                toast(`提醒时间已设为 ${time}`);
              }}
            >
              <Text>{time}</Text>
              {settings.remindTime === time && <Text className={styles.timeCheck}>✓</Text>}
            </View>
          ))}
        </ScrollView>
      </BottomSheet>

      <BottomSheet
        open={feedbackOpen}
        title='意见反馈'
        onClose={() => setFeedbackOpen(false)}
        onSave={submitFeedback}
        saveText='提交'
        saveDisabled={!feedback.trim()}
      >
        <View className={styles.feedbackBody}>
          <Text className={styles.feedbackLabel}>遇到问题或有建议？写下你的想法：</Text>
          <Textarea
            className={styles.feedbackInput}
            value={feedback}
            maxlength={200}
            placeholder='说点什么…'
            onInput={event => setFeedback(event.detail.value)}
          />
          <Text className={styles.feedbackCount}>{feedback.length}/200</Text>
        </View>
      </BottomSheet>
    </View>
  );
};

export default Me;
