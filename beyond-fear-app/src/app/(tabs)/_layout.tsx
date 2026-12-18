import { Tabs } from 'expo-router';
import { PlatformPressable } from 'expo-router/react-navigation';
import { StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, type IconName } from '@/components/Icon';
import { SosTabButton } from '@/components/SosTabButton';
import { colors, fonts, radius } from '@/theme';

const tabs: { name: string; title: string; icon: IconName }[] = [
  { name: 'index', title: 'Home', icon: 'home' },
  { name: 'contacts', title: 'Circle', icon: 'users' },
  { name: 'sos-button', title: 'SOS', icon: 'alert-triangle' },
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
        // Without the usual space at the sides, "Community" is not cut off on a small phone.
        tabBarButton: ({ style, ...props }) => (
          <PlatformPressable {...props} style={[style, { paddingHorizontal: 0 }]} />
        ),
        tabBarItemStyle: {
          marginVertical: 5,
          marginHorizontal: 1,
          paddingHorizontal: 0,
          borderRadius: radius.md,
          overflow: 'hidden',
        },
        tabBarStyle: {
          height: 64 + bottom,
          paddingHorizontal: 2,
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
          options={
            name === 'sos-button'
              ? { title, tabBarButton: () => <SosTabButton />, tabBarItemStyle: styles.sosPlace }
              : {
                  title,
                  tabBarIcon: ({ focused }) => <Icon name={icon} size={19} color={focused ? 'primary' : 'textMuted'} />,
                }
          }
        />
      ))}
    </Tabs>
  );
}

const styles = StyleSheet.create({
  /** Narrower than the other tabs, and the raised circle may reach above the bar. */
  sosPlace: { flexGrow: 0, flexShrink: 0, flexBasis: 72, width: 72, marginVertical: 5, overflow: 'visible' },
});
