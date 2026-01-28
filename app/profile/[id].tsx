import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  Linking,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SiteHeader } from '@/components/Header/site-header';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Clock,
  DollarSign,
  Calendar,
  MapPin,
  Briefcase,
  Star,
  Phone,
  Mail,
} from 'lucide-react-native';
import { formatServiceCategory, isValidUUID } from '@/lib/utils';
import { ReviewSection } from '@/components/Review/review-section';
import { FavoriteButton, FavoriteButtonDisabled } from '@/components/Profile/favorite-button';
import { selectWorkerProfile } from '@/core/actions/worker/select-worker-profile.action';
import { supabase } from '@/utils/supabase';
import { rp, rf, wp } from '@/utils/responsive';

function extractNumbers(str: string) {
  return str.replace(/\D/g, '');
}

export default function WorkerProfilePage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [profile, setProfile] = useState<any>(null);
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadProfile();
    loadUser();
  }, [id]);

  const loadUser = async () => {
    const {
      data: { user: currentUser },
    } = await supabase.auth.getUser();
    setUser(currentUser);
  };

  const loadProfile = async () => {
    if (!id || !isValidUUID(id)) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const {
        data: { user: currentUser },
      } = await supabase.auth.getUser();
      const profileData = await selectWorkerProfile(id, currentUser?.id);
      setProfile(profileData);
    } catch (error) {
      console.error('Erro ao carregar perfil:', error);
    } finally {
      setLoading(false);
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

  if (!profile) {
    return (
      <View style={styles.container}>
        <SiteHeader />
        <View style={styles.loadingContainer}>
          <Text>Perfil não encontrado</Text>
        </View>
      </View>
    );
  }

  const isLogged = !!user && profile.enableReview;
  const contato = extractNumbers(profile.info.phone);
  const whatsappUrl = `https://api.whatsapp.com/send/?phone=55${contato}&text&type=phone_number&app_absent=0`;

  return (
    <View style={styles.container}>
      <SiteHeader />
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <View style={styles.profileHeader}>
            <Image
              source={{
                uri: profile.info.profile_image_url || 'https://via.placeholder.com/144',
              }}
              style={styles.profileImage}
            />
            <View style={styles.profileInfo}>
              <Text style={styles.name}>{profile.info.name}</Text>
              <View style={styles.badgeRow}>
                <Badge variant="outline" style={styles.categoryBadge}>
                  {formatServiceCategory(profile.info.service_category)}
                </Badge>
                <View style={styles.locationRow}>
                  <MapPin size={16} color="#666" />
                  <Text style={styles.locationText}>{profile.info.city}</Text>
                </View>
              </View>
              <View style={styles.ratingRow}>
                {[...Array(5)].map((_, i) => (
                  <Star
                    key={i}
                    size={16}
                    color={i < Math.floor(profile.info.rating) ? '#fbbf24' : '#d1d5db'}
                    fill={i < Math.floor(profile.info.rating) ? '#fbbf24' : 'transparent'}
                  />
                ))}
                <Text style={styles.ratingText}>
                  {profile.info.rating.toFixed(1)} ({profile.info.total_reviews})
                </Text>
              </View>
            </View>
          </View>
          {isLogged ? (
            <Button
              onPress={() => Linking.openURL(whatsappUrl)}
              style={styles.contactButton}
            >
              <Text style={styles.contactButtonText}>Entrar em Contato</Text>
            </Button>
          ) : (
            <Button disabled style={styles.contactButton}>
              <Text style={styles.contactButtonText}>Contato</Text>
            </Button>
          )}
        </View>

        <Card>
          <CardHeader>
            <CardTitle>Informações de serviço</CardTitle>
          </CardHeader>
          <CardContent>
            <View style={styles.infoGrid}>
              <View style={styles.infoItem}>
                <Briefcase size={16} color="#2563eb" />
                <View>
                  <Text style={styles.infoLabel}>Serviço</Text>
                  <Text style={styles.infoValue}>
                    {formatServiceCategory(profile.info.service_category)}
                  </Text>
                </View>
              </View>
              <View style={styles.infoItem}>
                <Clock size={16} color="#2563eb" />
                <View>
                  <Text style={styles.infoLabel}>Experiência</Text>
                  <Text style={styles.infoValue}>{profile.info.experience} anos</Text>
                </View>
              </View>
              <View style={styles.infoItem}>
                <DollarSign size={16} color="#2563eb" />
                <View>
                  <Text style={styles.infoLabel}>Taxa horária</Text>
                  <Text style={styles.infoValue}>R${profile.info.hourly_rate}/horas</Text>
                </View>
              </View>
              <View style={styles.infoItem}>
                <Calendar size={16} color="#2563eb" />
                <View>
                  <Text style={styles.infoLabel}>Disponibilidade</Text>
                  <Text style={styles.infoValue}>{profile.info.availability}</Text>
                </View>
              </View>
            </View>
          </CardContent>
        </Card>

        {isLogged ? (
          <FavoriteButton
            workerId={id}
            initialFavorited={profile.favorited}
            style={styles.favoriteButton}
          />
        ) : (
          <FavoriteButtonDisabled />
        )}

        <Card>
          <CardHeader>
            <CardTitle>Descrição do serviço</CardTitle>
          </CardHeader>
          <CardContent>
            <Text style={styles.description}>{profile.info.service_description}</Text>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Informações de contato</CardTitle>
          </CardHeader>
          <CardContent>
            {isLogged ? (
              <View style={styles.contactInfo}>
                <View style={styles.contactItem}>
                  <Phone size={16} color="#2563eb" />
                  <View>
                    <Text style={styles.contactLabel}>Telefone</Text>
                    <Text style={styles.contactValue}>{profile.info.phone}</Text>
                  </View>
                </View>
                <View style={styles.contactItem}>
                  <Mail size={16} color="#2563eb" />
                  <View>
                    <Text style={styles.contactLabel}>Email</Text>
                    <Text style={styles.contactValue}>{profile.info.email}</Text>
                  </View>
                </View>
              </View>
            ) : (
              <Text style={styles.loginPrompt}>
                Faça login para ver as informações de contato
              </Text>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Galeria de Trabalhos</CardTitle>
          </CardHeader>
          <CardContent>
            <Button
              variant="outline"
              onPress={() => router.push(`/profile/${id}/gallery`)}
              style={styles.galleryButton}
            >
              <Text style={styles.galleryButtonText}>Ver Galeria de Trabalhos</Text>
            </Button>
          </CardContent>
        </Card>

        <ReviewSection
          workerId={id}
          userAuthId={user?.id}
          AddReview={isLogged}
        />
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
    marginBottom: rp(24),
    gap: rp(16),
  },
  profileHeader: {
    flexDirection: 'row',
    gap: rp(16),
    flexWrap: 'wrap',
  },
  profileImage: {
    width: wp(144),
    height: wp(144),
    minWidth: wp(120),
    minHeight: wp(120),
    maxWidth: wp(160),
    maxHeight: wp(160),
    borderRadius: 12,
    backgroundColor: '#f0f0f0',
  },
  profileInfo: {
    flex: 1,
    gap: rp(8),
    minWidth: wp(200),
  },
  name: {
    fontSize: rf(24, 20, 28),
    fontWeight: 'bold',
    color: '#000',
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(8),
    flexWrap: 'wrap',
  },
  categoryBadge: {
    backgroundColor: '#dbeafe',
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(4),
    flexWrap: 'wrap',
  },
  locationText: {
    fontSize: rf(14, 12, 16),
    color: '#666',
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(4),
  },
  ratingText: {
    fontSize: rf(14, 12, 16),
    color: '#666',
    marginLeft: rp(4),
  },
  contactButton: {
    width: '100%',
    minHeight: 44,
  },
  contactButtonText: {
    color: '#fff',
    fontSize: rf(16, 14, 18),
    fontWeight: '500',
  },
  infoGrid: {
    gap: rp(16),
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(12),
    flexWrap: 'wrap',
  },
  infoLabel: {
    fontSize: rf(12, 10, 14),
    fontWeight: '500',
    color: '#666',
    marginBottom: rp(2),
  },
  infoValue: {
    fontSize: rf(14, 12, 16),
    color: '#000',
  },
  favoriteButton: {
    marginBottom: rp(16),
  },
  description: {
    fontSize: rf(14, 12, 16),
    color: '#000',
    lineHeight: rf(20, 18, 22),
  },
  contactInfo: {
    gap: rp(16),
  },
  contactItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(12),
    flexWrap: 'wrap',
  },
  contactLabel: {
    fontSize: rf(12, 10, 14),
    fontWeight: '500',
    color: '#666',
    marginBottom: rp(2),
  },
  contactValue: {
    fontSize: rf(14, 12, 16),
    color: '#000',
  },
  loginPrompt: {
    fontSize: rf(14, 12, 16),
    color: '#666',
    textAlign: 'center',
    padding: rp(16),
  },
  galleryButton: {
    minHeight: 44,
  },
  galleryButtonText: {
    fontSize: rf(14, 12, 16),
    color: '#000',
  },
});
