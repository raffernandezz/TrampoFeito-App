import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Button } from '@/components/ui/button';
import { UserAvatarMenu } from './user-avatar-menu';
import { useAuth } from '@/contexts/AuthContext';
import { rp, rf } from '@/utils/responsive';

export function SiteHeader() {
  const router = useRouter();
  const { userProfile, workerProfile, loading } = useAuth();

  return (
    <SafeAreaView edges={['top']} style={styles.safeArea}>
    <View style={styles.header}>
      <TouchableOpacity onPress={() => router.push('/')} style={styles.logoWrap}>
        <Text style={styles.logoTrampo}>Trampo</Text>
        <Text style={styles.logoFeito}>Feito</Text>
      </TouchableOpacity>

      <View style={styles.userSection}>
        {loading && !userProfile ? (
          <View style={styles.loadingPlaceholder} />
        ) : userProfile ? (
          <UserAvatarMenu
            user={userProfile}
            workerProfile={workerProfile}
            managerLink={false}
          />
        ) : (
          <View style={styles.authButtons}>
            <Button
              variant="outline"
              size="sm"
              onPress={() => router.push('/signin')}
            >
              Fazer Login
            </Button>
            <Button
              variant="default"
              size="sm"
              onPress={() => router.push('/signup')}
            >
              Cadastrar
            </Button>
          </View>
        )}
      </View>
    </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    backgroundColor: '#fff',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: rp(16),
    paddingVertical: rp(12),
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
    minHeight: 48,
  },
  logoWrap: {
    flexDirection: 'row',
  },
  logoTrampo: {
    fontSize: rf(20, 18, 22),
    fontWeight: 'bold',
    color: '#ee4c58',
  },
  logoFeito: {
    fontSize: rf(20, 18, 22),
    fontWeight: 'bold',
    color: '#000',
  },
  userSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(8),
    flexShrink: 1,
  },
  authButtons: {
    flexDirection: 'row',
    gap: rp(8),
    flexShrink: 1,
  },
  loadingPlaceholder: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#e5e5e5',
  },
});
