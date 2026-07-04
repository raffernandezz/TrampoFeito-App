import React, { useState, useEffect, useCallback, memo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, Dimensions, Alert, Linking, Pressable, Image } from 'react-native';
import { useRouter } from 'expo-router';
import { MapPin, Star, Calendar, MessageCircle, Heart } from 'lucide-react-native';
import { WorkerAvatar } from '@/components/Profile/worker-avatar';
import { formatServiceCategory, getInitials } from '@/lib/utils';
import { useFavoriteToast } from '@/contexts/FavoriteToastContext';
import { TWorkerSearchResult } from '@/core/schemas/worker.dto';
import { toggleFavorite } from '@/core/actions/favorites/toogle-favorite.action';
import { selectFavoriteStatusAction } from '@/core/actions/favorites/select-favorite-status.action';
import { rp, rf } from '@/utils/responsive';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const CARD_PADDING_HORIZONTAL = Math.max(16, Math.min(24, SCREEN_WIDTH * 0.04));
const IMAGE_SIZE = Math.max(110, Math.min(160, SCREEN_WIDTH * 0.35));
const CARD_MIN_HEIGHT = Math.max(120, IMAGE_SIZE);
const SEARCH_CARD_HEIGHT = Math.max(112, Math.min(128, SCREEN_WIDTH * 0.32));
const SEARCH_IMAGE_WIDTH = (SCREEN_WIDTH - CARD_PADDING_HORIZONTAL * 2) * 0.45;

function shortenText(input: string, maxLength: number = 30): string {
  if (input.length <= maxLength) {
    return input;
  }
  return input.slice(0, maxLength) + '...';
}

type WorkerCardProps = {
  worker: TWorkerSearchResult;
  onFavoriteToggle?: (workerId: string, favorited: boolean) => void;
  /** 'full' = card normal, 'featured' = card destaque (fundo escuro, mais info), 'search' = card busca, 'compact' = card pequeno */
  variant?: 'full' | 'featured' | 'search' | 'compact';
};

