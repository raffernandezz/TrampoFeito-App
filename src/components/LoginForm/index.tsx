import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Linking } from 'react-native';
import { useRouter } from 'expo-router';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { signInWithEmail, signInWithGoogle } from '@/services/auth';

const loginSchema = z.object({
  email: z.string().email({ message: 'Por favor, insira um endereço de e-mail válido' }),
  password: z.string().min(6, { message: 'Por favor, insira uma senha válida' }),
});

export function LoginForm() {
  const router = useRouter();
  const [supabaseErrorCode, setSupabaseErrorCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const form = useForm<z.infer<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  async function onSubmit(values: z.infer<typeof loginSchema>) {
    try {
      setIsLoading(true);
      const { error } = await signInWithEmail(values);

      if (error) {
        setSupabaseErrorCode(error);
        return;
      }

      router.replace('/(tabs)');
    } catch (err: unknown) {
      setSupabaseErrorCode(err as string);
    } finally {
      setIsLoading(false);
    }
  }

  const handleGoogleSignIn = async () => {
    try {
      setIsLoading(true);
      setSupabaseErrorCode(''); // Limpa erros anteriores
      const { error } = await signInWithGoogle();
      if (error) {
        setSupabaseErrorCode(error);
        setIsLoading(false);
      }
      // Se não houver erro, o callback vai redirecionar automaticamente
      // Não precisa fazer setIsLoading(false) aqui porque o callback vai redirecionar
    } catch (err: any) {
      setSupabaseErrorCode(err?.message || 'Erro ao fazer login com Google');
      setIsLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      {supabaseErrorCode === 'Email not confirmed' && (
        <Alert style={styles.alert}>
          <AlertDescription style={styles.alertText}>
            Você ainda não confirmou seu e-mail, por favor, verifique sua caixa
            de e-mails
          </AlertDescription>
        </Alert>
      )}

      {supabaseErrorCode === 'Invalid login credentials' && (
        <Alert style={styles.alert}>
          <AlertDescription style={styles.alertTextError}>
            E-mail ou senha incorretos
          </AlertDescription>
        </Alert>
      )}

      <View style={styles.header}>
        <Text style={styles.title}>Bem-vindo(a)</Text>
        <Text style={styles.subtitle}>
          Insira suas credenciais para acessar sua conta
        </Text>
      </View>

      <Form {...form}>
        <View style={styles.form}>
          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>E-mail</FormLabel>
                <FormControl>
                  <Input
                    placeholder="nome@exemplo.com"
                    value={field.value}
                    onChangeText={field.onChange}
                    keyboardType="email-address"
                    autoCapitalize="none"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="password"
            render={({ field }) => (
              <FormItem>
                <View style={styles.passwordHeader}>
                  <FormLabel>Senha</FormLabel>
                  <TouchableOpacity onPress={() => router.push('/recovery')}>
                    <Text style={styles.forgotPassword}>Esqueceu a senha?</Text>
                  </TouchableOpacity>
                </View>
                <FormControl>
                  <Input
                    placeholder="••••••••"
                    value={field.value}
                    onChangeText={field.onChange}
                    secureTextEntry
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <Button
            onPress={form.handleSubmit(onSubmit)}
            disabled={isLoading}
            style={styles.submitButton}
          >
            {isLoading ? 'Entrando...' : 'Entrar'}
          </Button>
        </View>
      </Form>

      <View style={styles.divider}>
        <View style={styles.dividerLine} />
        <Text style={styles.dividerText}>Ou continue com</Text>
        <View style={styles.dividerLine} />
      </View>

      <Button
        variant="outline"
        onPress={handleGoogleSignIn}
        disabled={isLoading}
        style={styles.googleButton}
      >
        <Text>Google</Text>
      </Button>

      <View style={styles.footer}>
        <Text style={styles.footerText}>Não tem uma conta? </Text>
        <TouchableOpacity onPress={() => router.push('/signup')}>
          <Text style={styles.footerLink}>Criar uma conta</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 24,
  },
  alert: {
    backgroundColor: '#fef3c7',
    borderColor: '#fbbf24',
  },
  alertText: {
    color: '#92400e',
  },
  alertTextError: {
    color: '#991b1b',
  },
  header: {
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#000',
  },
  subtitle: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
  },
  form: {
    gap: 16,
  },
  passwordHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  forgotPassword: {
    fontSize: 12,
    color: '#ee4c58',
    textDecorationLine: 'underline',
  },
  submitButton: {
    marginTop: 8,
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#e0e0e0',
  },
  dividerText: {
    fontSize: 12,
    color: '#666',
    textTransform: 'uppercase',
  },
  googleButton: {
    width: '100%',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  footerText: {
    fontSize: 14,
    color: '#666',
  },
  footerLink: {
    fontSize: 14,
    color: '#ee4c58',
    fontWeight: '500',
    textDecorationLine: 'underline',
  },
});
