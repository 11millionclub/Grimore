import { useQuery } from '@tanstack/react-query';
import * as Sharing from 'expo-sharing';
import { router, useLocalSearchParams } from 'expo-router';
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Platform, Pressable, View, useWindowDimensions } from 'react-native';
import Animated, { FadeIn, FadeInDown, ReduceMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import ViewShot, { type ViewShotRef } from 'react-native-view-shot';

import { FitText } from '@/components/fit-text';
import { DownloadSimpleIcon, MoonStarsIcon, ShareFatIcon, XIcon } from '@/components/icons';
import { Sigil } from '@/components/sigil';
import { Avatar, Cover, Press, Text, toast } from '@/components/ui';
import { useMyHouse, useMyId, useMyProfile } from '@/hooks/queries';
import { t } from '@/i18n';
import { myPoints } from '@/services/houses';
import { getWrapped, type WrappedData } from '@/services/stats';
import { genre, rgba, spacing, storyFields, useTheme, type FontSet, type StoryField, type StoryFields } from '@/theme';
import { HOUSE_NAMES, houseTokens, type HouseId } from '@/theme/houses';
import { fmt } from '@/utils/dates';

const DURATION = 5200;
/** The story image size for Instagram and TikTok stories (9:16). */
const STORY = { width: 1080, height: 1920 };
/** The share card is laid out at 360 x 640 and captured at 1080 x 1920. */
const CARD = { width: 360, height: 640 };
const SITE = 'grimore.expo.app';

type Slide = { key: string; field: StoryField; body: ReactNode };

/** Off in the share card: the captured image shows every line in place, counters at their final value. */
const Animate = createContext(true);

function R({ children, i = 0 }: { children: ReactNode; i?: number }) {
  const animate = useContext(Animate);
  if (!animate) return <View>{children}</View>;
  return <Animated.View entering={FadeInDown.duration(600).delay(150 + i * 220).reduceMotion(ReduceMotion.System)}>{children}</Animated.View>;
}

function Count({ to, color, size }: { to: number; color: string; size: number }) {
  const { fonts } = useTheme();
  const animate = useContext(Animate);
  const [v, setV] = useState(animate ? 0 : to);
  useEffect(() => {
    if (!animate) return;
    const t0 = Date.now();
    const id = setInterval(() => {
      const p = Math.min(1, (Date.now() - t0) / 1400);
      setV(Math.round(to * (1 - Math.pow(1 - p, 4))));
      if (p >= 1) clearInterval(id);
    }, 30);
    return () => clearInterval(id);
  }, [to, animate]);
  // The final number decides the size, so the counter never grows out of the screen.
  return (
    <FitText lines={1} sizeFor={fmt(to)} max={size} min={24} lineHeight={1.02} color={color} style={{ fontFamily: fonts.bold, fontVariant: ['tabular-nums'] }}>
      {fmt(animate ? Math.max(v, 0) : to)}
    </FitText>
  );
}

/** Big story words: sized from the width, whole words only. */
function Big({ children, max, color, fonts, testID }: { children: string; max: number; color: string; fonts: FontSet; testID?: string }) {
  return (
    <FitText max={max} min={22} color={color} testID={testID} style={{ fontFamily: fonts.display, letterSpacing: -0.5 }}>
      {children}
    </FitText>
  );
}

function Lead({ children, color }: { children: ReactNode; color: string }) {
  return (
    <Text style={{ fontSize: 19, lineHeight: 25, opacity: 0.8 }} color={color}>
      {children}
    </Text>
  );
}
function Note({ children, color, style }: { children: ReactNode; color: string; style?: object }) {
  return (
    <Text style={[{ fontSize: 17, lineHeight: 23, marginTop: spacing.lg, opacity: 0.85 }, style]} color={color}>
      {children}
    </Text>
  );
}

/**
 * Story sizes scale with the screen (390 x 844 is 1.0), so the slides fit a
 * small phone, a tablet and a desktop browser alike.
 */
const scaler = (k: number) => (n: number) => Math.round(n * k);

function slides(d: WrappedData, house: { id: HouseId; points: number } | null, F: StoryFields, fonts: FontSet, k = 1, summary: (f: StoryField) => ReactNode): Slide[] {
  const sz = scaler(k);
  const s: Slide[] = [];
  const month = d.period === 'month';
  const open = month ? F.gold : F.night;
  s.push({
    key: 'open',
    field: open,
    body: (
      <View style={{ flex: 1, justifyContent: 'flex-end', paddingBottom: spacing.xxl }}>
        <R>
          <Text style={{ fontFamily: fonts.semibold, fontSize: 17, opacity: 0.75 }} color={open.fg}>
            {month ? 'Your Readers Codex for' : 'Readers Codex'}
          </Text>
        </R>
        <R i={1}>
          <Big max={month ? sz(96) : sz(130)} color={open.hi} fonts={fonts} testID="codex-title">
            {d.label}
          </Big>
        </R>
        <R i={2}>
          <Note color={open.fg} style={{ maxWidth: 300 }}>
            {d.pages || d.books.length ? (month ? 'Let’s see what you read, when, and how it went.' : 'A whole year of pages. Ready?') : 'A quiet one so far. Log a few pages and come back.'}
          </Note>
        </R>
      </View>
    ),
  });
  if (d.pages) {
    const f = F.dusk;
    s.push({
      key: 'pages',
      field: f,
      body: (
        <View style={{ flex: 1, justifyContent: 'center' }}>
          <R>
            <Lead color={f.fg}>You read</Lead>
          </R>
          <R i={1}>
            <Count to={d.pages} size={sz(96)} color={f.hi} />
          </R>
          <R i={2}>
            <Big max={sz(38)} color={f.fg} fonts={fonts}>
              pages.
            </Big>
          </R>
          {d.previousPages ? (
            <R i={3}>
              <Note color={f.fg}>
                {d.pages >= d.previousPages ? `${fmt(d.pages - d.previousPages)} more than the ${month ? 'month' : 'year'} before.` : `${fmt(d.previousPages - d.pages)} fewer than the ${month ? 'month' : 'year'} before. Quality over quantity.`}
              </Note>
            </R>
          ) : null}
        </View>
      ),
    });
  }
  if (!month && d.books.length) {
    const f = F.gold;
    s.push({
      key: 'books',
      field: f,
      body: (
        <View style={{ flex: 1, justifyContent: 'center' }}>
          <R>
            <Lead color={f.fg}>You finished</Lead>
          </R>
          <R i={1}>
            <Count to={d.books.length} size={sz(150)} color={f.hi} />
          </R>
          <R i={2}>
            <Big max={sz(38)} color={f.fg} fonts={fonts}>
              {d.books.length === 1 ? 'book.' : 'books.'}
            </Big>
          </R>
        </View>
      ),
    });
  }
  if (d.topBook) {
    const f = F.accent;
    s.push({
      key: 'book',
      field: f,
      body: (
        <View style={{ flex: 1, justifyContent: 'center' }}>
          <R>
            <Lead color={f.fg}>{month ? 'Book of the month' : 'Book of the year'}</Lead>
          </R>
          <R i={1}>
            <View style={{ alignItems: 'center', marginVertical: spacing.xl, transform: [{ rotate: '-3deg' }] }}>
              <Cover uri={d.topBook.cover_url} title={d.topBook.title} author={d.topBook.authors} width={sz(160)} />
            </View>
          </R>
          <R i={2}>
            <Big max={sz(40)} color={f.hi} fonts={fonts}>
              {d.topBook.title}
            </Big>
          </R>
          <R i={3}>
            <Note color={f.fg} style={{ marginTop: spacing.sm }}>
              {d.topBook.authors}
              {d.topBook.rating ? ` · ${d.topBook.rating} stars` : ''}
            </Note>
          </R>
        </View>
      ),
    });
  }
  if (!month && d.topAuthor && d.topAuthor.books.length > 1) {
    const f = F.night;
    s.push({
      key: 'author',
      field: f,
      body: (
        <View style={{ flex: 1, justifyContent: 'center' }}>
          <R>
            <Lead color={f.fg}>Author of your year</Lead>
          </R>
          <R i={1}>
            <Big max={sz(56)} color={f.hi} fonts={fonts}>
              {d.topAuthor.name}
            </Big>
          </R>
          <R i={2}>
            <View style={{ flexDirection: 'row', gap: spacing.base, marginTop: spacing.xxl }}>
              {d.topAuthor.books.slice(0, 2).map((b, i) => (
                <View key={b.id} style={{ transform: [{ rotate: i ? '3deg' : '-3deg' }] }}>
                  <Cover uri={b.cover_url} title={b.title} width={sz(120)} />
                </View>
              ))}
            </View>
          </R>
        </View>
      ),
    });
  }
  if (d.topGenre.length) {
    const f = F.paper;
    s.push({
      key: 'genre',
      field: f,
      body: (
        <View style={{ flex: 1, justifyContent: 'center' }}>
          <R>
            <Lead color={f.fg}>Your genre</Lead>
          </R>
          <R i={1}>
            <Big max={sz(60)} color={f.hi} fonts={fonts}>
              {d.topGenre[0].name}
            </Big>
          </R>
          <R i={2}>
            <View style={{ marginTop: spacing.xl, gap: spacing.md }}>
              {d.topGenre.map((g, i) => (
                <View key={g.name}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4, gap: spacing.sm }}>
                    <Text style={{ fontSize: 15, flexShrink: 1 }} color={f.fg} numberOfLines={1}>
                      {g.name}
                    </Text>
                    <Text style={{ fontSize: 15, opacity: 0.75 }} color={f.fg}>
                      {g.pct}%
                    </Text>
                  </View>
                  <View style={{ height: 8, borderRadius: 4, width: `${(g.pct / d.topGenre[0].pct) * 100}%`, backgroundColor: f.hi, opacity: 1 - i * 0.3 }} />
                </View>
              ))}
            </View>
          </R>
        </View>
      ),
    });
  }
  if (d.peakHour !== null) {
    const f = F.night;
    s.push({
      key: 'hour',
      field: f,
      body: (
        <View style={{ flex: 1, justifyContent: 'center' }}>
          <R>
            <MoonStarsIcon size={sz(56)} weight="fill" color={f.hi} />
          </R>
          <R i={1}>
            <View style={{ marginTop: spacing.xl }}>
              <Big max={sz(56)} color={f.fg} fonts={fonts}>{`The ${d.peakHour}:00 reader`}</Big>
            </View>
          </R>
          <R i={2}>
            <Note color={f.fg}>
              {Math.round(d.lateShare * 100)}% of your pages were read after 10 pm.{d.streak > 1 ? ` Your longest streak: ${d.streak} days in a row.` : ''}
            </Note>
          </R>
        </View>
      ),
    });
  }
  if (d.percentile !== null) {
    const f = F.paper;
    s.push({
      key: 'percentile',
      field: f,
      body: (
        <View style={{ flex: 1, justifyContent: 'center' }}>
          <R>
            <Lead color={f.fg}>Among the people you follow</Lead>
          </R>
          <R i={1}>
            <Big max={sz(56)} color={f.fg} fonts={fonts}>{`You read more than ${d.percentile}%.`}</Big>
          </R>
        </View>
      ),
    });
  }
  if (house) {
    const tk = houseTokens[house.id];
    const f = { bg: tk.primary, fg: tk.onPrimary, hi: tk.onPrimary };
    s.push({
      key: 'house',
      field: f,
      body: (
        <View style={{ flex: 1, justifyContent: 'center' }}>
          <R>
            <Sigil house={house.id} size={sz(72)} color={f.fg} />
          </R>
          <R i={1}>
            <Lead color={f.fg}>{`House ${HOUSE_NAMES[house.id]}`}</Lead>
          </R>
          <R i={2}>
            <Big max={sz(56)} color={f.fg} fonts={fonts}>{`${fmt(house.points)} points`}</Big>
          </R>
          <R i={3}>
            <Note color={f.fg}>{`${t(`houses.${house.id}.motto`)} Your daily games earned this for the House Cup this season.`}</Note>
          </R>
        </View>
      ),
    });
  }
  s.push({ key: 'summary', field: F.night, body: summary(F.gold) });
  return s;
}

