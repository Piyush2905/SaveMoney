import { StyleSheet, View } from 'react-native';
import { useAppTheme } from '../../hooks/useAppTheme';
import { clamp } from '../../utils/format';

interface ProgressBarProps {
  progressPercent: number;
  color?: string;
}

export const ProgressBar = ({ progressPercent, color }: ProgressBarProps) => {
  const { appTheme } = useAppTheme();
  const widthPercent = `${clamp(progressPercent, 0, 100)}%` as `${number}%`;
  return (
    <View style={[styles.track, { backgroundColor: appTheme.colors.surfaceAlt }]}>
      <View
        style={[
          styles.fill,
          {
            width: widthPercent,
            backgroundColor: color ?? appTheme.colors.primary,
          },
        ]}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  track: {
    height: 8,
    borderRadius: 999,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 999,
  },
});
