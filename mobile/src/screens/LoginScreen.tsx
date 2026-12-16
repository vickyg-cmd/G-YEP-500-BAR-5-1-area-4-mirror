import { useState } from 'react';
import { Pressable, Text } from 'react-native';
import { api, statusOf } from '../api/client';
import { Button, Field, Screen, textStyles } from '../components/ui';
import { useT } from '../i18n';
import { storage } from '../storage';

type Props = { onLoggedIn: () => void; onSettings: () => void; sessionEnded: boolean };

export function LoginScreen({ onLoggedIn, onSettings, sessionEnded }: Props) {
  const t = useT();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function login() {
    setError('');
    setLoading(true);
    try {
      const { token } = await api.login(email, password);
      await storage.setToken(token);
      onLoggedIn();
    } catch (e: unknown) {
      setError(statusOf(e) === 401 ? t.login.error : t.error.network);
      setLoading(false);
    }
  }

  return (
    <Screen title={t.login.title}>
      {sessionEnded && <Text style={textStyles.body}>{t.states.sessionEnded}</Text>}
      <Field
        label={t.login.email}
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        keyboardType="email-address"
      />
      <Field
        label={t.login.password}
        value={password}
        onChangeText={setPassword}
        autoComplete="current-password"
        secureTextEntry
      />
      {error ? (
        <Text style={textStyles.error} accessibilityLiveRegion="assertive">
          {error}
        </Text>
      ) : null}
      <Button label={t.login.submit} onPress={login} disabled={loading} />
      {/* No identity provider on the server yet. */}
      <Button label={t.login.provider} kind="secondary" disabled />
      <Pressable onPress={onSettings} accessibilityRole="button">
        <Text style={textStyles.link}>{t.login.serverSettings}</Text>
      </Pressable>
    </Screen>
  );
}
