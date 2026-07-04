import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function isValidUUID(uuid: string): boolean {
  const uuidRegex =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  return uuidRegex.test(uuid);
}

export const getInitials = (name: string) => {
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
};

const categoryTypoMap: Record<string, string> = {
  promação: 'Programador',
  programaçao: 'Programador',
  programacao: 'Programador',
};

export const formatServiceCategory = (category: string) => {
  if (!category?.trim()) return category || '';
  const normalized = category.trim().toLowerCase();
  const corrected = categoryTypoMap[normalized];
  if (corrected) return corrected;
  return category.charAt(0).toUpperCase() + category.slice(1);
};

export const formatDate = (dateString: string) => {
  return new Date(dateString).toLocaleDateString('pt-BR', {
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
  });
};

export const formatUsername = (aString: string) => {
  return aString.split(' ')[0];
};

// generate nonce to use for google id token sign-in
export const generateNonce = async (): Promise<string[]> => {
  const { getRandomBytesAsync, digestStringAsync, CryptoDigestAlgorithm } = await import('expo-crypto');
  
  // Generate random bytes
  const randomBytes = await getRandomBytesAsync(32);
  
  // Convert to base64 (React Native compatible)
  // Using a simple base64 encoding that works in React Native
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  let binaryString = '';
  for (let i = 0; i < randomBytes.length; i++) {
    binaryString += String.fromCharCode(randomBytes[i]);
  }
  
  let nonce = '';
  for (let i = 0; i < binaryString.length; i += 3) {
    const a = binaryString.charCodeAt(i);
    const b = binaryString.charCodeAt(i + 1) || 0;
    const c = binaryString.charCodeAt(i + 2) || 0;
    const bitmap = (a << 16) | (b << 8) | c;
    nonce += chars.charAt((bitmap >> 18) & 63);
    nonce += chars.charAt((bitmap >> 12) & 63);
    nonce += i + 1 < binaryString.length ? chars.charAt((bitmap >> 6) & 63) : '=';
    nonce += i + 2 < binaryString.length ? chars.charAt(bitmap & 63) : '=';
  }
  
  // Hash the nonce using SHA-256
  const hashedNonce = await digestStringAsync(
    CryptoDigestAlgorithm.SHA256,
    nonce
  );
  
  return [nonce, hashedNonce];
};
