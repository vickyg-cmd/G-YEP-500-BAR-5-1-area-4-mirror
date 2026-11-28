import { useState } from 'react';
import { Button, StyleSheet, Text, TextInput, View } from 'react-native';
import { api } from '../api/client';
import { t } from '../i18n';
import { storage } from '../storage';

type Props = { onLoggedIn: () => void };

export function LoginScreen({ onLoggedIn }: Props) {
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
      const status = (e as { status?: number }).status;
      setError(status === 401 ? t.login.error : t.error.network);
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={styles.screen}>
      <Text style={styles.title}>{t.login.title}</Text>
      <TextInput
        style={styles.input}
        value={email}
        onChangeText={setEmail}
        placeholder={t.login.email}
        autoCapitalize="none"
        keyboardType="email-address"
        accessibilityLabel={t.login.email}
      />
      <TextInput
        style={styles.input}
        value={password}
        onChangeText={setPassword}
        placeholder={t.login.password}
        secureTextEntry
        accessibilityLabel={t.login.password}
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <Button title={t.login.submit} onPress={login} disabled={loading} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, padding: 24, justifyContent: 'center', gap: 12 },
  title: { fontSize: 22, fontWeight: 'bold', marginBottom: 8 },
  input: { borderWidth: 1, borderColor: '#ccc', borderRadius: 6, padding: 10, fontSize: 16 },
  error: { color: '#c00', fontSize: 14 },
});
