import React from 'react';
import { Platform, View } from 'react-native';
import * as AppleAuthentication from 'expo-apple-authentication';

type Props = {
  onPress: () => void;
  disabled?: boolean;
};

/**
 * Botão oficial "Entrar com Apple" (apenas iOS). Em Android não renderiza nada.
 */
export function AppleSignInButton({ onPress, disabled }: Props) {
  if (Platform.OS !== 'ios') {
    return <View />;
  }

  return (
    <AppleAuthentication.AppleAuthenticationButton
      buttonType={AppleAuthentication.AppleAuthenticationButtonType.SIGN_IN}
      buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.BLACK}
      cornerRadius={8}
      style={{ width: '100%', height: 44 }}
      onPress={disabled ? () => {} : onPress}
    />
  );
}
