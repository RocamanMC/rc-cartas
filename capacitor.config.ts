import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.rocaman.cartasrc',
  appName: 'CartasRC',
  webDir: 'dist',
  android: {
    backgroundColor: '#072415',
  },
  plugins: {
    AdMob: {
      // Configuración opcional del plugin AdMob
    },
  },
};

export default config;