function WorkerCardComponent({ worker, onFavoriteToggle, variant = 'full' }: WorkerCardProps) {
  const router = useRouter();
  const { showFavoriteToast } = useFavoriteToast();
  const [favorited, setFavorited] = useState(false);
  const [isLoadingFavorite, setIsLoadingFavorite] = useState(false);
  const [checkingFavorite, setCheckingFavorite] = useState(true);
  const displayName =
    (worker.user_name && worker.user_name.trim().length > 0
      ? worker.user_name
      : formatServiceCategory(worker.service_category)) || 'Profissional';

  const checkFavoriteStatus = useCallback(async () => {
    try {
      const { favorited: isFavorited } = await selectFavoriteStatusAction(worker.id);
      setFavorited(isFavorited);
    } catch (error) {
      console.error('Error checking favorite status:', error);
    } finally {
      setCheckingFavorite(false);
    }
  }, [worker.id]);

  useEffect(() => {
    checkFavoriteStatus();
  }, [checkFavoriteStatus]);

  const handleUndoRemove = useCallback(async () => {
    const req = await toggleFavorite(String(worker.id));
    if (req.success) {
      setFavorited(true);
      onFavoriteToggle?.(String(worker.id), true);
    }
  }, [worker.id, onFavoriteToggle]);

  const handleToggleFavorite = useCallback(async () => {
    setIsLoadingFavorite(true);
    try {
      const req = await toggleFavorite(String(worker.id));
      if (req.success) {
        const newState = !favorited;
        setFavorited(newState);
        onFavoriteToggle?.(String(worker.id), newState);
        if (newState) {
          showFavoriteToast('added');
        } else {
          showFavoriteToast('removed', handleUndoRemove);
        }
      } else {
        const isLoginRequired = req.message?.includes('logado');
        Alert.alert(
          'Atenção',
          req.message || 'Não foi possível atualizar os favoritos',
          isLoginRequired
            ? [
                { text: 'Cancelar', style: 'cancel' },
                { text: 'Fazer login', onPress: () => router.push('/signin') },
              ]
            : undefined
        );
      }
    } catch (error) {
      console.error('Error toggling favorite:', error);
      Alert.alert('Erro', 'Ocorreu um erro ao atualizar os favoritos');
    } finally {
      setIsLoadingFavorite(false);
    }
  }, [worker.id, favorited, onFavoriteToggle, router, showFavoriteToast, handleUndoRemove]);

  const handleViewProfile = useCallback(() => {
    router.push(`/profile/${worker.id}`);
  }, [router, worker.id]);

  const handleMessage = useCallback(async () => {
    const phone = worker.phone?.replace(/\D/g, '');
    if (phone && phone.length >= 10) {
      const whatsappNumber = phone.startsWith('55') ? phone : `55${phone}`;
      const url = `https://wa.me/${whatsappNumber}`;
      const canOpen = await Linking.canOpenURL(url);
      if (canOpen) {
        await Linking.openURL(url);
      } else {
        router.push(`/profile/${worker.id}`);
      }
    } else {
      router.push(`/profile/${worker.id}`);
    }
  }, [worker.id, worker.phone, router]);

  const isFeatured = variant === 'featured';
  const baseStyles = isFeatured ? featuredStyles : styles;

  return (
    <Pressable
      style={({ pressed }) => [
        variant === 'compact' ? compactStyles.card : variant === 'search' ? searchStyles.card : baseStyles.card,
        pressed && { opacity: 0.9 },
      ]}
      onPress={handleViewProfile}
    >
      {variant === 'compact' ? (
        <>
          <View style={compactStyles.imageWrap}>
            {worker.profile_image_url?.trim() ? (
              <Image
                source={{ uri: worker.profile_image_url }}
                style={compactStyles.image}
                resizeMode="cover"
              />
            ) : (
              <View style={compactStyles.imagePlaceholder}>
                <Text style={compactStyles.imageInitials}>
                  {getInitials(displayName || '?')}
                </Text>
              </View>
            )}
            <TouchableOpacity
              style={compactStyles.favoriteBadge}
              onPress={handleToggleFavorite}
              disabled={isLoadingFavorite || checkingFavorite}
            >
              {checkingFavorite || isLoadingFavorite ? (
                <ActivityIndicator size="small" color="#ee4c58" />
              ) : (
                <Heart
                  size={16}
                  color={favorited ? '#ee4c58' : '#666'}
                  fill={favorited ? '#ee4c58' : 'transparent'}
                />
              )}
            </TouchableOpacity>
          </View>
          <View style={compactStyles.body}>
            <Text style={compactStyles.name} numberOfLines={1}>
              {displayName}
            </Text>
            <Text style={compactStyles.category} numberOfLines={1}>
              {formatServiceCategory(worker.service_category)}
            </Text>
            <View style={compactStyles.metaRow}>
              <View style={compactStyles.metaLeft}>
                <Star size={12} color="#fbbf24" fill="#fbbf24" />
                <Text style={compactStyles.rating}>{worker.average_rating.toFixed(1)}</Text>
              </View>
              <Text style={compactStyles.price}>R$ {worker.hourly_rate}/hr</Text>
            </View>
          </View>
        </>
      ) : variant === 'featured' ? (
        <>
          <View style={baseStyles.leftColumn}>
            <View style={baseStyles.imageContainer}>
              <WorkerAvatar imageUrl={worker.profile_image_url} name={displayName} size={IMAGE_SIZE} shape="rounded" />
              <View style={baseStyles.imageCaption}>
                <Text style={baseStyles.imageCaptionText} numberOfLines={1}>{shortenText(formatServiceCategory(worker.service_category), 18)}</Text>
              </View>
            </View>
            <View style={baseStyles.imageFooter}>
              <Text style={baseStyles.imageFooterLabel}>Disponibilidade</Text>
              <Text style={baseStyles.imageFooterText} numberOfLines={2}>{worker.availability || '—'}</Text>
            </View>
          </View>
          <View style={baseStyles.infoContainer}>
            <View style={baseStyles.header}>
              <View style={baseStyles.nameContainer}>
                <View style={baseStyles.badge}>
                  <Text style={baseStyles.badgeText}>PROFISSIONAL EM DESTAQUE</Text>
                </View>
                <Text style={baseStyles.name} numberOfLines={1}>{displayName.toUpperCase()}</Text>
                <Text style={baseStyles.category} numberOfLines={1}>{shortenText(formatServiceCategory(worker.service_category), 40)}</Text>
              </View>
              <TouchableOpacity style={baseStyles.favoriteIcon} onPress={handleToggleFavorite} disabled={isLoadingFavorite || checkingFavorite}>
                {checkingFavorite || isLoadingFavorite ? (
                  <ActivityIndicator size="small" color="#ee4c58" />
                ) : (
                  <Heart size={20} color={favorited ? '#ee4c58' : '#9ca3af'} fill={favorited ? '#ee4c58' : 'transparent'} />
                )}
              </TouchableOpacity>
            </View>
            <View style={baseStyles.detailsRow}>
              <View style={baseStyles.detailItem}>
                <Calendar size={14} color={isFeatured ? '#d1d5db' : '#666'} />
                <Text style={baseStyles.detailText}>{worker.experience} anos exp.</Text>
              </View>
              <View style={baseStyles.detailItem}>
                <Star size={14} color="#fbbf24" fill="#fbbf24" />
                <Text style={baseStyles.detailText}>{worker.average_rating.toFixed(1)}</Text>
              </View>
            </View>
            <View style={baseStyles.locationRow}>
              <MapPin size={14} color={isFeatured ? '#d1d5db' : '#666'} />
              <Text style={baseStyles.locationText} numberOfLines={1}>
                {worker.user_city?.trim() || worker.user_state?.trim() || 'Cidade não informada'}
                {typeof worker.distance_km === 'number' && isFinite(worker.distance_km) ? ` • ${worker.distance_km.toFixed(1)} km` : ''}
              </Text>
            </View>
            <Text style={baseStyles.price}>R$ {worker.hourly_rate}/hr</Text>
            <View style={baseStyles.actionsRow}>
              <TouchableOpacity style={baseStyles.actionButton} onPress={handleViewProfile}>
                <Text style={baseStyles.actionButtonText}>Ver Perfil</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[baseStyles.actionButton, baseStyles.actionButtonSecondary]} onPress={handleMessage}>
                <MessageCircle size={16} color="#ee4c58" />
                <Text style={baseStyles.actionButtonTextSecondary} numberOfLines={1}>Mensagem</Text>
              </TouchableOpacity>
            </View>
          </View>
        </>
      ) : variant === 'search' ? (
    <>
      <View style={searchStyles.row}>
        <View style={searchStyles.leftImageWrap}>
          {worker.profile_image_url?.trim() ? (
            <Image
              source={{ uri: worker.profile_image_url }}
              style={searchStyles.leftImage}
              resizeMode="cover"
            />
          ) : (
            <View style={searchStyles.leftImagePlaceholder}>
              <Text style={searchStyles.leftImageInitials}>{getInitials(worker.user_name || '?')}</Text>
            </View>
          )}
          <TouchableOpacity
            style={searchStyles.favoriteBadgeTop}
            onPress={handleToggleFavorite}
            disabled={isLoadingFavorite || checkingFavorite}
          >
            {checkingFavorite || isLoadingFavorite ? (
              <ActivityIndicator size="small" color="#ee4c58" />
            ) : (
              <Heart size={18} color={favorited ? '#ee4c58' : '#666'} fill={favorited ? '#ee4c58' : 'transparent'} />
            )}
          </TouchableOpacity>
        </View>
        <View style={searchStyles.rightContent}>
          <Text style={searchStyles.name} numberOfLines={2}>{displayName}</Text>
          <Text style={searchStyles.category} numberOfLines={1}>{shortenText(formatServiceCategory(worker.service_category), 35)}</Text>
          <Text style={searchStyles.price}>R$ {worker.hourly_rate}/hr</Text>
          <View style={searchStyles.metaRow}>
            <MapPin size={12} color="#888" />
            <Text style={searchStyles.metaText} numberOfLines={1}>
              {worker.user_city?.trim() || worker.user_state?.trim() || 'Cidade não informada'}
              {typeof worker.distance_km === 'number' && isFinite(worker.distance_km) ? ` • ${worker.distance_km.toFixed(1)} km` : ''}
            </Text>
          </View>
          <View style={searchStyles.detailsRow}>
            <Star size={12} color="#fbbf24" fill="#fbbf24" />
            <Text style={searchStyles.detailText}>{worker.average_rating.toFixed(1)}</Text>
            <Text style={searchStyles.detailText}> • </Text>
            <Text style={searchStyles.detailText}>{worker.experience} exp.</Text>
          </View>
        </View>
      </View>
    </>
      ) : (
    <>
      <View style={styles.leftColumn}>
        <View style={styles.imageContainer}>
          <WorkerAvatar imageUrl={worker.profile_image_url} name={displayName} size={IMAGE_SIZE} shape="rounded" />
          <View style={styles.imageCaption}>
            <Text style={styles.imageCaptionText} numberOfLines={1}>{shortenText(formatServiceCategory(worker.service_category), 18)}</Text>
          </View>
        </View>
        <View style={styles.imageFooter}>
          <Text style={styles.imageFooterLabel}>Disponibilidade</Text>
          <Text style={styles.imageFooterText} numberOfLines={2}>{worker.availability || '—'}</Text>
        </View>
      </View>
      <View style={styles.infoContainer}>
        <View style={styles.header}>
          <View style={styles.nameContainer}>
            <Text style={styles.name} numberOfLines={1}>{displayName.toUpperCase()}</Text>
            <Text style={styles.category} numberOfLines={1}>{shortenText(formatServiceCategory(worker.service_category), 40)}</Text>
          </View>
          <TouchableOpacity style={styles.favoriteIcon} onPress={handleToggleFavorite} disabled={isLoadingFavorite || checkingFavorite}>
            {checkingFavorite || isLoadingFavorite ? (
              <ActivityIndicator size="small" color="#ee4c58" />
            ) : (
              <Heart size={20} color={favorited ? '#ee4c58' : '#666'} fill={favorited ? '#ee4c58' : 'transparent'} />
            )}
          </TouchableOpacity>
        </View>
        <View style={styles.detailsRow}>
          <View style={styles.detailItem}>
            <Calendar size={14} color="#666" />
            <Text style={styles.detailText}>{worker.experience} anos exp.</Text>
          </View>
          <View style={styles.detailItem}>
            <Star size={14} color="#fbbf24" fill="#fbbf24" />
            <Text style={styles.detailText}>{worker.average_rating.toFixed(1)}</Text>
          </View>
        </View>
        <View style={styles.locationRow}>
          <MapPin size={14} color="#666" />
          <Text style={styles.locationText} numberOfLines={1}>
            {worker.user_city?.trim() || worker.user_state?.trim() || 'Cidade não informada'}
            {typeof worker.distance_km === 'number' && isFinite(worker.distance_km) ? ` • ${worker.distance_km.toFixed(1)} km` : ''}
          </Text>
        </View>
        <Text style={styles.price}>R$ {worker.hourly_rate}/hr</Text>
        <View style={styles.actionsRow}>
          <TouchableOpacity style={styles.actionButton} onPress={handleViewProfile}>
            <Text style={styles.actionButtonText}>Ver Perfil</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.actionButton, styles.actionButtonSecondary]} onPress={handleMessage}>
            <MessageCircle size={16} color="#ee4c58" />
            <Text style={styles.actionButtonTextSecondary} numberOfLines={1}>Mensagem</Text>
          </TouchableOpacity>
        </View>
      </View>
    </>
      )}
    </Pressable>
  );
}

