import { useQuery } from '@tanstack/react-query';
import { getLocales } from 'expo-localization';
import { useMemo } from 'react';

import { usePreferences } from '@/hooks/queries';
import { getBookTitles } from '@/services/titles';
import { pickTitle, readerLanguages, type TitleMap } from '@/utils/local-titles';

function deviceTags(): string[] {
  try {
    return getLocales().map((l) => l.languageTag);
  } catch {
    return [];
  }
}

/** The reader's languages: their reading languages, then the device locales. */
export function useReaderLanguages(): string[] {
  const prefs = usePreferences();
  const preferred = prefs.data?.reading_languages;
  return useMemo(() => readerLanguages(preferred, deviceTags()), [preferred]);
}

/** A function giving the title a reader knows, from local titles when we have them. */
export function useTitlePicker() {
  const langs = useReaderLanguages();
  return useMemo(() => (original: string, titles?: TitleMap | null) => pickTitle(original, titles, langs).title, [langs]);
}

/** Local titles for books whose payload does not carry them (book pages, lists). */
export function useLocalTitles(ids: readonly string[]) {
  const key = [...new Set(ids)].sort();
  return useQuery({ queryKey: ['bookTitles', key], queryFn: () => getBookTitles(key), enabled: key.length > 0, staleTime: 60 * 60_000 });
}
