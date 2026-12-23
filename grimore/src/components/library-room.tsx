import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { useMemo, useRef, useState } from 'react';
import { ScrollView, View } from 'react-native';

import { CaretLeftIcon, CaretRightIcon, LockSimpleIcon, MagnifyingGlassMinusIcon, MagnifyingGlassPlusIcon } from '@/components/icons';
import { Press, Text } from '@/components/ui';
import { GILT, radius, spacing, useTheme } from '@/theme';
import { loadSpines, type SpineColors } from '@/services/spines';
import { hash, spineTitle } from '@/utils/sagas';
import { SCENES, type LibraryScene } from './library-scenes';

import { pack, type ShelfBook, type Spine } from './library-pack';

export { FREE_SCENES, SCENE_IDS, SCENES, toScene, type LibraryScene, type Scene } from './library-scenes';

export type { ShelfBook } from './library-pack';

type Hold = (book: ShelfBook | null, saga?: string, row?: number) => void;

/** Long press (or hover on the web) shows the caption; letting go hides it; a tap opens the book. */
const holdProps = (book: ShelfBook, saga: string | undefined, row: number, onHold: Hold) => ({
  delayLongPress: 220,
  onLongPress: () => onHold(book, saga, row),
  onPressOut: () => onHold(null),
  onHoverIn: () => onHold(book, saga, row),
  onHoverOut: () => onHold(null),
});

/** Text laid along a stretch of the spine, from `from` to `to` (px from the top), reading bottom to top. */
function SpineText({ w, from, to, children, size, color, font, upper }: { w: number; from: number; to: number; children: string; size: number; color: string; font: string; upper?: boolean }) {
  const len = to - from;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', width: len, height: w, left: (w - len) / 2, top: (from + to) / 2 - w / 2, transform: [{ rotate: '-90deg' }], alignItems: 'center', justifyContent: 'center' }}>
      <Text numberOfLines={1} style={{ fontFamily: font, fontSize: size, lineHeight: Math.round(size * 1.15), color, letterSpacing: upper ? size * 0.08 : 0.2, textAlign: 'center', textTransform: upper ? 'uppercase' : 'none', maxWidth: '100%' }}>
        {children}
      </Text>
    </View>
  );
}

/**
 * One book on the shelf, drawn as a spine: as thick as its page count, in
 * the colours of its cover (read once by the spine-colors Edge Function),
 * with the title along it and the author's surname at the foot, in one of
 * three spine designs. Until the colours are known, or without a cover, it
 * gets a cloth binding. Titles show once the spine is wide enough to read.
 */
