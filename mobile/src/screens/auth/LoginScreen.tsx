import { zodResolver } from '@hookform/resolvers/zod';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useForm } from 'react-hook-form';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AppInput } from '../../components/common/AppInput';
import { PrimaryButton } from '../../components/common/PrimaryButton';
import { ScreenContainer } from '../../components/common/ScreenContainer';
import { SectionHeader } from '../../components/common/SectionHeader';
import { useAppTheme } from '../../hooks/useAppTheme';
import { useAuthStore } from '../../store/authStore';
import { AuthStackParamList } from '../../types/navigation';
import { LoginFormData, loginSchema } from '../../utils/schemas';

type LoginScreenProps = NativeStackScreenProps<AuthStackParamList, 'Login'>;

export const LoginScreen = ({ navigation }: LoginScreenProps) => {
  const { appTheme } = useAppTheme();
  const login = useAuthStore((state) => state.login);
  const isAuthenticating = useAuthStore((state) => state.isAuthenticating);
  const authError = useAuthStore((state) => state.error);

  const {
    setValue,
    watch,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      identifier: '',
      password: '',
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    await login(values.identifier, values.password);
  });

  return (
    <ScreenContainer scroll>
      <SectionHeader
        title="SaveMoney"
        subtitle="Elegant money management in your pocket."
      />

      <View style={styles.form}>
        <AppInput
          label="Username or Email"
          value={watch('identifier')}
          onChangeText={(value) => setValue('identifier', value)}
          autoCapitalize="none"
          error={errors.identifier?.message}
        />
        <AppInput
          label="Password"
          value={watch('password')}
          onChangeText={(value) => setValue('password', value)}
          secureTextEntry
          error={errors.password?.message}
        />
        {authError ? (
          <Text
            style={[
              styles.error,
              { color: appTheme.colors.danger, fontFamily: appTheme.typography.body },
            ]}
          >
            {authError}
          </Text>
        ) : null}
        <PrimaryButton label="Login" onPress={() => void onSubmit()} loading={isAuthenticating} />
      </View>

      <View style={styles.footer}>
        <Text style={{ color: appTheme.colors.textMuted, fontFamily: appTheme.typography.body }}>
          New here?
        </Text>
        <Pressable onPress={() => navigation.navigate('Register')}>
          <Text style={{ color: appTheme.colors.primary, fontFamily: appTheme.typography.body }}>
            Create account
          </Text>
        </Pressable>
      </View>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  form: {
    gap: 14,
    marginTop: 24,
  },
  footer: {
    marginTop: 10,
    flexDirection: 'row',
    gap: 8,
  },
  error: {
    fontSize: 13,
  },
});
