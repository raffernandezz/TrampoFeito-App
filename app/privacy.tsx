import React from 'react';
import { View, Text, StyleSheet, ScrollView, Linking } from 'react-native';
import { SiteHeader } from '@/components/Header/site-header';
import { rp, rf } from '@/utils/responsive';

export default function PrivacyPage() {
  const openEmail = () => Linking.openURL('mailto:tech.trampofeito@gmail.com');

  return (
    <View style={styles.container}>
      <SiteHeader />
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.title}>TrampoFeito</Text>
        <Text style={styles.updated}>Última atualização: 9 de fevereiro de 2025.</Text>

        <Text style={styles.paragraph}>
          Esta Política de Privacidade descreve como o aplicativo TrampoFeito ("app") coleta, usa e protege suas informações quando você utiliza nosso serviço de conexão entre usuários e profissionais (trabalhadores).
        </Text>

        <Text style={styles.h2}>1. Responsável pelos dados</Text>
        <Text style={styles.paragraph}>
          Os dados pessoais tratados pelo app são de responsabilidade do TrampoFeito. Para dúvidas ou exercício de direitos, utilize o contato indicado ao final desta página.
        </Text>

        <Text style={styles.h2}>2. Dados que coletamos</Text>
        <Text style={styles.paragraph}>Podemos coletar e processar, conforme o uso do app:</Text>
        <Text style={styles.bullet}>• Conta e identificação: nome, e-mail e foto de perfil (quando você informa ou envia).</Text>
        <Text style={styles.bullet}>• Login com Google: ao usar "Entrar com Google", recebemos dados básicos de perfil (nome, e-mail, foto) conforme permitido pelo Google.</Text>
        <Text style={styles.bullet}>• Localização: quando você autoriza, usamos sua localização para funcionalidades como "perto de mim" e busca por proximidade.</Text>
        <Text style={styles.bullet}>• Fotos e galeria: imagens que você envia para perfil ou para a galeria de trabalhos (trabalhadores).</Text>
        <Text style={styles.bullet}>• Pagamentos e assinatura: no app, as assinaturas são processadas pelas lojas (App Store, Google Play). Podemos receber informações de status da assinatura (ativo, cancelado, período) para gerenciar o acesso ao app.</Text>
        <Text style={styles.bullet}>• Notificações push: identificador do dispositivo (token) para envio de notificações, quando você autorizar.</Text>
        <Text style={styles.bullet}>• Uso do app: dados de uso necessários ao funcionamento e, quando aplicável, logs para suporte e segurança.</Text>

        <Text style={styles.h2}>3. Finalidade do uso</Text>
        <Text style={styles.paragraph}>Utilizamos esses dados para:</Text>
        <Text style={styles.bullet}>• Fornecer e melhorar o serviço (cadastro, perfis, busca de profissionais, favoritos, avaliações).</Text>
        <Text style={styles.bullet}>• Processar assinaturas e pagamentos via App Store e Google Play (no app).</Text>
        <Text style={styles.bullet}>• Enviar notificações push (quando autorizadas) sobre o app e sua conta.</Text>
        <Text style={styles.bullet}>• Cumprir obrigações legais e resolver disputas.</Text>

        <Text style={styles.h2}>4. Compartilhamento com terceiros</Text>
        <Text style={styles.paragraph}>Compartilhamos dados apenas na medida necessária com:</Text>
        <Text style={styles.bullet}>• Supabase: hospedagem de banco de dados e autenticação.</Text>
        <Text style={styles.bullet}>• Google: login com Google (conforme política do Google).</Text>
        <Text style={styles.bullet}>• Apple / Google (lojas): dados necessários à distribuição do app, assinaturas In-App Purchase e, quando aplicável, notificações push (Apple Push Notification service / Firebase Cloud Messaging).</Text>
        <Text style={styles.paragraph}>Não vendemos seus dados pessoais. Podemos divulgar dados se exigido por lei ou para proteger direitos e segurança.</Text>

        <Text style={styles.h2}>5. Seus direitos</Text>
        <Text style={styles.paragraph}>De acordo com a LGPD, você pode:</Text>
        <Text style={styles.bullet}>• Acesso e correção: acessar e corrigir dados pelo próprio app ou entrando em contato conosco.</Text>
        <Text style={styles.bullet}>• Exclusão de conta: solicitar a exclusão da conta e dos dados associados; o app oferece a opção de exclusão de conta nas configurações. Podemos reter algumas informações pelo tempo necessário para obrigações legais.</Text>
        <Text style={styles.bullet}>• Revogação: revogar permissões no dispositivo (localização, notificações, fotos) e desativar o login com Google nas configurações da sua conta Google.</Text>
        <Text style={styles.bullet}>• Portabilidade: solicitar uma cópia dos seus dados em formato portável.</Text>

        <Text style={styles.h2}>6. Segurança e retenção</Text>
        <Text style={styles.paragraph}>
          Adotamos medidas técnicas e organizacionais para proteger seus dados. Mantemos os dados pelo tempo necessário para as finalidades descritas e para cumprimento legal; após exclusão da conta, os dados são removidos ou anonimizados conforme nossa política interna e a lei.
        </Text>

        <Text style={styles.h2}>7. Menores de idade</Text>
        <Text style={styles.paragraph}>
          O serviço não é destinado a menores de 18 anos. Não coletamos intencionalmente dados de menores; se tomarmos conhecimento de dados de menor, tomaremos medidas para removê-los.
        </Text>

        <Text style={styles.h2}>8. Alterações</Text>
        <Text style={styles.paragraph}>
          Podemos atualizar esta política. A "Última atualização" no topo da página será alterada e, quando relevante, podemos avisar pelo app ou por e-mail. O uso continuado do app após alterações constitui aceitação da nova versão.
        </Text>

        <Text style={styles.h2}>9. Contato</Text>
        <View style={styles.contactBox}>
          <Text style={styles.paragraph}>
            Para questões sobre privacidade, exclusão de conta ou exercício de direitos:
          </Text>
          <Text style={styles.paragraph}><Text style={styles.bold}>TrampoFeito</Text></Text>
          <Text style={styles.link} onPress={openEmail}>tech.trampofeito@gmail.com</Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  scrollView: {
    flex: 1,
  },
  content: {
    maxWidth: 720,
    width: '100%',
    alignSelf: 'center',
    padding: rp(20),
    paddingBottom: rp(48),
  },
  title: {
    fontSize: rf(28),
    fontWeight: 'bold',
    color: '#ee4c58',
    marginBottom: rp(8),
  },
  updated: {
    color: '#666',
    fontSize: rf(14),
    marginBottom: rp(24),
  },
  h2: {
    fontSize: rf(18),
    fontWeight: '600',
    marginTop: rp(24),
    marginBottom: rp(8),
    color: '#111',
  },
  paragraph: {
    fontSize: rf(15),
    lineHeight: rf(24),
    color: '#333',
    marginBottom: rp(12),
  },
  bullet: {
    fontSize: rf(15),
    lineHeight: rf(24),
    color: '#333',
    marginBottom: rp(8),
    paddingLeft: rp(8),
  },
  bold: {
    fontWeight: '600',
  },
  contactBox: {
    marginTop: rp(16),
    paddingTop: rp(24),
    borderTopWidth: 1,
    borderTopColor: '#eee',
  },
  link: {
    color: '#ee4c58',
    fontSize: rf(15),
  },
});
