import { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { ScreenContainer } from '../common/ScreenContainer';
import { SectionHeader } from '../common/SectionHeader';
import { OnboardingProgress } from './OnboardingProgress';

interface OnboardingScaffoldProps {
  step: number;
  title: string;
  subtitle: string;
  children: ReactNode;
}

export const OnboardingScaffold = ({
  step,
  title,
  subtitle,
  children,
}: OnboardingScaffoldProps) => (
  <ScreenContainer scroll>
    <OnboardingProgress currentStep={step} totalSteps={4} />
    <SectionHeader title={title} subtitle={subtitle} />
    <View style={styles.body}>{children}</View>
  </ScreenContainer>
);

const styles = StyleSheet.create({
  body: {
    marginTop: 8,
    gap: 14,
  },
});

