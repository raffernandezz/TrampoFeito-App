import React, { useEffect, useState, useCallback, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Button } from '@/components/ui/button';
import { UserAvatarMenu } from './user-avatar-menu';
import { supabase, supabaseUrl } from '@/utils/supabase';
import { TUserAvatarMenu } from '@/core/schemas/user.dto';
import { rp, rf } from '@/utils/responsive';

export function SiteHeader() {
  const router = useRouter();
  const [userProfile, setUserProfile] = useState<TUserAvatarMenu['user'] | null>(null);
  const [workerProfile, setWorkerProfile] = useState<TUserAvatarMenu['workerProfile'] | null>(null);
  const [loading, setLoading] = useState(true);

  const loadUserData = useCallback(async () => {
    try {
      setLoading(true);
      // Verifica se o Supabase está configurado
      if (!supabaseUrl || supabaseUrl.includes('placeholder') || !supabaseUrl.trim()) {
        console.warn('Supabase não configurado, pulando carregamento de dados do usuário');
        setUserProfile(null);
        setWorkerProfile(null);
        setLoading(false);
        return;
      }

      // Timeout de 5 segundos para evitar travamento
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error('Timeout')), 5000)
      );

      const userPromise = supabase.auth.getUser();
      let user;
      try {
        const result = await Promise.race([userPromise, timeoutPromise]) as any;
        user = result?.data?.user || result?.user;
      } catch (timeoutError) {
        console.warn('Timeout ao buscar usuário, continuando sem autenticação');
        setUserProfile(null);
        setWorkerProfile(null);
        setLoading(false);
        return;
      }

      if (user) {
        try {
          const { data: profile, error: profileError } = await supabase
            .from('users')
            .select('name, email, profile_image_url, city')
            .eq('auth_id', user.id)
            .single();

          if (profileError) {
            // Se for erro de não encontrado, não é crítico
            if (profileError.code !== 'PGRST116') {
              console.error('Erro ao buscar perfil:', profileError);
            }
            setUserProfile({
              id: user.id,
              full_name: user.email?.split('@')[0] || 'Usuário',
              email: user.email || '',
              profile_image_url: null,
              city: undefined,
            });
            setWorkerProfile(null);
          } else if (profile) {
            setUserProfile({
              id: user.id,
              full_name: profile.name || user.email?.split('@')[0] || 'Usuário',
              email: user.email || '',
              profile_image_url: profile.profile_image_url,
              city: profile.city,
            });

            // Busca perfil de trabalhador (não crítico se falhar)
            try {
              const { data: worker, error: workerError } = await supabase
                .from('workerprofiles')
                .select('service_category, average_rating, total_reviews')
                .eq('auth_id', user.id)
                .single();

              if (workerError) {
                // Não é erro se não tiver perfil de trabalhador
                setWorkerProfile(null);
              } else if (worker) {
                setWorkerProfile(worker);
              }
            } catch (workerErr) {
              // Ignora erros ao buscar perfil de trabalhador
              setWorkerProfile(null);
            }
          }
        } catch (profileErr) {
          console.warn('Erro ao carregar perfil completo:', profileErr);
          // Continua mesmo com erro
          setUserProfile({
            id: user.id,
            full_name: user.email?.split('@')[0] || 'Usuário',
            email: user.email || '',
            profile_image_url: null,
            city: undefined,
          });
          setWorkerProfile(null);
        }
      } else {
        setUserProfile(null);
        setWorkerProfile(null);
      }
    } catch (error) {
      console.warn('Erro ao carregar dados do usuário (não crítico):', error);
      // Continua mesmo com erro - não trava o app
      setUserProfile(null);
      setWorkerProfile(null);
    } finally {
      setLoading(false);
    }
  }, [supabaseUrl]);

  useEffect(() => {
    let isMounted = true;
    let subscription: any = null;

    // Carrega dados iniciais
    loadUserData();

    if (supabaseUrl && supabaseUrl.trim() && !supabaseUrl.includes('placeholder')) {
      const { data: { subscription: authSubscription } } = supabase.auth.onAuthStateChange((event) => {
        // Só recarrega em eventos relevantes para evitar loops
        if (isMounted && (event === 'SIGNED_IN' || event === 'SIGNED_OUT' || event === 'TOKEN_REFRESHED')) {
          loadUserData();
        }
      });
      subscription = authSubscription;
    }

    return () => {
      isMounted = false;
      if (subscription) {
        subscription.unsubscribe();
      }
    };
  }, [loadUserData, supabaseUrl]);

  return (
    <SafeAreaView edges={['top']} style={styles.safeArea}>
    <View style={styles.header}>
      <TouchableOpacity onPress={() => router.push('/')}>
        <Text style={styles.logo}>TrampoFeito</Text>
      </TouchableOpacity>

      <View style={styles.userSection}>
        {userProfile ? (
          <UserAvatarMenu
            user={userProfile}
            workerProfile={workerProfile}
            managerLink={false}
          />
        ) : (
          <View style={styles.authButtons}>
            <Button
              variant="outline"
              size="sm"
              onPress={() => router.push('/signin')}
            >
              Fazer Login
            </Button>
            <Button
              variant="default"
              size="sm"
              onPress={() => router.push('/signup')}
            >
              Cadastrar
            </Button>
          </View>
        )}
      </View>
    </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    backgroundColor: '#fff',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: rp(16),
    paddingVertical: rp(12),
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
    minHeight: Platform.OS === 'ios' ? 44 : 56,
  },
  logo: {
    fontSize: rf(20, 18, 22),
    fontWeight: 'bold',
    color: '#ee4c58',
  },
  userSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(8),
    flexShrink: 1,
  },
  authButtons: {
    flexDirection: 'row',
    gap: rp(8),
    flexShrink: 1,
  },
});
