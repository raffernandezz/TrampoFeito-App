import { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { supabase } from '@/utils/supabase';

export default function AuthCallback() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const hasProcessed = useRef(false);

  useEffect(() => {
    // Previne múltiplas execuções
    if (hasProcessed.current) return;
    hasProcessed.current = true;
    
    handleAuthCallback();
  }, []);

  const handleAuthCallback = async () => {
    try {
      // Aguarda um pouco para garantir que a sessão foi processada
      await new Promise(resolve => setTimeout(resolve, 1000));

      // Verifica se há parâmetros na URL (code, error, etc)
      const code = params.code as string | undefined;
      const error = params.error as string | undefined;
      
      if (error) {
        console.error('Erro no callback:', error);
        router.replace('/signin?error=' + encodeURIComponent(error));
        return;
      }

      // Se houver código, tenta trocar por sessão
      if (code) {
        const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
        if (exchangeError) {
          console.error('Erro ao trocar código por sessão:', exchangeError);
          router.replace('/signin?error=auth_exchange_error');
          return;
        }
      }

      // Aguarda um pouco mais para garantir que a sessão foi salva
      await new Promise(resolve => setTimeout(resolve, 500));

      // Verifica a sessão
      const { data, error: sessionError } = await supabase.auth.getSession();
      
      if (sessionError) {
        console.error('Erro ao obter sessão:', sessionError);
        router.replace('/signin?error=auth_error');
        return;
      }

      if (data.session) {
        // Login bem-sucedido - usa push ao invés de replace para evitar loops
        router.push('/(tabs)');
      } else {
        // Sem sessão - redireciona para login
        router.replace('/signin?error=no_session');
      }
    } catch (error) {
      console.error('Erro inesperado:', error);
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
