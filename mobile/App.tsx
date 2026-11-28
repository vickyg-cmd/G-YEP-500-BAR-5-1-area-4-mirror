import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { LoginScreen } from './src/screens/LoginScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { WorkflowsScreen } from './src/screens/WorkflowsScreen';
import { storage } from './src/storage';

type Screen = 'loading' | 'settings' | 'login' | 'workflows';

export default function App() {
  const [screen, setScreen] = useState<Screen>('loading');

  useEffect(() => { init(); }, []);

  async function init() {
    const address = await storage.getServerAddress();
    if (!address) return setScreen('settings');
    const token = await storage.getToken();
    setScreen(token ? 'workflows' : 'login');
  }

  if (screen === 'loading') {
    return <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}><ActivityIndicator /></View>;
  }
  if (screen === 'settings') {
    return <SettingsScreen onSaved={() => setScreen('login')} />;
  }
  if (screen === 'login') {
    return <LoginScreen onLoggedIn={() => setScreen('workflows')} />;
  }
  return (
    <WorkflowsScreen
      onLogout={() => setScreen('login')}
      onSettings={() => setScreen('settings')}
    />
  );
}
