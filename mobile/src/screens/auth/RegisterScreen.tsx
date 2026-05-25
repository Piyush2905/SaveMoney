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
import { RegisterFormData, registerSchema } from '../../utils/schemas';

type RegisterScreenProps = NativeStackScreenProps<AuthStackParamList, 'Register'>;

export const RegisterScreen = ({ navigation }: RegisterScreenProps) => {
  const { appTheme } = useAppTheme();
  const register = useAuthStore((state) => state.register);
  const isAuthenticating = useAuthStore((state) => state.isAuthenticating);
  const authError = useAuthStore((state) => state.error);

  const {
    setValue,
    watch,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      fullName: '',
      username: '',
      age: 18,
      email: '',
      phoneNumber: '',
      password: '',
      confirmPassword: '',
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    await register({
      fullName: values.fullName,
      username: values.username,
      age: values.age,
      email: values.email,
      phoneNumber: values.phoneNumber,
      password: values.password,
    });
  });

  return (
    <ScreenContainer scroll>
      <SectionHeader
        title="Create Account"
        subtitle="Set up your profile and start building smart money habits."
      />

      <View style={styles.form}>
        <AppInput
          label="Full Name"
          value={watch('fullName')}
          onChangeText={(value) => setValue('fullName', value)}
          error={errors.fullName?.message}
        />
        <AppInput
          label="Username"
          value={watch('username')}
          onChangeText={(value) => setValue('username', value)}
          autoCapitalize="none"
          error={errors.username?.message}
        />
        <AppInput
          label="Age"
          value={String(watch('age'))}
          onChangeText={(value) => setValue('age', Number(value))}
          keyboardType="number-pad"
          error={errors.age?.message}
        />
        <AppInput
          label="Email"
          value={watch('email')}
          onChangeText={(value) => setValue('email', value)}
          keyboardType="email-address"
          autoCapitalize="none"
          error={errors.email?.message}
        />
        <AppInput
          label="Phone Number"
          value={watch('phoneNumber')}
          onChangeText={(value) => setValue('phoneNumber', value)}
          keyboardType="phone-pad"
          error={errors.phoneNumber?.message}
        />
        <AppInput
          label="Password"
          value={watch('password')}
          onChangeText={(value) => setValue('password', value)}
          secureTextEntry
          error={errors.password?.message}
        />
        <AppInput
          label="Confirm Password"
          value={watch('confirmPassword')}
          onChangeText={(value) => setValue('confirmPassword', value)}
          secureTextEntry
          error={errors.confirmPassword?.message}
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
        <PrimaryButton
          label="Register"
          onPress={() => void onSubmit()}
          loading={isAuthenticating}
        />
      </View>

      <View style={styles.footer}>
        <Text style={{ color: appTheme.colors.textMuted, fontFamily: appTheme.typography.body }}>
          Already have an account?
        </Text>
        <Pressable onPress={() => navigation.goBack()}>
          <Text style={{ color: appTheme.colors.primary, fontFamily: appTheme.typography.body }}>
            Login
          </Text>
        </Pressable>
      </View>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  form: {
    marginTop: 22,
    gap: 12,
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
