import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  TouchableOpacity,
  Modal,
  TextInput,
  Alert,
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Camera, Upload, Trash2, X, Edit3 } from 'lucide-react-native';
import {
  uploadWorkerImage,
  deleteWorkerImage,
  updateImageCaption,
} from '@/core/actions/gallery/upload-worker-image.action';
import { rp, rf, wp } from '@/utils/responsive';

export type WorkerImage = {
  id: string;
  image_url: string;
  caption: string | null;
  image_order: number;
};

type WorkerGalleryUploadProps = {
  images: WorkerImage[];
  onImagesChange: () => void;
};

export function WorkerGalleryUpload({ images, onImagesChange }: WorkerGalleryUploadProps) {
  const [loading, setLoading] = useState(false);
  const [uploadModalVisible, setUploadModalVisible] = useState(false);
  const [selectedImage, setSelectedImage] = useState<{
    uri: string;
    type: string;
    name: string;
  } | null>(null);
  const [caption, setCaption] = useState('');
  const [editingCaption, setEditingCaption] = useState<string | null>(null);
  const [captionValue, setCaptionValue] = useState('');

  const pickImage = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permissão necessária', 'Precisamos de acesso à sua galeria de fotos.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        const asset = result.assets[0];
        setSelectedImage({
          uri: asset.uri,
          type: asset.mimeType || 'image/jpeg',
          name: asset.fileName || `image_${Date.now()}.jpg`,
        });
        setUploadModalVisible(true);
      }
    } catch (error) {
      console.error('Erro ao selecionar imagem:', error);
      Alert.alert('Erro', 'Não foi possível selecionar a imagem.');
    }
  };

  const handleUpload = async () => {
    if (!selectedImage) return;

    setLoading(true);
    try {
      const result = await uploadWorkerImage(selectedImage, caption);

      if (result.error) {
        Alert.alert('Erro', result.error);
      } else {
        Alert.alert('Sucesso', 'Imagem carregada com sucesso!');
        setUploadModalVisible(false);
        setSelectedImage(null);
        setCaption('');
        onImagesChange();
      }
    } catch (error) {
      Alert.alert('Erro', 'Não foi possível carregar a imagem.');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (imageId: string) => {
    Alert.alert('Confirmar', 'Deseja excluir esta imagem?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Excluir',
        style: 'destructive',
        onPress: async () => {
          setLoading(true);
          try {
            const result = await deleteWorkerImage(imageId);
            if (result.error) {
              Alert.alert('Erro', result.error);
            } else {
              Alert.alert('Sucesso', 'Imagem removida com sucesso!');
              onImagesChange();
            }
          } catch (error) {
            Alert.alert('Erro', 'Não foi possível excluir a imagem.');
          } finally {
            setLoading(false);
          }
        },
      },
    ]);
  };

  const startCaptionEdit = (imageId: string, currentCaption: string | null) => {
    setEditingCaption(imageId);
    setCaptionValue(currentCaption || '');
  };

  const handleCaptionSave = async (imageId: string) => {
    setLoading(true);
    try {
      const result = await updateImageCaption(imageId, captionValue);
      if (result.error) {
        Alert.alert('Erro', result.error);
      } else {
        Alert.alert('Sucesso', 'Legenda atualizada com sucesso!');
        setEditingCaption(null);
        setCaptionValue('');
        onImagesChange();
      }
    } catch (error) {
      Alert.alert('Erro', 'Não foi possível atualizar a legenda.');
    } finally {
      setLoading(false);
    }
  };

  const renderImageItem = ({ item }: { item: WorkerImage }) => (
    <View style={styles.imageCard}>
      <Image source={{ uri: item.image_url }} style={styles.galleryImage} />
      <View style={styles.imageActions}>
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => startCaptionEdit(item.id, item.caption)}
          disabled={loading}
        >
          <Edit3 size={16} color="#2563eb" />
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.actionButton, styles.deleteButton]}
          onPress={() => handleDelete(item.id)}
          disabled={loading}
        >
          <Trash2 size={16} color="#dc2626" />
        </TouchableOpacity>
      </View>
      {editingCaption === item.id ? (
        <View style={styles.captionEditContainer}>
          <TextInput
            style={styles.captionInput}
            value={captionValue}
            onChangeText={setCaptionValue}
            placeholder="Descreva a imagem..."
            maxLength={200}
          />
          <View style={styles.captionButtons}>
            <TouchableOpacity
              style={styles.captionSaveButton}
              onPress={() => handleCaptionSave(item.id)}
              disabled={loading}
            >
              <Text style={styles.captionSaveText}>Salvar</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.captionCancelButton}
              onPress={() => {
                setEditingCaption(null);
                setCaptionValue('');
              }}
            >
              <Text style={styles.captionCancelText}>Cancelar</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <Text style={styles.imageCaption} numberOfLines={2}>
          {item.caption || 'Sem descrição'}
        </Text>
      )}
    </View>
  );

  return (
    <Card>
      <CardHeader>
        <View style={styles.headerRow}>
          <View style={styles.titleRow}>
            <Camera size={20} color="#000" />
            <CardTitle>Galeria de Trabalhos</CardTitle>
          </View>
          <Button onPress={pickImage} disabled={loading} style={styles.addButton}>
            <Upload size={16} color="#fff" />
            <Text style={styles.addButtonText}>Adicionar</Text>
          </Button>
        </View>
      </CardHeader>
      <CardContent>
        {images.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Camera size={48} color="#9ca3af" />
            <Text style={styles.emptyTitle}>Nenhuma foto ainda</Text>
            <Text style={styles.emptyText}>
              Exiba seu trabalho adicionando fotos
            </Text>
            <Button onPress={pickImage} style={styles.emptyButton}>
              <Upload size={16} color="#fff" />
              <Text style={styles.addButtonText}>Adicionar Primeira Foto</Text>
            </Button>
          </View>
        ) : (
          <FlatList
            data={images}
            renderItem={renderImageItem}
            keyExtractor={(item) => item.id}
            numColumns={2}
            columnWrapperStyle={styles.row}
            scrollEnabled={false}
          />
        )}
      </CardContent>

      {/* Upload Modal */}
      <Modal
        visible={uploadModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => {
          setUploadModalVisible(false);
          setSelectedImage(null);
          setCaption('');
        }}
      >
        <View style={styles.modalOverlay}>
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={styles.modalKeyboardAvoid}
            {...(Platform.OS === 'ios' && { keyboardVerticalOffset: 60 })}
          >
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Carregar Foto de Trabalho</Text>
              <TouchableOpacity
                onPress={() => {
                  setUploadModalVisible(false);
                  setSelectedImage(null);
                  setCaption('');
                }}
              >
                <X size={24} color="#666" />
              </TouchableOpacity>
            </View>

            {selectedImage && (
              <Image
                source={{ uri: selectedImage.uri }}
                style={styles.previewImage}
                resizeMode="cover"
              />
            )}

            <Text style={styles.inputLabel}>Descrição (Opcional)</Text>
            <TextInput
              style={styles.captionInputModal}
              placeholder="Descreva a foto..."
              value={caption}
              onChangeText={setCaption}
              maxLength={200}
              multiline
            />
            <Text style={styles.captionHint}>
              Uma breve descrição do trabalho (máximo 200 caracteres)
            </Text>

            <View style={styles.modalButtons}>
              <Button
                onPress={handleUpload}
                disabled={loading || !selectedImage}
                style={styles.uploadButton}
              >
                {loading ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <>
                    <Upload size={16} color="#fff" />
                    <Text style={styles.uploadButtonText}>Enviar Foto</Text>
                  </>
                )}
              </Button>
              <Button
                onPress={() => {
                  setUploadModalVisible(false);
                  setSelectedImage(null);
                  setCaption('');
                }}
                style={styles.cancelButton}
              >
                <Text style={styles.cancelButtonText}>Cancelar</Text>
              </Button>
            </View>
          </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>

      {/* Loading Overlay */}
      {loading && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color="#ee4c58" />
        </View>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(8),
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(4),
    paddingHorizontal: rp(12),
    paddingVertical: rp(8),
  },
  addButtonText: {
    color: '#fff',
    fontSize: rf(14),
    fontWeight: '600',
  },
  emptyContainer: {
    alignItems: 'center',
    padding: rp(32),
  },
  emptyTitle: {
    fontSize: rf(18),
    fontWeight: '600',
    color: '#000',
    marginTop: rp(16),
    marginBottom: rp(8),
  },
  emptyText: {
    fontSize: rf(14),
    color: '#666',
    marginBottom: rp(24),
    textAlign: 'center',
  },
  emptyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(8),
  },
  row: {
    justifyContent: 'space-between',
    marginBottom: rp(12),
  },
  imageCard: {
    width: '48%',
    backgroundColor: '#fff',
    borderRadius: 8,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  galleryImage: {
    width: '100%',
    aspectRatio: 4 / 3,
  },
  imageActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: rp(8),
    padding: rp(8),
  },
  actionButton: {
    padding: rp(8),
    backgroundColor: '#f3f4f6',
    borderRadius: 4,
  },
  deleteButton: {
    backgroundColor: '#fef2f2',
  },
  imageCaption: {
    fontSize: rf(12),
    color: '#666',
    paddingHorizontal: rp(8),
    paddingBottom: rp(8),
  },
  captionEditContainer: {
    padding: rp(8),
    gap: rp(8),
  },
  captionInput: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 4,
    padding: rp(8),
    fontSize: rf(12),
  },
  captionButtons: {
    flexDirection: 'row',
    gap: rp(8),
  },
  captionSaveButton: {
    backgroundColor: '#ee4c58',
    paddingHorizontal: rp(12),
    paddingVertical: rp(6),
    borderRadius: 4,
  },
  captionSaveText: {
    color: '#fff',
    fontSize: rf(12),
    fontWeight: '600',
  },
  captionCancelButton: {
    backgroundColor: '#f3f4f6',
    paddingHorizontal: rp(12),
    paddingVertical: rp(6),
    borderRadius: 4,
  },
  captionCancelText: {
    color: '#666',
    fontSize: rf(12),
  },
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: rp(16),
  },
  modalKeyboardAvoid: {
    width: '100%',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: rp(24),
    width: '100%',
    maxWidth: 400,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: rp(16),
  },
  modalTitle: {
    fontSize: rf(18),
    fontWeight: 'bold',
    color: '#000',
  },
  previewImage: {
    width: '100%',
    aspectRatio: 4 / 3,
    borderRadius: 8,
    marginBottom: rp(16),
  },
  inputLabel: {
    fontSize: rf(14),
    fontWeight: '600',
    color: '#000',
    marginBottom: rp(8),
  },
  captionInputModal: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    padding: rp(12),
    fontSize: rf(14),
    minHeight: 80,
    textAlignVertical: 'top',
  },
  captionHint: {
    fontSize: rf(12),
    color: '#666',
    marginTop: rp(4),
    marginBottom: rp(16),
  },
  modalButtons: {
    gap: rp(12),
  },
  uploadButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: rp(8),
  },
  uploadButtonText: {
    color: '#fff',
    fontSize: rf(16),
    fontWeight: '600',
  },
  cancelButton: {
    backgroundColor: '#f3f4f6',
  },
  cancelButtonText: {
    color: '#666',
    fontSize: rf(16),
    fontWeight: '600',
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
  },
});
