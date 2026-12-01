/**
 * Font families per theme (GRIMORE Visual Design & Theme Specification, section 4):
 * Cormorant Garamond for display, Inter for everything you read and tap,
 * Lora as the warm editorial serif, IBM Plex Mono for small technical
 * details. Imports point at single weights, so only these files are bundled;
 * a theme's files are loaded (Font.loadAsync) only when that theme is in use.
 */
import { CormorantGaramond_500Medium_Italic } from '@expo-google-fonts/cormorant-garamond/500Medium_Italic';
import { CormorantGaramond_600SemiBold } from '@expo-google-fonts/cormorant-garamond/600SemiBold';
import { CormorantGaramond_700Bold } from '@expo-google-fonts/cormorant-garamond/700Bold';
import { IBMPlexMono_500Medium } from '@expo-google-fonts/ibm-plex-mono/500Medium';
import { IBMPlexMono_600SemiBold } from '@expo-google-fonts/ibm-plex-mono/600SemiBold';
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold';
import { Lora_500Medium } from '@expo-google-fonts/lora/500Medium';
import { Lora_500Medium_Italic } from '@expo-google-fonts/lora/500Medium_Italic';
import { Lora_600SemiBold } from '@expo-google-fonts/lora/600SemiBold';
import { Lora_700Bold } from '@expo-google-fonts/lora/700Bold';

export type FontRole = 'regular' | 'medium' | 'semibold' | 'bold' | 'display' | 'displayMedium' | 'serif' | 'serifBold' | 'serifItalic' | 'mono' | 'monoBold';
export type FontSet = Record<FontRole, string>;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Asset = any;
export type GenreFonts = { fonts: FontSet; assets: () => Record<string, Asset> };