export const WorkerCard = memo(WorkerCardComponent, (prevProps, nextProps) => {
  return (
    prevProps.worker.id === nextProps.worker.id &&
    prevProps.worker.average_rating === nextProps.worker.average_rating &&
    prevProps.worker.distance_km === nextProps.worker.distance_km &&
    prevProps.onFavoriteToggle === nextProps.onFavoriteToggle &&
    prevProps.variant === nextProps.variant
  );
});

const compactStyles = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    borderRadius: 10,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 3,
    width: '100%',
    marginBottom: rp(12),
  },
  imageWrap: {
    width: '100%',
    height: 135,
    backgroundColor: '#f0f0f0',
    position: 'relative',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  imagePlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#e5e7eb',
  },
  imageInitials: {
    fontSize: rf(24),
    fontWeight: '700',
    color: '#ee4c58',
  },
  favoriteBadge: {
    position: 'absolute',
    top: rp(6),
    right: rp(6),
    backgroundColor: 'rgba(255,255,255,0.95)',
    padding: rp(6),
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.06)',
  },
  body: {
    paddingHorizontal: rp(10),
    paddingVertical: rp(8),
    gap: rp(4),
  },
  name: {
    fontSize: rf(14),
    fontWeight: '700',
    color: '#000',
  },
  category: {
    fontSize: rf(11),
    color: '#666',
  },
  metaRow: {
    marginTop: rp(4),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  metaLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  rating: {
    fontSize: rf(12),
    color: '#333',
    fontWeight: '600',
  },
  price: {
    fontSize: rf(14),
    fontWeight: '700',
    color: '#000',
  },
});

