import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Button, Field, Screen, type Tab, textStyles } from '../components/ui';
import { type Language, useLanguage, useT } from '../i18n';
import { storage } from '../storage';
import { colors, fonts, radius } from '../theme';

type Props = {
  onSaved: () => void;
  onBack?: () => void;
  /** Present only when logged in. */
  onTab?: (tab: Tab) => void;
  onLogout?: () => void;
};

const LANGUAGES: [Language, string][] = [
  ['en', 'English'],
  ['es', 'Español'],
];

export function SettingsScreen({ onSaved, onBack, onTab, onLogout }: Props) {
  const t = useT();
  const { language, setLanguage } = useLanguage();
  const [address, setAddress] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    storage.getServerAddress().then((v) => setAddress(v ?? ''));
  }, []);

  async function save() {
    await storage.setServerAddress(address.trim().replace(/\/+$/, ''));
    setSaved(true);
    setTimeout(onSaved, 600);
  }

  return (
    <Screen title={t.settings.title} onBack={onBack} tab={onTab ? 'settings' : undefined} onTab={onTab}>
      <Field
        label={t.settings.label}
        value={address}
        onChangeText={(v) => {
          setAddress(v);
          setSaved(false);
        }}
        placeholder={t.settings.placeholder}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="url"
      />
      <Text style={styles.label}>{t.settings.language}</Text>
      <View style={styles.languages} accessibilityRole="radiogroup">
        {LANGUAGES.map(([code, name]) => (
          <Pressable
            key={code}
            onPress={() => setLanguage(code)}
            accessibilityRole="radio"
            accessibilityState={{ checked: language === code }}
            accessibilityLanguage={code}
            style={[styles.language, language === code && styles.chosen]}
          >
            <Text style={textStyles.strong}>{name}</Text>
          </Pressable>
        ))}
      </View>
      <Button label={saved ? t.settings.saved : t.settings.save} onPress={save} disabled={!address.trim()} />
      {onLogout && <Button label={t.workflows.logout} onPress={onLogout} kind="secondary" />}
    </Screen>
  );
}

const styles = StyleSheet.create({
  label: { fontFamily: fonts.medium, fontSize: 14, color: colors.text },
  languages: { flexDirection: 'row', gap: 8 },
  language: {
    flex: 1,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.full,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
  },
  chosen: { backgroundColor: colors.primary, borderColor: colors.text },
});
