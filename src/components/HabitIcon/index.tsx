import React from 'react';
import { Text, View } from '@tarojs/components';
import { habitIconLabel, TONES } from '@/data/habitOptions';
import styles from './index.module.scss';

interface HabitIconProps {
  icon: string;
  tone?: number;
  large?: boolean;
}

const HabitIcon: React.FC<HabitIconProps> = ({ icon, tone = 0, large = false }) => {
  const palette = TONES[tone % TONES.length];
  return (
    <View
      className={`${styles.icon} ${large ? styles.large : ''}`}
      style={{ color: palette.color, backgroundColor: palette.background }}
    >
      <Text>{habitIconLabel(icon)}</Text>
    </View>
  );
};

export default HabitIcon;
