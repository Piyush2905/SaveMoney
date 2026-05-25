import { ReactNode } from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { useAppTheme } from '../../hooks/useAppTheme';

interface SurfaceCardProps {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}

export const SurfaceCard = ({ children, style }: SurfaceCardProps) => {
  const { appTheme } = useAppTheme();
  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: appTheme.colors.surface,
          borderColor: appTheme.colors.border,
          shadowColor: appTheme.colors.cardShadow,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.18,
    shadowRadius: 18,
    elevation: 3,
  },
});

