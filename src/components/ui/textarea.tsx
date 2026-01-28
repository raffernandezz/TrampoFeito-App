import React from 'react';
import { TextInput, StyleSheet, ViewStyle, TextInputProps } from 'react-native';

interface TextareaProps extends TextInputProps {
  className?: string;
  style?: ViewStyle;
}

export function Textarea({ className, style, ...props }: TextareaProps) {
  return (
    <TextInput
      style={[styles.textarea, style]}
      placeholderTextColor="#999"
      multiline
      {...props}
    />
  );
}

const styles = StyleSheet.create({
  textarea: {
    minHeight: 100,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 16,
    backgroundColor: '#fff',
    textAlignVertical: 'top',
  },
});
