import { useQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, TextInput, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { LightbulbIcon, LockSimpleIcon, MagnifyingGlassIcon } from '@/components/icons';
import { Btn, Cover, Press, Text } from '@/components/ui';
import { useReaderLanguages, useTitlePicker } from '@/hooks/use-local-titles';
import { t } from '@/i18n';
import { useDebounced } from '@/hooks/use-debounced';
import { searchCatalogue } from '@/services/catalogue';
import type { BookCard, GameState } from '@/services/games';
import { radius, spacing, useTheme } from '@/theme';
import { matchesQuery } from '@/utils/local-titles';

type Props = { state: GameState; onGuess: (id: string) => void; onHint: () => void; busy: boolean };

/** Clues: a list of candidates when the day has one (0052), else the original catalogue search. */
export function CluesGame(props: Props) {
  return props.state.payload.candidates?.length ? <CandidateClues {...props} /> : <SearchClues {...props} />;
}

/** The clues shown so far, in the reader's language when the set is translated. */
function useClues(state: GameState) {
  const langs = useReaderLanguages();
  const en = state.view.clues ?? [];
  const i18n = state.view.clues_i18n ?? {};
  for (const l of langs) {
    const hit = i18n[l] ?? i18n[l.split('-')[0]] ?? Object.entries(i18n).find(([k]) => k.split('-')[0] === l.split('-')[0])?.[1];
    if (l.split('-')[0] === 'en') return en;
    if (hit?.length) return hit;
  }
  return en;
}

function ClueList({ clues, compact }: { clues: string[]; compact?: boolean }) {
  const { colors, fonts } = useTheme();
  return (
    <>
      {Array.from({ length: 5 }).map((_, i) =>
        i < clues.length ? (
          <Animated.View key={i} entering={FadeInDown.duration(350)} style={{ flexDirection: 'row', gap: spacing.md, borderRadius: radius.tile, backgroundColor: colors.surface, padding: compact ? 10 : 14 }}>
            <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}>
              <Text variant="micro" tone="onAccent" style={{ fontFamily: fonts.bold }}>
                {i + 1}
              </Text>
            </View>
            <Text variant={compact ? 'callout' : 'body'} style={{ flex: 1 }}>
              {clues[i]}
            </Text>
          </Animated.View>
        ) : (
          <View key={i} style={{ height: compact ? 40 : 52, flexDirection: 'row', alignItems: 'center', gap: spacing.md, borderRadius: radius.tile, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.lineStrong, paddingHorizontal: 14 }}>
            <LockSimpleIcon size={16} color={colors.faint} />
            <Text variant="callout" tone="faint">
              Clue {i + 1}
            </Text>
          </View>
        ),
      )}
    </>
  );
}

