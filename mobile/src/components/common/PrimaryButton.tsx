import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';
import { useAppTheme } from '../../hooks/useAppTheme';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

interface PrimaryButtonProps {
  label: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  variant?: ButtonVariant;
}

export const PrimaryButton = ({
  label,
  onPress,
  loading = false,
  disabled = false,
  variant = 'primary',
}: PrimaryButtonProps) => {
  const { appTheme } = useAppTheme();
  const isDisabled = disabled || loading;

  const styleByVariant = {
    primary: {
      backgroundColor: appTheme.colors.primary,
      borderColor: appTheme.colors.primary,
      textColor: '#FFFFFF',
    },
    secondary: {
      backgroundColor: appTheme.colors.secondary,
      borderColor: appTheme.colors.secondary,
      textColor: '#1F2A2E',
    },
    danger: {
      backgroundColor: appTheme.colors.danger,
      borderColor: appTheme.colors.danger,
      textColor: '#FFFFFF',
    },
    ghost: {
      backgroundColor: 'transparent',
      borderColor: appTheme.colors.border,
      textColor: appTheme.colors.text,
    },
  }[variant];

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      style={[
        styles.button,
        {
          backgroundColor: styleByVariant.backgroundColor,
          borderColor: styleByVariant.borderColor,
          opacity: isDisabled ? 0.7 : 1,
        },
      ]}
    >
      {loading ? (
        <ActivityIndicator color={styleByVariant.textColor} />
      ) : (
        <Text
          style={[
            styles.text,
            {
              color: styleByVariant.textColor,
              fontFamily: appTheme.typography.body,
            },
          ]}
        >
          {label}
        </Text>
      )}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  button: {
    minHeight: 48,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
  },
  text: {
    fontSize: 15,
    fontWeight: '600',
  },
});