const featuredStyles = StyleSheet.create({
  card: {
    backgroundColor: '#1a1d24',
    borderRadius: 12,
    marginBottom: rp(16),
    marginHorizontal: CARD_PADDING_HORIZONTAL,
    flexDirection: 'row',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 4,
    overflow: 'hidden',
    minHeight: CARD_MIN_HEIGHT,
    maxWidth: SCREEN_WIDTH - (CARD_PADDING_HORIZONTAL * 2),
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
  },
  leftColumn: {
    width: IMAGE_SIZE,
    minWidth: IMAGE_SIZE,
    flexDirection: 'column',
  },
  imageContainer: {
    width: IMAGE_SIZE,
    height: IMAGE_SIZE,
    minWidth: IMAGE_SIZE,
    minHeight: IMAGE_SIZE,
    position: 'relative',
    backgroundColor: '#2d323c',
  },
  imageCaption: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingVertical: rp(4),
    paddingHorizontal: rp(6),
    justifyContent: 'center',
  },
  imageCaptionText: {
    fontSize: rf(10),
    color: '#f3f4f6',
    fontWeight: '600',
  },
  imageFooter: {
    flex: 1,
    minHeight: 40,
    backgroundColor: '#252830',
    paddingVertical: 6,
    paddingHorizontal: 6,
    justifyContent: 'center',
    alignItems: 'center',
    borderBottomLeftRadius: 8,
    gap: 2,
  },
  imageFooterLabel: {
    fontSize: rf(9),
    fontWeight: '600',
    color: '#9ca3af',
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  imageFooterText: {
    fontSize: rf(11),
    fontWeight: '600',
    color: '#e5e7eb',
    textAlign: 'center',
  },
  infoContainer: {
    flex: 1,
    padding: rp(12),
    justifyContent: 'space-between',
    minWidth: 0,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: rp(6),
  },
  nameContainer: {
    flex: 1,
    marginRight: rp(6),
    minWidth: 0,
  },
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: rp(8),
    paddingVertical: rp(3),
    borderRadius: 999,
    backgroundColor: 'rgba(239, 68, 68, 0.18)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.65)',
    marginBottom: rp(4),
  },
  badgeText: {
    fontSize: rf(9),
    fontWeight: '700',
    letterSpacing: 0.8,
    color: '#fecaca',
  },
  name: {
    fontSize: rf(15),
    fontWeight: '700',
    color: '#f9fafb',
    marginBottom: 2,
  },
  category: {
    fontSize: rf(12),
    color: '#d1d5db',
    marginTop: 2,
  },
  favoriteIcon: {
    padding: rp(4),
    minWidth: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(8),
    marginBottom: rp(4),
    flexWrap: 'wrap',
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(4),
  },
  detailText: {
    fontSize: rf(12),
    color: '#d1d5db',
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(4),
    marginBottom: rp(6),
  },
  locationText: {
    fontSize: rf(12),
    color: '#d1d5db',
    flex: 1,
    minWidth: 0,
  },
  price: {
    fontSize: rf(18),
    fontWeight: '700',
    color: '#f9fafb',
    marginBottom: rp(8),
    marginTop: rp(2),
  },
  actionsRow: {
    flexDirection: 'row',
    gap: rp(8),
    marginTop: rp(4),
    flexWrap: 'wrap',
  },
  actionButton: {
    flex: 1,
    minWidth: 90,
    backgroundColor: '#ee4c58',
    paddingVertical: rp(8),
    paddingHorizontal: rp(10),
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 40,
  },
  actionButtonSecondary: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#ee4c58',
    flexDirection: 'row',
    gap: rp(6),
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
    minWidth: 100,
  },
  actionButtonText: {
    color: '#fff',
    fontSize: rf(13),
    fontWeight: '600',
  },
  actionButtonTextSecondary: {
    color: '#ee4c58',
    fontSize: rf(13),
    fontWeight: '600',
  },
});

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    borderRadius: 10,
    marginBottom: rp(16),
    marginHorizontal: CARD_PADDING_HORIZONTAL,
    flexDirection: 'row',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    overflow: 'hidden',
    minHeight: CARD_MIN_HEIGHT,
    maxWidth: SCREEN_WIDTH - (CARD_PADDING_HORIZONTAL * 2),
  },
  leftColumn: {
    width: IMAGE_SIZE,
    minWidth: IMAGE_SIZE,
    flexDirection: 'column',
  },
  imageContainer: {
    width: IMAGE_SIZE,
    height: IMAGE_SIZE,
    minWidth: IMAGE_SIZE,
    minHeight: IMAGE_SIZE,
    position: 'relative',
    backgroundColor: '#f0f0f0',
  },
  imageCaption: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.55)',
    paddingVertical: rp(4),
    paddingHorizontal: rp(6),
    justifyContent: 'center',
  },
  imageCaptionText: {
    fontSize: rf(10),
    color: '#fff',
    fontWeight: '600',
  },
  imageFooter: {
    flex: 1,
    minHeight: 40,
    backgroundColor: '#f7f7f7',
    paddingVertical: 6,
    paddingHorizontal: 6,
    justifyContent: 'center',
    alignItems: 'center',
    borderBottomLeftRadius: 8,
    gap: 2,
  },
  imageFooterLabel: {
    fontSize: rf(9),
    fontWeight: '600',
    color: '#666',
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  imageFooterText: {
    fontSize: rf(11),
    fontWeight: '600',
    color: '#333',
    textAlign: 'center',
  },
  infoContainer: {
    flex: 1,
    padding: rp(12),
    justifyContent: 'space-between',
    minWidth: 0,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: rp(6),
  },
  nameContainer: {
    flex: 1,
    marginRight: rp(6),
    minWidth: 0,
  },
  name: {
    fontSize: rf(15),
    fontWeight: '700',
    color: '#000',
    marginBottom: 2,
  },
  category: {
    fontSize: rf(12),
    color: '#666',
    marginTop: 2,
  },
  favoriteIcon: {
    padding: rp(4),
    minWidth: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(8),
    marginBottom: rp(4),
    flexWrap: 'wrap',
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(4),
  },
  detailText: {
    fontSize: rf(12),
    color: '#666',
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(4),
    marginBottom: rp(6),
  },
  locationText: {
    fontSize: rf(12),
    color: '#666',
    flex: 1,
    minWidth: 0,
  },
  price: {
    fontSize: rf(18),
    fontWeight: '700',
    color: '#000',
    marginBottom: rp(8),
    marginTop: rp(2),
  },
  actionsRow: {
    flexDirection: 'row',
    gap: rp(8),
    marginTop: rp(4),
    flexWrap: 'wrap',
  },
  actionButton: {
    flex: 1,
    minWidth: 90,
    backgroundColor: '#ee4c58',
    paddingVertical: rp(8),
    paddingHorizontal: rp(10),
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 40,
  },
  actionButtonSecondary: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#ee4c58',
    flexDirection: 'row',
    gap: rp(6),
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
    minWidth: 100,
  },
  actionButtonText: {
    color: '#fff',
    fontSize: rf(13),
    fontWeight: '600',
  },
  actionButtonTextSecondary: {
    color: '#ee4c58',
    fontSize: rf(13),
    fontWeight: '600',
  },
});

