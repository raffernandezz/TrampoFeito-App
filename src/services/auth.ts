import { supabase, supabaseUrl } from '@/utils/supabase';
import { TUserProfile } from '@/core/schemas/user.dto';
import { Platform, Linking } from 'react-native';
import Constants from 'expo-constants';
import * as AuthSession from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';
import { generateNonce } from '@/lib/utils';

let AppleAuthentication: typeof import('expo-apple-authentication') | null = null;
if (Platform.OS === 'ios') {
  try {
    AppleAuthentication = require('expo-apple-authentication');
  } catch {
    // expo-apple-authentication só existe no iOS
  }
}

const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || '';
const isExpoGo = Constants.executionEnvironment === 'storeClient';
let GoogleSignin: any = null;
let statusCodes: any = null;

if (!isExpoGo) {
  try {
    const googleSignInModule = require('@react-native-google-signin/google-signin');
    GoogleSignin = googleSignInModule.GoogleSignin;
    statusCodes = googleSignInModule.statusCodes;
  } catch (error) {
    console.warn('Google Sign-In nativo não disponível, usando OAuth web');
  }
}

WebBrowser.maybeCompleteAuthSession();

/**
 * Chama a Edge Function ensure-user no backend (usa service role).
 * Use quando o INSERT direto no app falhar (ex.: RLS bloqueando login com Apple).
 * nameFromProvider: nome vindo do provedor (ex.: Apple givenName + familyName) para preencher o perfil.
 */
export async function ensureUserViaApi(nameFromProvider?: string): Promise<boolean> {
  try {
    const body = nameFromProvider?.trim() ? { name: nameFromProvider.trim() } : undefined;
    const { data, error } = await supabase.functions.invoke('ensure-user', { body });
    if (error) {
      console.warn('ensureUserViaApi error:', error);
      return false;
    }
    return data?.ok === true;
  } catch (e) {
    console.warn('ensureUserViaApi:', e);
    return false;
  }
}

/**
 * preferredName: use quando tiver o nome do provedor (ex.: Apple) para evitar "undefined" ou ordem errada.
 */
export async function ensureUserInDatabase(preferredName?: string): Promise<boolean> {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return false;

    const { data: existingByAuthId } = await supabase
      .from('users')
      .select('id,name')
      .eq('auth_id', user.id)
      .maybeSingle();

    if (existingByAuthId) {
      const badName = /^auth_[0-9a-f-]{36}$/i.test((existingByAuthId.name || '').trim());
      if (preferredName?.trim() && !preferredName.includes('undefined') && badName) {
        await supabase.from('users').update({ name: preferredName.trim() }).eq('auth_id', user.id);
      }
      return true;
    }

    const isPlaceholderEmail = (e: string) => !e || e.endsWith('@trampofeito.placeholder');
    const emailForName = (user.email || '').trim();
    const nameFromEmail = !isPlaceholderEmail(emailForName) ? emailForName.split('@')[0] : undefined;
    const name =
      (preferredName && preferredName.trim() && !preferredName.includes('undefined')) ||
      user.user_metadata?.full_name ||
      user.user_metadata?.name ||
      [user.user_metadata?.given_name, user.user_metadata?.family_name].filter(Boolean).join(' ').trim() ||
      nameFromEmail ||
      'Usuário';
    const rawEmail = (user.email || user.user_metadata?.email || '').trim().toLowerCase();
    const email = rawEmail || `auth_${user.id}@trampofeito.placeholder`;

    const { data: existingByEmail } = await supabase
      .from('users')
      .select('id')
      .eq('email', email)
      .maybeSingle();

    if (existingByEmail) {
      const { error: updateError } = await supabase
        .from('users')
        .update({
          auth_id: user.id,
          name: name || undefined,
        })
        .eq('id', existingByEmail.id);
      if (updateError) {
        console.error('Erro ao vincular conta ao Google:', updateError);
        return false;
      }
      return true;
    }

    const { error } = await supabase.from('users').insert({
      auth_id: user.id,
      name,
      email,
      cpf: '',
      date_of_birth: null,
      cep: '',
      street: '',
      neighborhood: '',
      city: '',
      state: '',
    });

    if (error) {
      console.error('Erro ao criar usuário na tabela users:', error);
      return false;
    }
    return true;
  } catch (e) {
    console.error('ensureUserInDatabase:', e);
    return false;
  }
}

