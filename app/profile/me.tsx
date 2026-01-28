import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  RefreshControl,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SiteHeader } from '@/components/Header/site-header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Phone,
  Mail,
  Clock,
  DollarSign,
  Calendar,
  MapPin,
  Briefcase,
  Star,
} from 'lucide-react-native';
import { formatServiceCategory } from '@/lib/utils';
import { ReviewSection } from '@/components/Review/review-section';
import { supabase } from '@/utils/supabase';
import { fixOneToOne } from '@/core/schemas/utils';
import { wp, hp, rf, rp } from '@/utils/responsive';

export default function CurrentWorkerProfile() {
  const router = useRouter();
  const [profile, setProfile] = useState<any>(null);
  const [reviews, setReviews] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      setLoading(true);
      const {
        data: { user },
        error: errorUsers,
      } = await supabase.auth.getUser();

      if (!user || errorUsers) {
        router.replace('/signin');
        return;
      }

      const { data: profileData, error } = await supabase
        .from('workerprofiles')
        .select(
          `id,
          worker_user,
          phone,
          service_category,
          service_description,
          availability,
          experience,
          hourly_rate,
          average_rating,
          total_reviews,
          users(name, email, city, profile_image_url)`
        )
        .eq('auth_id', user.id)
        .single();

      if (error || !profileData) {
        console.error('Erro ao carregar perfil:', error);
        return;
      }

      const { data: workerReviews, error: reviewsError } = await supabase
        .from('reviews')
        .select(
          `id,
          rating,
          comment,
          created_at,
          users(name, city)`
        )
        .eq('worker_id', profileData.id);

      if (reviewsError) {
        console.error('Erro ao carregar reviews:', reviewsError);
        setReviews([]);
      } else {
      const formattedReviews = (workerReviews || []).map((item: any) => ({
        id: item.id,
        username: fixOneToOne(item.users)?.name || 'Anônimo',
        rating: item.rating,
        comment: item.comment,
        created_at: item.created_at,
      }));

      setReviews(formattedReviews);
      }

      const data = {
        id: profileData.id,
        name: fixOneToOne(profileData.users)?.name || '',
        email: fixOneToOne(profileData.users)?.email || '',
        city: fixOneToOne(profileData.users)?.city || '',
        profile_image_url: fixOneToOne(profileData.users)?.profile_image_url || '',
        phone: profileData.phone,
        service_category: profileData.service_category,
        service_description: profileData.service_description,
        availability: profileData.availability,
        experience: profileData.experience,
        hourly_rate: profileData.hourly_rate,
        rating: profileData.average_rating || 0,
        total_reviews: profileData.total_reviews || 0,
      };

      setProfile(data);
    } catch (error) {
      console.error('Erro ao carregar perfil:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadProfile();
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

  return (
    <View style={styles.container}>
      <SiteHeader />
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        <View style={styles.header}>
          <View style={styles.profileHeader}>
            <Image
              source={{
                uri: profile.profile_image_url || 'https://via.placeholder.com/144',
              }}
              style={styles.profileImage}
            />
            <View style={styles.profileInfo}>
              <Text style={styles.name}>{profile.name}</Text>
              <View style={styles.badgeRow}>
                <View style={styles.categoryBadge}>
                  <Text style={styles.categoryBadgeText}>
                    {formatServiceCategory(profile.service_category)}
                  </Text>
                </View>
                <View style={styles.locationRow}>
                  <MapPin size={16} color="#666" />
                  <Text style={styles.locationText}>{profile.city}</Text>
                </View>
              </View>
              <View style={styles.ratingRow}>
                {[...Array(5)].map((_, i) => (
                  <Star
                    key={i}
                    size={16}
                    color={i < Math.floor(profile.rating) ? '#fbbf24' : '#d1d5db'}
                    fill={i < Math.floor(profile.rating) ? '#fbbf24' : 'transparent'}
                  />
                ))}
                <Text style={styles.ratingText}>
                  {profile.rating.toFixed(1)} ({profile.total_reviews || 0})
                </Text>
              </View>
            </View>
          </View>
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
                    {formatServiceCategory(profile.service_category)}
                  </Text>
                </View>
              </View>
              <View style={styles.infoItem}>
                <Clock size={16} color="#2563eb" />
                <View>
                  <Text style={styles.infoLabel}>Experiência</Text>
                  <Text style={styles.infoValue}>{profile.experience} anos</Text>
                </View>
              </View>
              <View style={styles.infoItem}>
                <DollarSign size={16} color="#2563eb" />
                <View>
                  <Text style={styles.infoLabel}>Taxa horária</Text>
                  <Text style={styles.infoValue}>R${profile.hourly_rate}/horas</Text>
                </View>
              </View>
              <View style={styles.infoItem}>
                <Calendar size={16} color="#2563eb" />
                <View>
                  <Text style={styles.infoLabel}>Disponibilidade</Text>
                  <Text style={styles.infoValue}>{profile.availability}</Text>
                </View>
              </View>
            </View>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Descrição do serviço</CardTitle>
          </CardHeader>
          <CardContent>
            <Text style={styles.description}>{profile.service_description}</Text>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Informações de contato</CardTitle>
          </CardHeader>
          <CardContent>
            <View style={styles.contactInfo}>
              <View style={styles.contactItem}>
                <Phone size={16} color="#2563eb" />
                <View>
                  <Text style={styles.contactLabel}>Telefone</Text>
                  <Text style={styles.contactValue}>{profile.phone}</Text>
                </View>
              </View>
              <View style={styles.contactItem}>
                <Mail size={16} color="#2563eb" />
                <View>
                  <Text style={styles.contactLabel}>Email</Text>
                  <Text style={styles.contactValue}>{profile.email}</Text>
                </View>
              </View>
            </View>
          </CardContent>
        </Card>

        <ReviewSection
          workerId={profile.id}
          AddReview={false}
          reviews={reviews}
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
    fontSize: rf(24),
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
    paddingHorizontal: rp(8),
    paddingVertical: rp(4),
    borderRadius: 4,
  },
  categoryBadgeText: {
    fontSize: rf(12),
    color: '#1e40af',
    fontWeight: '500',
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(4),
    flexWrap: 'wrap',
  },
  locationText: {
    fontSize: rf(14),
    color: '#666',
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(4),
  },
  ratingText: {
    fontSize: rf(14),
    color: '#666',
    marginLeft: rp(4),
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
    fontSize: rf(12),
    fontWeight: '500',
    color: '#666',
    marginBottom: rp(2),
  },
  infoValue: {
    fontSize: rf(14),
    color: '#000',
  },
  description: {
    fontSize: rf(14),
    color: '#000',
    lineHeight: rf(20),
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
    fontSize: rf(12),
    fontWeight: '500',
    color: '#666',
    marginBottom: rp(2),
  },
  contactValue: {
    fontSize: rf(14),
    color: '#000',
  },
});
