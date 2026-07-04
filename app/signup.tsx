import { View, StyleSheet, ScrollView } from 'react-native';
import { SignupForm } from '@/components/SignUpForm';
import { SiteHeader } from '@/components/Header/site-header';

export default function SignUpPage() {
  return (
    <View style={styles.container}>
      <SiteHeader />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <SignupForm />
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
  },
});
