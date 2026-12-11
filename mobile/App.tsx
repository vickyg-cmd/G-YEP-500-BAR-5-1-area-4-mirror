import {
  BricolageGrotesque_400Regular,
  BricolageGrotesque_500Medium,
  BricolageGrotesque_600SemiBold,
  BricolageGrotesque_700Bold,
  useFonts,
} from '@expo-google-fonts/bricolage-grotesque';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, BackHandler, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { api, type Run, type Workflow } from './src/api/client';
import type { Tab } from './src/components/ui';
import { LanguageProvider } from './src/i18n';
import { LoginScreen } from './src/screens/LoginScreen';
import { RunScreen } from './src/screens/RunScreen';
import { RunsScreen } from './src/screens/RunsScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { WorkflowsScreen } from './src/screens/WorkflowsScreen';
import { storage } from './src/storage';
import { colors } from './src/theme';

type Screen =
  | { name: 'loading' }
  /** Before logging in. */
  | { name: 'server' }
  | { name: 'login'; sessionEnded?: boolean }
  /** Logged in. */
  | { name: 'workflows' }
  | { name: 'settings' }
  | { name: 'runs'; workflow: Workflow }
  | { name: 'run'; workflow: Workflow; run: Run };

export default function App() {
  const [fontsLoaded, fontError] = useFonts({
    BricolageGrotesque_400Regular,
    BricolageGrotesque_500Medium,
    BricolageGrotesque_600SemiBold,
    BricolageGrotesque_700Bold,
  });
  const [screen, setScreen] = useState<Screen>({ name: 'loading' });

  useEffect(() => {
    async function init() {
      const address = await storage.getServerAddress();
      if (!address) return setScreen({ name: 'server' });
      const token = await storage.getToken();
      setScreen(token ? { name: 'workflows' } : { name: 'login' });
    }
    void init();
  }, []);

  // The back button of Android goes where the arrow of the screen goes.
  useEffect(() => {
    const listener = BackHandler.addEventListener('hardwareBackPress', () => {
      if (screen.name === 'run') setScreen({ name: 'runs', workflow: screen.workflow });
      else if (screen.name === 'runs' || screen.name === 'settings') setScreen({ name: 'workflows' });
      else if (screen.name === 'server') setScreen({ name: 'login' });
      else return false;
      return true;
    });
    return () => listener.remove();
  }, [screen]);

  const sessionEnded = useCallback(() => {
    void storage.clearToken();
    setScreen({ name: 'login', sessionEnded: true });
  }, []);

  async function logout() {
    // The app forgets the session even if the server cannot be reached.
    await api.logout().catch(() => undefined);
    await storage.clearToken();
    setScreen({ name: 'login' });
  }

  const openTab = (tab: Tab) => setScreen(tab === 'settings' ? { name: 'settings' } : { name: 'workflows' });

  function page() {
    switch (screen.name) {
      case 'loading':
        return null;
      case 'server':
        return <SettingsScreen onSaved={() => setScreen({ name: 'login' })} />;
      case 'login':
        return (
          <LoginScreen
            sessionEnded={screen.sessionEnded ?? false}
            onLoggedIn={() => setScreen({ name: 'workflows' })}
            onSettings={() => setScreen({ name: 'server' })}
          />
        );
      case 'workflows':
        return (
          <WorkflowsScreen
            onOpen={(workflow) => setScreen({ name: 'runs', workflow })}
            onTab={openTab}
            onSessionEnded={sessionEnded}
          />
        );
      case 'settings':
        return (
          <SettingsScreen
            onSaved={() => setScreen({ name: 'workflows' })}
            onTab={openTab}
            onLogout={logout}
          />
        );
      case 'runs':
        return (
          <RunsScreen
            workflow={screen.workflow}
            onBack={() => setScreen({ name: 'workflows' })}
            onOpen={(run) => setScreen({ name: 'run', workflow: screen.workflow, run })}
            onSessionEnded={sessionEnded}
          />
        );
      case 'run':
        return (
          <RunScreen run={screen.run} onBack={() => setScreen({ name: 'runs', workflow: screen.workflow })} />
        );
    }
  }

  // If the font cannot load, the app still works with the system's.
  if (screen.name === 'loading' || (!fontsLoaded && !fontError)) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.page }}>
        <ActivityIndicator color={colors.text} />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <LanguageProvider>
        <StatusBar style="dark" />
        {page()}
      </LanguageProvider>
    </SafeAreaProvider>
  );
}
