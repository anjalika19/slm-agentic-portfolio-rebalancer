/**
 * The app's look (approved: "bold but professional", inspired by neo-brutalist
 * UIs like Lookout, but our own palette):
 *   - warm cream page, white cards with a 1.5px ink outline and a 2px hard shadow
 *   - borderless tinted chips for the labels (mint / blush / lavender)
 *   - marigold only on the main button
 *   - Space Grotesk for headings, DM Mono for numbers and small labels
 *   - a matching dark version (navy page, cream outlines)
 *
 * `useTheme()` picks light or dark from the phone's setting, so every screen
 * reads its colors from here and dark mode works everywhere.
 */
import { useColorScheme, type TextStyle, type ViewStyle } from 'react-native';

import type { AgentId, Direction } from './data/types';

const light = {
  background: '#FBF6EC', // warm cream page
  card: '#FFFFFF',
  text: '#1B2238', // deep ink
  muted: '#5B6274',
  outline: '#1B2238', // card / button outlines
  hairline: '#E5DCCB', // quiet borders (inputs, unselected options)
  border: '#E5DCCB', // alias kept for older components
  shadow: '#1B2238',
  accent: '#2D5BA8', // links, selection, toggles
  button: '#F4B740', // marigold: the main button only
  buttonText: '#1B2238',
  noticeBackground: '#FBEBC4',
  noticeText: '#7A5300',
  // Label text colors (approved green / gray / red family, deepened)
  long: '#0F5A3A',
  neutral: '#3D3870',
  short: '#8A2617',
  // Label chip backgrounds
  tint: { long: '#D6EEDF', neutral: '#E8E6F3', short: '#F9DDD5' } as Record<Direction, string>,
};

const dark: typeof light = {
  background: '#141A28', // deep navy
  card: '#1E2638',
  text: '#F3EEE3',
  muted: '#9AA3B8',
  outline: '#C9C2B2', // cream outlines
  hairline: '#2E3850',
  border: '#2E3850',
  shadow: '#000000',
  accent: '#8FB4F2',
  button: '#F4B740',
  buttonText: '#1B2238',
  noticeBackground: '#3A2F14',
  noticeText: '#F2C25B',
  long: '#BDEBD0',
  neutral: '#D8D4F5',
  short: '#FFC2B4',
  tint: { long: '#1E3F31', neutral: '#302E4A', short: '#4A2621' },
};

export type Palette = typeof light;

export function useTheme(): Palette {
  return useColorScheme() === 'dark' ? dark : light;
}

/** Font names registered by useFonts() in src/app/_layout.tsx. */
export const fonts = {
  display: 'SpaceGrotesk_700Bold',
  mono: 'DMMono_500Medium',
};

/** Same agent colors as the web debate floor (ui/app.js), so the two UIs match. */
export const AGENT_COLORS: Record<AgentId, string> = {
  quant: '#3B6FD8',
  fundamental: '#1F8F62',
  sentiment: '#E07B2C',
  economist: '#6D4FC9',
};

/** The icon that always accompanies a label, so meaning never depends on color alone. */
export const DIRECTION_ICON: Record<Direction, string> = {
  long: '▲',
  neutral: '●',
  short: '▼',
};

export function directionColor(palette: Palette, direction: Direction): string {
  return palette[direction];
}

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 };
export const radius = { sm: 8, md: 12, lg: 16 };

/**
 * The signature card: outline + hard 2px shadow (no blur).
 * `boxShadow` is a standard style in React Native 0.76+ and draws the same
 * hard shadow on iOS, Android and web.
 */
export function cardStyle(t: Palette): ViewStyle {
  return {
    backgroundColor: t.card,
    borderWidth: 1.5,
    borderColor: t.outline,
    borderRadius: radius.lg,
    boxShadow: `2px 2px 0 ${t.shadow}`,
  };
}

/** Big headings and tickers. Custom fonts carry their own weight, so no fontWeight. */
export const display = (size: number, color: string): TextStyle => ({
  fontFamily: fonts.display,
  fontSize: size,
  color,
  letterSpacing: -0.3,
});

/** Small uppercase labels and numbers, e.g. "JUN 2024 · 3/6 DEBATED". */
export const mono = (size: number, color: string): TextStyle => ({
  fontFamily: fonts.mono,
  fontSize: size,
  color,
  letterSpacing: 0.4,
});
