import { StyleSheet, Text, View } from 'react-native';
import { useAppTheme } from '../../hooks/useAppTheme';

interface OnboardingProgressProps {
  currentStep: number;
  totalSteps: number;
}

export const OnboardingProgress = ({
  currentStep,
  totalSteps,
}: OnboardingProgressProps) => {
  const { appTheme } = useAppTheme();

  return (
    <View style={styles.container}>
      <Text
        style={[
          styles.label,
          { color: appTheme.colors.textMuted, fontFamily: appTheme.typography.body },
        ]}
      >
        Step {currentStep} of {totalSteps}
      </Text>
      <View style={styles.row}>
        {Array.from({ length: totalSteps }).map((_, index) => {
          const isActive = index + 1 <= currentStep;
          return (
            <View
              key={index}
              style={[
                styles.segment,
                {
                  backgroundColor: isActive
                    ? appTheme.colors.secondary
                    : appTheme.colors.surfaceAlt,
                },
              ]}
            />
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: 8,
  },
  label: {
    fontSize: 13,
  },
  row: {
    flexDirection: 'row',
    gap: 8,
  },
  segment: {
    flex: 1,
    height: 6,
    borderRadius: 999,
  },
});