/** Turns a captured image into something to share or save: share sheet on phones, Web Share or a download on the web. */
async function shareStory(uri: string, name: string, mode: 'share' | 'download') {
  if (Platform.OS !== 'web') {
    if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: 'Share your Readers Codex', UTI: 'public.png' });
    else toast('Sharing is not available here');
    return;
  }
  const blob = await (await fetch(uri)).blob();
  const file = new File([blob], `${name}.png`, { type: 'image/png' });
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  if (mode === 'share' && nav.share && nav.canShare?.({ files: [file] })) {
    await nav.share({ files: [file], title: 'My Readers Codex', text: SITE });
    return;
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = file.name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  if (mode === 'share') toast('Image downloaded: post it from your gallery');
}

export default function Wrapped() {
  const theme = useTheme();
  const { fonts } = theme;
  const F = storyFields(genre(theme.genre));
  const { period } = useLocalSearchParams<{ period?: 'month' | 'year' }>();
  const insets = useSafeAreaInsets();
  const win = useWindowDimensions();
  // Scale type and covers to the screen; on wide screens the story keeps a phone-like column.
  const scale = Math.max(0.72, Math.min(1.25, Math.min(Math.min(win.width, 560) / 390, (win.height - insets.top - insets.bottom) / 760)));
  const me = useMyId()!;
  const profile = useMyProfile();
  const q = useQuery({ queryKey: ['wrapped', me, period], queryFn: () => getWrapped(me, period === 'year' ? 'year' : 'month') });
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [progress, setProgress] = useState(0);
  const [capturing, setCapturing] = useState<null | 'share' | 'download'>(null);
  const shot = useRef<ViewShotRef>(null);
  const myHouse = useMyHouse();
  const seasonPoints = useQuery({ queryKey: ['myHousePoints'], queryFn: () => myPoints(), enabled: !!myHouse.data?.house });
  const d = q.data;
  const p = profile.data;

  const summary = (f: StoryField) =>
    d ? (
      <View style={{ flex: 1, justifyContent: 'center' }}>
        <R>
          <View style={{ borderRadius: 24, backgroundColor: f.bg, padding: spacing.lg }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flexShrink: 1 }}>
                <Avatar uri={p?.avatar_url} name={p?.display_name} size={30} />
                <Text style={{ fontFamily: fonts.semibold, fontSize: 14, flexShrink: 1 }} color={f.fg} numberOfLines={1}>
                  @{p?.username}
                </Text>
              </View>
              <Text style={{ fontFamily: fonts.semibold, fontSize: 13, opacity: 0.8 }} color={f.fg}>
                {d.label}
              </Text>
            </View>
            <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.lg }}>
              {d.books.slice(0, 4).map((b) => (
                <View key={b.id} style={{ flex: 1 }}>
                  <Cover uri={b.cover_url} title={b.title} width={70} style={{ width: '100%', height: undefined, aspectRatio: 2 / 3 }} />
                </View>
              ))}
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: spacing.lg, rowGap: spacing.base }}>
              {[
                [fmt(d.pages), 'pages'],
                [String(d.books.length), 'books'],
                [String(d.streak), 'day streak'],
                [d.topGenre[0]?.name ?? '—', 'genre'],
              ].map(([v, l]) => (
                <View key={l} style={{ width: '50%', paddingRight: spacing.sm }}>
                  <FitText lines={1} max={30} min={14} color={f.fg} style={{ fontFamily: fonts.display }}>
                    {v}
                  </FitText>
                  <Text style={{ fontFamily: fonts.medium, fontSize: 13, opacity: 0.8 }} color={f.fg}>
                    {l}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        </R>
      </View>
    ) : null;

  const houseSlide = myHouse.data?.house ? { id: myHouse.data.house, points: Object.values(seasonPoints.data ?? {}).reduce((a, b) => a + b, 0) } : null;
  const list = d ? slides(d, houseSlide, F, fonts, scale, summary) : [];
  const n = list.length;
  // The share card is a 9:16 frame laid out at 360 dp wide.
  const cardScale = 0.84;
  const cardList = capturing && d ? slides(d, houseSlide, F, fonts, cardScale, summary) : [];

  useEffect(() => {
    if (!n || paused || capturing) return;
    const started = Date.now() - progress * DURATION;
    const id = setInterval(() => {
      const pr = (Date.now() - started) / DURATION;
      if (pr >= 1) {
        clearInterval(id);
        if (i < n - 1) {
          setI(i + 1);
          setProgress(0);
        } else setProgress(1);
      } else setProgress(pr);
    }, 50);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i, paused, n, capturing]);

  // Once the off-screen card has rendered (and its words are measured), capture it.
  useEffect(() => {
    if (!capturing) return;
    let live = true;
    const run = async () => {
      await new Promise((r) => setTimeout(r, 350));
      try {
        const uri = await shot.current?.capture?.();
        if (live && uri) await shareStory(uri, `readers-codex-${list[i]?.key ?? 'story'}`, capturing);
      } catch {
        /* cancelled */
      } finally {
        if (live) setCapturing(null);
      }
    };
    void run();
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [capturing]);

  const s = list[Math.min(i, n - 1)];
  if (!s) return <View style={{ flex: 1, backgroundColor: F.night.bg }} />;
  const card = cardList[Math.min(i, n - 1)];
  const go = (k: number) => {
    setI(Math.max(0, Math.min(n - 1, k)));
    setProgress(0);
  };
  const fg = s.field.fg;
  return (
    <View style={{ flex: 1, backgroundColor: s.field.bg, overflow: 'hidden' }}>
      <View style={{ position: 'absolute', top: insets.top + 6, left: 12, right: 12, flexDirection: 'row', gap: 4, zIndex: 5 }}>
        {list.map((x, k) => (
          <View key={x.key} style={{ flex: 1, height: 3, borderRadius: 2, backgroundColor: rgba(fg, 0.25), overflow: 'hidden' }}>
            <View style={{ width: `${(k < i ? 1 : k === i ? progress : 0) * 100}%`, height: '100%', backgroundColor: fg }} />
          </View>
        ))}
      </View>
      <View style={{ position: 'absolute', top: insets.top + 18, left: 12, right: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', zIndex: 6 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
          <Avatar uri={p?.avatar_url} name={p?.display_name} size={28} />
          <Text style={{ fontFamily: fonts.semibold, fontSize: 13 }} color={fg}>
            Readers Codex
          </Text>
        </View>
        <Press onPress={() => router.back()} accessibilityLabel="Close" style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
          <XIcon size={22} weight="bold" color={fg} />
        </Press>
      </View>
      <Pressable
        accessibilityLabel="Next"
        style={{ position: 'absolute', inset: 0 }}
        onPressIn={() => setPaused(true)}
        onPressOut={() => setPaused(false)}
        delayLongPress={250}
        onLongPress={() => undefined}
        onPress={(e) => (e.nativeEvent.locationX < win.width * 0.3 ? go(i - 1) : go(i + 1))}
      />
      <Animated.View key={s.key} entering={FadeIn.duration(350)} pointerEvents="box-none" style={{ flex: 1, width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: Math.max(20, Math.min(28, win.width * 0.07)), paddingTop: insets.top + 70, paddingBottom: insets.bottom + 84 }}>
        {s.body}
      </Animated.View>

      {/* Share this slide as a 9:16 story image. */}
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: insets.bottom + 18, flexDirection: 'row', justifyContent: 'center', gap: spacing.sm, zIndex: 7 }} pointerEvents="box-none">
        <Press
          testID="codex-share"
          accessibilityLabel="Share this slide"
          disabled={!!capturing}
          onPress={() => setCapturing('share')}
          style={{ height: 44, paddingHorizontal: 20, borderRadius: 22, backgroundColor: fg, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, opacity: capturing ? 0.6 : 1 }}
        >
          <ShareFatIcon size={18} weight="fill" color={s.field.bg} />
          <Text style={{ fontFamily: fonts.semibold, fontSize: 15 }} color={s.field.bg}>
            {capturing === 'share' ? 'Preparing…' : 'Share'}
          </Text>
        </Press>
        {Platform.OS === 'web' ? (
          <Press
            testID="codex-download"
            accessibilityLabel="Download image"
            disabled={!!capturing}
            onPress={() => setCapturing('download')}
            style={{ height: 44, paddingHorizontal: 16, borderRadius: 22, borderWidth: 1.5, borderColor: fg, flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}
          >
            <DownloadSimpleIcon size={18} color={fg} />
            <Text style={{ fontFamily: fonts.semibold, fontSize: 15 }} color={fg}>
              Download image
            </Text>
          </Press>
        ) : null}
      </View>

      {card ? (
        <View pointerEvents="none" style={{ position: 'absolute', left: -10000, top: 0, width: CARD.width, height: CARD.height }}>
          <ViewShot ref={shot} options={{ format: 'png', quality: 1, width: STORY.width, height: STORY.height, result: Platform.OS === 'web' ? 'data-uri' : 'tmpfile' }}>
            <Animate.Provider value={false}>
              <View collapsable={false} style={{ width: CARD.width, height: CARD.height, backgroundColor: card.field.bg, paddingHorizontal: 24, paddingTop: 44, paddingBottom: 28 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
                  <Avatar uri={p?.avatar_url} name={p?.display_name} size={22} />
                  <Text style={{ fontFamily: fonts.semibold, fontSize: 12 }} color={card.field.fg}>
                    Readers Codex · {d?.label}
                  </Text>
                </View>
                <View style={{ flex: 1 }}>{card.body}</View>
                <Text style={{ fontFamily: fonts.medium, fontSize: 11, opacity: 0.75, textAlign: 'center' }} color={card.field.fg}>
                  Grimore · {SITE}
                </Text>
              </View>
            </Animate.Provider>
          </ViewShot>
        </View>
      ) : null}
    </View>
  );
}
