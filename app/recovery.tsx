import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import Constants from 'expo-constants';
import { SiteHeader } from '@/components/Header/site-header';
import { Button } from '@/components/ui/button';
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Mail, ArrowLeft } from 'lucide-react-native';
import { supabase } from '@/utils/supabase';
import { rp, rf } from '@/utils/responsive';

const recoverySchema = z.object({
  email: z.string().email({ message: 'Por favor, insira um e-mail válido' }),
});

export default function Recovery() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const form = useForm<z.infer<typeof recoverySchema>>({
    resolver: zodResolver(recoverySchema),
    defaultValues: {
      email: '',
    },
  });

  const handleSubmit = async (values: z.infer<typeof recoverySchema>) => {
    try {
      setLoading(true);

      const scheme = Constants.expoConfig?.scheme || 'trampofeito';
      const redirectTo = `${scheme}://reset-password`;

      const { error } = await supabase.auth.resetPasswordForEmail(values.email, {
        redirectTo,
      });

      if (error) {
        Alert.alert('Erro', error.message || 'Não foi possível enviar o e-mail de recuperação');
        return;
      }

      setSent(true);
    } catch (error: any) {
      console.error('Erro ao enviar e-mail de recuperação:', error);
      Alert.alert('Erro', 'Não foi possível enviar o e-mail de recuperação');
    } finally {
      setLoading(false);
    }
  };

  if (sent) {
    return (
      <View style={styles.container}>
        <SiteHeader />
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.successContainer}>
            <Mail size={64} color="#10b981" />
            <Text style={styles.successTitle}>E-mail Enviado!</Text>
            <Text style={styles.successText}>
              Enviamos um link de recuperação de senha para o e-mail informado.
              Verifique sua caixa de entrada e siga as instruções.
            </Text>
            <Button
              variant="outline"
              onPress={() => router.push('/signin')}
              style={styles.backButton}
            >
              <ArrowLeft size={16} color="#000" />
              <Text style={styles.backButtonText}>Voltar para Login</Text>
            </Button>
          </View>
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <SiteHeader />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <Mail size={48} color="#ee4c58" />
          <Text style={styles.title}>Recuperar Senha</Text>
          <Text style={styles.subtitle}>
            Digite seu e-mail e enviaremos um link para redefinir sua senha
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
                      value={field.value}
                      onChangeText={field.onChange}
                      onBlur={field.onBlur}
                      placeholder="nome@exemplo.com"
                      keyboardType="email-address"
                      autoCapitalize="none"
                      autoComplete="email"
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
              {loading ? 'Enviando...' : 'Enviar Link de Recuperação'}
            </Button>
          </View>
        </Form>

        <Button
          variant="outline"
          onPress={() => router.push('/signin')}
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
