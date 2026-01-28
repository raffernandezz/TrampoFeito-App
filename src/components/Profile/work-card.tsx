import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity, ActivityIndicator, Dimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { Button } from '@/components/ui/button';
import { MapPin, Star, Calendar, MessageCircle, Heart, Briefcase } from 'lucide-react-native';
import { TWorkerSearchResult } from '@/core/schemas/worker.dto';
import { toggleFavorite } from '@/core/actions/favorites/toogle-favorite.action';
import { selectFavoriteStatusAction } from '@/core/actions/favorites/select-favorite-status.action';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

// Dimensões responsivas baseadas na largura da tela
// Calcula padding horizontal: mínimo 16px, máximo 4% da largura da tela
const CARD_PADDING_HORIZONTAL = Math.max(16, Math.min(24, SCREEN_WIDTH * 0.04));

// Tamanho da imagem: 35% da largura, mas entre 110px e 160px
const IMAGE_SIZE = Math.max(110, Math.min(160, SCREEN_WIDTH * 0.35));

// Altura mínima do card baseada no tamanho da imagem
const CARD_MIN_HEIGHT = Math.max(120, IMAGE_SIZE);

// Escala de fonte: baseada em iPhone padrão (375px)
// Telas menores: escala menor, telas maiores: escala maior (máximo 1.2x)
const FONT_SCALE = Math.min(1.2, Math.max(0.85, SCREEN_WIDTH / 375));

function shortenText(input: string, maxLength: number = 30): string {
  if (input.length <= maxLength) {
    return input;
  }
  return input.slice(0, maxLength) + '...';
}