function CandidateClues({ state, onGuess, onHint, busy }: Props) {
  const { colors, fonts } = useTheme();
  const pick = useTitlePicker();
  const clues = useClues(state);
  const [q, setQ] = useState('');
  const [chosen, setChosen] = useState<string | null>(null);
  const won = state.attempt?.status === 'won';
  const lost = state.attempt?.status === 'lost';
  const done = won || lost;
  const wrong = new Set(((Array.isArray(state.view.misses) ? state.view.misses : []) as BookCard[]).map((m) => m.id));
  const rows = useMemo(
    () =>
      (state.payload.candidates ?? []).map((b) => {
        const shown = pick(b.title, b.titles);
        return { book: b, shown, original: shown !== b.title ? b.title : null, fields: [b.title, ...Object.values(b.titles ?? {}), ...b.authors] };
      }),
    [state.payload.candidates, pick],
  );
  const list = rows.filter((r) => matchesQuery(r.fields, q));
  const selected = rows.find((r) => r.book.id === chosen && !wrong.has(r.book.id));
  const answerId = state.solution?.book?.id;
  const clueBox = Math.min(5, Math.max(clues.length, 1));

  return (
    <View style={{ flex: 1, paddingHorizontal: spacing.lg }}>
      <ScrollView style={{ maxHeight: clueBox * 64 + 16, flexGrow: 0, marginTop: spacing.sm }} contentContainerStyle={{ gap: 6, paddingBottom: 4 }}>
        <ClueList clues={clues} compact />
      </ScrollView>

      <View style={{ marginTop: spacing.sm, flexDirection: 'row', gap: spacing.sm }}>
        <View style={{ flex: 1, height: 44, borderRadius: radius.full, backgroundColor: colors.surface2, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: spacing.md }}>
          <MagnifyingGlassIcon size={16} color={colors.muted} />
          <TextInput
            value={q}
            onChangeText={setQ}
            placeholder={t('games.clues.search')}
            placeholderTextColor={colors.faint}
            selectionColor={colors.accent}
            accessibilityLabel={t('games.clues.search')}
            testID="clues-search"
            autoCorrect={false}
            style={{ flex: 1, color: colors.ink, fontFamily: fonts.regular, fontSize: 16 }}
          />
        </View>
        <Press onPress={onHint} disabled={clues.length >= 5 || done || busy} accessibilityLabel={t('games.clues.oneMore')} style={{ height: 44, flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: radius.full, backgroundColor: colors.surface2, paddingHorizontal: 12 }}>
          <LightbulbIcon size={18} color={colors.ink} />
          <Text variant="small" style={{ fontFamily: fonts.semibold }}>
            +10 s
          </Text>
        </Press>
      </View>
      <Text variant="caption" tone="muted" style={{ marginTop: 6, marginBottom: 4 }}>
        {q && !list.length ? t('games.clues.none', { q }) : t('games.clues.count', { n: list.length })}
      </Text>

      <FlatList
        testID="clues-list"
        data={list}
        keyExtractor={(r) => r.book.id}
        keyboardShouldPersistTaps="handled"
        style={{ flex: 1 }}
        initialNumToRender={Math.min(list.length, 80)}
        renderItem={({ item: r }) => {
          const isWrong = wrong.has(r.book.id);
          const isAnswer = done && r.book.id === answerId;
          const isChosen = chosen === r.book.id && !isWrong;
          return (
            <Pressable
              testID={`clue-row-${r.book.id}`}
              accessibilityRole="button"
              accessibilityLabel={isWrong ? t('games.clues.wrong', { title: r.shown }) : `${r.shown}, ${r.book.authors.join(', ')}`}
              accessibilityState={{ disabled: isWrong || done, selected: isChosen }}
              disabled={isWrong || done || busy}
              onPress={() => setChosen(r.book.id)}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: spacing.md,
                paddingVertical: 8,
                paddingHorizontal: 8,
                borderRadius: radius.tile,
                backgroundColor: isAnswer ? colors.goodSoft : isChosen ? colors.accentSoft : 'transparent',
                opacity: isWrong ? 0.5 : 1,
              }}
            >
              <Cover uri={r.book.cover_url} title={r.shown} width={32} shadow={false} />
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text variant="callout" numberOfLines={2} style={{ fontFamily: fonts.semibold, textDecorationLine: isWrong ? 'line-through' : 'none' }} color={isWrong ? colors.faint : colors.ink}>
                  {r.shown}
                </Text>
                {r.original ? (
                  <Text variant="micro" tone="muted" numberOfLines={1} style={{ textDecorationLine: isWrong ? 'line-through' : 'none' }}>
                    {r.original}
                  </Text>
                ) : null}
                <Text variant="caption" tone="muted" numberOfLines={1}>
                  {r.book.authors.join(', ')}
                </Text>
              </View>
            </Pressable>
          );
        }}
      />

      {!done ? (
        <Btn
          full
          size="lg"
          disabled={!selected || busy}
          style={{ marginTop: spacing.sm }}
          onPress={() => {
            if (!selected) return;
            setChosen(null);
            onGuess(selected.book.id);
          }}
        >
          {selected ? t('games.clues.guess', { title: selected.shown }) : t('games.clues.pick')}
        </Btn>
      ) : null}
    </View>
  );
}

