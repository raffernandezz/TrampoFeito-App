import React from 'react';
import { View, Text, StyleSheet, Image } from 'react-native';
import { getInitials } from '@/lib/utils';

type WorkerAvatarProps = {
  imageUrl?: string | null;
  name: string;
  size?: number;
  shape?: 'circle' | 'rounded';
};

export function WorkerAvatar({
  imageUrl,
  name,
  size = 80,
  shape = 'circle',
}: WorkerAvatarProps) {
  const borderRadius = shape === 'circle' ? size / 2 : 12;
  const fontSize = Math.round(size * 0.38);

  if (imageUrl && imageUrl.trim()) {
    return (
      <Image
        source={{ uri: imageUrl }}
        style={[
          styles.image,
          { width: size, height: size, borderRadius },
        ]}
        resizeMode="cover"
      />
    );
  }

  return (
    <View
      style={[
        styles.placeholder,
        {
          width: size,
          height: size,
          borderRadius,
        },
      ]}
    >
      <Text style={[styles.initials, { fontSize }]}>
        {getInitials(name || '?')}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  image: {
    backgroundColor: '#f0f0f0',
  },
  placeholder: {
    backgroundColor: '#ee4c58',
    justifyContent: 'center',
    alignItems: 'center',
  },
  initials: {
    color: '#fff',
    fontWeight: '700',
    letterSpacing: 0.5,
  },
});
