import { Image } from 'expo-image';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { interpolate, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';

import { LightbulbIcon } from '@/components/icons';
import { Press, Text } from '@/components/ui';
import { useTitlePicker } from '@/hooks/use-local-titles';
import { t } from '@/i18n';
import type { GameState } from '@/services/games';
import { radius, spacing, useTheme } from '@/theme';
import { cardLabel, memoryCardSize, memoryRules, type CardLabelStrings, type MemoryFace } from '@/utils/memory';

/** How long a mismatched pair stays face up, and how long the hint shows its pair. */
const MISMATCH_MS = 800;
const HINT_MS = 1600;

type Props = {
  state: GameState;
  /** Calls memory_flip and stores the new state; rejects on error (already reported). */
  onFlip: (index: number) => Promise<GameState>;
  onHint: () => void;
  busy: boolean;
};

export function MemoryGame({ state, onFlip, onHint, busy }: Props) {
  const { colors, fonts } = useTheme();
  const pick = useTitlePicker();
  const rules = memoryRules(state.payload);
  const total = state.view.cards ?? rules.pairs * 2;
  const rows = Math.ceil(total / rules.cols);
  const done = state.attempt?.status === 'won' || state.attempt?.status === 'lost';

  const [faces, setFaces] = useState<Record<number, MemoryFace>>({});
  // Cards turned in the current move (optimistic: they turn before the server answers).
  const [pending, setPending] = useState<number[]>(() => (state.view.open ? [state.view.open.index] : []));
  const [hintShown, setHintShown] = useState<number[]>([]);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const chain = useRef<Promise<unknown>>(Promise.resolve());
  const flipBack = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Everything the server has shown this reader.
  const known = useMemo(() => {
    const out: Record<number, MemoryFace> = { ...faces };
    for (const c of [...(state.view.found ?? []), ...(state.view.hint ?? []), ...(state.view.open ? [state.view.open] : [])]) out[c.index] = c.face;
    return out;
  }, [faces, state.view.found, state.view.hint, state.view.open]);
  const found = useMemo(() => new Set((state.view.found ?? []).map((c) => c.index)), [state.view.found]);

  // Show the hinted pair for a moment when it arrives.
  const hintKey = (state.view.hint ?? []).map((c) => c.index).join(',');
  useEffect(() => {
    if (!hintKey) return;
    const show = setTimeout(() => setHintShown(hintKey.split(',').map(Number)), 0);
    const hide = setTimeout(() => setHintShown([]), HINT_MS);
    return () => {
      clearTimeout(show);
      clearTimeout(hide);
    };
  }, [hintKey]);

  useEffect(() => () => void (flipBack.current && clearTimeout(flipBack.current)), []);

  const tap = (i: number) => {
    if (done || found.has(i) || pending.includes(i)) return;
    let current = pending;
    if (current.length === 2) {
      // A mismatched pair is still showing: turn it back now and start a new move.
      if (!flipBack.current) return;
      clearTimeout(flipBack.current);
      flipBack.current = null;
      current = [];
    }
    setPending([...current, i]);
    chain.current = chain.current
      .then(() => onFlip(i))
      .then((next) => {
        const f = next.flip;
        if (f) setFaces((prev) => ({ ...prev, [f.index]: f.face }));
        if (f?.matched === true || (next.attempt && next.attempt.status !== 'in_progress')) setPending([]);
        else if (f?.matched === false && f.pair) {
          const pair = f.pair;
          flipBack.current = setTimeout(() => {
            flipBack.current = null;
            setPending((p) => (p.length === 2 && p.every((x) => pair.includes(x)) ? [] : p));
          }, MISMATCH_MS);
        }
      })
      .catch(() => setPending((p) => p.filter((x) => x !== i)));
  };

  const size = memoryCardSize(box.w, box.h, rules.cols, rows, 8);
  const pairsFound = found.size / 2;
  const mismatches = state.view.mismatches ?? 0;
  const freeLeft = rules.mismatchFree - mismatches;
  const hinted = (state.attempt?.hints_used ?? 0) > 0;
  const labels: CardLabelStrings = {
    faceDown: t('games.memory.faceDown'),
    cover: t('games.memory.cover'),
    title: t('games.memory.title'),
    matched: t('games.memory.matched'),
  };

  return (
    <View style={{ flex: 1, paddingHorizontal: spacing.base }}>
      <View style={{ marginTop: spacing.sm, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm }}>
        <Text variant="small" style={{ fontFamily: fonts.semibold }} testID="memory-pairs">
          {t('games.memory.pairs', { n: pairsFound, total: rules.pairs })}
        </Text>
        <Text variant="small" tone="muted">
          {t('games.memory.moves', { n: state.view.moves ?? 0 })}
        </Text>
      </View>
      <Text variant="caption" tone={freeLeft > 0 ? 'muted' : 'accent'} style={{ marginTop: 2 }}>
        {freeLeft > 0 ? t('games.memory.freeLeft', { n: freeLeft }) : t('games.memory.penalty', { n: rules.mismatchPenalty })}
      </Text>

      <View style={{ flex: 1, marginTop: spacing.sm, alignItems: 'center', justifyContent: 'center' }} onLayout={(e) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
        {size.width > 0 ? (
          <View testID="memory-board" accessibilityLabel={t('games.memory.board', { n: total })} style={{ width: size.gridWidth, flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {Array.from({ length: total }).map((_, i) => {
              const up = found.has(i) || pending.includes(i) || hintShown.includes(i) || (done && !!known[i]);
              const face = up ? known[i] : undefined;
              const title = face ? pick(face.title, face.titles) : undefined;
              return (
                <MemoryCard
                  key={i}
                  index={i}
                  up={up}
                  face={face}
                  title={title}
                  found={found.has(i)}
                  width={size.width}
                  height={size.height}
                  disabled={done || found.has(i)}
                  label={cardLabel(i, face, title, found.has(i), labels)}
                  onPress={() => tap(i)}
                />
              );
            })}
          </View>
        ) : null}
      </View>

      {!done ? (
        <Press
          onPress={onHint}
          disabled={hinted || busy}
          accessibilityLabel={hinted ? t('games.memory.hintUsed') : t('games.memory.hint')}
          style={{ alignSelf: 'center', marginTop: spacing.sm, height: 36, flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: radius.full, backgroundColor: colors.surface2, paddingHorizontal: 14 }}
        >
          <LightbulbIcon size={14} color={colors.ink} />
          <Text variant="small" style={{ fontFamily: fonts.semibold }}>
            {hinted ? t('games.memory.hintUsed') : t('games.memory.hint')}
          </Text>
        </Press>
      ) : null}
    </View>
  );
}

function MemoryCard({ index, up, face, title, found, width, height, disabled, label, onPress }: {
  index: number;
  up: boolean;
  face?: MemoryFace;
  title?: string;
  found: boolean;
  width: number;
  height: number;
  disabled: boolean;
  label: string;
  onPress: () => void;
}) {
  const { colors, fonts } = useTheme();
  const reduced = useReducedMotion();
  const turn = useSharedValue(up ? 1 : 0);
  useEffect(() => {
    turn.value = withTiming(up ? 1 : 0, { duration: reduced ? 0 : 260 });
  }, [up, reduced, turn]);
  const back = useAnimatedStyle(() => ({ transform: [{ perspective: 800 }, { rotateY: `${interpolate(turn.value, [0, 1], [0, 180])}deg` }] }));
  const front = useAnimatedStyle(() => ({ transform: [{ perspective: 800 }, { rotateY: `${interpolate(turn.value, [0, 1], [180, 360])}deg` }] }));
  const side = { position: 'absolute' as const, inset: 0, borderRadius: 8, overflow: 'hidden' as const, backfaceVisibility: 'hidden' as const };
  const small = width < 72;
  // A cover that fails to load shows the title instead of a blank card.
  const [broken, setBroken] = useState(false);

  return (
    <Pressable testID={`memory-card-${index}`} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled, selected: up }} disabled={disabled} onPress={onPress} style={{ width, height }}>
      <Animated.View style={[side, { backgroundColor: colors.accentSoft, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' }, back]}>
        <View style={{ width: '62%', height: '62%', borderRadius: 6, borderWidth: 1.5, borderColor: colors.accent, opacity: 0.55, alignItems: 'center', justifyContent: 'center' }}>
          <View style={{ width: 10, height: 10, transform: [{ rotate: '45deg' }], backgroundColor: colors.accent }} />
        </View>
      </Animated.View>
      <Animated.View style={[side, { backgroundColor: colors.surface, borderWidth: found ? 2 : 1, borderColor: found ? colors.good : colors.lineStrong }, front]}>
        {face?.kind === 'cover' && face.cover_url && !broken ? (
          <Image source={{ uri: face.cover_url }} cachePolicy="memory-disk" contentFit="cover" style={{ width: '100%', height: '100%' }} accessible={false} onError={() => setBroken(true)} recyclingKey={face.cover_url} />
        ) : face ? (
          <View style={{ flex: 1, padding: small ? 4 : 6, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface2 }}>
            <Text numberOfLines={small ? 5 : 6} adjustsFontSizeToFit minimumFontScale={0.6} align="center" style={{ fontFamily: fonts.display, fontSize: Math.max(10, Math.round(width * 0.17)), lineHeight: Math.max(12, Math.round(width * 0.2)) }}>
              {title ?? face.title}
            </Text>
            {!small && face.authors?.length ? (
              <Text variant="micro" tone="muted" numberOfLines={1} style={{ marginTop: 2 }}>
                {face.authors[0]}
              </Text>
            ) : null}
          </View>
        ) : null}
      </Animated.View>
    </Pressable>
  );
}