function SpineView({ s, colors, scale, left, top, row, onHold }: { s: Spine; colors?: SpineColors; scale: number; left: number; top: number; row: number; onHold: Hold }) {
  const { fonts } = useTheme();
  const w = s.w * scale;
  const h = s.h * scale;
  const bg = colors?.bg ?? s.bind.bg;
  const ink = colors?.ink ?? s.bind.ink;
  const accent = colors?.accent ?? s.bind.ink;
  const design = hash(s.book.id + 'spine') % 3;
  const title = spineTitle(s.book.title);
  const surname = (s.book.authors ?? '').split(',')[0].trim().split(/\s+/).pop() ?? '';
  const band = Math.max(0.75, h * 0.012);
  const upper = design === 1;
  const font = upper ? fonts.semibold : fonts.serifBold;
  // Where the title runs: between the bands, or above the author block.
  const foot = design === 1 ? h * 0.16 : h * 0.2;
  const tFrom = design === 2 ? h * 0.13 : h * 0.09;
  const tTo = h - foot;
  // The whole title on one line along the spine (about 0.62 em a letter in a serif, 0.8 in spaced capitals), so it is never cut.
  const size = Math.min(w * 0.6, 13, (tTo - tFrom - 4) / Math.max(4, title.length * (upper ? 0.8 : 0.62)));
  const showTitle = w >= 8 && size >= 5.5;
  const aFrom = design === 1 ? h - foot : h - foot + 2;
  const aTo = design === 2 ? h * 0.9 : h * 0.93;
  const aSize = Math.min(w * 0.42, 9, (aTo - aFrom - 3) / Math.max(3, surname.length * 0.8));
  return (
    <Press
      accessibilityLabel={`${title}${s.saga !== s.book.title ? `, ${s.saga}` : ''}`}
      accessibilityHint="Opens the book. Touch and hold to read its label."
      onPress={() => router.push({ pathname: '/book/[id]', params: { id: s.book.id } })}
      {...holdProps(s.book, s.saga, row, onHold)}
      style={{ position: 'absolute', left, top, width: w, height: h, backgroundColor: bg, borderTopLeftRadius: Math.min(2, scale * 0.6), borderTopRightRadius: Math.min(2, scale * 0.6), overflow: 'hidden' }}
    >
      {design === 0 ? (
        <>
          <View style={{ position: 'absolute', left: 0, right: 0, top: h * 0.05, height: band, backgroundColor: accent }} />
          <View style={{ position: 'absolute', left: 0, right: 0, top: h * 0.05 + band * 2, height: band * 0.6, backgroundColor: accent, opacity: 0.8 }} />
          <View style={{ position: 'absolute', left: 0, right: 0, bottom: h * 0.05 + band * 2, height: band * 0.6, backgroundColor: accent, opacity: 0.8 }} />
          <View style={{ position: 'absolute', left: 0, right: 0, bottom: h * 0.05, height: band, backgroundColor: accent }} />
        </>
      ) : design === 1 ? (
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: foot, backgroundColor: accent }} />
      ) : (
        <>
          <View style={{ position: 'absolute', left: 0, right: 0, top: 0, height: h * 0.1, backgroundColor: accent }} />
          <View style={{ position: 'absolute', left: w / 2 - Math.max(1, w * 0.14), bottom: h * 0.06, width: Math.max(2, w * 0.28), height: Math.max(2, w * 0.28), borderRadius: w, backgroundColor: accent }} />
        </>
      )}
      {/* A rounded spine: shade at the edges, a soft highlight a third of the way across. */}
      <LinearGradient colors={['rgba(0,0,0,0.42)', 'rgba(255,255,255,0.14)', 'rgba(255,255,255,0)', 'rgba(0,0,0,0.38)']} locations={[0, 0.3, 0.62, 1]} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={{ position: 'absolute', inset: 0 }} />
      {showTitle ? <SpineText w={w} from={tFrom} to={tTo} size={size} color={ink} font={font} upper={upper}>{title}</SpineText> : null}
      {showTitle && surname && aSize >= 5 ? (
        <SpineText w={w} from={aFrom} to={aTo} size={aSize} color={design === 1 ? bg : ink} font={fonts.semibold} upper>
          {surname}
        </SpineText>
      ) : null}
    </Press>
  );
}

