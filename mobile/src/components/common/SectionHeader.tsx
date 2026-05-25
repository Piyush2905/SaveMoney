import { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useAppTheme } from '../../hooks/useAppTheme';

interface SectionHeaderProps {
  title: string;
  subtitle?: string;
  rightSlot?: ReactNode;
}

export const SectionHeader = ({ title, subtitle, rightSlot }: SectionHeaderProps) => {
  const { appTheme } = useAppTheme();

  return (
    <View style={styles.container}>
      <View style={styles.textWrap}>
        <Text
          style={[
            styles.title,
            { color: appTheme.colors.text, fontFamily: appTheme.typography.heading },
          ]}
        >
          {title}
        </Text>
        {subtitle ? (
          <Text
            style={[
              styles.subtitle,
              { color: appTheme.colors.textMuted, fontFamily: appTheme.typography.body },
            ]}
          >
            {subtitle}
          </Text>
        ) : null}
      </View>
      {rightSlot ? <View>{rightSlot}</View> : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    gap: 12,
  },
  textWrap: {
    flex: 1,
    gap: 6,
  },
  title: {
    fontSize: 26,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
  },
});