export function WorkerCard({ worker }: { worker: TWorkerSearchResult }) {
  const router = useRouter();
  const [favorited, setFavorited] = useState(false);
  const [isLoadingFavorite, setIsLoadingFavorite] = useState(false);
  const [checkingFavorite, setCheckingFavorite] = useState(true);

  useEffect(() => {
    checkFavoriteStatus();
  }, [worker.id]);

  const checkFavoriteStatus = async () => {
    try {
      const { favorited: isFavorited } = await selectFavoriteStatusAction(worker.id);
      setFavorited(isFavorited);
    } catch (error) {
      console.error('Error checking favorite status:', error);
    } finally {
      setCheckingFavorite(false);
    }
  };

  const handleToggleFavorite = async () => {
    setIsLoadingFavorite(true);
    try {
      const req = await toggleFavorite(worker.id);
      if (req.success) {
        setFavorited((prev) => !prev);
      }
    } catch (error) {
      console.error('Error toggling favorite:', error);
    } finally {
      setIsLoadingFavorite(false);
    }
  };

  return (
    <View style={styles.card}>
      {/* Imagem à esquerda com badge */}
      <View style={styles.imageContainer}>
        {worker.profile_image_url ? (
        <Image
          source={{
              uri: worker.profile_image_url,
          }}
          style={styles.image}
            resizeMode="cover"
        />
        ) : (
          <View style={[styles.image, styles.placeholderImage]}>
            <Briefcase size={32} color="#ccc" />
          </View>
        )}
        <View style={styles.badgeOverlay}>
          <Text style={styles.badgeText}>Verificado</Text>
        </View>
        <View style={styles.iconOverlay}>
          <Briefcase size={Math.max(14, 16 * FONT_SCALE)} color="#666" />
        </View>
      </View>

      {/* Informações à direita */}
      <View style={styles.infoContainer}>
        {/* Header com nome e favorito */}
        <View style={styles.header}>
          <View style={styles.nameContainer}>
            <Text style={styles.name} numberOfLines={1}>
              {worker.user_name.toUpperCase()}
            </Text>
            <Text style={styles.category} numberOfLines={1}>
              {shortenText(worker.service_category, 40)}
            </Text>
      </View>
          <TouchableOpacity 
            style={styles.favoriteIcon}
            onPress={handleToggleFavorite}
            disabled={isLoadingFavorite || checkingFavorite}
          >
            {checkingFavorite || isLoadingFavorite ? (
              <ActivityIndicator size="small" color="#ee4c58" />
            ) : (
              <Heart 
                size={Math.max(18, 20 * FONT_SCALE)} 
                color={favorited ? "#ee4c58" : "#666"} 
                fill={favorited ? "#ee4c58" : "transparent"} 
              />
            )}
          </TouchableOpacity>
        </View>

        {/* Informações com ícones */}
        <View style={styles.detailsRow}>
          <View style={styles.detailItem}>
            <Calendar size={Math.max(12, 14 * FONT_SCALE)} color="#666" />
            <Text style={styles.detailText}>
              {worker.experience} anos exp.
            </Text>
          </View>
          <View style={styles.detailItem}>
            <Star size={Math.max(12, 14 * FONT_SCALE)} color="#fbbf24" fill="#fbbf24" />
            <Text style={styles.detailText}>
            {worker.average_rating.toFixed(1)}
            </Text>
          </View>
        </View>

        {/* Localização */}
        <View style={styles.locationRow}>
          <MapPin size={Math.max(12, 14 * FONT_SCALE)} color="#666" />
          <Text style={styles.locationText} numberOfLines={1}>
            {worker.user_city}
          </Text>
        </View>

        {/* Preço em destaque */}
        <Text style={styles.price}>
          R$ {worker.hourly_rate}/hr
        </Text>

        {/* Botões de ação */}
        <View style={styles.actionsRow}>
          <TouchableOpacity
            style={styles.actionButton}
          onPress={() => router.push(`/profile/${worker.id}`)}
          >
            <Text style={styles.actionButtonText}>Ver Perfil</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionButton, styles.actionButtonSecondary]}
            onPress={() => {/* Implementar mensagem */}}
          >
            <MessageCircle size={Math.max(14, 16 * FONT_SCALE)} color="#ee4c58" />
            <Text style={styles.actionButtonTextSecondary}>Mensagem</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    borderRadius: 8,
    marginBottom: 16,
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
  imageContainer: {
    width: IMAGE_SIZE,
    height: IMAGE_SIZE,
    minWidth: IMAGE_SIZE,
    minHeight: IMAGE_SIZE,
    position: 'relative',
    backgroundColor: '#f0f0f0',
  },
  image: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  placeholderImage: {
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  badgeOverlay: {
    position: 'absolute',
    top: Math.max(4, IMAGE_SIZE * 0.04),
    left: Math.max(4, IMAGE_SIZE * 0.04),
    backgroundColor: '#dc2626',
    paddingHorizontal: Math.max(4, IMAGE_SIZE * 0.04),
    paddingVertical: Math.max(2, IMAGE_SIZE * 0.02),
    borderRadius: 4,
    zIndex: 10,
  },
  badgeText: {
    fontSize: Math.max(9, 10 * FONT_SCALE),
    color: '#fff',
    fontWeight: '600',
  },
  iconOverlay: {
    position: 'absolute',
    bottom: Math.max(4, IMAGE_SIZE * 0.04),
    right: Math.max(4, IMAGE_SIZE * 0.04),
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    padding: Math.max(3, IMAGE_SIZE * 0.03),
    borderRadius: 4,
    zIndex: 10,
  },
  infoContainer: {
    flex: 1,
    padding: Math.max(12, SCREEN_WIDTH * 0.035),
    justifyContent: 'space-between',
    minWidth: 0, // Permite que o flex funcione corretamente
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: Math.max(6, SCREEN_WIDTH * 0.02),
  },
  nameContainer: {
    flex: 1,
    marginRight: Math.max(6, SCREEN_WIDTH * 0.02),
    minWidth: 0, // Permite que o texto seja truncado corretamente
  },
  name: {
    fontSize: Math.max(14, 16 * FONT_SCALE),
    fontWeight: '700',
    color: '#000',
    marginBottom: Math.max(3, SCREEN_WIDTH * 0.01),
  },
  category: {
    fontSize: Math.max(11, 12 * FONT_SCALE),
    color: '#666',
    marginTop: 2,
  },
  favoriteIcon: {
    padding: Math.max(3, SCREEN_WIDTH * 0.01),
    minWidth: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Math.max(8, SCREEN_WIDTH * 0.025),
    marginBottom: Math.max(4, SCREEN_WIDTH * 0.015),
    flexWrap: 'wrap',
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Math.max(3, SCREEN_WIDTH * 0.01),
  },
  detailText: {
    fontSize: Math.max(11, 12 * FONT_SCALE),
    color: '#666',
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Math.max(3, SCREEN_WIDTH * 0.01),
    marginBottom: Math.max(6, SCREEN_WIDTH * 0.02),
  },
  locationText: {
    fontSize: Math.max(11, 12 * FONT_SCALE),
    color: '#666',
    flex: 1,
    minWidth: 0,
  },
  price: {
    fontSize: Math.max(18, 20 * FONT_SCALE),
    fontWeight: '700',
    color: '#000',
    marginBottom: Math.max(8, SCREEN_WIDTH * 0.025),
    marginTop: Math.max(3, SCREEN_WIDTH * 0.01),
  },
  actionsRow: {
    flexDirection: 'row',
    gap: Math.max(6, SCREEN_WIDTH * 0.02),
    marginTop: Math.max(2, SCREEN_WIDTH * 0.005),
  },
  actionButton: {
    flex: 1,
    backgroundColor: '#ee4c58',
    paddingVertical: Math.max(8, SCREEN_WIDTH * 0.025),
    paddingHorizontal: Math.max(10, SCREEN_WIDTH * 0.03),
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: Math.max(38, SCREEN_WIDTH * 0.1),
  },
  actionButtonSecondary: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#ee4c58',
    flexDirection: 'row',
    gap: Math.max(4, SCREEN_WIDTH * 0.015),
    minHeight: Math.max(38, SCREEN_WIDTH * 0.1),
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionButtonText: {
    color: '#fff',
    fontSize: Math.max(12, 14 * FONT_SCALE),
    fontWeight: '600',
  },
  actionButtonTextSecondary: {
    color: '#ee4c58',
    fontSize: Math.max(12, 14 * FONT_SCALE),
    fontWeight: '600',
  },
});
