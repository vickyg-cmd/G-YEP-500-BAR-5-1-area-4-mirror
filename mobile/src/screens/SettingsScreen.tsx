import { useEffect, useState } from 'react';
import { Button, StyleSheet, Text, TextInput, View } from 'react-native';
import { t } from '../i18n';
import { storage } from '../storage';

type Props = { onSaved: () => void };

export function SettingsScreen({ onSaved }: Props) {
  const [address, setAddress] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    storage.getServerAddress().then((v) => setAddress(v ?? ''));
  }, []);

  async function save() {
    await storage.setServerAddress(address.trim());
    setSaved(true);
    setTimeout(onSaved, 600);
  }

  return (
    <View style={styles.screen}>
      <Text style={styles.title}>{t.settings.title}</Text>
      <Text style={styles.label}>{t.settings.label}</Text>
      <TextInput
        style={styles.input}
        value={address}
        onChangeText={(v) => { setAddress(v); setSaved(false); }}
        placeholder={t.settings.placeholder}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="url"
        accessibilityLabel={t.settings.label}
      />
      <Button title={saved ? t.settings.saved : t.settings.save} onPress={save} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, padding: 24, justifyContent: 'center', gap: 12 },
  title: { fontSize: 22, fontWeight: 'bold', marginBottom: 8 },
  label: { fontSize: 14, color: '#555' },
  input: { borderWidth: 1, borderColor: '#ccc', borderRadius: 6, padding: 10, fontSize: 16 },
});
