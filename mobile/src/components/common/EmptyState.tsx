import { LucideIcon } from 'lucide-react-native';
import { StyleSheet, Text, View } from 'react-native';
import { useAppTheme } from '../../hooks/useAppTheme';

interface EmptyStateProps {
  title: string;
  description: string;
  icon: LucideIcon;
}

export const EmptyState = ({ title, description, icon: Icon }: EmptyStateProps) => {
  const { appTheme } = useAppTheme();

  return (
    <View
      style={[
        styles.container,
        { borderColor: appTheme.colors.border, backgroundColor: appTheme.colors.surfaceAlt },
      ]}
    >
      <Icon size={26} color={appTheme.colors.primary} />
      <Text
        style={[styles.title, { color: appTheme.colors.text, fontFamily: appTheme.typography.heading }]}
      >
        {title}
      </Text>
      <Text
        style={[
          styles.description,
          { color: appTheme.colors.textMuted, fontFamily: appTheme.typography.body },
        ]}
      >
        {description}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: 18,
    padding: 18,
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontSize: 20,
  },
  description: {
    textAlign: 'center',
    fontSize: 14,
    lineHeight: 20,
  },
});