/** A book standing face-out, turned slightly towards the room. */
function FaceOut({ book, w, h, left, top, row, onHold }: { book: ShelfBook; w: number; h: number; left: number; top: number; row: number; onHold: Hold }) {
  return (
    <Press
      accessibilityLabel={`${spineTitle(book.title)}, on display`}
      accessibilityHint="Opens the book. Touch and hold to read its label."
      onPress={() => router.push({ pathname: '/book/[id]', params: { id: book.id } })}
      {...holdProps(book, undefined, row, onHold)}
      style={{ position: 'absolute', left, top, width: w, height: h, transform: [{ perspective: 600 }, { rotateY: '-14deg' }], shadowColor: '#000', shadowOpacity: 0.6, shadowRadius: 6, shadowOffset: { width: 3, height: 2 } }}
    >
      <Image source={{ uri: book.cover_url ?? undefined }} style={{ width: '100%', height: '100%', borderRadius: 2, borderWidth: 0.5, borderColor: 'rgba(0,0,0,0.6)' }} contentFit="cover" />
      <LinearGradient colors={['rgba(255,255,255,0.18)', 'rgba(255,255,255,0)', 'rgba(0,0,0,0.25)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ position: 'absolute', inset: 0, borderRadius: 2 }} />
    </Press>
  );
}

/**
 * The label that appears while you hold a book: the cover, the title in the
 * display serif, the author and the saga, on a walnut plate with a gilt edge.
 */
export function BookCaption({ book, saga }: { book: ShelfBook; saga?: string }) {
  const { fonts } = useTheme();
  const title = spineTitle(book.title);
  return (
    <View pointerEvents="none" accessibilityLiveRegion="polite" style={{ alignSelf: 'center', maxWidth: 360, width: '92%', flexDirection: 'row', gap: spacing.md, alignItems: 'center', padding: spacing.md, borderRadius: 16, borderWidth: 1.5, borderColor: GILT.gold, backgroundColor: 'rgba(22,15,10,0.95)', shadowColor: '#000', shadowOpacity: 0.5, shadowRadius: 14, shadowOffset: { width: 0, height: 6 } }}>
      <View pointerEvents="none" style={{ position: 'absolute', top: 4, left: 4, right: 4, bottom: 4, borderRadius: 12, borderWidth: 0.75, borderColor: GILT.champagne, opacity: 0.4 }} />
      {book.cover_url ? <Image source={{ uri: book.cover_url }} style={{ width: 52, height: 78, borderRadius: 3 }} contentFit="cover" /> : null}
      <View style={{ flex: 1, gap: 2 }}>
        <Text numberOfLines={3} style={{ fontFamily: fonts.serifBold, fontSize: 20, lineHeight: 23, color: GILT.ivory }}>
          {title}
        </Text>
        {book.authors ? (
          <Text numberOfLines={1} style={{ fontFamily: fonts.medium, fontSize: 13, color: 'rgba(242,233,216,0.75)' }}>
            {book.authors}
          </Text>
        ) : null}
        {saga && saga !== book.authors && saga !== title ? (
          <Text numberOfLines={1} style={{ fontFamily: fonts.serifItalic, fontSize: 15, color: GILT.champagne }}>
            {saga}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

export type RoomFill = { width: number; height: number; insetTop: number; insetBottom: number };

/**
 * Your books on the shelves of a painted library, grouped by saga. Tap a
 * book to open it; hold it to read its label. In a card, "Close-up" fills
 * the width with the bookcase and "Room" shows the whole painting. With
 * `fill`, the room covers the whole area (the My Grimore tab) and scrolls
 * if the shelves are taller than the space between the overlays.
 */
export function LibraryRoom({ scene: sceneId, books, locked, empty, fill }: { scene: LibraryScene; books: ShelfBook[]; locked?: boolean; empty?: string; fill?: RoomFill }) {
  const { fonts } = useTheme();
  const scene = SCENES[sceneId];
  const [measured, setWidth] = useState(0);
  // Libraries open zoomed out: the whole room. Zooming in is optional (V2 spec, section 4).
  // 0 the whole room, 1 the whole bookcase, 2 (full screen only) close enough to read the spines.
  const [zoom, setZoom] = useState<0 | 1 | 2>(0);
  const close = zoom > 0;
  const deep = !!fill && zoom === 2;
  const [pageIx, setPage] = useState(0);
  const [held, setHeld] = useState<{ book: ShelfBook; saga?: string; row: number } | null>(null);
  const scroller = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const onHold: Hold = (book, saga, row = 0) => setHeld(book ? { book, saga, row } : null);
  // The label sits away from the shelf you are holding: low for the upper shelves, high for the lower ones.
  const captionLow = !!held && held.row < (scene.boards.length - 1) / 2;
  const pages = useMemo(() => pack(locked ? [] : books, scene), [books, scene, locked]);
  const page = pages[Math.min(pageIx, pages.length - 1)];
  const ids = useMemo(() => (locked ? [] : books.map((b) => b.id).sort()), [books, locked]);
  const spines = useQuery({ queryKey: ['spines', ids], queryFn: () => loadSpines(ids), enabled: ids.length > 0, staleTime: Infinity, retry: false });

  const bay = scene.x1 - scene.x0;
  const shelfTop = scene.boards[0] - 34;
  const shelfBottom = scene.boards[scene.boards.length - 1] + 22;
  const width = fill ? fill.width : measured;

  // Card: close-up fits the bay to the width, room view fits the painting.
  // Fill: big enough to cover the area, and at least big enough for the shelves to fill the free height.
  let scale = 0;
  let left = 0;
  let top = 0;
  let viewH = 0;
  if (fill && width) {
    const free = fill.height - fill.insetTop - fill.insetBottom;
    // The whole bookcase always fits the width (on phones the painting is
    // narrower than the bay at "cover" size, which cut off books and the
    // covers on display); on wide screens the painting still fills the area.
    const fitBay = (fill.width * 0.97) / bay;
    const cover = Math.max(fill.width / scene.w, fill.height / scene.h);
    // Zoomed out (default): the whole room fits the space. Zoomed in: the bookcase fills the width.
    scale = deep ? fitBay * 2.6 : close ? Math.min(fitBay, Math.max(free / (shelfBottom - shelfTop), cover)) : Math.min(fill.width / scene.w, free / scene.h);
    left = deep ? scene.x0 - 6 : close ? Math.min(0, Math.max(fill.width - scene.w * scale, fill.width / 2 - (scene.x0 + bay / 2) * scale)) / -scale : -(fill.width - scene.w * scale) / 2 / scale;
    viewH = scene.h * scale;
  } else if (width) {
    scale = close ? (width * 0.97) / bay : width / scene.w;
    top = close ? shelfTop : 0;
    left = close ? scene.x0 - (width / scale - bay) / 2 : 0;
    viewH = ((close ? shelfBottom : scene.h) - top) * scale;
  }

  // Reading the spines, the bookcase is wider than the screen and scrolls sideways.
  const roomW = deep ? (bay + 12) * scale : width;
  const room = (
    <View style={{ width: roomW, height: viewH, overflow: 'hidden' }}>
      <View style={{ position: 'absolute', left: -left * scale, top: -top * scale, width: scene.w * scale, height: scene.h * scale }}>
        <Image source={scene.image} style={{ width: '100%', height: '100%' }} contentFit="cover" accessibilityIgnoresInvertColors />
        {page.map((r, ri) => {
          const floor = scene.boards[ri + 1] - 1;
          const rowTop = scene.boards[ri] + 4;
          return (
            <View key={ri} style={{ position: 'absolute', left: 0, top: 0 }}>
              {/* Shadow the books cast on the back of the shelf. */}
              {r.spines.length || r.face ? (
                <LinearGradient pointerEvents="none" colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.38)']} style={{ position: 'absolute', left: (scene.x0 + 1) * scale, top: rowTop * scale, width: (bay - 2) * scale, height: (floor - rowTop) * scale }} />
              ) : null}
              {r.spines.map((s) => (
                <SpineView key={s.book.id} s={s} colors={spines.data?.[s.book.id]} scale={scale} left={(scene.x0 + 2 + s.x) * scale} top={floor * scale - s.h * scale} row={ri} onHold={onHold} />
              ))}
              {r.face ? <FaceOut book={r.face.book} w={r.face.w * scale} h={r.face.h * scale} left={(scene.x1 - 3 - r.face.w) * scale} top={floor * scale - r.face.h * scale} row={ri} onHold={onHold} /> : null}
            </View>
          );
        })}
      </View>
      {fill ? null : <LinearGradient pointerEvents="none" colors={['rgba(16,13,11,0.55)', 'rgba(16,13,11,0)', 'rgba(16,13,11,0)', 'rgba(16,13,11,0.45)']} locations={[0, 0.16, 0.85, 1]} style={{ position: 'absolute', inset: 0 }} />}
    </View>
  );

  const notice = locked ? (
    <View pointerEvents="none" style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(10,6,3,0.45)', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
      <LockSimpleIcon size={30} weight="fill" color={GILT.champagne} />
      <Text style={{ fontFamily: fonts.serifBold, fontSize: 20, color: GILT.ivory }}>{scene.name}</Text>
    </View>
  ) : !books.length && empty ? (
    <View pointerEvents="none" style={{ position: 'absolute', left: spacing.lg, right: spacing.lg, bottom: (fill?.insetBottom ?? 0) + spacing.lg, backgroundColor: 'rgba(16,13,11,0.78)', borderRadius: radius.tile, borderWidth: 1, borderColor: 'rgba(198,154,67,0.5)', padding: spacing.md }}>
      <Text variant="small" color={GILT.ivory} align="center">
        {empty}
      </Text>
    </View>
  ) : null;

  const pager =
    pages.length > 1 ? (
      <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(16,13,11,0.72)', borderRadius: radius.full, borderWidth: 1, borderColor: 'rgba(198,154,67,0.5)' }}>
        <Press accessibilityLabel="Previous bookcase" disabled={pageIx === 0} onPress={() => setPage(pageIx - 1)} style={{ padding: 8 }}>
          <CaretLeftIcon size={14} color={GILT.champagne} />
        </Press>
        <Text variant="caption" color={GILT.champagne}>
          {pageIx + 1}/{pages.length}
        </Text>
        <Press accessibilityLabel="Next bookcase" disabled={pageIx >= pages.length - 1} onPress={() => setPage(pageIx + 1)} style={{ padding: 8 }}>
          <CaretRightIcon size={14} color={GILT.champagne} />
        </Press>
      </View>
    ) : null;

  const zoomBtn = (
    <Press
      testID="library-zoom"
      accessibilityLabel={zoom === 0 ? 'Zoom in on the shelves' : zoom === 1 ? 'Zoom in to read the spines' : 'Show the whole room'}
      onPress={() => setZoom(zoom === 2 ? 0 : zoom === 0 ? 1 : 2)}
      style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: 'rgba(16,13,11,0.72)', borderWidth: 1, borderColor: 'rgba(198,154,67,0.5)', alignItems: 'center', justifyContent: 'center' }}
    >
      {zoom === 2 ? <MagnifyingGlassMinusIcon size={16} color={GILT.champagne} /> : <MagnifyingGlassPlusIcon size={16} color={GILT.champagne} />}
    </Press>
  );

  if (fill) {
    // The first shelf starts just below the filters (no empty arch on top).
    // When the painting is shorter than the space, it is padded so it can
    // still sit there; the dark gradients cover the padding.
    // Zoomed out, the room sits centred in the free space between the overlays.
    const want = deep ? (scene.boards[0] - 4) * scale - (fill.insetTop + 4) : close ? shelfTop * scale - (fill.insetTop + 4) : -(fill.insetTop + Math.max(0, (fill.height - fill.insetTop - fill.insetBottom - viewH) / 2));
    const padTop = Math.max(0, -want);
    const startY = Math.max(0, want);
    const padBottom = Math.max(0, fill.height - (viewH + padTop - startY));
    return (
      <View style={{ width: fill.width, height: fill.height, backgroundColor: `rgb(${scene.fade})` }}>
        <ScrollView
          key={`${sceneId}-${Math.round(scale * 100)}`}
          ref={scroller}
          contentOffset={{ x: 0, y: startY }}
          // The web ignores contentOffset, so also scroll once the content is laid out.
          onContentSizeChange={() => scroller.current?.scrollTo({ y: startY, animated: false })}
          contentContainerStyle={{ paddingTop: padTop, paddingBottom: padBottom }} showsVerticalScrollIndicator={false} bounces={false}>
          {deep ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} bounces={false} testID="library-spines">
              {room}
            </ScrollView>
          ) : (
            room
          )}
          {/* The painting fades into the dark below it instead of ending on a hard edge. */}
          {padBottom > 0 ? <LinearGradient pointerEvents="none" colors={[`rgba(${scene.fade},0)`, `rgb(${scene.fade})`]} style={{ position: 'absolute', left: 0, right: 0, top: padTop + viewH - 90, height: 90 }} /> : null}
        </ScrollView>
        {notice}
        <View pointerEvents="box-none" style={{ position: 'absolute', right: spacing.md, bottom: fill.insetBottom + spacing.sm, flexDirection: 'row', gap: 6 }}>
          {pager}
          {zoomBtn}
        </View>
        {held ? (
          <View pointerEvents="none" style={[{ position: 'absolute', left: 0, right: 0 }, captionLow ? { bottom: fill.insetBottom + spacing.sm } : { top: fill.insetTop + spacing.sm }]}>
            <BookCaption book={held.book} saga={held.saga} />
          </View>
        ) : null}
      </View>
    );
  }

  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ borderRadius: 18, overflow: 'hidden', backgroundColor: GILT.black, borderWidth: 1.5, borderColor: GILT.gold }}>
      {width ? (
        <View>
          {room}
          {notice}
        </View>
      ) : (
        <View style={{ aspectRatio: 1 }} />
      )}
      <View style={{ position: 'absolute', bottom: 8, right: 8, flexDirection: 'row', gap: 6 }}>
        {pager}
        <Press
          accessibilityLabel={close ? 'Show the whole room' : 'Close-up of the shelves'}
          onPress={() => setZoom(close ? 0 : 1)}
          style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: 'rgba(16,13,11,0.72)', borderWidth: 1, borderColor: 'rgba(198,154,67,0.5)', alignItems: 'center', justifyContent: 'center' }}
        >
          {close ? <MagnifyingGlassMinusIcon size={16} color={GILT.champagne} /> : <MagnifyingGlassPlusIcon size={16} color={GILT.champagne} />}
        </Press>
      </View>
      {held ? (
        <View pointerEvents="none" style={[{ position: 'absolute', left: 0, right: 0 }, captionLow ? { bottom: 52 } : { top: 52 }]}>
          <BookCaption book={held.book} saga={held.saga} />
        </View>
      ) : null}
    </View>
  );
}
