import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
  useRef,
} from 'react';
import { supabase, supabaseUrl } from '@/utils/supabase';
import type { TUserAvatarMenu } from '@/core/schemas/user.dto';

type AuthState = {
  userProfile: TUserAvatarMenu['user'] | null;
  workerProfile: TUserAvatarMenu['workerProfile'] | null;
  loading: boolean;
};

type AuthContextType = AuthState & {
  refresh: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | null>(null);

const TIMEOUT_MS = 5000;

async function loadUserData(): Promise<AuthState> {
  if (!supabaseUrl || supabaseUrl.includes('placeholder') || !supabaseUrl.trim()) {
    return { userProfile: null, workerProfile: null, loading: false };
  }

  try {
    const timeoutPromise = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('Timeout')), TIMEOUT_MS)
    );
    const userPromise = supabase.auth.getUser();
    const result = await Promise.race([userPromise, timeoutPromise]) as any;
    const user = result?.data?.user ?? result?.user ?? null;

    if (!user) {
      return { userProfile: null, workerProfile: null, loading: false };
    }

    const { data: profile, error: profileError } = await supabase
      .from('users')
      .select('name, email, profile_image_url, city')
      .eq('auth_id', user.id)
      .single();

    const baseUser = {
      id: user.id,
      full_name: user.email?.split('@')[0] || 'Usuário',
      email: user.email || '',
      profile_image_url: null as string | null,
      city: undefined as string | undefined,
    };

    if (profileError && profileError.code !== 'PGRST116') {
      console.error('Erro ao buscar perfil:', profileError);
    }

    const userProfile = profile
      ? {
          ...baseUser,
          full_name: profile.name || baseUser.full_name,
          profile_image_url: profile.profile_image_url ?? null,
          city: profile.city,
        }
      : baseUser;

    let workerProfile: TUserAvatarMenu['workerProfile'] | null = null;
    try {
      const { data: worker, error: workerError } = await supabase
        .from('workerprofiles')
        .select('service_category, average_rating, total_reviews')
        .eq('auth_id', user.id)
        .single();
      if (!workerError && worker) workerProfile = worker;
    } catch {
      // ignore
    }

    return { userProfile, workerProfile, loading: false };
  } catch (err) {
    if ((err as Error).message === 'Timeout') {
      console.warn('Timeout ao buscar usuário');
    } else {
      console.warn('Erro ao carregar dados do usuário:', err);
    }
    return { userProfile: null, workerProfile: null, loading: false };
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AuthState>({
    userProfile: null,
    workerProfile: null,
    loading: true,
  });
  const isMountedRef = useRef(true);

  const refresh = useCallback(async () => {
    if (!supabaseUrl?.trim() || supabaseUrl.includes('placeholder')) {
      setState({ userProfile: null, workerProfile: null, loading: false });
      return;
    }
    setState((prev) => ({ ...prev, loading: true }));
    const next = await loadUserData();
    if (isMountedRef.current) {
      setState(next);
    }
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    refresh();
  }, [refresh]);

  useEffect(() => {
    if (!supabaseUrl?.trim() || supabaseUrl.includes('placeholder')) return;

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (!isMountedRef.current) return;
      if (event === 'SIGNED_IN' || event === 'SIGNED_OUT' || event === 'TOKEN_REFRESHED') {
        refresh();
      }
    });

    return () => {
      isMountedRef.current = false;
      subscription?.unsubscribe();
    };
  }, [refresh]);

  // Atualiza ao voltar do background (ex.: após login em outra aba)
  useEffect(() => {
    const { AppState } = require('react-native');
    const sub = AppState.addEventListener('change', (status: string) => {
      if (status === 'active') refresh();
    });
    return () => sub?.remove();
  }, [refresh]);

  return (
    <AuthContext.Provider value={{ ...state, refresh }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextType {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    return {
      userProfile: null,
      workerProfile: null,
      loading: false,
      refresh: async () => {},
    };
  }
  return ctx;
}
