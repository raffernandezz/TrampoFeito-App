import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SiteHeader } from '@/components/Header/site-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { SelectComponent } from '@/components/ui/select';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Briefcase, Save } from 'lucide-react-native';
import { registerWorkder } from '@/core/actions/worker/register-worker.action';
import { supabase } from '@/utils/supabase';
import { selectStaticFilters } from '@/core/actions/search/select-static-filters.action';
import { availabilityArr } from '@/core/actions/filters-options';
import { sanitizeStr } from '@/lib/sanitize-str';
import { rp, rf, wp } from '@/utils/responsive';

const registerWorkerSchema = z.object({
  phone: z
    .string()
    .min(10, { message: 'Telefone inválido' })
    .regex(/^[\d\s\(\)\-\+]+$/, { message: 'Telefone inválido' }),
  serviceCategory: z.string().min(1, { message: 'Selecione uma categoria' }),
  serviceDescription: z
    .string()
    .min(50, { message: 'Descrição deve ter pelo menos 50 caracteres' })
    .max(1600, { message: 'Descrição deve ter no máximo 1600 caracteres' }),
  availability: z.string().min(1, { message: 'Selecione a disponibilidade' }),
  experience: z
    .string()
    .regex(/^\d+$/, { message: 'Experiência deve ser um número' })
    .refine((val) => parseInt(val) >= 0 && parseInt(val) <= 50, {
      message: 'Experiência deve ser entre 0 e 50 anos',
    }),
  hourlyRate: z
    .string()
    .regex(/^\d+([.,]\d{1,2})?$/, { message: 'Valor inválido' })
    .refine((val) => parseFloat(val.replace(',', '.')) > 0, {
      message: 'Valor deve ser maior que zero',
    }),
});

