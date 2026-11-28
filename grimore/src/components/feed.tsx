import { useMutation, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { Modal, Pressable, TextInput, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';

import { BookmarkSimpleIcon, ChatCircleIcon, CheckCircleIcon, DotsThreeIcon, HeartIcon, PencilSimpleLineIcon, TrashIcon, PaperPlaneRightIcon, QuotesIcon, ShareFatIcon, WarningIcon } from '@/components/icons';
import { HouseBadge } from '@/components/house-badge';
import { ReviewTags } from '@/components/review-tags';
import { ReportButton } from '@/components/report-button';
import { Avatar, Cover, Press, Progress, Stars, Text, toast, shareText } from '@/components/ui';
import { useHouseOf } from '@/hooks/use-house-of';
import { useMyId, useMyProfile } from '@/hooks/queries';
import { toAppError } from '@/lib/errors';
import { deleteItem, setLiked, setSaved, type FeedItem } from '@/services/social';
import { radius, spacing, useTheme } from '@/theme';
import { relativeTime } from '@/utils/dates';

export function Ring({ value, size = 52, stroke = 6 }: { value: number; size?: number; stroke?: number }) {
  const { colors } = useTheme();
  const r = (size - stroke - 2) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(1, value || 0));
  return (
    <Svg width={size} height={size} style={{ transform: [{ rotate: '-90deg' }] }} accessibilityElementsHidden>
      <Circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={colors.surface3} strokeWidth={stroke} />
      <Circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={colors.accent} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={`${c}`} strokeDashoffset={c * (1 - v)} />
    </Svg>
  );
}

const name = (a: FeedItem['author']) => a?.display_name || a?.username || 'A reader';

function verb(p: FeedItem) {
  switch (p.kind) {
    case 'review':
      return 'reviewed';
    case 'progress':
      return `is on page ${p.page ?? '?'} of`;
    case 'quote':
      return 'saved a quote from';
    case 'finished':
      return 'finished';
    case 'recommendation':
      return 'recommends';
    case 'question':
      return 'asked about';
    default:
      return p.book ? 'wrote about' : 'posted';
  }
}

/** Blurs its children until tapped. */
export function Spoiler({ hidden, label = 'Spoiler. Tap to read', children }: { hidden: boolean; label?: string; children: React.ReactNode }) {
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);
  if (!hidden || open) return <>{children}</>;
  return (
    <Press onPress={() => setOpen(true)} accessibilityRole="button" accessibilityLabel={label} style={{ borderRadius: radius.tile, backgroundColor: colors.surface2, paddingVertical: spacing.base, alignItems: 'center' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.ink, paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.full }}>
        <WarningIcon size={13} weight="bold" color={colors.bg} />
        <Text variant="micro" color={colors.bg}>
          {label}
        </Text>
      </View>
    </Press>
  );
}

/** "⋯" on your own review or post: edit (reviews) or delete. */
function OwnItemMenu({ post }: { post: FeedItem }) {
  const { colors } = useTheme();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const isReview = post.item_type === 'review';
  const remove = useMutation({
    mutationFn: () => deleteItem(post.item_type, post.id),
    onSuccess: () => {
      setOpen(false);
      void qc.invalidateQueries({ queryKey: ['feed'] });
      void qc.invalidateQueries({ queryKey: ['book'] });
      void qc.invalidateQueries({ queryKey: ['review'] });
      toast(isReview ? 'Review deleted' : 'Post deleted');
    },
    onError: (e) => toast(toAppError(e).message),
  });
  const close = () => {
    setOpen(false);
    setConfirm(false);
  };
  return (
    <>
      <Press accessibilityRole="button" accessibilityLabel={isReview ? 'Review options' : 'Post options'} onPress={() => setOpen(true)} hitSlop={10} style={{ padding: 4 }}>
        <DotsThreeIcon size={16} weight="bold" color={colors.muted} />
      </Press>
      <Modal visible={open} transparent animationType="fade" onRequestClose={close}>
        <Pressable accessibilityLabel="Close" onPress={close} style={{ flex: 1, backgroundColor: colors.scrim, justifyContent: 'flex-end' }}>
          <Pressable style={{ backgroundColor: colors.surface, borderTopLeftRadius: radius.sheet, borderTopRightRadius: radius.sheet, padding: spacing.lg, paddingBottom: spacing.xxl, gap: spacing.xs, width: '100%', maxWidth: 560, alignSelf: 'center' }}>
            {isReview && post.book ? (
              <Press
                accessibilityRole="button"
                onPress={() => {
                  close();
                  router.push({ pathname: '/review/[bookId]', params: { bookId: post.book!.id } });
                }}
                style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 52 }}
              >
                <PencilSimpleLineIcon size={20} color={colors.ink} />
                <Text variant="body">Edit review</Text>
              </Press>
            ) : null}
            <Press accessibilityRole="button" disabled={remove.isPending} onPress={() => (confirm ? remove.mutate() : setConfirm(true))} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 52 }}>
              <TrashIcon size={20} color={colors.danger} />
              <Text variant="body" tone="danger">
                {confirm ? 'Tap again to delete' : isReview ? 'Delete review' : 'Delete post'}
              </Text>
            </Press>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

