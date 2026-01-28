import { Dimensions, Platform } from 'react-native';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

// iPhone 12 dimensions: 390 x 844
// Base reference: iPhone 12 (390px width)
const BASE_WIDTH = 390;
const BASE_HEIGHT = 844;

/**
 * Responsive width - scales based on screen width
 * @param size - Base size in pixels
 * @returns Scaled size
 */
export const wp = (size: number): number => {
  return (size / BASE_WIDTH) * SCREEN_WIDTH;
};

/**
 * Responsive height - scales based on screen height
 * @param size - Base size in pixels
 * @returns Scaled size
 */
export const hp = (size: number): number => {
  return (size / BASE_HEIGHT) * SCREEN_HEIGHT;
};

/**
 * Responsive font size - scales based on screen width with min/max limits
 * @param size - Base font size
 * @param min - Minimum font size (default: size * 0.85)
 * @param max - Maximum font size (default: size * 1.2)
 * @returns Scaled font size
 */
export const rf = (size: number, min?: number, max?: number): number => {
  const scale = SCREEN_WIDTH / BASE_WIDTH;
  const scaledSize = size * scale;
  const minSize = min ?? size * 0.85;
  const maxSize = max ?? size * 1.2;
  return Math.max(minSize, Math.min(maxSize, scaledSize));
};

/**
 * Get responsive padding
 * @param base - Base padding
 * @returns Responsive padding
 */
export const rp = (base: number): number => {
  return wp(base);
};

/**
 * Check if device is small (width < 375)
 */
export const isSmallDevice = (): boolean => {
  return SCREEN_WIDTH < 375;
};

/**
 * Check if device is large (width > 414)
 */
export const isLargeDevice = (): boolean => {
  return SCREEN_WIDTH > 414;
};

/**
 * Get screen dimensions
 */
export const getScreenDimensions = () => ({
  width: SCREEN_WIDTH,
  height: SCREEN_HEIGHT,
  isSmall: isSmallDevice(),
  isLarge: isLargeDevice(),
  isIOS: Platform.OS === 'ios',
  isAndroid: Platform.OS === 'android',
});

export { SCREEN_WIDTH, SCREEN_HEIGHT };