export const signInWithEmail = async (formData: {
  email: string;
  password: string;
}) => {
  const { email, password } = formData;
  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    console.error('Erro ao fazer login:', error.message);
    return { error: error.message };
  }

  await ensureUserInDatabase();
  return { error: null };
};

/**
 * Login com Apple (apenas iOS, nativo). Requer:
* - Supabase: Authentication → Providers → Apple → Client ID = com.trampofeito.ios (igual ao Bundle ID iOS).
  *   Se aparecer "unacceptable audience in id_token", confira que o Client ID aceito é com.trampofeito.ios.
 * - Apple Developer: App ID com capability Sign in with Apple.
 */
export const signInWithApple = async (): Promise<{ error: string | null }> => {
  if (Platform.OS !== 'ios' || !AppleAuthentication) {
    return { error: 'Login com Apple não disponível neste dispositivo' };
  }

  try {
    const [rawNonce, hashedNonce] = await generateNonce();

    const credential = await AppleAuthentication.signInAsync({
      requestedScopes: [
        AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
        AppleAuthentication.AppleAuthenticationScope.EMAIL,
      ],
      nonce: hashedNonce,
    });

    const identityToken = credential.identityToken;
    if (!identityToken) {
      return { error: 'Não foi possível obter o token da Apple' };
    }

    const { data, error } = await supabase.auth.signInWithIdToken({
      provider: 'apple',
      token: identityToken,
      nonce: rawNonce,
    });

    if (error) {
      return { error: error.message };
    }

    const str = (v: unknown) => (v != null && String(v).trim() && String(v) !== 'undefined' ? String(v).trim() : '');
    const givenName = str(credential.fullName?.givenName);
    const familyName = str(credential.fullName?.familyName);
    const fromCredential = [givenName, familyName].filter(Boolean).join(' ').trim() || undefined;

    const meta = data?.user?.user_metadata ?? {};
    const fromMetadata =
      str(meta.full_name) ||
      str(meta.name) ||
      [str(meta.given_name), str(meta.family_name)].filter(Boolean).join(' ').trim() ||
      undefined;

    const fullName = fromCredential || fromMetadata;

    if (fullName && data?.user && !fromMetadata) {
      await supabase.auth.updateUser({
        data: {
          full_name: fullName,
          given_name: givenName || undefined,
          family_name: familyName || undefined,
        },
      });
    }

    const ensured = await ensureUserInDatabase(fullName);
    if (!ensured) await ensureUserViaApi(fullName);
    return { error: null };
  } catch (e: any) {
    if (e?.code === 'ERR_REQUEST_CANCELED') {
      return { error: 'Login cancelado' };
    }
    console.error('Erro no login com Apple:', e);
    return { error: e?.message ?? 'Erro ao fazer login com Apple' };
  }
};

export const signUpWithEmail = async (formData: {
  name: string;
  email: string;
  password: string;
  cpf: string;
  date_of_birth: string;
  cep: string;
  street: string;
  number?: string;
  complement?: string;
  neighborhood: string;
  city: string;
  state: string;
}) => {
  const { name, email, password, ...userData } = formData;

  const { data: duplicateEmail } = await supabase
    .from('users')
    .select('email')
    .eq('email', email)
    .single();

  if (duplicateEmail) {
    return { success: false, message: 'Este e-mail já está cadastrado. Faça login ou use "Esqueceu a senha?".' };
  }

  const cpfDigits = userData.cpf.replace(/\D/g, '');
  const { data: dupCpfFormatted } = await supabase
    .from('users')
    .select('id')
    .eq('cpf', userData.cpf)
    .maybeSingle();
  const { data: dupCpfDigits } = cpfDigits !== userData.cpf
    ? await supabase.from('users').select('id').eq('cpf', cpfDigits).maybeSingle()
    : { data: null };

  if (dupCpfFormatted || dupCpfDigits) {
    return { success: false, message: 'Este CPF já está cadastrado.' };
  }

  const scheme = Constants.expoConfig?.scheme || 'trampofeito';
  const redirectUrl = `${scheme}://auth/confirm`;

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: redirectUrl,
    },
  });

  if (error) {
    if (error.message?.toLowerCase().includes('already') || error.message?.toLowerCase().includes('registered')) {
      return { success: false, message: 'Este e-mail já está cadastrado. Faça login ou use "Esqueceu a senha?" para recuperar o acesso.' };
    }
    return { success: false, message: error.message };
  }

  const user = data.user;

  if (!user) {
    return { success: false, message: 'Erro ao criar usuário.' };
  }

  const { error: insertError } = await supabase.from('users').upsert(
    {
      auth_id: user.id,
      name,
      email,
      ...userData,
    },
    { onConflict: 'auth_id' }
  );

  if (insertError) {
    console.error('Erro ao salvar usuário:', insertError);
    return { success: false, message: insertError.message || 'Erro ao criar usuário. Tente novamente.' };
  }

  return { success: true, message: 'Usuário cadastrado com sucesso!' };
};

