import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { signUpWithEmail } from '@/services/auth';
import { sanitizeNameZod } from '@/components/input-zod-validations';

const signupSchema = z
  .object({
    name: z
      .string()
      .min(3, { message: 'Obrigatório!' })
      .regex(/^\D+$/, 'O nome deve conter apenas letras')
      .transform(sanitizeNameZod),
    email: z.string().email({ message: 'Por favor, insira um endereço de e-mail válido' }),
    password: z
      .string()
      .min(6, { message: 'A senha deve ter pelo menos 6 caracteres' })
      .regex(/[A-Z]/, {
        message: 'A senha deve conter pelo menos uma letra maiúscula',
      })
      .regex(/[a-z]/, {
        message: 'A senha deve conter pelo menos uma letra minúscula',
      })
      .regex(/[0-9]/, { message: 'A senha deve conter pelo menos um número' })
      .regex(/[^A-Za-z0-9]/, {
        message: 'A senha deve conter pelo menos um caractere especial',
      }),
    confirm_password: z.string(),
    cpf: z
      .string()
      .min(11, { message: 'O CPF deve ter 11 dígitos' })
      .max(14, { message: 'O CPF deve ter 14 dígitos' })
      .refine((val) => /^\d{3}\.?\d{3}\.?\d{3}-?\d{2}$/.test(val), {
        message: 'O CPF deve estar no formato 000.000.000-00 ou 00000000000',
      }),
    date_of_birth: z.string()
      .regex(/^\d{2}\/\d{2}\/\d{4}$/, {
        message: 'A data deve estar no formato DD/MM/AAAA',
      })
      .refine((val) => {
        const [day, month, year] = val.split('/').map(Number);
        const date = new Date(year, month - 1, day);
        return date.getDate() === day && date.getMonth() === month - 1 && date.getFullYear() === year;
      }, {
        message: 'Por favor, insira uma data válida',
      }),
    cep: z.string().regex(/^\d{5}-\d{3}$/, {
      message: 'O CEP deve estar no formato 00000-000',
    }),
    street: z.string().min(1, { message: 'A rua é obrigatória' }),
    number: z.string().optional(),
    complement: z.string().optional(),
    neighborhood: z.string().min(1, { message: 'O bairro é obrigatório' }),
    city: z.string().min(1, { message: 'A cidade é obrigatória' }),
    state: z.string().min(1, { message: 'O estado é obrigatório' }),
  })
  .refine((data) => data.password === data.confirm_password, {
    message: 'As senhas não coincidem',
    path: ['confirm_password'],
  });

