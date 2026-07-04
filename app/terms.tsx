import React from 'react';
import { View, Text, StyleSheet, ScrollView, Linking } from 'react-native';
import { SiteHeader } from '@/components/Header/site-header';
import { rp, rf } from '@/utils/responsive';

export default function TermsPage() {
  const openEmail = () => Linking.openURL('mailto:tech.trampofeito@gmail.com');

  return (
    <View style={styles.container}>
      <SiteHeader />
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.title}>Termos de Uso</Text>
        <Text style={styles.subtitle}>TrampoFeito</Text>
        <Text style={styles.updated}>Última atualização: 9 de fevereiro de 2025.</Text>

        <Text style={styles.paragraph}>
          Estes Termos de Uso ("Termos") regem o uso do aplicativo TrampoFeito ("app" ou "plataforma"). Ao acessar ou utilizar o app, você concorda com estes Termos. Se não concordar, não utilize o serviço.
        </Text>

        <Text style={styles.h2}>1. Aceitação dos Termos</Text>
        <Text style={styles.paragraph}>
          Ao criar uma conta, fazer login ou utilizar qualquer funcionalidade do TrampoFeito, você declara ter lido, entendido e aceito estes Termos e nossa Política de Privacidade. O uso continuado do app após alterações constitui aceitação da nova versão.
        </Text>

        <Text style={styles.h2}>2. Descrição do Serviço</Text>
        <Text style={styles.paragraph}>
          O TrampoFeito é uma plataforma que conecta usuários que precisam de serviços ("clientes") a profissionais autônomos ou prestadores de serviços ("trabalhadores"). Não somos empregadores dos trabalhadores nem garantimos a execução dos serviços; facilitamos o contato e a divulgação de perfis. A contratação, o pagamento e a qualidade do serviço são de responsabilidade direta entre cliente e trabalhador.
        </Text>

        <Text style={styles.h2}>3. Cadastro e Conta</Text>
        <Text style={styles.paragraph}>
          Para usar determinadas funcionalidades, é necessário criar uma conta fornecendo informações verdadeiras e atualizadas. Você é responsável por manter a confidencialidade da sua senha e por todas as atividades realizadas em sua conta. Deve informar imediatamente qualquer uso não autorizado.
        </Text>

        <Text style={styles.h2}>4. Uso Adequado da Plataforma</Text>
        <Text style={styles.paragraph}>Ao utilizar o TrampoFeito, você se compromete a:</Text>
        <Text style={styles.bullet}>• Fornecer informações verdadeiras e não enganar outros usuários.</Text>
        <Text style={styles.bullet}>• Respeitar a lei e os direitos de terceiros.</Text>
        <Text style={styles.bullet}>• Não usar o app para fins ilegais, fraudulentos ou que violem estes Termos.</Text>
        <Text style={styles.bullet}>• Não publicar conteúdo ofensivo, discriminatório ou que infrinja direitos de propriedade intelectual.</Text>
        <Text style={styles.bullet}>• Não utilizar bots, scrapers ou meios automatizados para acessar o serviço sem autorização.</Text>

        <Text style={styles.h2}>5. Perfis de Trabalhadores</Text>
        <Text style={styles.paragraph}>
          Trabalhadores que se cadastram na plataforma são responsáveis pela veracidade das informações do perfil, fotos e descrições. Avaliações e comentários de clientes são de responsabilidade de quem os publica. Reservamo-nos o direito de remover perfis ou conteúdo que violem estes Termos ou que prejudiquem outros usuários.
        </Text>

        <Text style={styles.h2}>6. Assinatura e Pagamentos</Text>
        <Text style={styles.paragraph}>
          Planos de assinatura e pagamentos no app são processados pelas lojas de aplicativos (Apple App Store, Google Play). Ao assinar, você concorda com os termos do plano escolhido e com as políticas de reembolso aplicáveis. Cancelamentos e reembolsos seguem as regras exibidas no momento da contratação e as políticas das lojas.
        </Text>

        <Text style={styles.h2}>7. Propriedade Intelectual</Text>
        <Text style={styles.paragraph}>
          O app, sua marca, logotipos, interface e conteúdo produzido pelo TrampoFeito são de nossa propriedade ou de nossos licenciadores. O uso do app não concede a você direitos sobre esse conteúdo. Conteúdo enviado por você (fotos, textos de perfil) continua sendo seu; você nos concede licença necessária para exibir e operar o serviço.
        </Text>

        <Text style={styles.h2}>8. Limitação de Responsabilidade</Text>
        <Text style={styles.paragraph}>
          O TrampoFeito atua como intermediário. Não nos responsabilizamos por danos decorrentes da conduta de usuários, da qualidade dos serviços prestados por trabalhadores, de disputas entre clientes e trabalhadores, ou de falhas de terceiros (conectividade, processadores de pagamento). Na máxima extensão permitida por lei, nossa responsabilidade limita-se ao valor pago por você ao TrampoFeito nos últimos 12 meses.
        </Text>

        <Text style={styles.h2}>9. Rescisão</Text>
        <Text style={styles.paragraph}>
          Podemos suspender ou encerrar sua conta e o acesso ao app em caso de violação destes Termos, por decisão administrativa ou por descontinuação do serviço. Você pode encerrar sua conta a qualquer momento pelas configurações do app ou entrando em contato conosco.
        </Text>

        <Text style={styles.h2}>10. Alterações</Text>
        <Text style={styles.paragraph}>
          Podemos alterar estes Termos periodicamente. A data da "Última atualização" será revisada e, quando relevante, notificaremos pelo app ou por e-mail. O uso continuado após as alterações constitui aceitação dos novos Termos.
        </Text>

        <Text style={styles.h2}>11. Lei Aplicável e Foro</Text>
        <Text style={styles.paragraph}>
          Estes Termos são regidos pelas leis da República Federativa do Brasil. Para dirimir controvérsias, fica eleito o foro da comarca do domicílio do usuário, com renúncia a qualquer outro, por mais privilegiado que seja.
        </Text>

        <Text style={styles.h2}>12. Contato</Text>
        <View style={styles.contactBox}>
          <Text style={styles.paragraph}>
            Para dúvidas sobre estes Termos ou sobre o uso da plataforma:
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
    fontSize: rf(24),
    fontWeight: 'bold',
    color: '#111',
    marginBottom: rp(4),
  },
  subtitle: {
    fontSize: rf(18),
    fontWeight: '600',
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
