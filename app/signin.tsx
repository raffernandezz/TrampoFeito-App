import { View, StyleSheet, ScrollView } from 'react-native';
import { LoginForm } from '@/components/LoginForm';
import { SiteHeader } from '@/components/Header/site-header';

export default function SignInPage() {
  return (
    <View style={styles.container}>
      <SiteHeader />
      <ScrollView contentContainerStyle={styles.content}>
        <LoginForm />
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
