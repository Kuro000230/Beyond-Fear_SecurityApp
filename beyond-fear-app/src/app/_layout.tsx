import { DMSans_400Regular } from '@expo-google-fonts/dm-sans/400Regular';
import { DMSans_600SemiBold } from '@expo-google-fonts/dm-sans/600SemiBold';
import { DMSans_700Bold } from '@expo-google-fonts/dm-sans/700Bold';
import { Manrope_600SemiBold } from '@expo-google-fonts/manrope/600SemiBold';
import { Manrope_700Bold } from '@expo-google-fonts/manrope/700Bold';
import { QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import { SplashScreen, Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { useOpenNewAlerts } from '@/features/alerts';
import { restoreContacts } from '@/features/contacts';
import { useRingFakeCall } from '@/features/fake-call';
import { restoreJourney, useJourneyLocation } from '@/features/journey';
import { restoreSession, useSession } from '@/features/session';
import { useSosLocation } from '@/features/sos';
import { queryClient, watchAppFocus } from '@/lib/query';
import { colors, fonts, text } from '@/theme';

SplashScreen.preventAutoHideAsync();

const header = { headerShown: true, headerBackButtonDisplayMode: 'minimal' } as const;

export default function RootLayout() {
  const status = useSession((state) => state.status);

  useEffect(() => watchAppFocus(), []);
  useEffect(() => void restoreSession().then(() => Promise.all([restoreContacts(), restoreJourney()])), []);

  const [fontsLoaded, fontError] = useFonts({
    DMSans_400Regular,
    DMSans_600SemiBold,
    DMSans_700Bold,
    Manrope_600SemiBold,
    Manrope_700Bold,
  });
  // If a font fails, the app still opens, with the phone's own font.
  const ready = status !== 'loading' && (fontsLoaded || fontError !== null);
  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;
  return (
    <QueryClientProvider client={queryClient}>
      <StatusBar style="dark" />
      {status === 'signedIn' ? <SafetyWatch /> : null}
      <Stack
        screenOptions={{
          headerShown: false,
          headerTintColor: colors.text,
          headerTitleStyle: { color: colors.text, fontFamily: fonts.strong, fontSize: text.body.fontSize + 2 },
          headerStyle: { backgroundColor: colors.surface },
          headerShadowVisible: false,
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Protected guard={status === 'signedIn'} redirectTo="login">
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="sos" options={{ ...header, title: '' }} />
          <Stack.Screen name="sos-active" options={{ ...header, title: '' }} />
          <Stack.Screen name="sos-history" options={{ ...header, title: 'SOS history' }} />
          <Stack.Screen name="emergency-call" options={{ ...header, title: '' }} />
          <Stack.Screen name="fake-call" options={{ ...header, title: '' }} />
          <Stack.Screen name="call" options={{ gestureEnabled: false, animation: 'fade' }} />
          <Stack.Screen name="journey" options={{ ...header, title: '' }} />
          <Stack.Screen name="report" options={{ ...header, title: '' }} />
          <Stack.Screen name="shared-journey/[id]" options={{ ...header, title: 'Shared journey' }} />
          <Stack.Screen name="alert/[id]" options={{ ...header, title: 'SOS alert' }} />
          <Stack.Screen name="contact/new" options={{ ...header, title: 'Add a contact' }} />
          <Stack.Screen name="contact/[id]" options={{ ...header, title: 'Contact' }} />
          <Stack.Screen name="enter-code" options={{ ...header, title: 'Enter a code' }} />
          <Stack.Screen name="edit-profile" options={{ ...header, title: 'Edit profile' }} />
        </Stack.Protected>
        <Stack.Protected guard={status === 'signedOut'} redirectTo="(tabs)">
          <Stack.Screen name="login" />
          <Stack.Screen name="register" />
        </Stack.Protected>
      </Stack>
    </QueryClientProvider>
  );
}

/** Runs on every screen: sends this user's location during an SOS or a journey, watches for alerts, and rings the fake call. */
function SafetyWatch() {
  useSosLocation();
  useJourneyLocation();
  useOpenNewAlerts();
  useRingFakeCall();
  return null;
}
