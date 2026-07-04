import { View, StyleSheet, ScrollView } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { LoginForm } from '@/components/LoginForm';
import { SiteHeader } from '@/components/Header/site-header';

const errorMessages: Record<string, string> = {
  no_code: 'Não foi possível concluir o login. Tente novamente.',
  auth_exchange_error: 'Erro ao validar o login. Tente novamente.',
  no_session: 'Sessão não criada. Tente novamente.',
  unexpected_error: 'Ocorreu um erro. Tente novamente.',
};

export default function SignInPage() {
  const params = useLocalSearchParams<{ error?: string }>();
  const errorFromUrl = params.error ? (errorMessages[params.error] || params.error) : undefined;

  return (
    <View style={styles.container}>
      <SiteHeader />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <LoginForm initialError={errorFromUrl} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F7F7F7',
  },
  content: {
    flexGrow: 1,
    padding: 16,
    justifyContent: 'center',
  },
});
