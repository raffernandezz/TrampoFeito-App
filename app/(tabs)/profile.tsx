import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  RefreshControl,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SiteHeader } from '@/components/Header/site-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  User,
  Mail,
  MapPin,
  Phone,
  Briefcase,
  CreditCard,
  Camera,
  Edit,
  Save,
  X,
} from 'lucide-react-native';
import { supabase } from '@/utils/supabase';
import { updateUser } from '@/core/actions/user/update-user.action';
import { TUserUpdate } from '@/core/schemas/user.dto';
import { getInitials } from '@/lib/utils';
import { getSubscriptionStatus } from '@/core/actions/subscription/get-subscription-status.action';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system';
import { rp, rf, wp } from '@/utils/responsive';

const profileSchema = z.object({
  name: z.string().min(3, { message: 'Nome deve ter pelo menos 3 caracteres' }),
  email: z.string().email({ message: 'E-mail inválido' }),
  cep: z.string().optional(),
  street: z.string().optional(),
  number: z.string().optional(),
  complement: z.string().optional(),
  neighborhood: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
});

export default function Profile() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [subscriptionStatus, setSubscriptionStatus] = useState<any>(null);

  const form = useForm<z.infer<typeof profileSchema>>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: '',
      email: '',
      cep: '',
      street: '',
      number: '',
      complement: '',
      neighborhood: '',
      city: '',
      state: '',
    },
  });

  useEffect(() => {
    loadProfile();
    loadSubscriptionStatus();
  }, []);

  const loadProfile = async () => {
    try {
      setLoading(true);
      const {
        data: { user: currentUser },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !currentUser) {
        router.replace('/signin');
        return;
      }

      setUser(currentUser);

      const { data: profileData, error: profileError } = await supabase
        .from('users')
        .select('*, workerprofiles(id)')
        .eq('auth_id', currentUser.id)
        .single();

      if (profileError) {
        console.error('Erro ao carregar perfil:', profileError);
        Alert.alert('Erro', 'Não foi possível carregar o perfil');
        return;
      }

      setProfile(profileData);
      form.reset({
        name: profileData.name || '',
        email: profileData.email || currentUser.email || '',
        cep: profileData.cep || '',
        street: profileData.street || '',
        number: profileData.number || '',
        complement: profileData.complement || '',
        neighborhood: profileData.neighborhood || '',
        city: profileData.city || '',
        state: profileData.state || '',
      });
    } catch (error) {
      console.error('Erro ao carregar perfil:', error);
      Alert.alert('Erro', 'Não foi possível carregar o perfil');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const loadSubscriptionStatus = async () => {
    const status = await getSubscriptionStatus();
    setSubscriptionStatus(status);
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadProfile();
    loadSubscriptionStatus();
  };

  const handleSave = async (values: z.infer<typeof profileSchema>) => {
    try {
      setSaving(true);
      const success = await updateUser(values as TUserUpdate);

      if (success) {
        Alert.alert('Sucesso', 'Perfil atualizado com sucesso!');
        setIsEditing(false);
        await loadProfile();
      } else {
        Alert.alert('Erro', 'Não foi possível atualizar o perfil');
      }
    } catch (error) {
      console.error('Erro ao salvar perfil:', error);
      Alert.alert('Erro', 'Não foi possível atualizar o perfil');
    } finally {
      setSaving(false);
    }
  };

  const handleImagePicker = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permissão necessária', 'Precisamos de permissão para acessar suas fotos');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      try {
        const imageUri = result.assets[0].uri;
        const filename = `profile_${user.id}_${Date.now()}.jpg`;
        
        // Lê o arquivo como base64
        const base64 = await FileSystem.readAsStringAsync(imageUri, {
          encoding: 'base64' as any,
        });

        // Converte base64 para ArrayBuffer para upload
        const byteCharacters = atob(base64);
        const byteNumbers = new Array(byteCharacters.length);
        for (let i = 0; i < byteCharacters.length; i++) {
          byteNumbers[i] = byteCharacters.charCodeAt(i);
        }
        const byteArray = new Uint8Array(byteNumbers);

        // Upload para Supabase Storage
        const { data, error } = await supabase.storage
          .from('profiles')
          .upload(filename, byteArray, {
            contentType: 'image/jpeg',
            upsert: true,
          });

        if (error) {
          console.error('Erro no upload:', error);
          throw error;
        }

        // Obtém a URL pública
        const {
          data: { publicUrl },
        } = supabase.storage.from('profiles').getPublicUrl(filename);

        // Atualiza o perfil no banco
        const { error: updateError } = await supabase
          .from('users')
          .update({ profile_image_url: publicUrl })
          .eq('auth_id', user.id);

        if (updateError) {
          console.error('Erro ao atualizar perfil:', updateError);
          throw updateError;
        }

        Alert.alert('Sucesso', 'Foto de perfil atualizada!');
        await loadProfile();
      } catch (error: any) {
        console.error('Erro ao fazer upload da imagem:', error);
        Alert.alert(
          'Erro',
          error?.message || 'Não foi possível atualizar a foto. Verifique se o bucket "profiles" existe no Supabase Storage.'
        );
      }
    }
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <SiteHeader />
        <View style={styles.loadingContainer}>
          <Text>Carregando perfil...</Text>
        </View>
      </View>
    );
  }

  if (!user || !profile) {
    return (
      <View style={styles.container}>
        <SiteHeader />
        <View style={styles.loadingContainer}>
          <Text>Perfil não encontrado</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <SiteHeader />
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        <View style={styles.header}>
          <TouchableOpacity onPress={handleImagePicker} style={styles.avatarContainer}>
            {profile.profile_image_url ? (
              <Image
                source={{ uri: profile.profile_image_url }}
                style={styles.avatar}
              />
            ) : (
              <View style={[styles.avatar, styles.avatarFallback]}>
                <Text style={styles.avatarText}>{getInitials(profile.name || 'U')}</Text>
              </View>
            )}
            <View style={styles.cameraIcon}>
              <Camera size={16} color="#fff" />
            </View>
          </TouchableOpacity>

          <View style={styles.headerActions}>
            {isEditing ? (
              <>
                <Button
                  variant="outline"
                  onPress={() => {
                    setIsEditing(false);
                    form.reset();
                  }}
                  style={styles.actionButton}
                >
                  <X size={16} color="#000" />
                  <Text style={styles.actionButtonText}>Cancelar</Text>
                </Button>
                <Button
                  onPress={form.handleSubmit(handleSave)}
                  disabled={saving}
                  style={styles.actionButton}
                >
                  <Save size={16} color="#fff" />
                  <Text style={styles.actionButtonText}>
                    {saving ? 'Salvando...' : 'Salvar'}
                  </Text>
                </Button>
              </>
            ) : (
              <Button
                variant="outline"
                onPress={() => setIsEditing(true)}
                style={styles.actionButton}
              >
                <Edit size={16} color="#000" />
                <Text style={styles.actionButtonText}>Editar Perfil</Text>
              </Button>
            )}
          </View>
        </View>

        <Card>
          <CardHeader>
            <CardTitle>Informações Pessoais</CardTitle>
          </CardHeader>
          <CardContent>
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
                          {...field}
                          editable={isEditing}
                          placeholder="Seu nome"
                          style={!isEditing ? styles.inputDisabled : undefined}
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
                          {...field}
                          editable={isEditing}
                          keyboardType="email-address"
                          autoCapitalize="none"
                          placeholder="seu@email.com"
                          style={!isEditing ? styles.inputDisabled : undefined}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </View>
            </Form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Endereço</CardTitle>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <View style={styles.form}>
                <FormField
                  control={form.control}
                  name="cep"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>CEP</FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          editable={isEditing}
                          placeholder="00000-000"
                          style={!isEditing ? styles.inputDisabled : undefined}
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
                            {...field}
                            editable={isEditing}
                            placeholder="Nome da rua"
                            style={!isEditing ? styles.inputDisabled : undefined}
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
                        <FormLabel>Número</FormLabel>
                        <FormControl>
                          <Input
                            {...field}
                            editable={isEditing}
                            placeholder="123"
                            style={!isEditing ? styles.inputDisabled : undefined}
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
                          {...field}
                          editable={isEditing}
                          placeholder="Apto, bloco, etc"
                          style={!isEditing ? styles.inputDisabled : undefined}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="neighborhood"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Bairro</FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          editable={isEditing}
                          placeholder="Nome do bairro"
                          style={!isEditing ? styles.inputDisabled : undefined}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <View style={styles.row}>
                  <FormField
                    control={form.control}
                    name="city"
                    render={({ field }) => (
                      <FormItem style={styles.halfWidth}>
                        <FormLabel>Cidade</FormLabel>
                        <FormControl>
                          <Input
                            {...field}
                            editable={isEditing}
                            placeholder="Cidade"
                            style={!isEditing ? styles.inputDisabled : undefined}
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
                      <FormItem style={styles.halfWidth}>
                        <FormLabel>Estado</FormLabel>
                        <FormControl>
                          <Input
                            {...field}
                            editable={isEditing}
                            placeholder="UF"
                            style={!isEditing ? styles.inputDisabled : undefined}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </View>
              </View>
            </Form>
          </CardContent>
        </Card>

        {subscriptionStatus?.hasActiveSubscription && (
          <Card>
            <CardHeader>
              <CardTitle>Assinatura</CardTitle>
            </CardHeader>
            <CardContent>
              <View style={styles.subscriptionInfo}>
                <Text style={styles.subscriptionText}>
                  Plano: {subscriptionStatus.plan?.name}
                </Text>
                <Button
                  variant="outline"
                  onPress={() => router.push('/subscription')}
                  style={styles.subscriptionButton}
                >
                  <CreditCard size={16} color="#000" />
                  <Text style={styles.subscriptionButtonText}>Gerenciar Assinatura</Text>
                </Button>
              </View>
            </CardContent>
          </Card>
        )}

        {profile.workerprofiles && profile.workerprofiles.length > 0 ? (
          <Card>
            <CardHeader>
              <CardTitle>Perfil de Trabalhador</CardTitle>
            </CardHeader>
            <CardContent>
              <Button
                variant="outline"
                onPress={() => router.push('/profile/me')}
                style={styles.workerButton}
              >
                <Briefcase size={16} color="#000" />
                <Text style={styles.workerButtonText}>Ver Meu Perfil de Trabalhador</Text>
              </Button>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardHeader>
              <CardTitle>Seja um Trabalhador</CardTitle>
            </CardHeader>
            <CardContent>
              <Text style={styles.workerText}>
                Cadastre-se como trabalhador e comece a oferecer seus serviços na plataforma!
              </Text>
              <Button
                onPress={() => router.push('/register-worker')}
                style={styles.workerButton}
              >
                <Briefcase size={16} color="#fff" />
                <Text style={styles.workerButtonText}>Cadastrar como Trabalhador</Text>
              </Button>
            </CardContent>
          </Card>
        )}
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
  header: {
    alignItems: 'center',
    marginBottom: rp(24),
    gap: rp(16),
  },
  avatarContainer: {
    position: 'relative',
  },
  avatar: {
    width: wp(120),
    height: wp(120),
    borderRadius: wp(60),
    backgroundColor: '#f0f0f0',
  },
  avatarFallback: {
    backgroundColor: '#fee2e2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: rf(32),
    fontWeight: 'bold',
    color: '#991b1b',
  },
  cameraIcon: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: '#ee4c58',
    borderRadius: 16,
    padding: rp(8),
    borderWidth: 2,
    borderColor: '#fff',
  },
  headerActions: {
    flexDirection: 'row',
    gap: rp(12),
    width: '100%',
    maxWidth: wp(400),
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: rp(8),
    minHeight: 44,
  },
  actionButtonText: {
    fontSize: rf(14),
  },
  form: {
    gap: rp(16),
  },
  inputDisabled: {
    backgroundColor: '#f5f5f5',
    color: '#666',
  },
  row: {
    flexDirection: 'row',
    gap: rp(12),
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
  subscriptionInfo: {
    gap: rp(12),
  },
  subscriptionText: {
    fontSize: rf(14),
    color: '#000',
    marginBottom: rp(8),
  },
  subscriptionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: rp(8),
    minHeight: 44,
  },
  subscriptionButtonText: {
    fontSize: rf(14),
    color: '#000',
  },
  workerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: rp(8),
    minHeight: 44,
    marginTop: rp(8),
  },
  workerButtonText: {
    fontSize: rf(14),
  },
  workerText: {
    fontSize: rf(14),
    color: '#666',
    marginBottom: rp(12),
    lineHeight: rf(20),
  },
});
