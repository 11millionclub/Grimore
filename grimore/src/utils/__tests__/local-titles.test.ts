import { bestTitlePerLang, foldText, matchesQuery, mergeTitles, normaliseTag, olLanguage, pickTitle, readerLanguages, wikidataLanguage } from '../local-titles';

describe('title folding and matching', () => {
  it('folds accents, case and punctuation', () => {
    expect(foldText('Cem Anos de Solidão!')).toBe('cem anos de solidao');
    expect(foldText("L'Étranger")).toBe('l etranger');
  });

  it('matches every word in any field, accent-insensitive', () => {
    const fields = ['The Name of the Rose', 'O Nome da Rosa', 'Umberto Eco'];
    expect(matchesQuery(fields, 'nome rosa')).toBe(true);
    expect(matchesQuery(fields, 'ECO')).toBe(true);
    expect(matchesQuery(['Cem Anos de Solidão'], 'solidao')).toBe(true);
    expect(matchesQuery(fields, 'rosa dune')).toBe(false);
    expect(matchesQuery(fields, '  ')).toBe(true);
  });
});

describe('picking a title', () => {
  const titles = { pt: 'O Nome da Rosa', 'pt-BR': 'O Nome da Rosa (BR)', es: 'El nombre de la rosa' };

  it('normalises language tags', () => {
    expect(normaliseTag('pt-br')).toBe('pt-BR');
    expect(normaliseTag('EN')).toBe('en');
    expect(normaliseTag('pt_PT')).toBe('pt-PT');
    expect(normaliseTag('zh-hans')).toBe('zh-Hans');
    expect(normaliseTag('not a tag')).toBeNull();
  });

  it('orders reading languages before the device locale', () => {
    expect(readerLanguages(['pt', 'en'], ['en-GB', 'pt'])).toEqual(['pt', 'en', 'en-GB']);
    expect(readerLanguages(null, ['es-ES'])).toEqual(['es-ES']);
  });

  it('prefers the exact tag, then the language, then any region', () => {
    expect(pickTitle('The Name of the Rose', titles, ['pt-BR']).title).toBe('O Nome da Rosa (BR)');
    expect(pickTitle('The Name of the Rose', titles, ['pt-PT']).title).toBe('O Nome da Rosa');
    expect(pickTitle('The Name of the Rose', { 'pt-BR': 'Rosa BR' }, ['pt']).title).toBe('Rosa BR');
    expect(pickTitle('The Name of the Rose', titles, ['fr', 'es']).title).toBe('El nombre de la rosa');
  });

  it('falls back to the catalogue title', () => {
    expect(pickTitle('The Name of the Rose', titles, ['en', 'pt'])).toEqual({ title: 'The Name of the Rose', lang: null });
    expect(pickTitle('Dune', undefined, ['pt'])).toEqual({ title: 'Dune', lang: null });
    expect(pickTitle('Dune', {}, [])).toEqual({ title: 'Dune', lang: null });
  });
});

describe('importer helpers', () => {
  it('maps Open Library and Wikidata language codes', () => {
    expect(olLanguage('/languages/por')).toBe('pt');
    expect(olLanguage('spa')).toBe('es');
    expect(olLanguage('xxx')).toBeNull();
    expect(wikidataLanguage('pt-br')).toBe('pt-BR');
    expect(wikidataLanguage('zh-hans')).toBeNull();
  });

  it('takes the most common edition title per language', () => {
    expect(
      bestTitlePerLang([
        { lang: 'pt', title: 'Cem Anos de Solidão' },
        { lang: 'pt', title: 'Cem anos de solidão ' },
        { lang: 'pt', title: 'Cien años de soledad' },
        { lang: 'es', title: 'Cien años de soledad' },
        { lang: null, title: 'x' },
        { lang: 'fr', title: '  ' },
      ]),
    ).toEqual({ pt: 'Cem Anos de Solidão', es: 'Cien años de soledad' });
  });

  it('merges sources, first source wins', () => {
    expect(mergeTitles({ pt: 'A', es: '' }, { pt: 'B', es: 'C', 'pt-br': 'D' })).toEqual({ pt: 'A', es: 'C', 'pt-BR': 'D' });
  });
});
