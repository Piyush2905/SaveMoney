import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import {
  ChartNoAxesCombined,
  CircleUserRound,
  House,
  Receipt,
  Target,
} from 'lucide-react-native';
import { useAppTheme } from '../hooks/useAppTheme';
import { AlertsScreen } from '../screens/alerts/AlertsScreen';
import { CsvImportScreen } from '../screens/expenses/CsvImportScreen';
import { ExpenseFormScreen } from '../screens/expenses/ExpenseFormScreen';
import { ExpensesScreen } from '../screens/expenses/ExpensesScreen';
import { GoalFormScreen } from '../screens/goals/GoalFormScreen';
import { GoalsScreen } from '../screens/goals/GoalsScreen';
import { HomeScreen } from '../screens/home/HomeScreen';
import { PlanScreen } from '../screens/plan/PlanScreen';
import { ProfileScreen } from '../screens/profile/ProfileScreen';
import { SettingsScreen } from '../screens/profile/SettingsScreen';
import { SosContactsScreen } from '../screens/profile/SosContactsScreen';
import {
  ExpensesStackParamList,
  GoalsStackParamList,
  HomeStackParamList,
  MainTabParamList,
  PlanStackParamList,
  ProfileStackParamList,
} from '../types/navigation';

const Tab = createBottomTabNavigator<MainTabParamList>();
const HomeStack = createNativeStackNavigator<HomeStackParamList>();
const GoalsStack = createNativeStackNavigator<GoalsStackParamList>();
const ExpensesStack = createNativeStackNavigator<ExpensesStackParamList>();
const PlanStack = createNativeStackNavigator<PlanStackParamList>();
const ProfileStack = createNativeStackNavigator<ProfileStackParamList>();

const HomeStackNavigator = () => (
  <HomeStack.Navigator screenOptions={{ headerShown: false }}>
    <HomeStack.Screen name="Home" component={HomeScreen} />
  </HomeStack.Navigator>
);

const GoalsStackNavigator = () => (
  <GoalsStack.Navigator screenOptions={{ headerShown: false }}>
    <GoalsStack.Screen name="GoalsList" component={GoalsScreen} />
    <GoalsStack.Screen name="GoalForm" component={GoalFormScreen} />
  </GoalsStack.Navigator>
);

const ExpensesStackNavigator = () => (
  <ExpensesStack.Navigator screenOptions={{ headerShown: false }}>
    <ExpensesStack.Screen name="ExpensesList" component={ExpensesScreen} />
    <ExpensesStack.Screen name="ExpenseForm" component={ExpenseFormScreen} />
    <ExpensesStack.Screen name="CsvImport" component={CsvImportScreen} />
  </ExpensesStack.Navigator>
);

const PlanStackNavigator = () => (
  <PlanStack.Navigator screenOptions={{ headerShown: false }}>
    <PlanStack.Screen name="Plan" component={PlanScreen} />
  </PlanStack.Navigator>
);

const ProfileStackNavigator = () => (
  <ProfileStack.Navigator screenOptions={{ headerShown: false }}>
    <ProfileStack.Screen name="Profile" component={ProfileScreen} />
    <ProfileStack.Screen name="Settings" component={SettingsScreen} />
    <ProfileStack.Screen name="Alerts" component={AlertsScreen} />
    <ProfileStack.Screen name="SosContacts" component={SosContactsScreen} />
  </ProfileStack.Navigator>
);

export const MainTabs = () => {
  const { appTheme } = useAppTheme();

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: appTheme.colors.surface,
          borderTopColor: appTheme.colors.border,
          height: 64,
          paddingBottom: 8,
          paddingTop: 8,
        },
        tabBarActiveTintColor: appTheme.colors.primary,
        tabBarInactiveTintColor: appTheme.colors.textMuted,
        tabBarLabelStyle: {
          fontFamily: appTheme.typography.body,
          fontSize: 11,
        },
      }}
    >
      <Tab.Screen
        name="HomeTab"
        component={HomeStackNavigator}
        options={{
          title: 'Home',
          tabBarIcon: ({ color, size }) => <House color={color} size={size} />,
        }}
      />
      <Tab.Screen
        name="GoalsTab"
        component={GoalsStackNavigator}
        options={{
          title: 'Goals',
          tabBarIcon: ({ color, size }) => <Target color={color} size={size} />,
        }}
      />
      <Tab.Screen
        name="ExpensesTab"
        component={ExpensesStackNavigator}
        options={{
          title: 'Expenses',
          tabBarIcon: ({ color, size }) => <Receipt color={color} size={size} />,
        }}
      />
      <Tab.Screen
        name="PlanTab"
        component={PlanStackNavigator}
        options={{
          title: 'Plan',
          tabBarIcon: ({ color, size }) => <ChartNoAxesCombined color={color} size={size} />,
        }}
      />
      <Tab.Screen
        name="ProfileTab"
        component={ProfileStackNavigator}
        options={{
          title: 'Profile',
          popToTopOnBlur: true,
          tabBarIcon: ({ color, size }) => <CircleUserRound color={color} size={size} />,
        }}
      />
    </Tab.Navigator>
  );
};
