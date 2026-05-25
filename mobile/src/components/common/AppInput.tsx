import { forwardRef } from 'react';
import {
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
  ViewStyle,
} from 'react-native';
import { useAppTheme } from '../../hooks/useAppTheme';

interface AppInputProps extends TextInputProps {
  label: string;
  error?: string;
  containerStyle?: StyleProp<ViewStyle>;
}

export const AppInput = forwardRef<TextInput, AppInputProps>(
  ({ label, error, containerStyle, style, ...rest }, ref) => {
    const { appTheme } = useAppTheme();
    const isMultiline = Boolean(rest.multiline);

    return (
      <View style={[styles.container, containerStyle]}>
        <Text
          style={[
            styles.label,
            { color: appTheme.colors.textMuted, fontFamily: appTheme.typography.body },
          ]}
        >
          {label}
        </Text>
        <TextInput
          ref={ref}
          placeholderTextColor={appTheme.colors.textMuted}
          style={[
            styles.input,
            isMultiline ? styles.multilineInput : null,
            {
              backgroundColor: appTheme.colors.surface,
              borderColor: error ? appTheme.colors.danger : appTheme.colors.border,
              color: appTheme.colors.text,
              fontFamily: appTheme.typography.body,
            },
            style,
          ]}
          {...rest}
        />
        {error ? (
          <Text
            style={[
              styles.error,
              { color: appTheme.colors.danger, fontFamily: appTheme.typography.body },
            ]}
          >
            {error}
          </Text>
        ) : null}
      </View>
    );
  }
);

AppInput.displayName = 'AppInput';

const styles = StyleSheet.create({
  container: {
    gap: 8,
  },
  label: {
    fontSize: 13,
  },
  input: {
    borderWidth: 1,
    borderRadius: 14,
    height: 48,
    paddingHorizontal: 14,
    fontSize: 15,
  },
  multilineInput: {
    height: undefined,
    minHeight: 84,
    paddingTop: 12,
  },
  error: {
    fontSize: 12,
  },
});
