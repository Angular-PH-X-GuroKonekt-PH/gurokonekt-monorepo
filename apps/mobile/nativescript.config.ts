import { NativeScriptConfig } from '@nativescript/core';

export default {
  id: 'com.gurokonekt.mobile',
  appResourcesPath: 'App_Resources',
  android: {
    v8Flags: '--expose_gc',
    markingMode: 'none',
    codeCache: true,
    suppressCallJSMethodExceptions: false,
  },
  ios: {
    discardUncaughtJsExceptions: false,
  },
  appPath: 'src',
  // Tailwind is wired manually in webpack.config.js (root has Tailwind v4)
  tailwind: { autoload: false },
} as NativeScriptConfig & { tailwind: { autoload: boolean } };
