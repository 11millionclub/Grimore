import { Image } from 'expo-image';
import { useMemo, useState } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { StarIcon } from '@/components/icons';
import { radius, useTheme } from '@/theme';
import { avatarSvg, decodeAvatar } from '@/utils/avatar';
import { MAX_STARS, STAR_STEPS } from '@/utils/ratings';

import { Press } from './press';
import { Text } from './text';

/** Book cover. A 4px radius: covers are physical objects. Falls back to a typeset jacket. */
export function Cover({
  uri,
  title,
  author,
  width,
  style,
  shadow = true,
}: {
  uri?: string | null;
  title: string;
  author?: string | null;
  width: number;
  style?: StyleProp<ViewStyle>;
  shadow?: boolean;
}) {
  const { colors, fonts } = useTheme();
  const [failed, setFailed] = useState(false);
  const height = Math.round(width * 1.5);
  // Placeholder title: small enough that the longest word fits the cover's width, so
  // words wrap whole and are never split (up to about 0.85 em per letter in the widest theme fonts).
  const pad = Math.max(5, width * 0.08);
  const inner = width - pad * 2;
  const longestOf = (s: string) => Math.max(1, ...s.split(/\s+/).map((w) => w.length));
  const titleSize = Math.max(5, Math.min(15, width / 6, inner / (longestOf(title) * 0.85)));
  const authorSize = Math.max(5, Math.min(10, width / 9, inner / (longestOf(author ?? '') * 0.8)));
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={`Cover of ${title}`}
      style={[
        { width, height, borderRadius: radius.cover, backgroundColor: colors.surface2, overflow: 'hidden' },
        shadow && { shadowColor: colors.shadow, shadowOpacity: 0.28, shadowRadius: 9, shadowOffset: { width: 0, height: 6 }, elevation: 4 },
        style,
      ]}
    >
      {uri && !failed ? (
        <Image source={{ uri }} style={{ width: '100%', height: '100%' }} contentFit="cover" transition={250} onError={() => setFailed(true)} recyclingKey={uri} />
      ) : (
        <View style={{ flex: 1, padding: pad, justifyContent: 'space-between', backgroundColor: colors.surface3 }}>
          <Text numberOfLines={4} style={{ fontFamily: fonts.serifBold, fontSize: titleSize, lineHeight: Math.round(titleSize * 1.15) }}>
            {title}
          </Text>
          {author ? (
            <Text numberOfLines={2} style={{ fontFamily: fonts.regular, fontSize: authorSize }}>
              {author}
            </Text>
          ) : null}
        </View>
      )}
      <View
        pointerEvents="none"
        style={{ position: 'absolute', top: 0, bottom: 0, left: 0, width: 3, backgroundColor: colors.line }}
      />
      <View pointerEvents="none" style={{ position: 'absolute', inset: 0, borderRadius: radius.cover, borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' }} />
    </View>
  );
}

export function Avatar({ uri, name, size = 36, ring }: { uri?: string | null; name?: string | null; size?: number; ring?: boolean }) {
  const { colors, fonts } = useTheme();
  const initials = (name ?? '?')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');
  // Profile pictures are illustrated avatars saved as a short code; older links still show as images.
  const art = useMemo(() => {
    const c = decodeAvatar(uri);
    return c ? avatarSvg(c, size) : null;
  }, [uri, size]);
  const inner = (
    <View style={{ width: size, height: size, borderRadius: size / 2, overflow: 'hidden', backgroundColor: colors.surface3, alignItems: 'center', justifyContent: 'center' }}>
      {art ? (
        <SvgXml xml={art} width={size} height={size} />
      ) : uri ? (
        <Image source={{ uri }} style={{ width: size, height: size }} contentFit="cover" transition={200} />
      ) : (
        <Text style={{ fontFamily: fonts.semibold, fontSize: size * 0.38 }}>
          {initials || '?'}
        </Text>
      )}
    </View>
  );
  if (!ring) return inner;
  return (
    <View style={{ padding: 2, borderRadius: size, borderWidth: 2, borderColor: colors.accent }}>
      <View style={{ padding: 1, borderRadius: size, backgroundColor: colors.bg }}>{inner}</View>
    </View>
  );
}

/** One star, empty, half or full: the gold copy is clipped to the filled part. */
export function StarGlyph({ fill, size, color, empty }: { fill: 0 | 0.5 | 1; size: number; color?: string; empty?: string }) {
  const { colors } = useTheme();
  return (
    <View style={{ width: size, height: size }}>
      <StarIcon size={size} weight="fill" color={empty ?? colors.surface3} />
      {fill ? (
        <View style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: fill === 1 ? size : size / 2, overflow: 'hidden' }}>
          <StarIcon size={size} weight="fill" color={color ?? colors.gold} />
        </View>
      ) : null}
    </View>
  );
}

const fillOf = (value: number, i: number): 0 | 0.5 | 1 => (value >= i ? 1 : value >= i - 0.5 ? 0.5 : 0);

export function Stars({ value, size = 12 }: { value: number; size?: number }) {
  const v = Math.round(value * 2) / 2;
  return (
    <View accessible accessibilityLabel={`${v} out of ${MAX_STARS} stars`} style={{ flexDirection: 'row', gap: 2 }}>
      {STAR_STEPS.map((i) => (
        <StarGlyph key={i} size={size} fill={fillOf(v, i)} />
      ))}
    </View>
  );
}

/**
 * Tap a star for half of it, tap it again (or double-tap) for the whole star.
 * Tapping a full star goes back to half, so every half step is reachable.
 */
export function StarInput({ value, onChange, size = 32, gap = 4 }: { value: number; onChange: (v: number) => void; size?: number; gap?: number }) {
  return (
    <View accessibilityRole="adjustable" accessibilityLabel={`Rating, ${value} of ${MAX_STARS}`} style={{ flexDirection: 'row', gap }}>
      {STAR_STEPS.map((i) => (
        <Press key={i} testID={`star-${i}`} accessibilityLabel={`${i} stars`} onPress={() => onChange(value === i - 0.5 ? i : i - 0.5)} style={{ padding: 3 }}>
          <StarGlyph size={size} fill={fillOf(value, i)} />
        </Press>
      ))}
    </View>
  );
}
