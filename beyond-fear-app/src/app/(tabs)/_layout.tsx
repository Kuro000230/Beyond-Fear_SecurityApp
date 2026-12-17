import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, type IconName } from '@/components/Icon';
import { colors, fonts, radius } from '@/theme';

const tabs: { name: string; title: string; icon: IconName }[] = [
  { name: 'index', title: 'Home', icon: 'home' },
  { name: 'contacts', title: 'Circle', icon: 'users' },
  { name: 'community', title: 'Community', icon: 'message-circle' },
  { name: 'profile', title: 'Profile', icon: 'user' },
];

export default function TabsLayout() {
  const { bottom } = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: colors.background },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarActiveBackgroundColor: colors.primarySoft,
        tabBarLabelPosition: 'below-icon',
        tabBarLabelStyle: { fontFamily: fonts.strong, fontSize: 12, lineHeight: 16 },
        tabBarItemStyle: {
          marginVertical: 5,
          marginHorizontal: 2,
          paddingHorizontal: 0,
          borderRadius: radius.md,
          overflow: 'hidden',
        },
        tabBarStyle: {
          height: 64 + bottom,
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          elevation: 0,
        },
      }}
    >
      {tabs.map(({ name, title, icon }) => (
        <Tabs.Screen
          key={name}
          name={name}
          options={{
            title,
            tabBarIcon: ({ focused }) => <Icon name={icon} size={19} color={focused ? 'primary' : 'textMuted'} />,
          }}
        />
      ))}
    </Tabs>
  );
}
