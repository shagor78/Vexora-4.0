import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.vexora.ott',
  appName: 'VEXORA',
  webDir: 'dist',
  backgroundColor: '#0A0A0D',
  server: {
    androidScheme: 'https',
    allowNavigation: ['*'],
  },
  android: {
    allowMixedContent: true,
    backgroundColor: '#0A0A0D',
    webContentsDebuggingEnabled: false,
  },
};

export default config;
