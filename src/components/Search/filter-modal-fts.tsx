import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
  Linking,
} from 'react-native';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Filter, X, Star, Clock, Search as SearchIcon, MapPin } from 'lucide-react-native';
import { TOptionsSelect } from '@/core/schemas/search.dto';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { sanitizeStr } from '@/lib/sanitize-str';
import { StateCitySelector } from './state-city-selector';
import * as Location from 'expo-location';

const filterSchema = z.object({
  search: z.string().optional(),
  city: z.string().max(100, 'Cidade deve ter no máximo 100 caracteres').optional(),
  rating: z.string().optional(),
  availability: z.string().optional(),
  nearMe: z.boolean().optional(),
  radiusKm: z
    .string()
    .optional()
    .refine((v) => !v || (!Number.isNaN(Number(v)) && Number(v) > 0 && Number(v) <= 200), {
      message: 'Raio deve ser um número entre 1 e 200 km',
    }),
});

type FilterFormData = z.infer<typeof filterSchema>;

type FilterModalProps = {
  children?: React.ReactNode;
  trigger?: React.ReactNode;
  optionsSelect: TOptionsSelect;
  onApply: (filters: FilterFormData & { userLat?: number | null; userLng?: number | null }) => void;
  initialFilters?: {
    search?: string | null;
    city?: string | null;
    rating?: string | null;
    availability?: string | null;
    nearMe?: boolean | null;
    radiusKm?: number | null;
    userLat?: number | null;
    userLng?: number | null;
  };
};

