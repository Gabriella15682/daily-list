import React from 'react';
import { ScrollView, Text, View } from '@tarojs/components';
import styles from './index.module.scss';

interface BottomSheetProps {
  open: boolean;
  title: string;
  onClose: () => void;
  onSave?: () => void;
  saveDisabled?: boolean;
  saveText?: string;
  children: React.ReactNode;
}

const BottomSheet: React.FC<BottomSheetProps> = ({
  open,
  title,
  onClose,
  onSave,
  saveDisabled = false,
  saveText = '保存',
  children
}) => {
  if (!open) return null;

  return (
    <View className={styles.overlay} onClick={onClose} catchMove>
      <View className={styles.panel} onClick={event => event.stopPropagation()}>
        <View className={styles.handle} />
        <View className={styles.header}>
          <View className={styles.cancel} onClick={onClose}>取消</View>
          <Text className={styles.title}>{title}</Text>
          {onSave ? (
            <View
              className={`${styles.save} ${saveDisabled ? styles.saveDisabled : ''}`}
              onClick={() => { if (!saveDisabled) onSave(); }}
            >
              {saveText}
            </View>
          ) : <View className={styles.headerSpace} />}
        </View>
        <ScrollView scrollY className={styles.body} showScrollbar={false}>
          {children}
          <View className={styles.safeBottom} />
        </ScrollView>
      </View>
    </View>
  );
};

export default BottomSheet;
