import { CircleAlert, TriangleAlert } from 'lucide-react-native';
import { StyleSheet, Text, View } from 'react-native';
import { useAppTheme } from '../../hooks/useAppTheme';
import { AlertType } from '../../types/models';

interface AlertBannerProps {
  alertType: AlertType;
  message: string;
}

export const AlertBanner = ({ alertType, message }: AlertBannerProps) => {
  const { appTheme } = useAppTheme();
  const color = alertType === 'hard' ? appTheme.colors.danger : appTheme.colors.secondary;
  const Icon = alertType === 'hard' ? TriangleAlert : CircleAlert;
  return (
    <View style={[styles.container, { backgroundColor: appTheme.colors.bannerBg, borderColor: color }]}>
      <Icon size={20} color={color} />
      <Text
        style={[
          styles.message,
          {
            color: appTheme.colors.text,
            fontFamily: appTheme.typography.body,
          },
        ]}
      >
        {message}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  message: {
    flex: 1,
    fontSize: 13,
    lineHeight: 20,
  },
});