export function PostCard({ post, full = false, onComment }: { post: FeedItem; full?: boolean; onComment?: () => void }) {
  const { colors, fonts } = useTheme();
  const me = useMyId();
  const qc = useQueryClient();
  const [liked, setLikedLocal] = useState(post.liked);
  const [likes, setLikes] = useState(post.like_count);
  const [saved, setSavedLocal] = useState(post.saved);
  const like = useMutation({
    mutationFn: (v: boolean) => setLiked(post.item_type, post.id, me!, v),
    onError: (e, v) => {
      setLikedLocal(!v);
      setLikes((n) => n + (v ? -1 : 1));
      toast(toAppError(e).message);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ['feed'] }),
  });
  const save = useMutation({ mutationFn: (v: boolean) => setSaved(post.item_type, post.id, me!, v), onError: (_e, v) => setSavedLocal(!v) });
  const open = () => !full && router.push({ pathname: '/post/[id]', params: { id: post.id, type: post.item_type } });
  const openUser = () => post.author && router.push({ pathname: '/user/[username]', params: { username: post.author.username } });
  const b = post.book;
  const house = useHouseOf(post.author?.id);
  const pct = b?.pages && post.page ? post.page / b.pages : null;

  return (
    <View style={[{ padding: spacing.base }, full ? { paddingHorizontal: spacing.lg } : { backgroundColor: colors.surface, borderRadius: radius.card }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Press onPress={openUser} accessibilityLabel={`Open ${name(post.author)}`}>
          <Avatar uri={post.author?.avatar_url} name={name(post.author)} size={36} />
          {house ? (
            <View style={{ position: 'absolute', right: -4, bottom: -4, borderRadius: 12, borderWidth: 2, borderColor: full ? colors.bg : colors.surface }}>
              <HouseBadge house={house} size={13} />
            </View>
          ) : null}
        </Press>
        <Text variant="callout" style={{ flex: 1 }} numberOfLines={2}>
          <Text variant="callout" style={{ fontFamily: fonts.semibold }} onPress={openUser}>
            {name(post.author)}
          </Text>{' '}
          <Text variant="callout" tone="muted">
            {verb(post)}
          </Text>
          {b ? (
            <Text variant="callout" style={{ fontFamily: fonts.medium }}>
              {' '}
              {b.title}
            </Text>
          ) : null}
        </Text>
        <View style={{ alignItems: 'flex-end', alignSelf: 'flex-start' }}>
          <Text variant="caption" tone="faint">
            {relativeTime(post.created_at)}
          </Text>
          <ReportButton target={post.item_type === 'review' ? { reviewId: post.id } : { postId: post.id }} authorId={post.author?.id} size={16} />
          {post.author?.id === me ? <OwnItemMenu post={post} /> : null}
        </View>
      </View>

      <Press onPress={open} disabled={full} style={{ marginTop: spacing.md }}>
        <Spoiler hidden={post.has_spoilers}>
          {post.kind === 'review' ? (
            <View>
              <Stars value={post.rating ?? post.stars ?? 0} size={14} />
              {post.headline ? (
                <Text variant="bodyStrong" style={{ marginTop: 8 }}>
                  {post.headline}
                </Text>
              ) : null}
              {post.body ? (
                <Text variant="body" style={{ marginTop: 6 }} numberOfLines={full ? undefined : 6}>
                  {post.body}
                </Text>
              ) : null}
              {post.tags?.length ? (
                <View style={{ marginTop: spacing.sm }}>
                  <ReviewTags tags={post.tags} />
                </View>
              ) : null}
            </View>
          ) : post.kind === 'progress' ? (
            <View>
              {post.body ? <Text variant="body">{post.body}</Text> : null}
              {pct !== null ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginTop: spacing.md }}>
                  <Progress value={pct} style={{ flex: 1 }} />
                  <Text variant="caption" tone="muted">
                    {Math.round(pct * 100)}%
                  </Text>
                </View>
              ) : null}
            </View>
          ) : post.kind === 'quote' ? (
            <View style={{ borderRadius: radius.tile, backgroundColor: colors.surface2, padding: spacing.base }}>
              <QuotesIcon size={20} weight="fill" color={colors.accent} />
              <Text variant="title" style={{ fontFamily: fonts.medium, fontSize: 18, lineHeight: 24, marginTop: 8 }}>
                {post.quote}
              </Text>
              {post.page ? (
                <Text variant="caption" tone="muted" style={{ marginTop: 8 }}>
                  page {post.page}
                </Text>
              ) : null}
              {post.body ? (
                <Text variant="callout" style={{ marginTop: 8 }}>
                  {post.body}
                </Text>
              ) : null}
            </View>
          ) : post.kind === 'finished' ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <CheckCircleIcon size={18} weight="fill" color={colors.good} />
              <Text variant="callout">{post.days ? `Read in ${post.days} ${post.days === 1 ? 'day' : 'days'}` : 'Finished'}</Text>
              {post.stars ? <Stars value={post.stars} size={13} /> : null}
            </View>
          ) : post.body ? (
            <Text variant="body" numberOfLines={full ? undefined : 8}>
              {post.body}
            </Text>
          ) : null}
        </Spoiler>
      </Press>

      {b ? (
        <Press
          onPress={() => router.push({ pathname: '/book/[id]', params: { id: b.id } })}
          style={{ marginTop: spacing.md, flexDirection: 'row', alignItems: 'center', gap: spacing.md, borderRadius: radius.tile, borderWidth: 1, borderColor: colors.line, padding: spacing.sm }}
        >
          <Cover uri={b.cover_url} title={b.title} author={b.authors} width={36} shadow={false} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text variant="callout" style={{ fontFamily: fonts.semibold }} numberOfLines={1}>
              {b.title}
            </Text>
            <Text variant="caption" tone="muted" numberOfLines={1}>
              {b.authors}
            </Text>
          </View>
          {b.avg !== null ? (
            <Text variant="caption" tone="muted" style={{ paddingRight: 4, fontFamily: fonts.medium }}>
              {b.avg.toFixed(1)}
            </Text>
          ) : null}
        </Press>
      ) : null}

      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: spacing.sm, marginBottom: -4 }}>
        <Press
          accessibilityRole="button"
          accessibilityLabel={liked ? 'Unlike' : 'Like'}
          accessibilityState={{ selected: liked }}
          onPress={() => {
            const v = !liked;
            setLikedLocal(v);
            setLikes((n) => n + (v ? 1 : -1));
            like.mutate(v);
          }}
          style={{ height: 36, flexDirection: 'row', alignItems: 'center', gap: 6, paddingRight: spacing.base }}
        >
          <Animated.View key={String(liked)} entering={liked ? ZoomIn.springify().damping(9) : undefined}>
            <HeartIcon size={21} weight={liked ? 'fill' : 'regular'} color={liked ? colors.accent : colors.muted} />
          </Animated.View>
          <Text variant="small" tone="muted">
            {likes}
          </Text>
        </Press>
        <Press
          accessibilityLabel="Comments"
          onPress={() => (onComment ? onComment() : router.push({ pathname: '/post/[id]', params: { id: post.id, type: post.item_type } }))}
          style={{ height: 36, flexDirection: 'row', alignItems: 'center', gap: 6, paddingRight: spacing.base }}
        >
          <ChatCircleIcon size={21} color={colors.muted} />
          <Text variant="small" tone="muted">
            {post.comment_count}
          </Text>
        </Press>
        <Press
          accessibilityLabel="Share"
          onPress={() => void shareText(`${name(post.author)} on Grimore${b ? ` about ${b.title}` : ''}: ${post.quote ?? post.body ?? ''}`.slice(0, 400))}
          style={{ height: 36, justifyContent: 'center', paddingRight: spacing.base }}
        >
          <ShareFatIcon size={21} color={colors.muted} />
        </Press>
        <Press
          accessibilityLabel={saved ? 'Remove from saved' : 'Save'}
          onPress={() => {
            setSavedLocal(!saved);
            save.mutate(!saved);
          }}
          style={{ marginLeft: 'auto', height: 36, justifyContent: 'center' }}
        >
          <BookmarkSimpleIcon size={21} weight={saved ? 'fill' : 'regular'} color={saved ? colors.ink : colors.muted} />
        </Press>
      </View>
    </View>
  );
}

