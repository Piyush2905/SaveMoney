import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
import { ChevronRight, LogOut, ShieldAlert, UserRound, UserCog, Users } from 'lucide-react-native';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { ScreenContainer } from '../../components/common/ScreenContainer';
import { SectionHeader } from '../../components/common/SectionHeader';
import { SurfaceCard } from '../../components/common/SurfaceCard';
import { useAppTheme } from '../../hooks/useAppTheme';
import { useAuthStore } from '../../store/authStore';
import { ProfileStackParamList } from '../../types/navigation';
import { formatCurrency } from '../../utils/format';

type ProfileNavigation = NativeStackNavigationProp<ProfileStackParamList>;

export const ProfileScreen = () => {
  const { appTheme } = useAppTheme();
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const navigation = useNavigation<ProfileNavigation>();

  if (!user) {
    return null;
  }

  const confirmLogout = () => {
    Alert.alert('Log out?', 'Are you sure you want to log out of SaveMoney?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Log Out',
        style: 'destructive',
        onPress: () => void logout(),
      },
    ]);
  };

  return (
    <ScreenContainer scroll>
      <SectionHeader title="Profile" subtitle="Manage your account and app preferences." />

      <SurfaceCard>
        <View style={styles.identity}>
          <View
            style={[styles.avatar, { backgroundColor: appTheme.colors.surfaceAlt }]}
          >
            <UserRound size={22} color={appTheme.colors.primary} />
          </View>
          <View style={styles.userText}>
            <Text
              style={[
                styles.name,
                { color: appTheme.colors.text, fontFamily: appTheme.typography.heading },
              ]}
            >
              {user.fullName}
            </Text>
            <Text
              style={[
                styles.meta,
                { color: appTheme.colors.textMuted, fontFamily: appTheme.typography.body },
              ]}
            >
              {user.email}
            </Text>
            <Text
              style={[
                styles.meta,
                { color: appTheme.colors.textMuted, fontFamily: appTheme.typography.body },
              ]}
            >
              Monthly Income: {formatCurrency(user.monthlyIncome, user.preferredCurrency)}
            </Text>
          </View>
        </View>
      </SurfaceCard>

      <SurfaceCard style={styles.sections}>
        <Pressable
          onPress={() => navigation.navigate('Settings')}
          style={({ pressed }) => [
            styles.sectionRow,
            pressed ? { opacity: 0.82 } : null,
          ]}
        >
          <View style={styles.sectionLeft}>
            <View style={[styles.sectionIconWrap, { backgroundColor: appTheme.colors.surfaceAlt }]}>
              <UserCog size={16} color={appTheme.colors.primary} />
            </View>
            <View>
              <Text style={[styles.sectionTitle, { color: appTheme.colors.text }]}>Settings</Text>
              <Text style={[styles.sectionSub, { color: appTheme.colors.textMuted }]}>
                Profile, budget thresholds, theme, and data controls
              </Text>
            </View>
          </View>
          <ChevronRight size={18} color={appTheme.colors.textMuted} />
        </Pressable>

        <Pressable
          onPress={() => navigation.navigate('Alerts')}
          style={({ pressed }) => [
            styles.sectionRow,
            styles.rowBorder,
            pressed ? { opacity: 0.82 } : null,
          ]}
        >
          <View style={styles.sectionLeft}>
            <View style={[styles.sectionIconWrap, { backgroundColor: appTheme.colors.surfaceAlt }]}>
              <ShieldAlert size={16} color={appTheme.colors.secondary} />
            </View>
            <View>
              <Text style={[styles.sectionTitle, { color: appTheme.colors.text }]}>Alerts</Text>
              <Text style={[styles.sectionSub, { color: appTheme.colors.textMuted }]}>
                Budget alert history and trigger checks
              </Text>
            </View>
          </View>
          <ChevronRight size={18} color={appTheme.colors.textMuted} />
        </Pressable>

        <Pressable
          onPress={() => navigation.navigate('SosContacts')}
          style={({ pressed }) => [
            styles.sectionRow,
            styles.rowBorder,
            pressed ? { opacity: 0.82 } : null,
          ]}
        >
          <View style={styles.sectionLeft}>
            <View style={[styles.sectionIconWrap, { backgroundColor: appTheme.colors.surfaceAlt }]}>
              <Users size={16} color={appTheme.colors.primary} />
            </View>
            <View>
              <Text style={[styles.sectionTitle, { color: appTheme.colors.text }]}>SOS Contacts</Text>
              <Text style={[styles.sectionSub, { color: appTheme.colors.textMuted }]}>
                Emergency contact setup for hard threshold events
              </Text>
            </View>
          </View>
          <ChevronRight size={18} color={appTheme.colors.textMuted} />
        </Pressable>

        <Pressable
          onPress={confirmLogout}
          style={({ pressed }) => [
            styles.sectionRow,
            styles.rowBorder,
            pressed ? { opacity: 0.82 } : null,
          ]}
        >
          <View style={styles.sectionLeft}>
            <View style={[styles.sectionIconWrap, { backgroundColor: appTheme.colors.surfaceAlt }]}>
              <LogOut size={16} color={appTheme.colors.danger} />
            </View>
            <View>
              <Text style={[styles.sectionTitle, { color: appTheme.colors.danger }]}>Logout</Text>
              <Text style={[styles.sectionSub, { color: appTheme.colors.textMuted }]}>
                Sign out from this device
              </Text>
            </View>
          </View>
          <ChevronRight size={18} color={appTheme.colors.textMuted} />
        </Pressable>
      </SurfaceCard>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  identity: {
    flexDirection: 'row',
    gap: 12,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 56,
    alignItems: 'center',
    justifyContent: 'center',
  },
  userText: {
    flex: 1,
    gap: 2,
  },
  name: {
    fontSize: 24,
  },
  meta: {
    fontSize: 13,
  },
  sections: {
    paddingVertical: 2,
    paddingHorizontal: 0,
    gap: 0,
  },
  sectionRow: {
    minHeight: 66,
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  rowBorder: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(120, 120, 120, 0.28)',
  },
  sectionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  sectionIconWrap: {
    width: 30,
    height: 30,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  sectionSub: {
    fontSize: 12,
  },
});
