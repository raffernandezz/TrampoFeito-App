import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  Modal,
  ActivityIndicator,
  Dimensions,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SiteHeader } from '@/components/Header/site-header';
import { X, Image as ImageIcon } from 'lucide-react-native';
import { supabase } from '@/utils/supabase';
import { rp, rf, wp } from '@/utils/responsive';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export default function Gallery() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [images, setImages] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);

  useEffect(() => {
    loadGallery();
  }, [id]);

  const loadGallery = async () => {
    try {
      setLoading(true);

      // Busca imagens do trabalhador no Supabase Storage
      const { data, error } = await supabase.storage
        .from('worker-gallery')
        .list(id || '', {
          limit: 100,
          sortBy: { column: 'created_at', order: 'desc' },
        });

      if (error) {
        console.error('Erro ao carregar galeria:', error);
        return;
      }

      const imageUrls = (data || [])
        .filter((file) => file.name.match(/\.(jpg|jpeg|png|gif|webp)$/i))
        .map((file) => {
          const {
            data: { publicUrl },
          } = supabase.storage.from('worker-gallery').getPublicUrl(`${id}/${file.name}`);
          return publicUrl;
        });

      setImages(imageUrls);
    } catch (error) {
      console.error('Erro ao carregar galeria:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <SiteHeader />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#ee4c58" />
          <Text style={styles.loadingText}>Carregando galeria...</Text>
        </View>
      </View>
    );
  }

  if (images.length === 0) {
    return (
      <View style={styles.container}>
        <SiteHeader />
        <View style={styles.emptyContainer}>
          <ImageIcon size={64} color="#d1d5db" />
          <Text style={styles.emptyTitle}>Nenhuma imagem disponível</Text>
          <Text style={styles.emptyText}>
            Este trabalhador ainda não adicionou imagens à sua galeria.
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <SiteHeader />
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <Text style={styles.title}>Galeria de Trabalhos</Text>
          <Text style={styles.subtitle}>{images.length} imagem{images.length !== 1 ? 'ens' : ''}</Text>
        </View>

        <View style={styles.grid}>
          {images.map((imageUrl, index) => (
            <TouchableOpacity
              key={index}
              style={styles.imageContainer}
              onPress={() => setSelectedImage(imageUrl)}
            >
              <Image source={{ uri: imageUrl }} style={styles.image} resizeMode="cover" />
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>

      <Modal
        visible={!!selectedImage}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedImage(null)}
      >
        <View style={styles.modalContainer}>
          <TouchableOpacity
            style={styles.closeButton}
            onPress={() => setSelectedImage(null)}
          >
            <X size={24} color="#fff" />
          </TouchableOpacity>
          {selectedImage && (
            <Image
              source={{ uri: selectedImage }}
              style={styles.modalImage}
              resizeMode="contain"
            />
          )}
        </View>
      </Modal>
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
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: rp(32),
    gap: rp(16),
  },
  emptyTitle: {
    fontSize: rf(20, 18, 22),
    fontWeight: '600',
    color: '#000',
  },
  emptyText: {
    fontSize: rf(14, 12, 16),
    color: '#666',
    textAlign: 'center',
    paddingHorizontal: rp(16),
  },
  header: {
    marginBottom: rp(24),
  },
  title: {
    fontSize: rf(24, 20, 28),
    fontWeight: 'bold',
    color: '#000',
    marginBottom: rp(4),
  },
  subtitle: {
    fontSize: rf(14, 12, 16),
    color: '#666',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: rp(8),
  },
  imageContainer: {
    width: (SCREEN_WIDTH - rp(48)) / 3,
    height: (SCREEN_WIDTH - rp(48)) / 3,
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: '#e5e7eb',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  modalContainer: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.95)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeButton: {
    position: 'absolute',
    top: rp(40),
    right: rp(16),
    zIndex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    borderRadius: 20,
    padding: rp(8),
  },
  modalImage: {
    width: SCREEN_WIDTH,
    height: '80%',
  },
});