/** Rounded input with an avatar and a send button that appears when there is text. */
/** Reply / message box. With `spoilers`, a toggle marks the text as a spoiler (hidden until tapped). */
export function Composer({
  placeholder,
  onSend,
  busy,
  spoilers,
}: {
  placeholder: string;
  onSend: (text: string, hasSpoilers: boolean) => Promise<unknown> | void;
  busy?: boolean;
  spoilers?: boolean;
}) {
  const { colors, fonts } = useTheme();
  const profile = useMyProfile();
  const [v, setV] = useState('');
  const [spoiler, setSpoiler] = useState(false);
  const send = async () => {
    const t = v.trim();
    if (!t) return;
    setV('');
    try {
      await onSend(t, spoiler);
      setSpoiler(false);
    } catch (e) {
      setV(t);
      toast(toAppError(e).message);
    }
  };
  return (
    <View>
    {spoilers ? (
      <Press
        onPress={() => setSpoiler((x) => !x)}
        accessibilityRole="switch"
        accessibilityState={{ checked: spoiler }}
        accessibilityLabel="Contains spoilers"
        style={{ flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', marginLeft: spacing.base + 32 + spacing.sm, marginTop: 8, paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.full, borderWidth: 1, borderColor: spoiler ? colors.accent : colors.line, backgroundColor: spoiler ? colors.accentSoft : 'transparent' }}
      >
        <WarningIcon size={13} weight={spoiler ? 'fill' : 'regular'} color={spoiler ? colors.accent : colors.muted} />
        <Text variant="caption" tone={spoiler ? 'accent' : 'muted'}>
          {spoiler ? 'Marked as spoiler' : 'Spoiler?'}
        </Text>
      </Press>
    ) : null}
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.base, paddingVertical: 10 }}>
      <Avatar uri={profile.data?.avatar_url} name={profile.data?.display_name} size={32} />
      <View style={{ flex: 1, minHeight: 44, flexDirection: 'row', alignItems: 'center', borderRadius: radius.full, backgroundColor: colors.surface2, paddingLeft: spacing.base, paddingRight: 6 }}>
        <TextInput
          value={v}
          onChangeText={setV}
          placeholder={placeholder}
          placeholderTextColor={colors.faint}
          selectionColor={colors.accent}
          accessibilityLabel={placeholder}
          multiline
          maxLength={2000}
          style={{ flex: 1, color: colors.ink, fontFamily: fonts.regular, fontSize: 15, paddingVertical: 10, maxHeight: 120 }}
        />
        {v.trim() ? (
          <Press onPress={send} disabled={busy} accessibilityLabel="Send" style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}>
            <PaperPlaneRightIcon size={16} weight="fill" color={colors.onAccent} />
          </Press>
        ) : null}
      </View>
    </View>
    </View>
  );
}