export const signInWithGoogle = async () => {
  try {
    // Android: usar Sign-In nativo quando disponível (melhor UX; requer SHA-1 no Google Cloud).
    // iOS/Expo Go/Web: usar OAuth web.
    if (Platform.OS === 'android' && GoogleSignin) {
      const result = await signInWithGoogleNative();
      // Se falhou por erro de configuração (SHA-1 / DEVELOPER_ERROR), tentar login via OAuth web
      const err = (result?.error || '').toLowerCase();
      const isConfigError =
        !!result?.error &&
        (err.includes('sha-1') ||
          err.includes('configuração') ||
          err.includes('troubleshoot') ||
          err.includes('developer') ||
          err.includes('developer_error') ||
          err.includes('code: 10') ||
          err.includes('console is not set up'));
      if (result?.error && isConfigError) {
        return await signInWithGoogleWeb();
      }
      return result;
    }
    return await signInWithGoogleWeb();
  } catch (error: any) {
    console.error('Erro inesperado no login Google:', error);
    return { error: error?.message || 'Erro inesperado ao fazer login com Google' };
  }
};

const getGoogleWebClientId = () =>
  (process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID || '').trim() ||
  '1084069472840-jq6h6ba5klcn892dj1c5742ao7o6t162.apps.googleusercontent.com';

