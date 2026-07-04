const { withAndroidManifest } = require('@expo/config-plugins');

/** @type {string[]} */
const PERMISSIONS_TO_STRIP = [
  'android.permission.SYSTEM_ALERT_WINDOW',
  'android.permission.RECORD_AUDIO',
];

/**
 * @param {import('@expo/config-plugins').ExpoConfig} config
 */
module.exports = function withAndroidStorePermissions(config) {
  return withAndroidManifest(config, (modConfig) => {
    const manifest = modConfig.modResults.manifest;
    if (!manifest) return modConfig;

    manifest.$ = manifest.$ || {};
    manifest.$['xmlns:tools'] = 'http://schemas.android.com/tools';

    const existing = manifest['uses-permission'];
    const list = Array.isArray(existing) ? existing : existing ? [existing] : [];

    for (const name of PERMISSIONS_TO_STRIP) {
      list.push({
        $: {
          'android:name': name,
          'tools:node': 'remove',
        },
      });
    }

    manifest['uses-permission'] = list;
    return modConfig;
  });
};
