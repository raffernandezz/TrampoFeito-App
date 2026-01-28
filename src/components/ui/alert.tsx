import React from 'react';
import { View, Text, StyleSheet, ViewStyle, TextStyle } from 'react-native';

interface AlertProps {
  children: React.ReactNode;
  style?: ViewStyle;
  className?: string;
}

export function Alert({ children, style }: AlertProps) {
  return <View style={[styles.alert, style]}>{children}</View>;
}

export function AlertDescription({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: TextStyle;
}) {
  return <Text style={[styles.description, style]}>{children}</Text>;
}

const styles = StyleSheet.create({
  alert: {
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    backgroundColor: '#f9f9f9',
  },
  description: {
    fontSize: 14,
    color: '#000',
  },
});