export function SignupForm() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [isSearchingCep, setIsSearchingCep] = useState(false);
  const [success, setSuccess] = useState<boolean | null>(null);
  const [msgError, setError] = useState<string | null>(null);

  const form = useForm<z.infer<typeof signupSchema>>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      confirm_password: '',
      cpf: '',
      date_of_birth: '',
      cep: '',
      street: '',
      number: '',
      complement: '',
      neighborhood: '',
      city: '',
      state: '',
    },
  });

  async function searchCep(cep: string) {
    if (!cep || cep.length < 8) return;

    const cleanCep = cep.replace(/\D/g, '');
    if (cleanCep.length !== 8) return;

    setIsSearchingCep(true);
    try {
      const response = await fetch(`https://viacep.com.br/ws/${cleanCep}/json/`);
      const data = await response.json();

      if (!data.erro) {
        form.setValue('street', data.logradouro);
        form.setValue('neighborhood', data.bairro);
        form.setValue('city', data.localidade);
        form.setValue('state', data.uf);
      }
    } catch (error) {
      console.error('Erro ao buscar CEP:', error);
    } finally {
      setIsSearchingCep(false);
    }
  }

  async function onSubmit(values: z.infer<typeof signupSchema>) {
    const { confirm_password, date_of_birth, ...rest } = values;
    // Converte DD/MM/AAAA para YYYY-MM-DD (formato ISO para o backend)
    const [day, month, year] = date_of_birth.split('/');
    const formattedDateOfBirth = `${year}-${month}-${day}`;
    try {
      setIsLoading(true);
      const { success, message } = await signUpWithEmail({ ...rest, date_of_birth: formattedDateOfBirth });

      if (!success) {
        setSuccess(false);
        setError(message);
      } else {
        setSuccess(true);
      }
    } catch (err) {
      setSuccess(false);
      setError(String(err) || 'Erro desconhecido');
    } finally {
      setIsLoading(false);
    }
  }

  if (success) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>Criar uma conta</Text>
          <Text style={styles.subtitle}>
            Insira suas informações para criar uma conta
          </Text>
        </View>
        <Alert style={styles.successAlert}>
          <AlertDescription style={styles.successText}>
            Cadastro criado com sucesso! {'\n'} Confirme seu e-mail primeiro,
            para poder realizar o login!
          </AlertDescription>
        </Alert>
        <View style={styles.footer}>
          <Text style={styles.footerText}>Já tem uma conta? </Text>
          <TouchableOpacity onPress={() => router.push('/signin')}>
            <Text style={styles.footerLink}>Entrar</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <ScrollView style={styles.scrollView} contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <View style={styles.header}>
        <Text style={styles.title}>Criar uma conta</Text>
        <Text style={styles.subtitle}>
          Insira suas informações para criar uma conta
        </Text>
      </View>

      {success === false && (
        <Alert style={styles.errorAlert}>
          <AlertDescription style={styles.errorText}>{msgError}</AlertDescription>
        </Alert>
      )}

      <Form {...form}>
        <View style={styles.form}>
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Nome Completo</FormLabel>
                <FormControl>
                  <Input 
                    placeholder="João Silva" 
                    value={field.value}
                    onChangeText={field.onChange}
                    onBlur={field.onBlur}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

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
                    onBlur={field.onBlur}
                    keyboardType="email-address"
                    autoCapitalize="none"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <View style={styles.row}>
            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem style={styles.halfWidth}>
                  <FormLabel>Senha</FormLabel>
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
              name="confirm_password"
              render={({ field }) => (
                <FormItem style={styles.halfWidth}>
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
          </View>

          <View style={styles.row}>
            <FormField
              control={form.control}
              name="cpf"
              render={({ field }) => (
                <FormItem style={styles.halfWidth}>
                  <FormLabel>CPF</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="000.000.000-00"
                      value={field.value}
                      keyboardType="numeric"
                      onChangeText={(text) => {
                        let value = text.replace(/\D/g, '');
                        if (value.length > 9) {
                          value = `${value.slice(0, 3)}.${value.slice(3, 6)}.${value.slice(6, 9)}-${value.slice(9, 11)}`;
                        } else if (value.length > 6) {
                          value = `${value.slice(0, 3)}.${value.slice(3, 6)}.${value.slice(6)}`;
                        } else if (value.length > 3) {
                          value = `${value.slice(0, 3)}.${value.slice(3)}`;
                        }
                        field.onChange(value.slice(0, 14));
                      }}
                      onBlur={field.onBlur}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="date_of_birth"
              render={({ field }) => (
                <FormItem style={styles.halfWidth}>
                  <FormLabel>Data de Nascimento</FormLabel>
                  <FormControl>
                    <Input 
                      placeholder="DD/MM/AAAA" 
                      value={field.value}
                      keyboardType="numeric"
                      onChangeText={(text) => {
                        let value = text.replace(/\D/g, '');
                        if (value.length > 4) {
                          value = `${value.slice(0, 2)}/${value.slice(2, 4)}/${value.slice(4, 8)}`;
                        } else if (value.length > 2) {
                          value = `${value.slice(0, 2)}/${value.slice(2)}`;
                        }
                        field.onChange(value.slice(0, 10));
                      }}
                      onBlur={field.onBlur}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </View>

          <Text style={styles.sectionTitle}>Endereço</Text>

          <FormField
            control={form.control}
            name="cep"
            render={({ field }) => (
              <FormItem>
                <FormLabel>CEP</FormLabel>
                <FormControl>
                  <Input
                    placeholder="00000-000"
                    value={field.value}
                    keyboardType="numeric"
                    onChangeText={(text) => {
                      let value = text.replace(/\D/g, '');
                      if (value.length > 5) {
                        value = `${value.slice(0, 5)}-${value.slice(5, 8)}`;
                      }
                      field.onChange(value.slice(0, 9));
                      if (value.length >= 8) {
                        searchCep(value);
                      }
                    }}
                    onBlur={field.onBlur}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <View style={styles.row}>
            <FormField
              control={form.control}
              name="street"
              render={({ field }) => (
                <FormItem style={styles.twoThirds}>
                  <FormLabel>Rua</FormLabel>
                  <FormControl>
                    <Input 
                      value={field.value}
                      onChangeText={field.onChange}
                      onBlur={field.onBlur}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="number"
              render={({ field }) => (
                <FormItem style={styles.oneThird}>
                  <FormLabel>Número (opcional)</FormLabel>
                  <FormControl>
                    <Input 
                      value={field.value}
                      onChangeText={field.onChange}
                      onBlur={field.onBlur}
                      keyboardType="numeric"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </View>

          <FormField
            control={form.control}
            name="complement"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Complemento</FormLabel>
                <FormControl>
                  <Input 
                    value={field.value}
                    onChangeText={field.onChange}
                    onBlur={field.onBlur}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <View style={styles.row}>
            <FormField
              control={form.control}
              name="neighborhood"
              render={({ field }) => (
                <FormItem style={styles.third}>
                  <FormLabel>Bairro</FormLabel>
                  <FormControl>
                    <Input 
                      value={field.value}
                      onChangeText={field.onChange}
                      onBlur={field.onBlur}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="city"
              render={({ field }) => (
                <FormItem style={styles.third}>
                  <FormLabel>Cidade</FormLabel>
                  <FormControl>
                    <Input 
                      value={field.value}
                      onChangeText={field.onChange}
                      onBlur={field.onBlur}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="state"
              render={({ field }) => (
                <FormItem style={styles.third}>
                  <FormLabel>Estado</FormLabel>
                  <FormControl>
                    <Input 
                      value={field.value}
                      onChangeText={field.onChange}
                      onBlur={field.onBlur}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </View>

          <Text style={styles.termsText}>
            Ao criar conta você concorda com os{' '}
            <Text style={styles.termsLink} onPress={() => router.push('/terms')}>Termos de Uso</Text>
            {' '}e a{' '}
            <Text style={styles.termsLink} onPress={() => router.push('/privacy')}>Política de Privacidade</Text>.
          </Text>

          <Button
            onPress={form.handleSubmit(onSubmit)}
            disabled={isLoading}
            style={styles.submitButton}
          >
            {isLoading ? 'Criando conta...' : 'Criar conta'}
          </Button>
        </View>
      </Form>

      <View style={styles.footer}>
        <Text style={styles.footerText}>Já tem uma conta? </Text>
        <TouchableOpacity onPress={() => router.push('/signin')}>
          <Text style={styles.footerLink}>Entrar</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollView: {
    flex: 1,
  },
  container: {
    gap: 24,
    paddingBottom: 32,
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
  successAlert: {
    backgroundColor: '#d1fae5',
    borderColor: '#10b981',
  },
  successText: {
    color: '#065f46',
  },
  errorAlert: {
    backgroundColor: '#fee2e2',
    borderColor: '#ef4444',
  },
  errorText: {
    color: '#991b1b',
  },
  form: {
    gap: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '500',
    marginTop: 8,
    marginBottom: 8,
  },
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  halfWidth: {
    flex: 1,
  },
  twoThirds: {
    flex: 2,
  },
  oneThird: {
    flex: 1,
  },
  third: {
    flex: 1,
  },
  termsText: {
    fontSize: 13,
    color: '#666',
    textAlign: 'center',
    marginTop: 8,
  },
  termsLink: {
    color: '#2563eb',
    textDecorationLine: 'underline',
  },
  submitButton: {
    marginTop: 8,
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
