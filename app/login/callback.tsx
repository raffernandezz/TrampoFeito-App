import { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, AppState } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Linking } from 'react-native';
import * as ExpoLinking from 'expo-linking';
import { supabase } from '@/utils/supabase';
import { ensureUserInDatabase, extractCodeFromRedirectUrl } from '@/services/auth';

const CALLBACK_PATH = 'login/callback';

function getCodeFromUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  const fromRegex = extractCodeFromRedirectUrl(url);
  if (fromRegex) return fromRegex;
  try {
    const parsed = ExpoLinking.parse(url);
    const code = parsed.queryParams?.code;
    return typeof code === 'string' ? code : Array.isArray(code) ? code[0] ?? null : null;
  } catch {
    return null;
  }
}

/** Extrai access_token e refresh_token da URL (query ou hash). Supabase pode redirecionar com tokens no mobile. */
function getTokensFromUrl(url: string | null | undefined): { access_token: string; refresh_token: string } | null {
  if (!url) return null;
  try {
    const parsed = ExpoLinking.parse(url);
    const q = parsed.queryParams || {};
    const first = (v: unknown) => (Array.isArray(v) ? v[0] : v);
    const access_token = first(q.access_token) as string | undefined;
    const refresh_token = first(q.refresh_token) as string | undefined;
    if (access_token && refresh_token) return { access_token, refresh_token };
    const hashIdx = url.indexOf('#');
    if (hashIdx >= 0) {
      const hash = url.slice(hashIdx + 1);
      const matchAccess = hash.match(/access_token=([^&]+)/);
      const matchRefresh = hash.match(/refresh_token=([^&]+)/);
      if (matchAccess?.[1] && matchRefresh?.[1])
        return { access_token: decodeURIComponent(matchAccess[1]), refresh_token: decodeURIComponent(matchRefresh[1]) };
    }
  } catch {}
  return null;
}

export default function LoginCallback() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const hasProcessed = useRef(false);
  const [initialUrlReady, setInitialUrlReady] = useState(false);
  const [initialUrl, setInitialUrl] = useState<string | null>(null);
  const [urlFromEvent, setUrlFromEvent] = useState<string | null>(null);

  // iOS e Android: getInitialURL pode atrasar; retries ajudam em ambos. Linking.addEventListener('url') cobre quando o app já está aberto.
  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      let url = await Linking.getInitialURL();
      if (!cancelled) setInitialUrl((u) => u || url || null);
      const delays = [200, 600, 1200, 2500];
      for (const ms of delays) {
        if (cancelled) return;
        await new Promise((r) => setTimeout(r, ms));
        if (cancelled) return;
        const retryUrl = await Linking.getInitialURL();
        if (retryUrl && !cancelled) setInitialUrl(retryUrl);
      }
      if (!cancelled) setInitialUrlReady(true);
    };
    run().catch(() => setInitialUrlReady(true));
    return () => { cancelled = true; };
  }, []);

  // Quando o app volta ao foco (ex.: usuário voltou do navegador), tentar pegar a URL de novo
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        Linking.getInitialURL().then((url) => {
          if (url && url.includes(CALLBACK_PATH)) setInitialUrl((u) => u || url);
        });
      }
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    const sub = Linking.addEventListener('url', (event) => {
      if (event.url && event.url.includes(CALLBACK_PATH)) {
        setUrlFromEvent(event.url);
      }
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (!initialUrlReady) return;
    handleAuthCallback(initialUrl, urlFromEvent);
  }, [initialUrlReady, initialUrl, urlFromEvent]);

  const handleAuthCallback = async (urlFromInitial?: string | null, urlFromLink?: string | null) => {
    if (hasProcessed.current) return;

    try {
      await new Promise((r) => setTimeout(r, 200));

      const error = params.error as string | undefined;
      if (error) {
        hasProcessed.current = true;
        router.replace('/signin?error=' + encodeURIComponent(error));
        return;
      }

      // 1) Tentar sessão por tokens na URL (fluxo mobile do Supabase)
      const firstParam = (p: unknown) => (Array.isArray(p) ? p[0] : p);
      const tokensFromParams =
        firstParam(params.access_token) && firstParam(params.refresh_token)
          ? {
              access_token: String(firstParam(params.access_token)),
              refresh_token: String(firstParam(params.refresh_token)),
            }
          : null;
      const tokensFromUrl =
        getTokensFromUrl(urlFromLink) || getTokensFromUrl(urlFromInitial) || tokensFromParams;

      if (tokensFromUrl) {
        hasProcessed.current = true;
        const { error: sessionError } = await supabase.auth.setSession({
          access_token: tokensFromUrl.access_token,
          refresh_token: tokensFromUrl.refresh_token,
        });
        if (sessionError) {
          router.replace('/signin?error=auth_exchange_error');
          return;
        }
        await ensureUserInDatabase();
        router.replace('/(tabs)/');
        return;
      }

      // 2) Fluxo por code (exchangeCodeForSession)
      let code = (params.code as string) || null;
      if (!code && typeof params.redirect_url === 'string') {
        try {
          code = getCodeFromUrl(decodeURIComponent(params.redirect_url));
        } catch {}
      }
      if (!code && urlFromLink) code = getCodeFromUrl(urlFromLink);
      if (!code && urlFromInitial) code = getCodeFromUrl(urlFromInitial);
      if (!code) {
        setTimeout(() => {
          if (!hasProcessed.current) {
            hasProcessed.current = true;
            router.replace('/signin?error=no_code');
          }
        }, 10000);
        return;
      }

      hasProcessed.current = true;

      const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
      if (exchangeError) {
        router.replace('/signin?error=auth_exchange_error');
        return;
      }

      await new Promise((r) => setTimeout(r, 150));
      const { data } = await supabase.auth.getSession();

      if (data.session) {
        await ensureUserInDatabase();
        router.replace('/(tabs)/');
      } else {
        router.replace('/signin?error=no_session');
      }
    } catch (err) {
      hasProcessed.current = true;
      router.replace('/signin?error=unexpected_error');
    }
  };

  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color="#ee4c58" />
      <Text style={styles.text}>Processando autenticação...</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 16,
  },
  text: {
    fontSize: 16,
    color: '#666',
  },
});
