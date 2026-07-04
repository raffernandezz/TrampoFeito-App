import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Modal, Image } from 'react-native';
import { useRouter } from 'expo-router';
import { Button } from '@/components/ui/button';
import { signOut } from '@/services/auth';
import { getInitials, formatServiceCategory } from '@/lib/utils';
import { TUserAvatarMenu } from '@/core/schemas/user.dto';
import { Settings, Briefcase, Star, ChevronDown, Heart, CreditCard, Gift } from 'lucide-react-native';

const formatName = (name: string) => {
  return name.split(' ')[0];
};

export function UserAvatarMenu({
  user,
  workerProfile,
  managerLink,
}: TUserAvatarMenu) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);

  const handleSignOut = async () => {
    await signOut();
    router.replace('/');
  };

  return (
    <>
      <TouchableOpacity onPress={() => setIsOpen(true)} style={styles.trigger}>
        <View style={styles.avatarContainer}>
          {user.profile_image_url ? (
            <Image
              source={{ uri: user.profile_image_url }}
              style={styles.avatar}
            />
          ) : (
            <View style={[styles.avatar, styles.avatarFallback]}>
              <Text style={styles.avatarText}>{getInitials(user.full_name)}</Text>
            </View>
          )}
        </View>
        <Text style={styles.triggerName} numberOfLines={1}>
          {formatName(user.full_name)}
        </Text>
        <ChevronDown size={12} color="#666" />
      </TouchableOpacity>

      <Modal
        visible={isOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setIsOpen(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setIsOpen(false)}
        >
          <View style={styles.menuContent}>
            <View style={styles.userInfo}>
              {user.profile_image_url ? (
                <Image
                  source={{ uri: user.profile_image_url }}
                  style={styles.menuAvatar}
                />
              ) : (
                <View style={[styles.menuAvatar, styles.avatarFallback]}>
                  <Text style={styles.menuAvatarText}>
                    {getInitials(user.full_name)}
                  </Text>
                </View>
              )}
              <View style={styles.userDetails}>
                <Text style={styles.userName}>
                  Bem vindo(a), {formatName(user.full_name)}
                </Text>
                <Text style={styles.userEmail}>{user.email}</Text>
              </View>
            </View>

            <View style={styles.divider} />

            {workerProfile && (
              <>
                <View style={styles.workerInfo}>
                  <View style={styles.workerHeader}>
                    <Briefcase size={16} color="#2563eb" />
                    <Text style={styles.workerTitle}>Serviço</Text>
                  </View>
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>
                      {formatServiceCategory(workerProfile.service_category)}
                    </Text>
                  </View>
                  {workerProfile.total_reviews > 0 && (
                    <View style={styles.rating}>
                      <Star
                        size={16}
                        color="#fbbf24"
                        fill="#fbbf24"
                      />
                      <Text style={styles.ratingText}>
                        {workerProfile.average_rating.toFixed(1)} (
                        {workerProfile.total_reviews})
                      </Text>
                    </View>
                  )}
                </View>
                <View style={styles.divider} />
              </>
            )}

            <View style={styles.menuItems}>
              {workerProfile && (
                <>
                  <TouchableOpacity
                    style={styles.menuItem}
                    onPress={() => {
                      setIsOpen(false);
                      router.push('/profile/me');
                    }}
                  >
                    <Briefcase size={16} color="#000" />
                    <Text style={styles.menuItemText}>Meu Perfil</Text>
                  </TouchableOpacity>
                </>
              )}
              <TouchableOpacity
                style={styles.menuItem}
                onPress={() => {
                  setIsOpen(false);
                  router.push('/(tabs)/profile');
                }}
              >
                <Settings size={16} color="#000" />
                <Text style={styles.menuItemText}>Configurações</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.menuItem}
                onPress={() => {
                  setIsOpen(false);
                  router.push('/(tabs)/favorites');
                }}
              >
                <Heart size={16} color="#000" />
                <Text style={styles.menuItemText}>Favoritos</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.menuItem}
                onPress={() => {
                  setIsOpen(false);
                  router.push('/subscription');
                }}
              >
                <CreditCard size={16} color="#000" />
                <Text style={styles.menuItemText}>Assinatura</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.menuItem}
                onPress={() => {
                  setIsOpen(false);
                  router.push('/affiliate');
                }}
              >
                <Gift size={16} color="#000" />
                <Text style={styles.menuItemText}>Afiliados</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.divider} />

            <Button
              variant="outline"
              onPress={handleSignOut}
              style={styles.logoutButton}
            >
              Sair
            </Button>
          </View>
        </TouchableOpacity>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  trigger: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  avatarContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    overflow: 'hidden',
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
  },
  avatarFallback: {
    backgroundColor: '#fee2e2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#991b1b',
  },
  triggerName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    maxWidth: 100,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  menuContent: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    width: '80%',
    maxWidth: 320,
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  menuAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
  },
  menuAvatarText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#991b1b',
  },
  userDetails: {
    flex: 1,
  },
  userName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#000',
  },
  userEmail: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: '#e0e0e0',
    marginVertical: 12,
  },
  workerInfo: {
    marginBottom: 12,
  },
  workerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  workerTitle: {
    fontSize: 14,
    fontWeight: '500',
    color: '#000',
  },
  badge: {
    backgroundColor: '#fee2e2',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    alignSelf: 'flex-start',
    marginBottom: 8,
  },
  badgeText: {
    fontSize: 12,
    color: '#991b1b',
    fontWeight: '500',
  },
  rating: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  ratingText: {
    fontSize: 12,
    color: '#666',
  },
  menuItems: {
    gap: 8,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 8,
  },
  menuItemText: {
    fontSize: 14,
    color: '#000',
  },
  logoutButton: {
    marginTop: 8,
  },
});