const searchStyles = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    borderRadius: 10,
    marginBottom: rp(12),
    marginHorizontal: CARD_PADDING_HORIZONTAL,
    flexDirection: 'row',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
    overflow: 'hidden',
    minHeight: SEARCH_CARD_HEIGHT,
    maxWidth: SCREEN_WIDTH - (CARD_PADDING_HORIZONTAL * 2),
  },
  row: {
    flex: 1,
    flexDirection: 'row',
    minHeight: SEARCH_CARD_HEIGHT,
  },
  leftImageWrap: {
    width: SEARCH_IMAGE_WIDTH,
    minWidth: SEARCH_IMAGE_WIDTH,
    height: SEARCH_CARD_HEIGHT,
    backgroundColor: '#f0f0f0',
    position: 'relative',
    overflow: 'hidden',
  },
  leftImage: {
    width: '100%',
    height: '100%',
    backgroundColor: '#f0f0f0',
  },
  leftImagePlaceholder: {
    width: '100%',
    height: '100%',
    backgroundColor: '#e8e8e8',
    justifyContent: 'center',
    alignItems: 'center',
  },
  leftImageInitials: {
    fontSize: rf(24),
    fontWeight: '700',
    color: '#ee4c58',
    letterSpacing: 0.5,
  },
  favoriteBadgeTop: {
    position: 'absolute',
    top: rp(6),
    right: rp(6),
    backgroundColor: 'rgba(255,255,255,0.95)',
    padding: rp(6),
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.06)',
  },
  rightContent: {
    flex: 1,
    paddingVertical: rp(10),
    paddingHorizontal: rp(12),
    paddingLeft: rp(12),
    justifyContent: 'space-between',
    minWidth: 0,
  },
  name: {
    fontSize: rf(15),
    fontWeight: '700',
    color: '#000',
    marginBottom: 2,
  },
  category: {
    fontSize: rf(12),
    color: '#666',
    marginBottom: 4,
  },
  price: {
    fontSize: rf(18),
    fontWeight: '700',
    color: '#000',
    marginTop: 2,
    marginBottom: 2,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  metaText: {
    fontSize: rf(11),
    color: '#888',
    flex: 1,
  },
  detailsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    marginTop: 2,
    flexWrap: 'wrap',
  },
  detailText: {
    fontSize: rf(11),
    color: '#666',
  },
});