export default function RegisterWorker() {
  const router = useRouter();
  const [staticFilters, setStaticFilters] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const form = useForm<z.infer<typeof registerWorkerSchema>>({
    resolver: zodResolver(registerWorkerSchema),
    defaultValues: {
      phone: '',
      serviceCategory: '',
      serviceDescription: '',
      availability: '',
      experience: '0',
      hourlyRate: '',
    },
  });

  useEffect(() => {
    loadStaticFilters();
    checkExistingWorker();
  }, []);

  const loadStaticFilters = async () => {
    try {
      const filters = await selectStaticFilters();
      setStaticFilters(filters);
    } catch (error) {
      console.error('Erro ao carregar filtros:', error);
    } finally {
      setLoading(false);
    }
  };

  const checkExistingWorker = async () => {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.replace('/signin');
        return;
      }

      const { data: existingWorker } = await supabase
        .from('workerprofiles')
        .select('id')
        .eq('auth_id', user.id)
        .single();

      if (existingWorker) {
        Alert.alert(
          'Já cadastrado',
          'Você já possui um perfil de trabalhador cadastrado.',
          [
            {
              text: 'Ver meu perfil',
              onPress: () => router.push('/profile/me'),
            },
            { text: 'OK', style: 'cancel' },
          ]
        );
      }
    } catch (error) {
      console.error('Erro ao verificar trabalhador:', error);
    }
  };

  const handleSubmit = async (values: z.infer<typeof registerWorkerSchema>) => {
    try {
      setSaving(true);

      // Validações adicionais
      const validCategory = sanitizeStr(values.serviceCategory);
      if (!validCategory.ok) {
        Alert.alert('Erro', validCategory.errors[0]);
        return;
      }

      const validDescription = sanitizeStr(values.serviceDescription, true, 1600);
      if (!validDescription.ok) {
        Alert.alert('Erro', validDescription.errors[0]);
        return;
      }

      const result = await registerWorkder({
        phone: values.phone,
        serviceCategory: values.serviceCategory,
        serviceDescription: values.serviceDescription,
        availability: values.availability,
        experience: parseInt(values.experience),
        hourlyRate: parseFloat(values.hourlyRate.replace(',', '.')),
      });

      if (result.ok) {
        supabase.functions.invoke('notify-new-worker-in-area', {}).catch(() => {});
        Alert.alert(
          'Sucesso',
          'Perfil de trabalhador cadastrado com sucesso!',
          [
            {
              text: 'Ver meu perfil',
              onPress: () => router.push('/profile/me'),
            },
          ]
        );
      } else {
        Alert.alert('Erro', result.error || 'Não foi possível cadastrar o perfil');
      }
    } catch (error: any) {
      console.error('Erro ao cadastrar trabalhador:', error);
      Alert.alert('Erro', error.message || 'Não foi possível cadastrar o perfil');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <SiteHeader />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#ee4c58" />
          <Text style={styles.loadingText}>Carregando...</Text>
        </View>
      </View>
    );
  }

  const categories = (staticFilters?.categories || []).filter((c: string) => c !== 'Todos');

  return (
    <View style={styles.container}>
      <SiteHeader />
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <Briefcase size={32} color="#ee4c58" />
          <Text style={styles.title}>Cadastro de Trabalhador</Text>
          <Text style={styles.subtitle}>
            Preencha os dados abaixo para se cadastrar como trabalhador na plataforma
          </Text>
        </View>

        <Card>
          <CardHeader>
            <CardTitle>Informações do Serviço</CardTitle>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <View style={styles.form}>
                <FormField
                  control={form.control}
                  name="phone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Telefone</FormLabel>
                      <FormControl>
                        <Input
                          value={field.value}
                          placeholder="(00) 00000-0000"
                          keyboardType="phone-pad"
                          onChangeText={(text) => {
                            let value = text.replace(/\D/g, '');
                            if (value.length > 10) {
                              value = `(${value.slice(0, 2)}) ${value.slice(2, 7)}-${value.slice(7, 11)}`;
                            } else if (value.length > 6) {
                              value = `(${value.slice(0, 2)}) ${value.slice(2, 6)}-${value.slice(6)}`;
                            } else if (value.length > 2) {
                              value = `(${value.slice(0, 2)}) ${value.slice(2)}`;
                            }
                            field.onChange(value);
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
                  name="serviceCategory"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Categoria do Serviço</FormLabel>
                      <FormControl>
                        <SelectComponent
                          value={field.value}
                          onValueChange={field.onChange}
                          placeholder="Selecione uma categoria"
                          options={categories.map((cat: string) => ({
                            label: cat,
                            value: cat,
                          }))}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="serviceDescription"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Descrição do Serviço</FormLabel>
                      <FormControl>
                        <Input
                          value={field.value}
                          onChangeText={field.onChange}
                          onBlur={field.onBlur}
                          placeholder="Descreva seus serviços, experiência e especialidades (mínimo 50 caracteres)"
                          multiline
                          numberOfLines={6}
                          textAlignVertical="top"
                          style={styles.textArea}
                        />
                      </FormControl>
                      <FormMessage />
                      <Text style={styles.charCount}>
                        {field.value?.length || 0}/1600 caracteres
                      </Text>
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="availability"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Disponibilidade</FormLabel>
                      <FormControl>
                        <SelectComponent
                          value={field.value}
                          onValueChange={field.onChange}
                          placeholder="Selecione a disponibilidade"
                          options={availabilityArr.map((avail: string) => ({
                            label: avail,
                            value: avail,
                          }))}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <View style={styles.row}>
                  <FormField
                    control={form.control}
                    name="experience"
                    render={({ field }) => (
                      <FormItem style={styles.halfWidth}>
                        <FormLabel>Anos de Experiência</FormLabel>
                        <FormControl>
                          <Input
                            value={field.value}
                            onChangeText={field.onChange}
                            onBlur={field.onBlur}
                            placeholder="0"
                            keyboardType="numeric"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="hourlyRate"
                    render={({ field }) => (
                      <FormItem style={styles.halfWidth}>
                        <FormLabel>Taxa Horária (R$)</FormLabel>
                        <FormControl>
                          <Input
                            value={field.value}
                            placeholder="0,00"
                            keyboardType="decimal-pad"
                            onChangeText={(text) => {
                              let value = text.replace(/[^\d,]/g, '');
                              if (value.includes(',')) {
                                const parts = value.split(',');
                                if (parts[1] && parts[1].length > 2) {
                                  value = `${parts[0]},${parts[1].slice(0, 2)}`;
                                }
                              }
                              field.onChange(value);
                            }}
                            onBlur={field.onBlur}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </View>

                <Button
                  onPress={form.handleSubmit(handleSubmit)}
                  disabled={saving}
                  style={styles.submitButton}
                >
                  {saving ? (
                    <>
                      <ActivityIndicator size="small" color="#fff" />
                      <Text style={styles.submitButtonText}>Cadastrando...</Text>
                    </>
                  ) : (
                    <>
                      <Save size={16} color="#fff" />
                      <Text style={styles.submitButtonText}>Cadastrar como Trabalhador</Text>
                    </>
                  )}
                </Button>
              </View>
            </Form>
          </CardContent>
        </Card>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F7F7F7',
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: rp(16),
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: rp(32),
  },
  loadingText: {
    marginTop: rp(16),
    fontSize: rf(14),
    color: '#666',
  },
  header: {
    alignItems: 'center',
    marginBottom: rp(24),
    gap: rp(12),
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
  },
  row: {
    flexDirection: 'row',
    gap: rp(12),
  },
  halfWidth: {
    flex: 1,
  },
  textArea: {
    minHeight: 120,
    paddingTop: rp(12),
  },
  charCount: {
    fontSize: rf(12),
    color: '#666',
    textAlign: 'right',
    marginTop: rp(4),
  },
  submitButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: rp(8),
    minHeight: 44,
    marginTop: rp(8),
  },
  submitButtonText: {
    color: '#fff',
    fontSize: rf(16, 14, 18),
    fontWeight: '600',
  },
});
