import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { SiteHeader } from '@/components/Header/site-header';
import { Button } from '@/components/ui/button';
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Lock, ArrowLeft, CheckCircle } from 'lucide-react-native';
import { supabase } from '@/utils/supabase';
import { rp, rf } from '@/utils/responsive';

const resetPasswordSchema = z.object({
  password: z
    .string()
    .min(6, { message: 'A senha deve ter pelo menos 6 caracteres' })
    .regex(/[A-Z]/, { message: 'A senha deve conter pelo menos uma letra maiúscula' })
    .regex(/[a-z]/, { message: 'A senha deve conter pelo menos uma letra minúscula' })
    .regex(/[0-9]/, { message: 'A senha deve conter pelo menos um número' })
    .regex(/[^A-Za-z0-9]/, { message: 'A senha deve conter pelo menos um caractere especial' }),
  confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
  message: 'As senhas não coincidem',
  path: ['confirmPassword'],
});

export default function ResetPassword() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [verified, setVerified] = useState(false);
  const hasProcessed = useRef(false);

  const form = useForm<z.infer<typeof resetPasswordSchema>>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      password: '',
      confirmPassword: '',
    },
  });

  useEffect(() => {
    if (hasProcessed.current) return;
    hasProcessed.current = true;
    verifyToken();
  }, []);

  const verifyToken = async () => {
    const tokenHash = params.token_hash as string | undefined;
    const type = params.type as string | undefined;

    if (!tokenHash || type !== 'recovery') {
      Alert.alert('Link inválido', 'Este link de recuperação é inválido ou expirou. Solicite um novo.', [
        { text: 'OK', onPress: () => router.replace('/recovery') },
      ]);
      return;
    }

    try {
      const { error } = await supabase.auth.verifyOtp({
        token_hash: tokenHash,
        type: 'recovery',
      });

      if (error) {
        Alert.alert('Link expirado', 'Este link expirou. Solicite uma nova recuperação de senha.', [
          { text: 'OK', onPress: () => router.replace('/recovery') },
        ]);
        return;
      }

      setVerified(true);
    } catch (e) {
      Alert.alert('Erro', 'Não foi possível validar o link. Tente novamente.', [
        { text: 'OK', onPress: () => router.replace('/recovery') },
      ]);
    }
  };

  const handleSubmit = async (values: z.infer<typeof resetPasswordSchema>) => {
    try {
      setLoading(true);

      const { error } = await supabase.auth.updateUser({ password: values.password });

      if (error) {
        Alert.alert('Erro', error.message || 'Não foi possível alterar a senha');
        return;
      }

      setSuccess(true);
    } catch (error: any) {
      Alert.alert('Erro', 'Não foi possível alterar a senha');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <View style={styles.container}>
        <SiteHeader />
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.successContainer}>
            <CheckCircle size={64} color="#10b981" />
            <Text style={styles.successTitle}>Senha alterada!</Text>
            <Text style={styles.successText}>
              Sua senha foi alterada com sucesso. Agora você pode fazer login com a nova senha.
            </Text>
            <Button onPress={() => router.replace('/signin')} style={styles.submitButton}>
              Ir para Login
            </Button>
          </View>
        </ScrollView>
      </View>
    );
  }

  if (!verified) {
    return (
      <View style={styles.container}>
        <SiteHeader />
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Validando link...</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <SiteHeader />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <Lock size={48} color="#ee4c58" />
          <Text style={styles.title}>Nova Senha</Text>
          <Text style={styles.subtitle}>
            Digite sua nova senha abaixo
          </Text>
        </View>

        <Form {...form}>
          <View style={styles.form}>
            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nova Senha</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="••••••••"
                      value={field.value}
                      onChangeText={field.onChange}
                      onBlur={field.onBlur}
                      secureTextEntry
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="confirmPassword"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Confirmar Senha</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="••••••••"
                      value={field.value}
                      onChangeText={field.onChange}
                      onBlur={field.onBlur}
                      secureTextEntry
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <Button
              onPress={form.handleSubmit(handleSubmit)}
              disabled={loading}
              style={styles.submitButton}
            >
              {loading ? 'Alterando...' : 'Alterar Senha'}
            </Button>
          </View>
        </Form>

        <Button
          variant="outline"
          onPress={() => router.replace('/signin')}
          style={styles.backButton}
        >
          <ArrowLeft size={16} color="#000" />
          <Text style={styles.backButtonText}>Voltar para Login</Text>
        </Button>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F7F7F7',
  },
  content: {
    flexGrow: 1,
    padding: rp(16),
    justifyContent: 'center',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: rf(16),
    color: '#666',
  },
  header: {
    alignItems: 'center',
    marginBottom: rp(32),
    gap: rp(16),
  },
  title: {
    fontSize: rf(24, 20, 28),
    fontWeight: 'bold',
    color: '#000',
    textAlign: 'center',
  },
  subtitle: {
    fontSize: rf(14, 12, 16),
    color: '#666',
    textAlign: 'center',
    paddingHorizontal: rp(16),
  },
  form: {
    gap: rp(16),
    marginBottom: rp(24),
  },
  submitButton: {
    minHeight: 44,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: rp(8),
    minHeight: 44,
  },
  backButtonText: {
    fontSize: rf(14),
    color: '#000',
  },
  successContainer: {
    alignItems: 'center',
    gap: rp(24),
    padding: rp(32),
  },
  successTitle: {
    fontSize: rf(24, 20, 28),
    fontWeight: 'bold',
    color: '#000',
    textAlign: 'center',
  },
  successText: {
    fontSize: rf(14, 12, 16),
    color: '#666',
    textAlign: 'center',
    lineHeight: rf(20, 18, 22),
    paddingHorizontal: rp(16),
  },
});
