const appJson = require('./app.json');

// scheme "trampofeito" (app.json) registra deep link em iOS e Android.
// Android: intentFilters garantem que trampofeito://login/callback?code=... (igual ao Supabase) chegue com a query.
// iOS: Expo usa o scheme no Info.plist; o callback OAuth funciona com o mesmo fluxo.
// Teclado: Android usa softwareKeyboardLayoutMode; iOS usa KeyboardAvoidingView no _layout.tsx
module.exports = () => ({
  expo: {
    ...appJson.expo,
    ios: {
      ...appJson.expo.ios,
      usesAppleSignIn: true,
    },
    plugins: [...(appJson.expo.plugins || []), 'expo-apple-authentication'],
    android: {
      ...appJson.expo.android,
      softwareKeyboardLayoutMode: 'resize',
      intentFilters: [
        {
          action: 'VIEW',
          data: [{ scheme: 'trampofeito', host: 'login', pathPrefix: '/callback' }],
          category: ['BROWSABLE', 'DEFAULT'],
        },
      ],
    },
    extra: {
      ...appJson.expo.extra,
    },
  },
});