/** Days scheduled before candidate lists: type, then pick from catalogue search. */
function SearchClues({ state, onGuess, onHint, busy }: Props) {
  const { colors, fonts } = useTheme();
  const [q, setQ] = useState('');
  const term = useDebounced(q.trim(), 250);
  const clues = state.view.clues ?? [];
  const misses = (Array.isArray(state.view.misses) ? state.view.misses : []) as BookCard[];
  const won = state.attempt?.status === 'won';
  const lost = state.attempt?.status === 'lost';
  const sugg = useQuery({ queryKey: ['clue-search', term], queryFn: () => searchCatalogue(term, 6), enabled: term.length >= 2 && !won && !lost });
  const list = (sugg.data ?? []).filter((b) => !misses.some((m) => m.id === b.id)).slice(0, 4);
  return (
    <View style={{ flex: 1, paddingHorizontal: spacing.lg }}>
      <ScrollView style={{ flex: 1, marginTop: spacing.base }} contentContainerStyle={{ gap: spacing.sm, paddingBottom: spacing.sm }}>
        {Array.from({ length: 5 }).map((_, i) =>
          i < clues.length ? (
            <Animated.View key={i} entering={FadeInDown.duration(350)} style={{ flexDirection: 'row', gap: spacing.md, borderRadius: radius.tile, backgroundColor: colors.surface, padding: 14 }}>
              <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}>
                <Text variant="micro" tone="onAccent" style={{ fontFamily: fonts.bold }}>
                  {i + 1}
                </Text>
              </View>
              <Text variant="body" style={{ flex: 1 }}>
                {clues[i]}
              </Text>
            </Animated.View>
          ) : (
            <View key={i} style={{ height: 52, flexDirection: 'row', alignItems: 'center', gap: spacing.md, borderRadius: radius.tile, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.lineStrong, paddingHorizontal: 14 }}>
              <LockSimpleIcon size={16} color={colors.faint} />
              <Text variant="callout" tone="faint">
                Clue {i + 1}
              </Text>
            </View>
          ),
        )}
        {misses.length ? (
          <Text variant="small" tone="muted">
            Not: {misses.map((m) => m.title).join(', ')}
          </Text>
        ) : null}
        {(won || lost) && state.solution?.book ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, borderRadius: radius.tile, padding: spacing.md, backgroundColor: won ? colors.goodSoft : colors.surface }}>
            <Cover uri={state.solution.book.cover_url} title={state.solution.book.title} width={36} />
            <Text variant="bodyStrong">{lost ? `It was ${state.solution.book.title}` : state.solution.book.title}</Text>
          </View>
        ) : null}
      </ScrollView>
      <View>
        {list.length ? (
          <View style={{ position: 'absolute', bottom: 56, left: 0, right: 0, borderRadius: radius.tile, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, overflow: 'hidden' }}>
            {list.map((b) => (
              <Press
                key={b.id}
                disabled={busy}
                onPress={() => {
                  setQ('');
                  onGuess(b.id);
                }}
                style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.md, paddingVertical: 10 }}
              >
                <Text variant="body" style={{ flex: 1, fontFamily: fonts.medium }} numberOfLines={1}>
                  {b.title}
                </Text>
                <Text variant="caption" tone="muted" numberOfLines={1} style={{ maxWidth: '40%' }}>
                  {b.authors}
                </Text>
              </Press>
            ))}
          </View>
        ) : null}
        <View style={{ flexDirection: 'row', gap: spacing.sm }}>
          <View style={{ flex: 1, height: 48, borderRadius: radius.full, backgroundColor: colors.surface2, justifyContent: 'center', paddingHorizontal: spacing.base }}>
            <TextInput
              value={q}
              onChangeText={setQ}
              editable={!won && !lost}
              placeholder="Type the title or the author"
              placeholderTextColor={colors.faint}
              selectionColor={colors.accent}
              accessibilityLabel="Your guess"
              style={{ color: colors.ink, fontFamily: fonts.regular, fontSize: 16 }}
            />
          </View>
          <Press onPress={onHint} disabled={clues.length >= 5 || won || lost || busy} accessibilityLabel="One more clue, adds 10 seconds" style={{ height: 48, flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: radius.full, backgroundColor: colors.surface2, paddingHorizontal: 14 }}>
            <LightbulbIcon size={18} color={colors.ink} />
            <Text variant="small" style={{ fontFamily: fonts.semibold }}>
              +10 s
            </Text>
          </Press>
        </View>
      </View>
    </View>
  );
}
