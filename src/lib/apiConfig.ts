import { Platform } from 'react-native';
import Constants from 'expo-constants';

/**
 * Dynamically resolves the backend API host for Web, Mobile Devices (Expo Go), and Emulators.
 */
export const getApiBaseUrl = (): string => {
  // 1. Web browser: Always connect via window.location.hostname
  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.location?.hostname) {
    const host = window.location.hostname;
    return `http://${host}:8000`;
  }

  // 2. Mobile (Expo Go on physical device or emulator):
  // Constants.expoConfig?.hostUri is injected by Expo Metro bundler ("<machine-ip>:<metro-port>")
  const hostUri =
    Constants.expoConfig?.hostUri ||
    (Constants as any).manifest?.debuggerHost ||
    (Constants as any).manifest2?.extra?.expoClient?.hostUri;

  if (hostUri) {
    const ip = hostUri.split(':')[0];
    if (ip && ip !== 'localhost' && ip !== '127.0.0.1') {
      return `http://${ip}:8000`;
    }
  }

  // 3. Android Emulator loopback alias for developer host machine
  if (Platform.OS === 'android') {
    return 'http://10.0.2.2:8000';
  }

  // 4. Default machine Local LAN IP
  return process.env.EXPO_PUBLIC_API_URL || 'http://192.168.0.142:8000';
};

