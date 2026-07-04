import { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { supabase } from '@/utils/supabase';
import { ensureUserInDatabase } from '@/services/auth';

export default function AuthConfirm() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const hasProcessed = useRef(false);

  useEffect(() => {
    if (hasProcessed.current) return;
    hasProcessed.current = true;
    
    handleEmailConfirmation();
  }, []);

  const handleEmailConfirmation = async () => {
    try {
      const tokenHash = params.token_hash as string | undefined;
      const type = params.type as string | undefined;
      const accessToken = params.access_token as string | undefined;
      const refreshToken = params.refresh_token as string | undefined;
      const error = params.error as string | undefined;
      const errorDescription = params.error_description as string | undefined;

      if (error) {
        console.error('Erro na confirmação:', error, errorDescription);
        router.replace('/signin?error=' + encodeURIComponent(errorDescription || error));
        return;
      }

      // Método 1: Se tiver token_hash e type (novo formato do Supabase)
      if (tokenHash && type) {
        const { error: verifyError } = await supabase.auth.verifyOtp({
          token_hash: tokenHash,
          type: type as 'signup' | 'email' | 'recovery' | 'invite' | 'magiclink',
        });

        if (verifyError) {
          console.error('Erro ao verificar OTP:', verifyError);
          router.replace('/signin?error=' + encodeURIComponent(verifyError.message));
          return;
        }

        await ensureUserInDatabase();
        router.replace('/signin?confirmed=true');
        return;
      }

      if (accessToken && refreshToken) {
        const { error: sessionError } = await supabase.auth.setSession({
          access_token: accessToken,
          refresh_token: refreshToken,
        });

        if (sessionError) {
          console.error('Erro ao definir sessão:', sessionError);
          router.replace('/signin?error=' + encodeURIComponent(sessionError.message));
          return;
        }

        await ensureUserInDatabase();
        router.replace('/(tabs)');
        return;
      }

      const { data } = await supabase.auth.getSession();
      
      if (data.session) {
        await ensureUserInDatabase();
        router.replace('/(tabs)');
      } else {
        router.replace('/signin?confirmed=true');
      }
    } catch (error) {
      console.error('Erro inesperado na confirmação:', error);
      router.replace('/signin?error=unexpected_error');
    }
  };

  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color="#ee4c58" />
      <Text style={styles.text}>Confirmando seu email...</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 16,
    backgroundColor: '#fff',
  },
  text: {
    fontSize: 16,
    color: '#666',
  },
});
