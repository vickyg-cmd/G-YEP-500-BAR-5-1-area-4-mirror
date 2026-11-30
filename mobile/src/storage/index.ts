import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY_SERVER = 'server_address';
const KEY_TOKEN = 'session_token';

export const storage = {
  getServerAddress: () => AsyncStorage.getItem(KEY_SERVER),
  setServerAddress: (url: string) => AsyncStorage.setItem(KEY_SERVER, url),
  getToken: () => AsyncStorage.getItem(KEY_TOKEN),
  setToken: (token: string) => AsyncStorage.setItem(KEY_TOKEN, token),
  clearToken: () => AsyncStorage.removeItem(KEY_TOKEN),
};
