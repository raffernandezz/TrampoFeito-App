import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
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
import { WorkerAvatar } from '@/components/Profile/worker-avatar';
import { selectWorkerProfile } from '@/core/actions/worker/select-worker-profile.action';
import { supabase } from '@/utils/supabase';
import { rp, rf, wp } from '@/utils/responsive';
import * as Location from 'expo-location';

function extractNumbers(str: string) {
  return str.replace(/\D/g, '');
}

export default function WorkerProfilePage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [profile, setProfile] = useState<any>(null);
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [distanceKm, setDistanceKm] = useState<number | null>(null);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const cityCoordsMapRef = useRef<Map<string, { lat: number; lng: number }>>(new Map());

  useEffect(() => {
    loadProfile();
    loadUser();
  }, [id]);

  useEffect(() => {
    if (profile?.info?.city && userLocation) {
      calculateDistance();
    }
  }, [profile, userLocation]);

  const loadUser = async () => {
    const {
      data: { user: currentUser },
    } = await supabase.auth.getUser();
    setUser(currentUser);
  };

  const requestLocationPermission = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        const position = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        if (position?.coords) {
          setUserLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          });
        }
      }
    } catch (error) {
      console.error('Erro ao obter localização:', error);
    }
  };

  const getCityCoordinates = useCallback(async (cityName: string): Promise<{ lat: number; lng: number } | null> => {
    if (!cityName || !cityName.trim()) return null;

    const cacheKey = cityName.trim().toLowerCase();
    if (cityCoordsMapRef.current.has(cacheKey)) {
      return cityCoordsMapRef.current.get(cacheKey) || null;
    }

    try {
      const cleanCityName = cityName.split(' - ')[0].trim();
      const query = encodeURIComponent(`${cleanCityName}, Brasil`);
      const url = `https://nominatim.openstreetmap.org/search?q=${query}&format=json&limit=1`;

      const response = await fetch(url, {
        headers: {
          'User-Agent': 'TrampoFeito-Mobile/1.0',
        },
      });

      if (!response.ok) return null;

      const data = await response.json();
      if (Array.isArray(data) && data.length > 0) {
        const coords = {
          lat: parseFloat(data[0].lat),
          lng: parseFloat(data[0].lon),
        };
        if (!isNaN(coords.lat) && !isNaN(coords.lng)) {
          cityCoordsMapRef.current.set(cacheKey, coords);
          return coords;
        }
      }
    } catch (error) {
      console.error('Erro ao geocodificar cidade:', error);
    }
    return null;
  }, []);

  const haversineDistanceKm = (
    lat1: number,
    lng1: number,
    lat2: number,
    lng2: number
  ): number => {
    const R = 6371;
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLng = ((lng2 - lng1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLng / 2) *
        Math.sin(dLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  const calculateDistance = async () => {
    if (!profile?.info?.city || !userLocation) {
      setDistanceKm(null);
      return;
    }

    try {
      const cityCoords = await getCityCoordinates(profile.info.city);
      if (!cityCoords) {
        setDistanceKm(null);
        return;
      }

      const distance = haversineDistanceKm(
        userLocation.lat,
        userLocation.lng,
        cityCoords.lat,
        cityCoords.lng
      );
      setDistanceKm(distance);
    } catch (error) {
      console.error('Erro ao calcular distância:', error);
      setDistanceKm(null);
    }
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
      if (currentUser && profileData && id) {
        supabase.functions.invoke('notify-profile-view', { body: { worker_id: id } }).catch(() => {});
      }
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
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <View style={styles.profileHeader}>
            <WorkerAvatar
              imageUrl={profile.info.profile_image_url}
              name={profile.info.name}
              size={wp(144)}
              shape="rounded"
            />
            <View style={styles.profileInfo}>
              <Text style={styles.name}>{profile.info.name}</Text>
              <View style={styles.badgeRow}>
                <Badge variant="outline" style={styles.categoryBadge}>
                  {formatServiceCategory(profile.info.service_category)}
                </Badge>
                <View style={styles.locationRow}>
                  <MapPin size={16} color="#666" />
                  <Text style={styles.locationText}>
                    {profile.info.city?.trim() || profile.info.state?.trim() || 'Cidade não informada'}
                    {distanceKm !== null && (
                      <Text style={styles.distanceText}> • {distanceKm.toFixed(1)} km de você</Text>
                    )}
                  </Text>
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
  distanceText: {
    fontSize: rf(14, 12, 16),
    color: '#ee4c58',
    fontWeight: '500',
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