export function extractCodeFromRedirectUrl(url: string): string | null {
  if (!url || typeof url !== 'string') return null;
  const decoded = tryDecodeUri(url);
  for (const u of [url, decoded]) {
    const queryMatch = u.match(/(?:^|[?&])code=([^&?#]+)/);
    if (queryMatch) return tryDecodeUri(queryMatch[1]);
    const hashMatch = u.match(/(?:^|[#&])code=([^&]+)/);
    if (hashMatch) return tryDecodeUri(hashMatch[1]);
  }
  return null;
}

function tryDecodeUri(s: string): string {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
}

const signInWithGoogleNative = async () => {
  try {
    const webClientId = getGoogleWebClientId();

    GoogleSignin.configure({
      webClientId: webClientId,
      offlineAccess: true,
      forceCodeForRefreshToken: true,
    });

    if (Platform.OS === 'android') {
      await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
    }

    const userInfo = await GoogleSignin.signIn();

    const cancelled = userInfo === null || (userInfo as any).user === null;
    if (cancelled) {
      return { error: 'Login cancelado pelo usuário' };
    }

    // idToken pode vir em userInfo.idToken ou userInfo.data?.idToken (varia por versão da lib)
    let idToken =
      (userInfo as any).idToken ??
      (userInfo as any).data?.idToken ??
      (userInfo as any).data?.user?.idToken;

    if (!idToken) {
      try {
        const tokens = await GoogleSignin.getTokens();
        idToken = tokens?.idToken ?? (tokens as any).data?.idToken;
      } catch (_) {}
    }

    if (!idToken) {
      return { error: 'ID token não retornado pelo Google' };
    }

    // Usar Edge Function auth-google: converte token Google em sessão Supabase sem depender do provider no dashboard
    const { data: fnData, error: fnError } = await supabase.functions.invoke('auth-google', {
      body: { id_token: idToken },
    });

    if (fnError) {
      console.error('auth-google invoke error:', fnError);
      return { error: fnError.message || 'Erro ao autenticar com o servidor' };
    }

    const hashedToken = fnData?.hashed_token;
    if (!hashedToken) {
      const msg = (fnData as any)?.error || 'Resposta inválida do servidor';
      return { error: msg };
    }

    const { error: otpError } = await supabase.auth.verifyOtp({
      token_hash: hashedToken,
      type: 'magiclink',
    });

    if (otpError) {
      console.error('verifyOtp após auth-google:', otpError);
      return { error: otpError.message };
    }

    await ensureUserInDatabase();
    return { error: null };
  } catch (error: any) {
    console.error('Erro no login Google nativo:', error);

    if (statusCodes) {
      if (error.code === statusCodes.SIGN_IN_CANCELLED) {
        return { error: 'Login cancelado pelo usuário' };
      }
      if (error.code === statusCodes.IN_PROGRESS) {
        return { error: 'Login já em andamento' };
      }
      if (error.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
        return { error: 'Google Play Services não disponível' };
      }
      if (error.code === 10 || (error.message && String(error.message).includes('developer'))) {
        return { error: 'Erro de configuração do app. Verifique o SHA-1 no Google Cloud Console (credenciais Android).' };
      }
    }

    return { error: error?.message || 'Erro ao fazer login com Google' };
  }
};

// Fluxo OAuth web (Google): usado em iOS e Android quando o Sign-In nativo não é usado.
// redirectTo deve ser igual à URL configurada no Supabase: trampofeito://login/callback
const signInWithGoogleWeb = async () => {
  try {
    const scheme = Constants.expoConfig?.scheme || 'trampofeito';
    const redirectUrl =
      Platform.OS === 'ios' || Platform.OS === 'android'
        ? `${scheme}://login/callback`
        : AuthSession.makeRedirectUri({ scheme, path: 'login/callback' });

    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: redirectUrl,
      },
    });

    if (error) {
      return { error: error.message };
    }

    if (!data.url) {
      return { error: 'URL de autenticação não foi gerada' };
    }

    if (Platform.OS === 'ios' || Platform.OS === 'android') {
      WebBrowser.openAuthSessionAsync(data.url, redirectUrl);
      return { pending: true };
    }

    const result = await WebBrowser.openAuthSessionAsync(data.url, redirectUrl);
    if (result.type === 'success' && result.url) {
      const code = extractCodeFromRedirectUrl(result.url);
      if (code) {
        const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
        if (exchangeError) return { error: exchangeError.message };
        await ensureUserInDatabase();
        return { error: null };
      }
    }
    if (result.type === 'cancel') {
      return { error: 'Login cancelado pelo usuário' };
    }
    return { error: 'Erro ao processar autenticação' };
  } catch (error: any) {
    console.error('Erro no login Google web:', error);
    return { error: error?.message || 'Erro ao fazer login com Google' };
  }
};

export const signOut = async () => {
  const { error } = await supabase.auth.signOut();
  if (error) {
    console.error('Erro ao fazer logout:', error.message);
    return { error: error.message };
  }
  return { error: null };
};

export const deleteAccount = async (): Promise<{ error?: string }> => {
  try {
    const { data, error } = await supabase.functions.invoke('delete-account', {
      method: 'POST',
    });

    if (error) {
      return { error: error.message || 'Falha ao excluir a conta' };
    }

    if (data?.error) {
      return { error: data.error };
    }

    await signOut();
    return {};
  } catch (err: any) {
    console.error('Erro ao excluir conta:', err);
    return { error: err?.message || 'Ocorreu um erro ao excluir a conta' };
  }
};

export const getCurrentUser = async () => {
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return null;
  }

  return user;
};

export const getUserProfile = async (): Promise<TUserProfile | null> => {
  const user = await getCurrentUser();
  if (!user) return null;

  const { data, error } = await supabase
    .from('users')
    .select('*, workerprofiles(*)')
    .eq('auth_id', user.id)
    .single();

  if (error || !data) {
    return null;
  }

  return data as TUserProfile;
};