export const GENRE_FONTS = {
  minimalist: { fonts: { regular: 'Inter_400Regular', medium: 'Inter_500Medium', semibold: 'Inter_600SemiBold', bold: 'Inter_700Bold', display: 'Lora_600SemiBold', displayMedium: 'Inter_600SemiBold', serif: 'Inter_600SemiBold', serifBold: 'Inter_700Bold', serifItalic: 'Lora_500Medium', mono: 'IBMPlexMono_500Medium', monoBold: 'IBMPlexMono_600SemiBold' }, assets: () => ({ IBMPlexMono_500Medium, IBMPlexMono_600SemiBold, Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold, Lora_500Medium, Lora_600SemiBold }) },
  fantasy: { fonts: { regular: 'Inter_400Regular', medium: 'Inter_500Medium', semibold: 'Inter_600SemiBold', bold: 'Inter_700Bold', display: 'CormorantGaramond_700Bold', displayMedium: 'Inter_600SemiBold', serif: 'CormorantGaramond_600SemiBold', serifBold: 'CormorantGaramond_700Bold', serifItalic: 'CormorantGaramond_500Medium_Italic', mono: 'IBMPlexMono_500Medium', monoBold: 'IBMPlexMono_600SemiBold' }, assets: () => ({ CormorantGaramond_500Medium_Italic, CormorantGaramond_600SemiBold, CormorantGaramond_700Bold, IBMPlexMono_500Medium, IBMPlexMono_600SemiBold, Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold }) },
  cottagecore: { fonts: { regular: 'Inter_400Regular', medium: 'Inter_500Medium', semibold: 'Inter_600SemiBold', bold: 'Inter_700Bold', display: 'CormorantGaramond_700Bold', displayMedium: 'Inter_600SemiBold', serif: 'CormorantGaramond_600SemiBold', serifBold: 'CormorantGaramond_700Bold', serifItalic: 'CormorantGaramond_500Medium_Italic', mono: 'IBMPlexMono_500Medium', monoBold: 'IBMPlexMono_600SemiBold' }, assets: () => ({ CormorantGaramond_500Medium_Italic, CormorantGaramond_600SemiBold, CormorantGaramond_700Bold, IBMPlexMono_500Medium, IBMPlexMono_600SemiBold, Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold }) },
  scifi: { fonts: { regular: 'Inter_400Regular', medium: 'Inter_500Medium', semibold: 'Inter_600SemiBold', bold: 'Inter_700Bold', display: 'Inter_700Bold', displayMedium: 'Inter_600SemiBold', serif: 'Inter_600SemiBold', serifBold: 'Inter_700Bold', serifItalic: 'Inter_500Medium', mono: 'IBMPlexMono_500Medium', monoBold: 'IBMPlexMono_600SemiBold' }, assets: () => ({ IBMPlexMono_500Medium, IBMPlexMono_600SemiBold, Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold }) },
  academia: { fonts: { regular: 'Inter_400Regular', medium: 'Inter_500Medium', semibold: 'Inter_600SemiBold', bold: 'Inter_700Bold', display: 'Lora_700Bold', displayMedium: 'Inter_600SemiBold', serif: 'Lora_600SemiBold', serifBold: 'Lora_700Bold', serifItalic: 'Lora_500Medium_Italic', mono: 'IBMPlexMono_500Medium', monoBold: 'IBMPlexMono_600SemiBold' }, assets: () => ({ IBMPlexMono_500Medium, IBMPlexMono_600SemiBold, Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold, Lora_500Medium_Italic, Lora_600SemiBold, Lora_700Bold }) },
  gothic: { fonts: { regular: 'Inter_400Regular', medium: 'Inter_500Medium', semibold: 'Inter_600SemiBold', bold: 'Inter_700Bold', display: 'CormorantGaramond_700Bold', displayMedium: 'Inter_600SemiBold', serif: 'CormorantGaramond_600SemiBold', serifBold: 'CormorantGaramond_700Bold', serifItalic: 'CormorantGaramond_500Medium_Italic', mono: 'IBMPlexMono_500Medium', monoBold: 'IBMPlexMono_600SemiBold' }, assets: () => ({ CormorantGaramond_500Medium_Italic, CormorantGaramond_600SemiBold, CormorantGaramond_700Bold, IBMPlexMono_500Medium, IBMPlexMono_600SemiBold, Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold }) },
  steampunk: { fonts: { regular: 'Inter_400Regular', medium: 'Inter_500Medium', semibold: 'Inter_600SemiBold', bold: 'Inter_700Bold', display: 'Lora_700Bold', displayMedium: 'Inter_600SemiBold', serif: 'Lora_600SemiBold', serifBold: 'Lora_700Bold', serifItalic: 'Lora_500Medium_Italic', mono: 'IBMPlexMono_500Medium', monoBold: 'IBMPlexMono_600SemiBold' }, assets: () => ({ IBMPlexMono_500Medium, IBMPlexMono_600SemiBold, Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold, Lora_500Medium_Italic, Lora_600SemiBold, Lora_700Bold }) },
  coastal: { fonts: { regular: 'Inter_400Regular', medium: 'Inter_500Medium', semibold: 'Inter_600SemiBold', bold: 'Inter_700Bold', display: 'Lora_600SemiBold', displayMedium: 'Inter_600SemiBold', serif: 'Lora_600SemiBold', serifBold: 'Lora_700Bold', serifItalic: 'Lora_500Medium_Italic', mono: 'IBMPlexMono_500Medium', monoBold: 'IBMPlexMono_600SemiBold' }, assets: () => ({ IBMPlexMono_500Medium, IBMPlexMono_600SemiBold, Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold, Lora_500Medium_Italic, Lora_600SemiBold, Lora_700Bold }) },
  dystopian: { fonts: { regular: 'Inter_400Regular', medium: 'Inter_500Medium', semibold: 'Inter_600SemiBold', bold: 'Inter_700Bold', display: 'Inter_700Bold', displayMedium: 'Inter_600SemiBold', serif: 'Inter_600SemiBold', serifBold: 'Inter_700Bold', serifItalic: 'Inter_500Medium', mono: 'IBMPlexMono_500Medium', monoBold: 'IBMPlexMono_600SemiBold' }, assets: () => ({ IBMPlexMono_500Medium, IBMPlexMono_600SemiBold, Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold }) },
} satisfies Record<string, GenreFonts>;
