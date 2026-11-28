/**
 * Font families per genre theme. Each theme has a display face for titles and
 * a legible UI face for everything else. Imports point at single weights, so
 * only these files are bundled; a theme's files are loaded (Font.loadAsync)
 * only when that theme is in use.
 */
import { CormorantGaramond_500Medium_Italic } from "@expo-google-fonts/cormorant-garamond/500Medium_Italic";
import { CormorantGaramond_600SemiBold } from "@expo-google-fonts/cormorant-garamond/600SemiBold";
import { CormorantGaramond_700Bold } from "@expo-google-fonts/cormorant-garamond/700Bold";
import { CrimsonPro_500Medium_Italic } from "@expo-google-fonts/crimson-pro/500Medium_Italic";
import { CrimsonPro_600SemiBold } from "@expo-google-fonts/crimson-pro/600SemiBold";
import { CrimsonPro_700Bold } from "@expo-google-fonts/crimson-pro/700Bold";
import { DMSans_400Regular } from "@expo-google-fonts/dm-sans/400Regular";
import { DMSans_500Medium } from "@expo-google-fonts/dm-sans/500Medium";
import { DMSans_600SemiBold } from "@expo-google-fonts/dm-sans/600SemiBold";
import { DMSans_700Bold } from "@expo-google-fonts/dm-sans/700Bold";
import { EBGaramond_500Medium_Italic } from "@expo-google-fonts/eb-garamond/500Medium_Italic";
import { EBGaramond_600SemiBold } from "@expo-google-fonts/eb-garamond/600SemiBold";
import { EBGaramond_700Bold } from "@expo-google-fonts/eb-garamond/700Bold";
import { Fraunces_500Medium_Italic } from "@expo-google-fonts/fraunces/500Medium_Italic";
import { Fraunces_600SemiBold } from "@expo-google-fonts/fraunces/600SemiBold";
import { Fraunces_700Bold } from "@expo-google-fonts/fraunces/700Bold";
import { GeistMono_500Medium } from "@expo-google-fonts/geist-mono/500Medium";
import { GeistMono_600SemiBold } from "@expo-google-fonts/geist-mono/600SemiBold";
import { Geist_400Regular } from "@expo-google-fonts/geist/400Regular";
import { Geist_500Medium } from "@expo-google-fonts/geist/500Medium";
import { Geist_600SemiBold } from "@expo-google-fonts/geist/600SemiBold";
import { Geist_700Bold } from "@expo-google-fonts/geist/700Bold";
import { IBMPlexMono_500Medium } from "@expo-google-fonts/ibm-plex-mono/500Medium";
import { IBMPlexMono_600SemiBold } from "@expo-google-fonts/ibm-plex-mono/600SemiBold";
import { IBMPlexSans_400Regular } from "@expo-google-fonts/ibm-plex-sans/400Regular";
import { IBMPlexSans_500Medium } from "@expo-google-fonts/ibm-plex-sans/500Medium";
import { IBMPlexSans_600SemiBold } from "@expo-google-fonts/ibm-plex-sans/600SemiBold";
import { IBMPlexSans_700Bold } from "@expo-google-fonts/ibm-plex-sans/700Bold";
import { IBMPlexSerif_500Medium_Italic } from "@expo-google-fonts/ibm-plex-serif/500Medium_Italic";
import { IBMPlexSerif_600SemiBold } from "@expo-google-fonts/ibm-plex-serif/600SemiBold";
import { IBMPlexSerif_700Bold } from "@expo-google-fonts/ibm-plex-serif/700Bold";
import { Inter_400Regular } from "@expo-google-fonts/inter/400Regular";
import { Inter_500Medium } from "@expo-google-fonts/inter/500Medium";
import { Inter_600SemiBold } from "@expo-google-fonts/inter/600SemiBold";
import { Inter_700Bold } from "@expo-google-fonts/inter/700Bold";
import { LibreBaskerville_400Regular } from "@expo-google-fonts/libre-baskerville/400Regular";
import { LibreBaskerville_400Regular_Italic } from "@expo-google-fonts/libre-baskerville/400Regular_Italic";
import { LibreBaskerville_700Bold } from "@expo-google-fonts/libre-baskerville/700Bold";
import { LibreFranklin_400Regular } from "@expo-google-fonts/libre-franklin/400Regular";
import { LibreFranklin_500Medium } from "@expo-google-fonts/libre-franklin/500Medium";
import { LibreFranklin_600SemiBold } from "@expo-google-fonts/libre-franklin/600SemiBold";
import { LibreFranklin_700Bold } from "@expo-google-fonts/libre-franklin/700Bold";
import { Nunito_400Regular } from "@expo-google-fonts/nunito/400Regular";
import { Nunito_500Medium } from "@expo-google-fonts/nunito/500Medium";
import { Nunito_600SemiBold } from "@expo-google-fonts/nunito/600SemiBold";
import { Nunito_700Bold } from "@expo-google-fonts/nunito/700Bold";
import { PlayfairDisplay_400Regular_Italic } from "@expo-google-fonts/playfair-display/400Regular_Italic";
import { PlayfairDisplay_600SemiBold } from "@expo-google-fonts/playfair-display/600SemiBold";
import { PlayfairDisplay_700Bold } from "@expo-google-fonts/playfair-display/700Bold";
import { SourceSans3_400Regular } from "@expo-google-fonts/source-sans-3/400Regular";
import { SourceSans3_500Medium } from "@expo-google-fonts/source-sans-3/500Medium";
import { SourceSans3_600SemiBold } from "@expo-google-fonts/source-sans-3/600SemiBold";
import { SourceSans3_700Bold } from "@expo-google-fonts/source-sans-3/700Bold";
import { SpaceGrotesk_500Medium } from "@expo-google-fonts/space-grotesk/500Medium";
import { SpaceGrotesk_700Bold } from "@expo-google-fonts/space-grotesk/700Bold";

