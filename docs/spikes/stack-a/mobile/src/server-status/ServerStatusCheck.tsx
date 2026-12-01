import { useState } from 'react';
import { Button, StyleSheet, Text, TextInput, View } from 'react-native';
import { askServerStatus, Status } from './ask-server-status';

export function ServerStatusCheck() {
  const [serverAddress, setServerAddress] = useState('');
  const [status, setStatus] = useState<Status>('not checked');

  async function checkServer() {
    setStatus('checking');
    setStatus(await askServerStatus(serverAddress));
  }

  return (
    <View style={styles.form}>
      <Text>Server address</Text>
      <TextInput
        style={styles.input}
        value={serverAddress}
        onChangeText={setServerAddress}
        placeholder="http://192.168.1.10:8080"
        accessibilityLabel="Server address"
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="url"
      />
      <Button title="Check" onPress={checkServer} />
      <Text accessibilityLiveRegion="polite">Server: {status}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: 12, width: '80%' },
  input: { borderWidth: 1, borderRadius: 4, padding: 8 },
});
