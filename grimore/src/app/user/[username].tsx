import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { DEFAULT_LOOK } from '@/components/corner';
import { CornerBlocks } from '@/components/corner-view';
import { PostCard } from '@/components/feed';
import { ChatCircleDotsIcon, DotsThreeIcon } from '@/components/icons';
import { Menu } from '@/components/menu';
import { ProfileHero } from '@/components/profile-hero';
import { useScene } from '@/components/library-panel';
import { GildedTabs } from '@/components/ornament';
import { Btn, EmptyState, IconBtn, Screen, Skeleton, Text, toast } from '@/components/ui';
import { useCorner, useCounts, useMyId, useProfileByUsername } from '@/hooks/queries';
import { confirmAction } from '@/lib/confirm';
import { toAppError } from '@/lib/errors';
import { libraryBookIds } from '@/services/library';
import { openConversation } from '@/services/messages';
import { blockUser, follow, getFeed, getFollowState, report, unfollow } from '@/services/social';
import { radius, spacing, useTheme } from '@/theme';

async function compatibility(me: string, them: string) {
  const [a, b] = await Promise.all([
    libraryBookIds(me),
    libraryBookIds(them),
  ]);
  const mine = new Set(a);
  const theirs = b;
  const shared = theirs.filter((id) => mine.has(id));
  const union = new Set([...mine, ...theirs]).size;
  return { shared: shared.length, score: union ? Math.round(Math.min(99, 35 + (shared.length / Math.max(1, Math.min(mine.size, theirs.length))) * 64)) : 0 };
}

