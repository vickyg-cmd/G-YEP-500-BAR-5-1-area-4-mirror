import { useEffect, useState } from 'react';
import { Button, FlatList, StyleSheet, Text, View } from 'react-native';
import { type Workflow, api } from '../api/client';
import { t } from '../i18n';
import { storage } from '../storage';

type Props = { onLogout: () => void; onSettings: () => void };

export function WorkflowsScreen({ onLogout, onSettings }: Props) {
  const [workflows, setWorkflows] = useState<Workflow[]>([]);
  const [error, setError] = useState('');

  useEffect(() => { load(); }, []);

  async function load() {
    setError('');
    try {
      setWorkflows(await api.workflows());
    } catch {
      setError(t.error.network);
    }
  }

  async function logout() {
    await storage.clearToken();
    onLogout();
  }

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <Text style={styles.title}>{t.workflows.title}</Text>
        <View style={styles.actions}>
          <Button title={t.workflows.settings} onPress={onSettings} />
          <Button title={t.workflows.logout} onPress={logout} />
        </View>
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <FlatList
        data={workflows}
        keyExtractor={(w) => w.id}
        ListEmptyComponent={<Text style={styles.empty}>{t.workflows.empty}</Text>}
        renderItem={({ item }) => (
          <View style={styles.row}>
            <Text style={styles.name}>{item.name}</Text>
            <Text style={[styles.status, item.enabled ? styles.enabled : styles.disabled]}>
              {item.enabled ? t.workflows.enabled : t.workflows.disabled}
            </Text>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, padding: 24, paddingTop: 60 },
  header: { marginBottom: 16 },
  title: { fontSize: 22, fontWeight: 'bold' },
  actions: { flexDirection: 'row', gap: 8, marginTop: 8 },
  empty: { color: '#888', marginTop: 32, textAlign: 'center' },
  error: { color: '#c00', marginBottom: 12 },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 12, borderBottomWidth: 1, borderColor: '#eee' },
  name: { fontSize: 16, flex: 1 },
  status: { fontSize: 13, fontWeight: '600' },
  enabled: { color: '#1a7a1a' },
  disabled: { color: '#888' },
});