export function FilterModalFTS({ children, trigger, optionsSelect, onApply, initialFilters }: FilterModalProps) {
  const [open, setOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [locLoading, setLocLoading] = useState(false);
  const [locError, setLocError] = useState<string | null>(null);
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);

  const form = useForm<FilterFormData>({
    resolver: zodResolver(filterSchema),
    defaultValues: {
      search: initialFilters?.search || '',
      city: initialFilters?.city || '',
      rating: initialFilters?.rating || '',
      availability: initialFilters?.availability || '',
      nearMe: !!initialFilters?.nearMe,
      radiusKm: String(initialFilters?.radiusKm || 10),
    },
  });

  // Atualiza o formulário quando initialFilters mudam
  useEffect(() => {
    if (initialFilters) {
      form.reset({
        search: initialFilters.search || '',
        city: initialFilters.city || '',
        rating: initialFilters.rating || '',
        availability: initialFilters.availability || '',
        nearMe: !!initialFilters.nearMe,
        radiusKm: String(initialFilters.radiusKm || 10),
      });
      if (
        typeof initialFilters.userLat === 'number' &&
        typeof initialFilters.userLng === 'number'
      ) {
        setCoords({ lat: initialFilters.userLat, lng: initialFilters.userLng });
      }
    }
  }, [initialFilters, form]);

  const filters = form.watch();

  const updateFilter = (key: keyof FilterFormData, value: string) => {
    form.setValue(key, value, { shouldValidate: true });
  };

  const setNearMe = (enabled: boolean) => {
    form.setValue('nearMe', enabled, { shouldValidate: true });
    setLocError(null);
    if (!enabled) {
      setCoords(null);
    }
  };

  const captureLocation = async (): Promise<{ lat: number; lng: number } | null> => {
    try {
      setLocLoading(true);
      setLocError(null);
      // 1) Permissão
      const currentPerm = await Location.getForegroundPermissionsAsync();
      let status = currentPerm.status;
      let canAskAgain = currentPerm.canAskAgain;

      if (status !== 'granted') {
        const req = await Location.requestForegroundPermissionsAsync();
        status = req.status;
        canAskAgain = req.canAskAgain;
      }

      if (status !== 'granted') {
        const msg =
          canAskAgain === false
            ? 'Permissão de localização bloqueada. Ative nas configurações do dispositivo.'
            : 'Permissão de localização negada.';
        setLocError(msg);
        Alert.alert(
          'Ativar localização',
          'Para usar "Perto de mim", permita o acesso à localização nas configurações.',
          [
            { text: 'Cancelar', style: 'cancel' },
            {
              text: 'Abrir configurações',
              onPress: () => Linking.openSettings(),
            },
          ]
        );
        return null;
      }

      // 2) GPS/serviços de localização ligados
      const servicesEnabled = await Location.hasServicesEnabledAsync();
      if (!servicesEnabled) {
        setLocError('Serviços de localização (GPS) estão desativados.');
        Alert.alert(
          'Ativar GPS',
          'Ative os serviços de localização do dispositivo para usar "Perto de mim".',
          [
            { text: 'Cancelar', style: 'cancel' },
            {
              text: 'Abrir configurações',
              onPress: () => Linking.openSettings(),
            },
          ]
        );
        return null;
      }

      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      const next = {
        lat: position.coords.latitude,
        lng: position.coords.longitude,
      };
      setCoords(next);
      return next;
    } catch (e) {
      console.error('Erro ao capturar localização:', e);
      setLocError('Não foi possível obter sua localização. Tente novamente.');
      return null;
    } finally {
      setLocLoading(false);
    }
  };

  const applyFilters = form.handleSubmit(
    async (data) => {
      setIsLoading(true);
      try {
        // Sanitiza o search se houver (igual ao site)
        let sanitizedSearch = data.search || '';
        if (sanitizedSearch) {
          const sanitizeResult = sanitizeStr(sanitizedSearch, false, 20);
          if (sanitizeResult.ok) {
            sanitizedSearch = sanitizeResult.value || '';
          } else {
            sanitizedSearch = sanitizedSearch.trim();
          }
        }

        // Prepara os filtros (igual ao site: só adiciona se tiver valor)
        const filtersToApply = {
          search: sanitizedSearch || '',
          city: (data.city || '').trim(),
          rating: data.rating || '',
          availability: data.availability || '',
          nearMe: !!data.nearMe,
          radiusKm: data.radiusKm || '10',
        };

        if (filtersToApply.nearMe) {
          const radiusNum = Number(filtersToApply.radiusKm);
          // tenta capturar automaticamente ao aplicar
          const captured = !coords ? await captureLocation() : null;
          const finalCoords = coords ?? captured;
          if (!finalCoords) {
            setLocError('Ative o GPS para usar "Perto de mim".');
            setIsLoading(false);
            return;
          }

          onApply({
            ...filtersToApply,
            radiusKm: String(radiusNum),
            userLat: finalCoords.lat,
            userLng: finalCoords.lng,
          });
        } else {
          onApply({
            ...filtersToApply,
            userLat: null,
            userLng: null,
          });
        }

        // Chama onApply com os filtros (igual ao site: router.push)
        setOpen(false);
      } catch (error) {
        console.error('Erro ao aplicar filtros:', error);
      } finally {
        setIsLoading(false);
      }
    },
    (errors) => {
      console.error('FilterModalFTS: Erros de validação:', errors);
      setIsLoading(false);
    }
  );

  const clearFilters = () => {
    form.reset({
      city: '',
      search: '',
      rating: '',
      availability: '',
      nearMe: false,
      radiusKm: '10',
    });
    setCoords(null);
    setLocError(null);
    // Aplica os filtros vazios imediatamente (igual ao site)
    onApply({
      search: '',
      city: '',
      rating: '',
      availability: '',
      nearMe: false,
      radiusKm: '10',
      userLat: null,
      userLng: null,
    });
    setOpen(false);
  };

  const activeFiltersCount = Object.entries(filters).filter(([k, value]) => {
    if (k === 'nearMe') return !!value;
    return value !== '';
  }).length;

  // Usa trigger se fornecido, senão usa children
  const triggerElement = trigger || children;

  // Clona o elemento trigger e adiciona o onPress para abrir o modal
  const triggerWithProps = React.Children.map(triggerElement, (child) => {
    if (React.isValidElement(child)) {
      // Se o child já tem onPress, combina com o nosso
      const existingOnPress = (child.props as any)?.onPress;
      const handleOpenModal = () => {
        console.log('FilterModalFTS: Abrindo modal');
        if (existingOnPress) {
          existingOnPress();
        }
        setOpen(true);
      };
      return React.cloneElement(child as React.ReactElement<any>, {
        onPress: handleOpenModal,
      });
    }
    return child;
  });

  return (
    <>
      <View style={styles.wrapper}>
        {triggerWithProps}
        {activeFiltersCount > 0 && (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{activeFiltersCount}</Text>
          </View>
        )}
      </View>

      <Modal
        visible={open}
        transparent
        animationType="slide"
        onRequestClose={() => setOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <View style={styles.modalTitleRow}>
                <Filter size={20} color="#000" />
                <Text style={styles.modalTitle}>Filtrar</Text>
              </View>
              <TouchableOpacity onPress={() => setOpen(false)}>
                <X size={20} color="#000" />
              </TouchableOpacity>
            </View>

            <Text style={styles.modalDescription}>
              Encontre trabalhadores por localização e tipo de serviço
            </Text>

            <ScrollView style={styles.form} showsVerticalScrollIndicator={false}>
              <View style={styles.formField}>
                <Label>
                  <SearchIcon size={16} color="#2563eb" />
                  <Text style={styles.labelText}> Buscar</Text>
                </Label>
                <View style={styles.inputContainer}>
                  <Input
                    placeholder="buscar por palavra chave, tipo de serviço ..."
                    value={filters.search || ''}
                    onChangeText={(text) => updateFilter('search', text)}
                    maxLength={22}
                  />
                  {filters.search && (
                    <TouchableOpacity
                      style={styles.clearButton}
                      onPress={() => updateFilter('search', '')}
                    >
                      <X size={16} color="#666" />
                    </TouchableOpacity>
                  )}
                </View>
              </View>

              <View style={styles.formField}>
                <StateCitySelector
                  label="Cidade"
                  value={filters.city || ''}
                  onSelect={(city) => updateFilter('city', city)}
                />
              </View>

              <View style={styles.formField}>
                <Label>
                  <MapPin size={16} color="#2563eb" />
                  <Text style={styles.labelText}> Perto de mim</Text>
                </Label>

                <View style={styles.geoRow}>
                  <TouchableOpacity
                    style={[
                      styles.geoToggle,
                      filters.nearMe ? styles.geoToggleActive : null,
                    ]}
                    onPress={async () => {
                      const next = !filters.nearMe;
                      setNearMe(next);
                      if (next) {
                        await captureLocation();
                      }
                    }}
                    disabled={locLoading}
                  >
                    {locLoading ? (
                      <ActivityIndicator size="small" color={filters.nearMe ? '#fff' : '#000'} />
                    ) : (
                      <Text style={[styles.geoToggleText, filters.nearMe ? styles.geoToggleTextActive : null]}>
                        {filters.nearMe ? 'Ativado' : 'Desativado'}
                      </Text>
                    )}
                  </TouchableOpacity>

                  <View style={styles.geoRadius}>
                    <Input
                      placeholder="Raio (km)"
                      keyboardType="numeric"
                      value={filters.radiusKm || '10'}
                      onChangeText={(t) => updateFilter('radiusKm', t.replace(/[^\d.]/g, ''))}
                      maxLength={3}
                    />
                  </View>
                </View>

                {filters.nearMe && coords && (
                  <Text style={styles.geoHint}>
                    Localização capturada (lat/lng). Aplicaremos o raio na busca.
                  </Text>
                )}
                {filters.nearMe && locError && (
                  <Text style={styles.geoError}>{locError}</Text>
                )}
              </View>

              <View style={styles.formField}>
                <Label>
                  <Clock size={16} color="#2563eb" />
                  <Text style={styles.labelText}> Disponibilidade</Text>
                </Label>
                <View style={styles.selectContainer}>
                  {optionsSelect.availability.map((availability, index) => (
                    <TouchableOpacity
                      key={index}
                      style={[
                        styles.selectOption,
                        filters.availability === availability &&
                          styles.selectOptionActive,
                      ]}
                      onPress={() =>
                        updateFilter(
                          'availability',
                          availability === 'Todos' ? '' : availability
                        )
                      }
                    >
                      <Text
                        style={[
                          styles.selectOptionText,
                          filters.availability === availability &&
                            styles.selectOptionTextActive,
                        ]}
                      >
                        {availability}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <View style={styles.formField}>
                <Label>
                  <Star size={16} color="#2563eb" />
                  <Text style={styles.labelText}> Avaliação</Text>
                </Label>
                <View style={styles.selectContainer}>
                  {optionsSelect.rating.map((rating, index) => (
                    <TouchableOpacity
                      key={index}
                      style={[
                        styles.selectOption,
                        filters.rating === rating && styles.selectOptionActive,
                      ]}
                      onPress={() =>
                        updateFilter('rating', rating === 'Todos' ? '' : rating)
                      }
                    >
                      <Text
                        style={[
                          styles.selectOptionText,
                          filters.rating === rating &&
                            styles.selectOptionTextActive,
                        ]}
                      >
                        {rating}
                        {rating !== 'Todos' && (
                          <Star size={12} color="#fbbf24" fill="#fbbf24" />
                        )}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {activeFiltersCount > 0 && (
                <View style={styles.activeFilters}>
                  <Text style={styles.activeFiltersTitle}>Filtros Ativos:</Text>
                  <View style={styles.activeFiltersList}>
                    {filters.city && (
                      <View style={styles.activeFilterBadge}>
                        <Text style={styles.activeFilterText}>{filters.city}</Text>
                        <TouchableOpacity
                          onPress={() => updateFilter('city', '')}
                        >
                          <X size={12} color="#666" />
                        </TouchableOpacity>
                      </View>
                    )}
                    {filters.search && (
                      <View style={styles.activeFilterBadge}>
                        <Text style={styles.activeFilterText}>{filters.search}</Text>
                        <TouchableOpacity
                          onPress={() => updateFilter('search', '')}
                        >
                          <X size={12} color="#666" />
                        </TouchableOpacity>
                      </View>
                    )}
                    {filters.rating && (
                      <View style={styles.activeFilterBadge}>
                        <Text style={styles.activeFilterText}>
                          {filters.rating} ⭐
                        </Text>
                        <TouchableOpacity
                          onPress={() => updateFilter('rating', '')}
                        >
                          <X size={12} color="#666" />
                        </TouchableOpacity>
                      </View>
                    )}
                    {filters.availability && (
                      <View style={styles.activeFilterBadge}>
                        <Text style={styles.activeFilterText}>
                          {filters.availability}
                        </Text>
                        <TouchableOpacity
                          onPress={() => updateFilter('availability', '')}
                        >
                          <X size={12} color="#666" />
                        </TouchableOpacity>
                      </View>
                    )}
                  </View>
                </View>
              )}
            </ScrollView>

            <View style={styles.modalFooter}>
              {activeFiltersCount > 0 && (
                <Button
                  variant="outline"
                  onPress={clearFilters}
                  style={styles.clearButtonFooter}
                >
                  Limpar
                </Button>
              )}
              <Button
                onPress={applyFilters}
                disabled={isLoading}
                style={styles.applyButton}
              >
                {isLoading ? 'Buscando...' : 'Aplicar Filtro'}
              </Button>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'relative',
  },
  badge: {
    position: 'absolute',
    right: -8,
    top: -8,
    backgroundColor: '#dc2626',
    borderRadius: 10,
    width: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1,
  },
  badgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: 'bold',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  modalTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  modalDescription: {
    fontSize: 14,
    color: '#666',
    marginBottom: 20,
  },
  form: {
    maxHeight: 400,
  },
  formField: {
    marginBottom: 20,
  },
  labelText: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 8,
  },
  inputContainer: {
    position: 'relative',
  },
  clearButton: {
    position: 'absolute',
    right: 8,
    top: 8,
    padding: 4,
  },
  selectContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  geoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  geoToggle: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    backgroundColor: '#fff',
    minWidth: 110,
    alignItems: 'center',
    justifyContent: 'center',
  },
  geoToggleActive: {
    backgroundColor: '#ee4c58',
    borderColor: '#ee4c58',
  },
  geoToggleText: {
    fontSize: 14,
    color: '#000',
    fontWeight: '600',
  },
  geoToggleTextActive: {
    color: '#fff',
  },
  geoRadius: {
    flex: 1,
  },
  geoHint: {
    marginTop: 8,
    fontSize: 12,
    color: '#2563eb',
  },
  geoError: {
    marginTop: 8,
    fontSize: 12,
    color: '#b91c1c',
  },
  selectOption: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    backgroundColor: '#fff',
  },
  selectOptionActive: {
    backgroundColor: '#ee4c58',
    borderColor: '#ee4c58',
  },
  selectOptionText: {
    fontSize: 14,
    color: '#000',
  },
  selectOptionTextActive: {
    color: '#fff',
  },
  activeFilters: {
    marginTop: 16,
    padding: 12,
    backgroundColor: '#f0f0f0',
    borderRadius: 8,
  },
  activeFiltersTitle: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 8,
  },
  activeFiltersList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  activeFilterBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: '#e0e0e0',
    borderRadius: 12,
  },
  activeFilterText: {
    fontSize: 12,
    color: '#000',
  },
  modalFooter: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 20,
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
  },
  clearButtonFooter: {
    flex: 1,
  },
  applyButton: {
    flex: 2,
  },
});
