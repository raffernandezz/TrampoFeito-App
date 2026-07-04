import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Linking,
} from 'react-native';
import { SiteHeader } from '@/components/Header/site-header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  HelpCircle,
  MessageCircle,
  Mail,
  Clock,
  BookOpen,
  Users,
  Briefcase,
  ChevronDown,
  ChevronUp,
} from 'lucide-react-native';
import { rp, rf, wp } from '@/utils/responsive';

type TabType = 'tutorial' | 'faq' | 'contact';

type AccordionItem = {
  title: string;
  content: React.ReactNode;
};

export default function HelpPage() {
  const [activeTab, setActiveTab] = useState<TabType>('tutorial');
  const [expandedClient, setExpandedClient] = useState(false);
  const [expandedWorker, setExpandedWorker] = useState(false);

  const handleEmailPress = () => {
    Linking.openURL('mailto:tech.trampofeito@gmail.com');
  };

  const renderTutorial = () => (
    <View style={styles.tabContent}>
      <Text style={styles.sectionTitle}>Como usar o TrampoFeito</Text>

      {/* Para Clientes */}
      <TouchableOpacity
        style={styles.accordionHeader}
        onPress={() => setExpandedClient(!expandedClient)}
      >
        <View style={styles.accordionTitleRow}>
          <Users size={20} color="#2563eb" />
          <Text style={styles.accordionTitle}>Para Clientes: Encontrar Profissionais</Text>
        </View>
        {expandedClient ? (
          <ChevronUp size={20} color="#666" />
        ) : (
          <ChevronDown size={20} color="#666" />
        )}
      </TouchableOpacity>
      {expandedClient && (
        <Card style={styles.accordionContent}>
          <CardContent>
            <View style={styles.stepList}>
              <View style={styles.stepItem}>
                <Badge style={styles.stepBadge}>
                  <Text style={styles.stepNumber}>1</Text>
                </Badge>
                <View style={styles.stepContent}>
                  <Text style={styles.stepTitle}>Buscar por Serviços</Text>
                  <Text style={styles.stepText}>
                    Comece clicando em "Encontrar Profissionais" na página inicial. Você
                    pode buscar por tipo de serviço (encanador, eletricista, pedreiro,
                    etc.) e localização.
                  </Text>
                  <View style={styles.tipBox}>
                    <Text style={styles.tipText}>
                      <Text style={styles.tipLabel}>Dica:</Text> Use as opções de filtro
                      para refinar os resultados.
                    </Text>
                  </View>
                </View>
              </View>

              <View style={styles.stepItem}>
                <Badge style={styles.stepBadge}>
                  <Text style={styles.stepNumber}>2</Text>
                </Badge>
                <View style={styles.stepContent}>
                  <Text style={styles.stepTitle}>Navegue pelos Perfis</Text>
                  <Text style={styles.stepText}>
                    Analise os perfis dos trabalhadores para ver suas experiências,
                    valores, avaliações de clientes e fotos de trabalho.
                  </Text>
                  <View style={styles.tipBox}>
                    <Text style={styles.tipText}>
                      <Text style={styles.tipLabel}>Procure por:</Text> Avaliações,
                      comentários recentes, perfis detalhados e fotos de trabalho.
                    </Text>
                  </View>
                </View>
              </View>

              <View style={styles.stepItem}>
                <Badge style={styles.stepBadge}>
                  <Text style={styles.stepNumber}>3</Text>
                </Badge>
                <View style={styles.stepContent}>
                  <Text style={styles.stepTitle}>Entre em Contato</Text>
                  <Text style={styles.stepText}>
                    Clique em "Contato" no perfil de um trabalhador para entrar em contato
                    pelo WhatsApp. Seja específico sobre o que você precisa.
                  </Text>
                </View>
              </View>

              <View style={styles.stepItem}>
                <Badge style={styles.stepBadge}>
                  <Text style={styles.stepNumber}>4</Text>
                </Badge>
                <View style={styles.stepContent}>
                  <Text style={styles.stepTitle}>Contrate e Avalie</Text>
                  <Text style={styles.stepText}>
                    Após a conclusão, deixe uma avaliação para ajudar outros clientes e
                    apoiar trabalhadores de qualidade.
                  </Text>
                </View>
              </View>
            </View>
          </CardContent>
        </Card>
      )}

      {/* Para Trabalhadores */}
      <TouchableOpacity
        style={styles.accordionHeader}
        onPress={() => setExpandedWorker(!expandedWorker)}
      >
        <View style={styles.accordionTitleRow}>
          <Briefcase size={20} color="#16a34a" />
          <Text style={styles.accordionTitle}>Para Trabalhadores</Text>
        </View>
        {expandedWorker ? (
          <ChevronUp size={20} color="#666" />
        ) : (
          <ChevronDown size={20} color="#666" />
        )}
      </TouchableOpacity>
      {expandedWorker && (
        <Card style={styles.accordionContent}>
          <CardContent>
            <View style={styles.stepList}>
              <View style={styles.stepItem}>
                <Badge style={styles.stepBadge}>
                  <Text style={styles.stepNumber}>1</Text>
                </Badge>
                <View style={styles.stepContent}>
                  <Text style={styles.stepTitle}>Crie Seu Perfil</Text>
                  <Text style={styles.stepText}>
                    Após cadastrar sua conta, clique em "Registrar como Profissional".
                    Preencha todos os campos obrigatórios.
                  </Text>
                  <View style={styles.tipBox}>
                    <Text style={styles.tipText}>
                      <Text style={styles.tipLabel}>Importante:</Text> Use um e-mail e
                      número de telefone profissionais.
                    </Text>
                  </View>
                </View>
              </View>

              <View style={styles.stepItem}>
                <Badge style={styles.stepBadge}>
                  <Text style={styles.stepNumber}>2</Text>
                </Badge>
                <View style={styles.stepContent}>
                  <Text style={styles.stepTitle}>Complete Seu Perfil</Text>
                  <Text style={styles.stepText}>
                    Adicione foto profissional, descrição detalhada, taxa horária
                    competitiva e área de atuação.
                  </Text>
                  <View style={styles.tipBox}>
                    <Text style={styles.tipText}>
                      <Text style={styles.tipLabel}>Dica:</Text> Pesquise preços locais
                      para cobrar valores competitivos.
                    </Text>
                  </View>
                </View>
              </View>

              <View style={styles.stepItem}>
                <Badge style={styles.stepBadge}>
                  <Text style={styles.stepNumber}>3</Text>
                </Badge>
                <View style={styles.stepContent}>
                  <Text style={styles.stepTitle}>Adicione Fotos do Trabalho</Text>
                  <Text style={styles.stepText}>
                    Envie fotos do seu trabalho concluído. Isso ajuda os clientes a verem
                    suas habilidades.
                  </Text>
                  <View style={styles.tipBox}>
                    <Text style={styles.tipText}>
                      <Text style={styles.tipLabel}>Dicas para fotos:</Text> Use boa
                      iluminação, mostre fotos de antes/depois.
                    </Text>
                  </View>
                </View>
              </View>

              <View style={styles.stepItem}>
                <Badge style={styles.stepBadge}>
                  <Text style={styles.stepNumber}>4</Text>
                </Badge>
                <View style={styles.stepContent}>
                  <Text style={styles.stepTitle}>Responda Rapidamente</Text>
                  <Text style={styles.stepText}>
                    Verifique seu perfil regularmente para consultas dos clientes.
                    Respostas rápidas resultam em mais trabalhos.
                  </Text>
                  <View style={styles.tipBox}>
                    <Text style={styles.tipText}>
                      <Text style={styles.tipLabel}>Dica:</Text> Procure responder em até
                      2 a 4 horas durante o horário comercial.
                    </Text>
                  </View>
                </View>
              </View>

              <View style={styles.stepItem}>
                <Badge style={styles.stepBadge}>
                  <Text style={styles.stepNumber}>5</Text>
                </Badge>
                <View style={styles.stepContent}>
                  <Text style={styles.stepTitle}>Construa sua Reputação</Text>
                  <Text style={styles.stepText}>
                    Ofereça um serviço excelente e peça avaliações de clientes
                    satisfeitos.
                  </Text>
                </View>
              </View>
            </View>
          </CardContent>
        </Card>
      )}
    </View>
  );

  const renderFAQ = () => (
    <View style={styles.tabContent}>
      <Text style={styles.sectionTitle}>Perguntas Frequentes</Text>

      <Card>
        <CardHeader>
          <View style={styles.faqTitleRow}>
            <Users size={20} color="#2563eb" />
            <CardTitle>Perguntas Gerais</CardTitle>
          </View>
        </CardHeader>
        <CardContent>
          <View style={styles.faqList}>
            <View style={styles.faqItem}>
              <Text style={styles.faqQuestion}>O que é o TrampoFeito?</Text>
              <Text style={styles.faqAnswer}>
                TrampoFeito é uma plataforma que conecta clientes com trabalhadores
                qualificados. Se você precisa de um(a) eletricista, carpinteiro, diarista
                ou outros serviços, nós ajudamos você a encontrar profissionais
                qualificados na sua região.
              </Text>
            </View>

            <View style={styles.faqItem}>
              <Text style={styles.faqQuestion}>Como funciona?</Text>
              <Text style={styles.faqAnswer}>
                Basta pesquisar o serviço que você precisa, navegar pelos perfis dos
                trabalhadores, ler avaliações e entrar em contato diretamente com eles
                pelo WhatsApp ou email.
              </Text>
            </View>

            <View style={styles.faqItem}>
              <Text style={styles.faqQuestion}>O TrampoFeito é gratuito?</Text>
              <Text style={styles.faqAnswer}>
                Sim! Procurar e entrar em contato com os trabalhadores é totalmente
                gratuito para os clientes.
              </Text>
            </View>
          </View>
        </CardContent>
      </Card>
    </View>
  );

  const renderContact = () => (
    <View style={styles.tabContent}>
      <Text style={styles.sectionTitle}>Entre em Contato</Text>
      <Text style={styles.contactSubtitle}>
        Precisa de ajuda? Nossa equipe de suporte está aqui para ajudar você.
      </Text>

      <Card>
        <CardHeader>
          <View style={styles.contactTitleRow}>
            <Mail size={20} color="#2563eb" />
            <CardTitle>Suporte por E-mail</CardTitle>
          </View>
        </CardHeader>
        <CardContent>
          <Text style={styles.contactText}>
            Para dúvidas gerais, problemas de conta ou perguntas detalhadas.
          </Text>
          <Text style={styles.emailText}>
            <Text style={styles.emailLabel}>Suporte Geral: </Text>
            tech.trampofeito@gmail.com
          </Text>
          <View style={styles.responseTimeRow}>
            <Clock size={16} color="#666" />
            <Text style={styles.responseTime}>Tempo de resposta: 24-48 horas</Text>
          </View>
          <Button onPress={handleEmailPress} style={styles.emailButton}>
            <Mail size={16} color="#fff" />
            <Text style={styles.emailButtonText}>Enviar E-mail</Text>
          </Button>
        </CardContent>
      </Card>
    </View>
  );

  return (
    <View style={styles.container}>
      <SiteHeader />
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Ajuda e Suporte</Text>
          <Text style={styles.subtitle}>
            Encontre respostas para perguntas comuns, aprenda como usar a TrampoFeito ou
            entre em contato com nossa equipe de suporte.
          </Text>
        </View>

        {/* Quick Links */}
        <View style={styles.quickLinks}>
          <TouchableOpacity
            style={[styles.quickLink, activeTab === 'tutorial' && styles.quickLinkActive]}
            onPress={() => setActiveTab('tutorial')}
          >
            <BookOpen size={24} color={activeTab === 'tutorial' ? '#16a34a' : '#666'} />
            <Text
              style={[
                styles.quickLinkText,
                activeTab === 'tutorial' && styles.quickLinkTextActive,
              ]}
            >
              Tutorial
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.quickLink, activeTab === 'faq' && styles.quickLinkActive]}
            onPress={() => setActiveTab('faq')}
          >
            <HelpCircle size={24} color={activeTab === 'faq' ? '#2563eb' : '#666'} />
            <Text
              style={[
                styles.quickLinkText,
                activeTab === 'faq' && styles.quickLinkTextActive,
              ]}
            >
              FAQ
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.quickLink, activeTab === 'contact' && styles.quickLinkActive]}
            onPress={() => setActiveTab('contact')}
          >
            <MessageCircle
              size={24}
              color={activeTab === 'contact' ? '#9333ea' : '#666'}
            />
            <Text
              style={[
                styles.quickLinkText,
                activeTab === 'contact' && styles.quickLinkTextActive,
              ]}
            >
              Contato
            </Text>
          </TouchableOpacity>
        </View>

        {/* Tab Content */}
        {activeTab === 'tutorial' && renderTutorial()}
        {activeTab === 'faq' && renderFAQ()}
        {activeTab === 'contact' && renderContact()}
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
    paddingBottom: rp(32),
  },
  header: {
    alignItems: 'center',
    marginBottom: rp(24),
  },
  title: {
    fontSize: rf(24, 20, 28),
    fontWeight: 'bold',
    color: '#000',
    marginBottom: rp(8),
    textAlign: 'center',
  },
  subtitle: {
    fontSize: rf(14, 12, 16),
    color: '#666',
    textAlign: 'center',
    paddingHorizontal: rp(16),
  },
  quickLinks: {
    flexDirection: 'row',
    gap: rp(12),
    marginBottom: rp(24),
  },
  quickLink: {
    flex: 1,
    backgroundColor: '#fff',
    padding: rp(16),
    borderRadius: 8,
    alignItems: 'center',
    gap: rp(8),
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  quickLinkActive: {
    borderColor: '#ee4c58',
    backgroundColor: '#fff5f5',
  },
  quickLinkText: {
    fontSize: rf(12),
    color: '#666',
    fontWeight: '500',
  },
  quickLinkTextActive: {
    color: '#ee4c58',
  },
  tabContent: {
    gap: rp(16),
  },
  sectionTitle: {
    fontSize: rf(20, 18, 22),
    fontWeight: 'bold',
    color: '#000',
    marginBottom: rp(8),
  },
  accordionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: rp(16),
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  accordionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(12),
  },
  accordionTitle: {
    fontSize: rf(14),
    fontWeight: '600',
    color: '#000',
  },
  accordionContent: {
    marginTop: rp(-8),
    borderTopLeftRadius: 0,
    borderTopRightRadius: 0,
  },
  stepList: {
    gap: rp(20),
  },
  stepItem: {
    flexDirection: 'row',
    gap: rp(12),
  },
  stepBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#f3f4f6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumber: {
    fontSize: rf(14),
    fontWeight: '600',
    color: '#000',
  },
  stepContent: {
    flex: 1,
    gap: rp(8),
  },
  stepTitle: {
    fontSize: rf(14),
    fontWeight: '600',
    color: '#000',
  },
  stepText: {
    fontSize: rf(14),
    color: '#666',
    lineHeight: rf(20),
  },
  tipBox: {
    backgroundColor: '#f9fafb',
    padding: rp(12),
    borderRadius: 8,
  },
  tipText: {
    fontSize: rf(12),
    color: '#666',
  },
  tipLabel: {
    fontWeight: '600',
    color: '#000',
  },
  faqTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(8),
  },
  faqList: {
    gap: rp(20),
  },
  faqItem: {
    gap: rp(8),
  },
  faqQuestion: {
    fontSize: rf(14),
    fontWeight: '600',
    color: '#000',
  },
  faqAnswer: {
    fontSize: rf(14),
    color: '#666',
    lineHeight: rf(20),
  },
  contactSubtitle: {
    fontSize: rf(14),
    color: '#666',
    marginBottom: rp(16),
  },
  contactTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(8),
  },
  contactText: {
    fontSize: rf(14),
    color: '#666',
    marginBottom: rp(12),
  },
  emailText: {
    fontSize: rf(14),
    color: '#000',
    marginBottom: rp(12),
  },
  emailLabel: {
    fontWeight: '600',
  },
  responseTimeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(8),
    marginBottom: rp(16),
  },
  responseTime: {
    fontSize: rf(12),
    color: '#666',
  },
  emailButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: rp(8),
  },
  emailButtonText: {
    color: '#fff',
    fontWeight: '600',
  },
});
