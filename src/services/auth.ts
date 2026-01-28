import { supabase, supabaseUrl } from '@/utils/supabase';
import { TUserProfile } from '@/core/schemas/user.dto';
import { Platform, Linking } from 'react-native';
import Constants from 'expo-constants';
import * as AuthSession from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';
import { generateNonce } from '@/lib/utils';

// Importa a chave anon do Supabase
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || '';

// Verifica se está rodando no Expo Go (módulos nativos não funcionam)
const isExpoGo = Constants.executionEnvironment === 'storeClient';

// Tenta importar o Google Sign-In nativo (só funciona em Development Build)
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

// Configura WebBrowser para fechar automaticamente após autenticação
WebBrowser.maybeCompleteAuthSession();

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

  return { error: null };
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
    return { success: false, message: 'Email já cadastrado!' };
  }

  // Constrói a URL de redirecionamento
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
    return { success: false, message: error.message };
  }

  const user = data.user;

  if (!user) {
    return { success: false, message: 'Erro ao criar usuário.' };
  }

  const { error: insertError } = await supabase.from('users').insert([
    {
      auth_id: user.id,
      name,
      email,
      ...userData,
    },
  ]);

  if (insertError) {
    console.error(insertError.message);
    return { success: false, message: 'Erro ao criar usuário!' };
  }

  return { success: true, message: 'Usuário cadastrado com sucesso!' };
};

export const signInWithGoogle = async () => {
  try {
    // Se estiver no Expo Go ou o módulo nativo não estiver disponível, usa OAuth web
    if (isExpoGo || !GoogleSignin) {
      return await signInWithGoogleWeb();
    }

    // Caso contrário, usa o login nativo
    return await signInWithGoogleNative();
  } catch (error: any) {
    console.error('Erro inesperado no login Google:', error);
    return { error: error?.message || 'Erro inesperado ao fazer login com Google' };
  }
};

// Login nativo (Development Build)
const signInWithGoogleNative = async () => {
  try {
    const webClientId = '1084069472840-jq6h6ba5klcn892dj1c5742ao7o6t162.apps.googleusercontent.com';
    
    GoogleSignin.configure({
      webClientId: webClientId,
      offlineAccess: true,
      forceCodeForRefreshToken: true,
    });

    if (Platform.OS === 'android') {
      await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
    }

    const userInfo = await GoogleSignin.signIn();

    if (!userInfo.idToken) {
      return { error: 'ID token não retornado pelo Google' };
    }

    // Faz login no Supabase usando o ID token
    let data, error;
    
    if (typeof (supabase.auth as any).signInWithIdToken === 'function') {
      const result = await (supabase.auth as any).signInWithIdToken({
        provider: 'google',
        token: userInfo.idToken,
        access_token: userInfo.serverAuthCode || undefined,
      });
      data = result.data;
      error = result.error;
    } else {
      // Fallback: usa a API REST do Supabase diretamente
      try {
        const response = await fetch(`${supabaseUrl}/auth/v1/token?grant_type=id_token`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'apikey': supabaseAnonKey,
          },
          body: JSON.stringify({
            provider: 'google',
            id_token: userInfo.idToken,
            access_token: userInfo.serverAuthCode,
          }),
        });
        
        const result = await response.json();
        
        if (!response.ok) {
          return { error: result.error_description || result.error || 'Erro ao fazer login' };
        }
        
        const { error: sessionError } = await supabase.auth.setSession({
          access_token: result.access_token,
          refresh_token: result.refresh_token,
        });
        
        if (sessionError) {
          return { error: sessionError.message };
        }
        
        data = { session: result };
        error = null;
      } catch (fetchError: any) {
        return { error: fetchError?.message || 'Erro ao fazer login com Google' };
      }
    }

    if (error) {
      console.error('Erro ao fazer login no Supabase:', error);
      return { error: error.message };
    }

    if (!data.session) {
      return { error: 'Sessão não foi criada após autenticação' };
    }

    return { error: null };
  } catch (error: any) {
    console.error('Erro no login Google nativo:', error);
    
    if (statusCodes) {
      if (error.code === statusCodes.SIGN_IN_CANCELLED) {
        return { error: 'Login cancelado pelo usuário' };
      } else if (error.code === statusCodes.IN_PROGRESS) {
        return { error: 'Login já em andamento' };
      } else if (error.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
        return { error: 'Google Play Services não disponível' };
      }
    }
    
    return { error: error?.message || 'Erro ao fazer login com Google' };
  }
};

// Login via OAuth web (Expo Go)
const signInWithGoogleWeb = async () => {
  try {
    const redirectTo = AuthSession.makeRedirectUri({
      scheme: 'trampofeito',
      path: 'auth/callback',
    });

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
        redirectTo: redirectTo,
    },
  });

  if (error) {
    return { error: error.message };
  }

    if (!data.url) {
      return { error: 'URL de autenticação não foi gerada' };
    }

    // Abre o navegador para autenticação
    const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);

    if (result.type === 'success' && result.url) {
      // O callback será processado em app/auth/callback.tsx
      return { error: null };
    } else if (result.type === 'cancel') {
      return { error: 'Login cancelado pelo usuário' };
    } else {
      return { error: 'Erro ao processar autenticação' };
    }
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