export type FontRole =
  | "regular"
  | "medium"
  | "semibold"
  | "bold"
  | "display"
  | "displayMedium"
  | "serif"
  | "serifBold"
  | "serifItalic"
  | "mono"
  | "monoBold";
export type FontSet = Record<FontRole, string>;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Asset = any;
export type GenreFonts = {
  fonts: FontSet;
  assets: () => Record<string, Asset>;
};

export const GENRE_FONTS = {
  fantasy: {
    fonts: {
      regular: "Geist_400Regular",
      medium: "Geist_500Medium",
      semibold: "Geist_600SemiBold",
      bold: "Geist_700Bold",
      display: "CormorantGaramond_700Bold",
      displayMedium: "Geist_600SemiBold",
      serif: "CormorantGaramond_600SemiBold",
      serifBold: "CormorantGaramond_700Bold",
      serifItalic: "CormorantGaramond_500Medium_Italic",
      mono: "GeistMono_500Medium",
      monoBold: "GeistMono_600SemiBold",
    },
    assets: () => ({
      CormorantGaramond_500Medium_Italic,
      CormorantGaramond_600SemiBold,
      CormorantGaramond_700Bold,
      GeistMono_500Medium,
      GeistMono_600SemiBold,
      Geist_400Regular,
      Geist_500Medium,
      Geist_600SemiBold,
      Geist_700Bold,
    }),
  },
  romance: {
    fonts: {
      regular: "Nunito_400Regular",
      medium: "Nunito_500Medium",
      semibold: "Nunito_600SemiBold",
      bold: "Nunito_700Bold",
      display: "PlayfairDisplay_700Bold",
      displayMedium: "Nunito_600SemiBold",
      serif: "PlayfairDisplay_600SemiBold",
      serifBold: "PlayfairDisplay_700Bold",
      serifItalic: "PlayfairDisplay_400Regular_Italic",
      mono: "GeistMono_500Medium",
      monoBold: "GeistMono_600SemiBold",
    },
    assets: () => ({
      GeistMono_500Medium,
      GeistMono_600SemiBold,
      Nunito_400Regular,
      Nunito_500Medium,
      Nunito_600SemiBold,
      Nunito_700Bold,
      PlayfairDisplay_400Regular_Italic,
      PlayfairDisplay_600SemiBold,
      PlayfairDisplay_700Bold,
    }),
  },
  scifi: {
    fonts: {
      regular: "Inter_400Regular",
      medium: "Inter_500Medium",
      semibold: "Inter_600SemiBold",
      bold: "Inter_700Bold",
      display: "SpaceGrotesk_700Bold",
      displayMedium: "Inter_600SemiBold",
      serif: "SpaceGrotesk_500Medium",
      serifBold: "SpaceGrotesk_700Bold",
      serifItalic: "SpaceGrotesk_500Medium",
      mono: "GeistMono_500Medium",
      monoBold: "GeistMono_600SemiBold",
    },
    assets: () => ({
      GeistMono_500Medium,
      GeistMono_600SemiBold,
      Inter_400Regular,
      Inter_500Medium,
      Inter_600SemiBold,
      Inter_700Bold,
      SpaceGrotesk_500Medium,
      SpaceGrotesk_700Bold,
    }),
  },
  horror: {
    fonts: {
      regular: "Inter_400Regular",
      medium: "Inter_500Medium",
      semibold: "Inter_600SemiBold",
      bold: "Inter_700Bold",
      display: "CrimsonPro_700Bold",
      displayMedium: "Inter_600SemiBold",
      serif: "CrimsonPro_600SemiBold",
      serifBold: "CrimsonPro_700Bold",
      serifItalic: "CrimsonPro_500Medium_Italic",
      mono: "GeistMono_500Medium",
      monoBold: "GeistMono_600SemiBold",
    },
    assets: () => ({
      CrimsonPro_500Medium_Italic,
      CrimsonPro_600SemiBold,
      CrimsonPro_700Bold,
      GeistMono_500Medium,
      GeistMono_600SemiBold,
      Inter_400Regular,
      Inter_500Medium,
      Inter_600SemiBold,
      Inter_700Bold,
    }),
  },
  literary: {
    fonts: {
      regular: "SourceSans3_400Regular",
      medium: "SourceSans3_500Medium",
      semibold: "SourceSans3_600SemiBold",
      bold: "SourceSans3_700Bold",
      display: "LibreBaskerville_700Bold",
      displayMedium: "SourceSans3_600SemiBold",
      serif: "LibreBaskerville_400Regular",
      serifBold: "LibreBaskerville_700Bold",
      serifItalic: "LibreBaskerville_400Regular_Italic",
      mono: "GeistMono_500Medium",
      monoBold: "GeistMono_600SemiBold",
    },
    assets: () => ({
      GeistMono_500Medium,
      GeistMono_600SemiBold,
      LibreBaskerville_400Regular,
      LibreBaskerville_400Regular_Italic,
      LibreBaskerville_700Bold,
      SourceSans3_400Regular,
      SourceSans3_500Medium,
      SourceSans3_600SemiBold,
      SourceSans3_700Bold,
    }),
  },
  mystery: {
    fonts: {
      regular: "IBMPlexSans_400Regular",
      medium: "IBMPlexSans_500Medium",
      semibold: "IBMPlexSans_600SemiBold",
      bold: "IBMPlexSans_700Bold",
      display: "IBMPlexSerif_700Bold",
      displayMedium: "IBMPlexSans_600SemiBold",
      serif: "IBMPlexSerif_600SemiBold",
      serifBold: "IBMPlexSerif_700Bold",
      serifItalic: "IBMPlexSerif_500Medium_Italic",
      mono: "IBMPlexMono_500Medium",
      monoBold: "IBMPlexMono_600SemiBold",
    },
    assets: () => ({
      IBMPlexMono_500Medium,
      IBMPlexMono_600SemiBold,
      IBMPlexSans_400Regular,
      IBMPlexSans_500Medium,
      IBMPlexSans_600SemiBold,
      IBMPlexSans_700Bold,
      IBMPlexSerif_500Medium_Italic,
      IBMPlexSerif_600SemiBold,
      IBMPlexSerif_700Bold,
    }),
  },
  historical: {
    fonts: {
      regular: "LibreFranklin_400Regular",
      medium: "LibreFranklin_500Medium",
      semibold: "LibreFranklin_600SemiBold",
      bold: "LibreFranklin_700Bold",
      display: "EBGaramond_700Bold",
      displayMedium: "LibreFranklin_600SemiBold",
      serif: "EBGaramond_600SemiBold",
      serifBold: "EBGaramond_700Bold",
      serifItalic: "EBGaramond_500Medium_Italic",
      mono: "GeistMono_500Medium",
      monoBold: "GeistMono_600SemiBold",
    },
    assets: () => ({
      EBGaramond_500Medium_Italic,
      EBGaramond_600SemiBold,
      EBGaramond_700Bold,
      GeistMono_500Medium,
      GeistMono_600SemiBold,
      LibreFranklin_400Regular,
      LibreFranklin_500Medium,
      LibreFranklin_600SemiBold,
      LibreFranklin_700Bold,
    }),
  },
  contemporary: {
    fonts: {
      regular: "DMSans_400Regular",
      medium: "DMSans_500Medium",
      semibold: "DMSans_600SemiBold",
      bold: "DMSans_700Bold",
      display: "Fraunces_700Bold",
      displayMedium: "DMSans_600SemiBold",
      serif: "Fraunces_600SemiBold",
      serifBold: "Fraunces_700Bold",
      serifItalic: "Fraunces_500Medium_Italic",
      mono: "GeistMono_500Medium",
      monoBold: "GeistMono_600SemiBold",
    },
    assets: () => ({
      DMSans_400Regular,
      DMSans_500Medium,
      DMSans_600SemiBold,
      DMSans_700Bold,
      Fraunces_500Medium_Italic,
      Fraunces_600SemiBold,
      Fraunces_700Bold,
      GeistMono_500Medium,
      GeistMono_600SemiBold,
    }),
  },
} satisfies Record<string, GenreFonts>;
