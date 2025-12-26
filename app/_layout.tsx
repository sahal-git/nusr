import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFrameworkReady } from '@/hooks/useFrameworkReady';
import { UserProvider, useUser } from '@/contexts/UserContext';
import AuthScreen from './auth';
import SplashScreen from '@/components/SplashScreen';

function RootNavigator() {
  const { session, loading } = useUser();

  if (loading) {
    return <SplashScreen />;
  }

  if (!session) {
    return <AuthScreen />;
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="+not-found" />
    </Stack>
  );
}

export default function RootLayout() {
  useFrameworkReady();

  return (
    <UserProvider>
      <RootNavigator />
      <StatusBar style="auto" />
    </UserProvider>
  );
}
