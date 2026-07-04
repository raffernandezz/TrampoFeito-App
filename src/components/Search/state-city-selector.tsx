import React, { useState, useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Modal, TextInput, KeyboardAvoidingView, Platform } from 'react-native';
import { MapPin, ChevronDown, Search as SearchIcon, X, ArrowLeft } from 'lucide-react-native';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { rp, rf } from '@/utils/responsive';
import estadosCidadesData, { type Estado, type EstadosCidadesData } from '@/data/estados-cidades';

const estadosData = estadosCidadesData;

// Função para normalizar texto (remove acentos)
const normalizeText = (text: string): string => {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
};

type StateCitySelectorProps = {
  value?: string;
  onSelect: (city: string) => void;
  label?: string;
};

export function StateCitySelector({ value = '', onSelect, label }: StateCitySelectorProps) {
  const [selectedState, setSelectedState] = useState<string | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [currentStep, setCurrentStep] = useState<'state' | 'city'>('state');
  const [searchTerm, setSearchTerm] = useState('');

  // Extrai estado e cidade do valor atual (formato: "Cidade - Estado" ou apenas "Cidade")
  React.useEffect(() => {
    if (value) {
      const parts = value.split(' - ');
      if (parts.length === 2) {
        const stateName = parts[1];
        const state = estadosData.estados.find(s => s.nome === stateName);
        if (state) {
          setSelectedState(state.sigla);
        }
      }
    }
  }, [value]);

  // Filtra cidades baseado no estado selecionado e busca
  const filteredCities = useMemo(() => {
    if (!selectedState) return [];
    
    const estado = estadosData.estados.find(e => e.sigla === selectedState);
    if (!estado) return [];
    
    const searchNormalized = normalizeText(searchTerm);
    
    // Filtra cidades do estado selecionado que correspondem à busca
    const filtered = estado.cidades
      .filter(city => {
        const cityNormalized = normalizeText(city);
        return cityNormalized.includes(searchNormalized);
      })
      .sort((a, b) => a.localeCompare(b, 'pt-BR')); // Ordena alfabeticamente
    
    return filtered;
  }, [selectedState, searchTerm]);

  // Filtra estados baseado na busca
  const filteredStates = useMemo(() => {
    const searchNormalized = normalizeText(searchTerm);
    return estadosData.estados
      .filter(estado => {
        const stateNormalized = normalizeText(estado.nome);
        return stateNormalized.includes(searchNormalized) || 
               estado.sigla.toLowerCase().includes(searchNormalized);
      })
      .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  }, [searchTerm]);

  const handleStateSelect = (stateCode: string) => {
    setSelectedState(stateCode);
    setCurrentStep('city');
    setSearchTerm(''); // Limpa busca ao mudar de estado
  };

  const handleCitySelect = (city: string) => {
    const estado = estadosData.estados.find(e => e.sigla === selectedState);
    if (estado) {
      const fullCityName = `${city} - ${estado.nome}`;
      onSelect(fullCityName);
      setModalVisible(false);
      setCurrentStep('state');
      setSearchTerm('');
    }
  };

  const handleBack = () => {
    if (currentStep === 'city') {
      setCurrentStep('state');
      setSelectedState(null);
      setSearchTerm('');
    } else {
      setModalVisible(false);
      setSearchTerm('');
    }
  };

  const clearSelection = () => {
    setSelectedState(null);
    onSelect('');
    setModalVisible(false);
    setCurrentStep('state');
    setSearchTerm('');
  };

  const openModal = () => {
    setModalVisible(true);
    setCurrentStep('state');
    setSearchTerm('');
  };

  const displayValue = value || 'Selecione a cidade';

  return (
    <View style={styles.container}>
      {label && (
        <Label>
          <MapPin size={rf(16)} color="#2563eb" />
          <Text style={styles.labelText}> {label}</Text>
        </Label>
      )}

      <View style={styles.selectContainer}>
        <TouchableOpacity
          style={styles.selectButton}
          onPress={openModal}
        >
          <Text style={[styles.selectText, !value && styles.placeholderText]}>
            {displayValue}
          </Text>
          <ChevronDown size={rf(16)} color="#666" />
        </TouchableOpacity>

        {value && (
          <TouchableOpacity style={styles.clearButton} onPress={clearSelection}>
            <X size={rf(16)} color="#666" />
          </TouchableOpacity>
        )}
      </View>

      {/* Modal de Seleção */}
      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={handleBack}
      >
        <View style={styles.modalOverlay}>
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={styles.modalContent}
            {...(Platform.OS === 'ios' && { keyboardVerticalOffset: 60 })}
          >
            {/* Header */}
            <View style={styles.modalHeader}>
              <TouchableOpacity onPress={handleBack} style={styles.backButton}>
                <ArrowLeft size={rf(20)} color="#000" />
              </TouchableOpacity>
              <Text style={styles.modalTitle}>
                {currentStep === 'state' ? 'Selecione o Estado' : `Cidades - ${estadosData.estados.find(e => e.sigla === selectedState)?.nome}`}
              </Text>
              <TouchableOpacity onPress={() => setModalVisible(false)} style={styles.closeButton}>
                <X size={rf(20)} color="#000" />
              </TouchableOpacity>
            </View>

            {/* Barra de Busca */}
            <View style={styles.searchContainer}>
              <SearchIcon size={rf(18)} color="#666" style={styles.searchIcon} />
              <TextInput
                style={styles.searchInput}
                placeholder={currentStep === 'state' ? 'Buscar estado...' : 'Buscar cidade...'}
                placeholderTextColor="#999"
                value={searchTerm}
                onChangeText={setSearchTerm}
                autoCapitalize="none"
                autoCorrect={false}
              />
              {searchTerm.length > 0 && (
                <TouchableOpacity onPress={() => setSearchTerm('')} style={styles.clearSearchButton}>
                  <X size={rf(16)} color="#666" />
                </TouchableOpacity>
              )}
            </View>

            {/* Lista */}
            <ScrollView 
              style={styles.optionsContainer} 
              nestedScrollEnabled
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.optionsContent}
            >
              {currentStep === 'state' ? (
                filteredStates.length > 0 ? (
                  filteredStates.map((estado) => (
                    <TouchableOpacity
                      key={estado.sigla}
                      style={styles.optionItem}
                      onPress={() => handleStateSelect(estado.sigla)}
                    >
                      <Text style={styles.optionText}>{estado.nome}</Text>
                    </TouchableOpacity>
                  ))
                ) : (
                  <Text style={styles.noResultsText}>Nenhum estado encontrado.</Text>
                )
              ) : (
                filteredCities.length > 0 ? (
                  filteredCities.map((city, index) => (
                    <TouchableOpacity
                      key={`${city}-${index}`}
                      style={styles.optionItem}
                      onPress={() => handleCitySelect(city)}
                    >
                      <MapPin size={rf(16)} color="#666" style={styles.cityIcon} />
                      <Text style={styles.optionText}>{city}</Text>
                    </TouchableOpacity>
                  ))
                ) : (
                  <Text style={styles.noResultsText}>Nenhuma cidade encontrada.</Text>
                )
              )}
            </ScrollView>
          </KeyboardAvoidingView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: rp(20),
  },
  labelText: {
    fontSize: rf(14),
    fontWeight: '500',
    marginBottom: rp(8),
  },
  selectContainer: {
    position: 'relative',
    flexDirection: 'row',
    alignItems: 'center',
  },
  selectButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: rp(12),
    paddingVertical: rp(10),
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    backgroundColor: '#fff',
    minHeight: rp(44),
  },
  selectText: {
    fontSize: rf(14),
    color: '#000',
    flex: 1,
  },
  placeholderText: {
    color: '#999',
  },
  clearButton: {
    marginLeft: rp(8),
    padding: rp(4),
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: rp(20),
    borderTopRightRadius: rp(20),
    padding: rp(20),
    maxHeight: '90%',
    minHeight: '60%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: rp(16),
  },
  backButton: {
    padding: rp(4),
    width: rp(32),
  },
  closeButton: {
    padding: rp(4),
    width: rp(32),
    alignItems: 'flex-end',
  },
  modalTitle: {
    fontSize: rf(18),
    fontWeight: 'bold',
    flex: 1,
    textAlign: 'center',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    paddingHorizontal: rp(12),
    marginBottom: rp(16),
    backgroundColor: '#f9f9f9',
    minHeight: rp(44),
  },
  searchIcon: {
    marginRight: rp(8),
  },
  searchInput: {
    flex: 1,
    fontSize: rf(14),
    color: '#000',
    paddingVertical: rp(8),
  },
  clearSearchButton: {
    padding: rp(4),
  },
  optionsContainer: {
    flex: 1,
  },
  optionsContent: {
    paddingBottom: rp(20),
  },
  optionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: rp(14),
    paddingHorizontal: rp(12),
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  cityIcon: {
    marginRight: rp(8),
  },
  optionText: {
    fontSize: rf(16),
    color: '#000',
    flex: 1,
  },
  noResultsText: {
    fontSize: rf(14),
    color: '#666',
    textAlign: 'center',
    marginTop: rp(40),
    paddingVertical: rp(20),
  },
});