/** Another reader's library, in the viewer's app theme. */
export default function UserProfile() {
  const { username } = useLocalSearchParams<{ username: string }>();
  const { colors, fonts } = useTheme();
  const me = useMyId()!;
  const qc = useQueryClient();
  const profile = useProfileByUsername(username);
  const p = profile.data;
  const corner = useCorner(p?.id);
  const counts = useCounts(p?.id);
  const state = useQuery({ queryKey: ['follow', p?.id], queryFn: () => getFollowState(me, p!.id), enabled: !!p && p.id !== me });
  const compat = useQuery({ queryKey: ['compat', p?.id], queryFn: () => compatibility(me, p!.id), enabled: !!p && p.id !== me });
  const [tab, setTab] = useState<'corner' | 'activity'>('corner');
  const feed = useInfiniteQuery({
    queryKey: ['feed', 'user', p?.id, 'reviews'],
    enabled: !!p && tab === 'activity',
    initialPageParam: null as string | null,
    queryFn: ({ pageParam }) => getFeed({ viewerId: me, scope: 'reviews', userId: p!.id, cursor: pageParam }),
    getNextPageParam: (l) => l.nextCursor,
  });
  const toggle = useMutation({
    // What to do is decided on tap: the button's own state flips at once, before the request runs.
    mutationFn: (on: boolean) => (on ? follow(me, p!.id) : unfollow(me, p!.id)),
    onMutate: (on) => {
      qc.setQueryData(['follow', p?.id], on ? (p?.is_private ? 'pending' : 'following') : 'none');
    },
    onSettled: () => {
      for (const key of [['follow', p?.id], ['myFollowing', me], ['followStatuses', me], ['follows']]) void qc.invalidateQueries({ queryKey: key });
    },
    onSuccess: (_d, on) => {
      void qc.invalidateQueries({ queryKey: ['counts', p?.id] });
      void qc.invalidateQueries({ queryKey: ['feed'] });
      toast(on ? (p?.is_private ? 'Request sent' : `Following ${(p?.display_name ?? p?.username ?? '').split(' ')[0]}`) : 'Unfollowed');
    },
    onError: (e) => toast(toAppError(e).message),
  });
  const message = async () => {
    try {
      const id = await openConversation(p!.id);
      router.push({ pathname: '/chat/[id]', params: { id } });
    } catch (e) {
      toast(toAppError(e).message);
    }
  };
  const [menu, setMenu] = useState(false);
  const block = async () => {
    if (!(await confirmAction(`Block ${p!.display_name ?? p!.username}?`, 'You will not see each other or be able to write to each other.', 'Block'))) return;
    try {
      await blockUser(me, p!.id);
      void qc.invalidateQueries();
      toast('Blocked');
      router.back();
    } catch (e) {
      toast(toAppError(e).message);
    }
  };

  const scene = useScene(corner.data?.library);
  if (profile.isLoading) return <Screen title="" back large={false}><Skeleton height={320} rounded={0} /></Screen>;
  if (!p) return <Screen title="Reader" back><EmptyState title="Reader not found" /></Screen>;
  if (p.id === me) return <Redirect href="/" />;
  const c = corner.data;
  const look = c ? { theme: c.theme, frame: c.frame, shelf: c.shelf, name_style: c.name_style, pack: c.pack, banner_url: c.community_banner?.banner_url ?? null } : DEFAULT_LOOK;
  const canSee = !p.is_private || state.data === 'following';
  const items = feed.data?.pages.flatMap((x) => x.items) ?? [];

  const hero = (
    <ProfileHero
      profile={p}
      look={look}
      scene={scene}
      counts={counts.data}
      actions={
        <>
          <Btn size="sm" variant={state.data === 'none' ? 'primary' : 'secondary'} loading={toggle.isPending} onPress={() => toggle.mutate(state.data === 'none')}>
            {state.data === 'following' ? 'Following' : state.data === 'pending' ? 'Requested' : 'Follow'}
          </Btn>
          <Btn size="sm" variant="secondary" icon={<ChatCircleDotsIcon size={15} color={colors.ink} />} onPress={message}>
            Message
          </Btn>
        </>
      }
    >
      {compat.data && compat.data.shared > 0 ? (
        <View style={{ marginTop: spacing.base, flexDirection: 'row', alignItems: 'center', gap: spacing.md, backgroundColor: colors.surface, borderRadius: radius.card, padding: spacing.md }}>
          <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}>
            <Text variant="small" tone="onAccent" style={{ fontFamily: fonts.bold }}>
              {compat.data.score}%
            </Text>
          </View>
          <Text variant="small" tone="muted" style={{ flex: 1 }}>
            <Text variant="small" style={{ fontFamily: fonts.semibold }}>
              Reading compatibility.
            </Text>{' '}
            You have {compat.data.shared} {compat.data.shared === 1 ? 'book' : 'books'} in common.
          </Text>
        </View>
      ) : null}
    </ProfileHero>
  );

  return (
    <Screen
      title={p.display_name ?? p.username}
      large={false}
      back
      hero={hero}
      barTransparent
      actions={
        <IconBtn label="More" glass onPress={() => setMenu(true)}>
          <DotsThreeIcon size={20} weight="bold" color={colors.ink} />
        </IconBtn>
      }
    >
      {!canSee ? (
        <EmptyState title="This Grimore is private" body="Follow to see their shelves and activity." />
      ) : (
        <>
          <View style={{ paddingTop: spacing.lg, paddingBottom: spacing.lg }}>
            <GildedTabs value={tab} onChange={setTab} options={[{ value: 'corner', label: 'Grimore' }, { value: 'activity', label: 'Reviews' }]} />
          </View>
          {tab === 'corner' ? (
            <CornerBlocks userId={p.id} look={look} widgets={c?.widgets ?? ['top4', 'reading', 'shelf', 'guestbook']} status={c?.status_text} song={c?.song} library={c?.library} />
          ) : (
            <View style={{ paddingHorizontal: spacing.md, gap: spacing.md }}>
              {items.length === 0 && !feed.isLoading ? <EmptyState title="No posts yet" /> : items.map((it) => <PostCard key={`${it.item_type}-${it.id}`} post={it} />)}
              {feed.hasNextPage ? (
                <Btn variant="ghost" size="sm" onPress={() => feed.fetchNextPage()} style={{ alignSelf: 'center' }}>
                  Load more
                </Btn>
              ) : null}
            </View>
          )}
        </>
      )}
      <Menu
        visible={menu}
        title={p.display_name ?? p.username}
        onClose={() => setMenu(false)}
        items={[
          { label: 'Report', onPress: () => void report({ reporterId: me, reason: 'other', userId: p.id }).then(() => toast('Thanks. We will take a look.'), (e) => toast(toAppError(e).message)) },
          { label: 'Block', destructive: true, onPress: () => void block() },
        ]}
      />
    </Screen>
  );
}
