import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Share,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SiteHeader } from '@/components/Header/site-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Copy, Share2, Gift, TrendingUp } from 'lucide-react-native';
import { supabase } from '@/utils/supabase';
import { ensureUserInDatabase } from '@/services/auth';
import { AFFILIATE_COOKIE_NAME } from '@/core/schemas/user.dto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { rp, rf, wp } from '@/utils/responsive';

function generateAffiliateCode(authId: string): string {
  const cleanId = authId.replace(/-/g, '').slice(0, 8).toUpperCase();
  return `AFF${cleanId}`;
}

async function copyToClipboard(text: string): Promise<boolean> {
  try {
    const { default: Clipboard } = await import('expo-clipboard');
    await Clipboard.setStringAsync(text);
    return true;
  } catch {
    return false;
  }
}

export default function Affiliate() {
  const router = useRouter();
  const [affiliateCode, setAffiliateCode] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalReferrals: 0,
    activeReferrals: 0,
    earnings: 0,
  });

  useEffect(() => {
    loadAffiliateData();
  }, []);

  const loadAffiliateData = async () => {
    try {
      setLoading(true);
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.replace('/signin');
        return;
      }

      await ensureUserInDatabase();

      const { data: userData, error: userError } = await supabase
        .from('users')
        .select('affiliate_code')
        .eq('auth_id', user.id)
        .maybeSingle();

      if (userError) {
        console.error('Erro ao buscar código de afiliado:', userError);
        setAffiliateCode(generateAffiliateCode(user.id));
        return;
      }

      let code = userData?.affiliate_code;

      if (!code) {
        code = generateAffiliateCode(user.id);
        const { error: updateError } = await supabase
          .from('users')
          .update({ affiliate_code: code })
          .eq('auth_id', user.id);

        if (updateError) {
          console.error('Erro ao salvar código de afiliado:', updateError);
          setAffiliateCode(code);
        } else {
          setAffiliateCode(code);
        }
      } else {
        setAffiliateCode(code);
      }

      setStats({
        totalReferrals: 0,
        activeReferrals: 0,
        earnings: 0,
      });
    } catch (error) {
      console.error('Erro ao carregar dados de afiliado:', error);
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        setAffiliateCode(generateAffiliateCode(user.id));
      }
    } finally {
      setLoading(false);
    }
  };

  const handleCopyCode = async () => {
    if (!affiliateCode) return;

    const copied = await copyToClipboard(affiliateCode);
    if (copied) {
      Alert.alert('Código copiado!', `O código ${affiliateCode} foi copiado para a área de transferência.`);
    } else {
      try {
        await Share.share({
          message: affiliateCode,
          title: 'Código de Afiliado',
        });
      } catch {
        Alert.alert('Código', affiliateCode);
      }
    }
  };

  const handleShare = async () => {
    if (!affiliateCode) return;

    try {
      const shareUrl = `https://www.trampofeito.com.br/r?affiliate_code=${encodeURIComponent(affiliateCode)}`;
      const result = await Share.share({
        message: `Conheça o TrampoFeito! Use meu código de afiliado: ${affiliateCode}\n${shareUrl}`,
        url: shareUrl,
        title: 'TrampoFeito - Código de Afiliado',
      });

      if (result.action === Share.sharedAction) {
        // Salva o código no AsyncStorage para tracking
        await AsyncStorage.setItem(AFFILIATE_COOKIE_NAME, affiliateCode);
      }
    } catch (error) {
      console.error('Erro ao compartilhar:', error);
      Alert.alert('Erro', 'Não foi possível compartilhar');
    }
  };

  const affiliateUrl = affiliateCode
    ? `https://www.trampofeito.com.br/r?affiliate_code=${encodeURIComponent(affiliateCode)}`
    : '';

  return (
    <View style={styles.container}>
      <SiteHeader />
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <Gift size={48} color="#ee4c58" />
          <Text style={styles.title}>Programa de Afiliados</Text>
          <Text style={styles.subtitle}>
            Convide amigos e ganhe recompensas a cada indicação!
          </Text>
        </View>

        {loading ? (
          <View style={styles.loadingContainer}>
            <Text>Carregando...</Text>
          </View>
        ) : (
          <>
            <Card style={styles.codeCard}>
              <CardHeader>
                <CardTitle>Seu Código de Afiliado</CardTitle>
              </CardHeader>
              <CardContent>
                <View style={styles.codeContainer}>
                  <Text style={styles.codeText}>{affiliateCode || 'Carregando...'}</Text>
                  <TouchableOpacity
                    onPress={handleCopyCode}
                    style={styles.copyButton}
                  >
                    <Copy size={20} color="#ee4c58" />
                  </TouchableOpacity>
                </View>
                <Text style={styles.codeDescription}>
                  Compartilhe este código com seus amigos e ganhe recompensas!
                </Text>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Estatísticas</CardTitle>
              </CardHeader>
              <CardContent>
                <View style={styles.statsGrid}>
                  <View style={styles.statItem}>
                    <TrendingUp size={24} color="#2563eb" />
                    <Text style={styles.statValue}>{stats.totalReferrals}</Text>
                    <Text style={styles.statLabel}>Indicações</Text>
                  </View>
                  <View style={styles.statItem}>
                    <Gift size={24} color="#10b981" />
                    <Text style={styles.statValue}>{stats.activeReferrals}</Text>
                    <Text style={styles.statLabel}>Ativas</Text>
                  </View>
                  <View style={styles.statItem}>
                    <Text style={[styles.statValue, styles.earningsValue]}>
                      R$ {stats.earnings.toFixed(2).replace('.', ',')}
                    </Text>
                    <Text style={styles.statLabel}>Ganhos</Text>
                  </View>
                </View>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Como Funciona</CardTitle>
              </CardHeader>
              <CardContent>
                <View style={styles.howItWorks}>
                  <View style={styles.step}>
                    <View style={styles.stepNumber}>
                      <Text style={styles.stepNumberText}>1</Text>
                    </View>
                    <View style={styles.stepContent}>
                      <Text style={styles.stepTitle}>Compartilhe seu código</Text>
                      <Text style={styles.stepDescription}>
                        Use o botão abaixo para compartilhar seu código de afiliado
                      </Text>
                    </View>
                  </View>

                  <View style={styles.step}>
                    <View style={styles.stepNumber}>
                      <Text style={styles.stepNumberText}>2</Text>
                    </View>
                    <View style={styles.stepContent}>
                      <Text style={styles.stepTitle}>Seu amigo se cadastra</Text>
                      <Text style={styles.stepDescription}>
                        Quando alguém usar seu código e se cadastrar, você ganha pontos
                      </Text>
                    </View>
                  </View>

                  <View style={styles.step}>
                    <View style={styles.stepNumber}>
                      <Text style={styles.stepNumberText}>3</Text>
                    </View>
                    <View style={styles.stepContent}>
                      <Text style={styles.stepTitle}>Ganhe recompensas</Text>
                      <Text style={styles.stepDescription}>
                        Acumule pontos e troque por descontos ou benefícios exclusivos
                      </Text>
                    </View>
                  </View>
                </View>
              </CardContent>
            </Card>

            <View style={styles.actions}>
              <Button onPress={handleShare} style={styles.shareButton}>
                <Share2 size={16} color="#fff" />
                <Text style={styles.shareButtonText}>Compartilhar Código</Text>
              </Button>
            </View>

            {affiliateUrl && (
              <Card style={styles.urlCard}>
                <CardHeader>
                  <CardTitle>Link de Afiliado</CardTitle>
                </CardHeader>
                <CardContent>
                  <Text style={styles.urlText} numberOfLines={2}>
                    {affiliateUrl}
                  </Text>
                  <View style={styles.urlButtons}>
                    <Button
                      variant="outline"
                      onPress={async () => {
                        const copied = await copyToClipboard(affiliateUrl);
                        if (copied) {
                          Alert.alert('Link copiado!', 'O link foi copiado para a área de transferência.');
                        } else {
                          try {
                            await Share.share({
                              message: affiliateUrl,
                              title: 'Link de Afiliado',
                            });
                          } catch {
                            Alert.alert('Link', affiliateUrl);
                          }
                        }
                      }}
                      style={styles.urlButton}
                    >
                      <Copy size={16} color="#000" />
                      <Text style={styles.urlButtonText}>Copiar Link</Text>
                    </Button>
                    <Button
                      variant="outline"
                      onPress={handleShare}
                      style={styles.urlButton}
                    >
                      <Share2 size={16} color="#000" />
                      <Text style={styles.urlButtonText}>Compartilhar</Text>
                    </Button>
                  </View>
                </CardContent>
              </Card>
            )}
          </>
        )}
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
    padding: rp(32),
    alignItems: 'center',
  },
  header: {
    alignItems: 'center',
    marginBottom: rp(24),
    gap: rp(12),
  },
  title: {
    fontSize: rf(24, 20, 28),
    fontWeight: 'bold',
    color: '#000',
    textAlign: 'center',
  },
  subtitle: {
    fontSize: rf(14, 12, 16),
    color: '#666',
    textAlign: 'center',
    paddingHorizontal: rp(16),
  },
  codeCard: {
    marginBottom: rp(16),
    backgroundColor: '#fef3c7',
    borderColor: '#fbbf24',
  },
  codeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#fff',
    padding: rp(16),
    borderRadius: 8,
    marginBottom: rp(12),
  },
  codeText: {
    fontSize: rf(20, 18, 22),
    fontWeight: 'bold',
    color: '#000',
    letterSpacing: 2,
  },
  copyButton: {
    padding: rp(8),
  },
  codeDescription: {
    fontSize: rf(12, 10, 14),
    color: '#666',
    textAlign: 'center',
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    gap: rp(16),
  },
  statItem: {
    alignItems: 'center',
    gap: rp(8),
    flex: 1,
  },
  statValue: {
    fontSize: rf(24, 20, 28),
    fontWeight: 'bold',
    color: '#000',
  },
  earningsValue: {
    color: '#10b981',
  },
  statLabel: {
    fontSize: rf(12, 10, 14),
    color: '#666',
    textAlign: 'center',
  },
  howItWorks: {
    gap: rp(20),
  },
  step: {
    flexDirection: 'row',
    gap: rp(16),
  },
  stepNumber: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#ee4c58',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumberText: {
    fontSize: rf(16, 14, 18),
    fontWeight: 'bold',
    color: '#fff',
  },
  stepContent: {
    flex: 1,
    gap: rp(4),
  },
  stepTitle: {
    fontSize: rf(16, 14, 18),
    fontWeight: '600',
    color: '#000',
  },
  stepDescription: {
    fontSize: rf(14, 12, 16),
    color: '#666',
    lineHeight: rf(20, 18, 22),
  },
  actions: {
    marginTop: rp(8),
    marginBottom: rp(16),
  },
  shareButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: rp(8),
    minHeight: 44,
  },
  shareButtonText: {
    color: '#fff',
    fontSize: rf(16, 14, 18),
    fontWeight: '600',
  },
  urlCard: {
    marginTop: rp(8),
  },
  urlButtons: {
    flexDirection: 'row',
    gap: rp(12),
    marginTop: rp(8),
  },
  urlText: {
    fontSize: rf(12, 10, 14),
    color: '#666',
    marginBottom: rp(12),
    padding: rp(12),
    backgroundColor: '#f5f5f5',
    borderRadius: 8,
  },
  urlButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: rp(8),
    minHeight: 44,
  },
  urlButtonText: {
    fontSize: rf(14, 12, 16),
    color: '#000',
  },
});
