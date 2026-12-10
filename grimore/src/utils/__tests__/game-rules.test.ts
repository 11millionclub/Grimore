import { checkClues, titleWords } from '../clue-check';
import { candidateListProblems, distractorProblem, isPlausible, pickDistractors, sameWork, seriesKey, titleStem, type RuleBook } from '../game-rules';

const bk = (id: string, title: string, author: string, genre: number | null, year: number | null, extra: Partial<RuleBook> = {}): RuleBook => ({ id, title, authors: [author], genre, year, curated: true, popularity: 10, ...extra });

describe('distractor rules', () => {
  const answer = bk('a', "Harry Potter and the Philosopher's Stone", 'J. K. Rowling', 1, 1997);

  it('finds series and runs', () => {
    expect(seriesKey('The Ashen Crown (The Ember Throne, #1)')).toBe('the ember throne');
    expect(seriesKey('Dune')).toBeNull();
    expect(titleStem('Harry Potter and the Chamber of Secrets')).toBe('harry potter');
  });

  it('treats another record of the same work as the answer', () => {
    expect(sameWork(answer, bk('a2', "Harry Potter and the Philosopher's Stone (Illustrated)", 'J.K. Rowling', 1, 2015, { authors: ['J. K. Rowling'] }))).toBe(true);
    expect(sameWork(answer, bk('x', "Harry Potter and the Philosopher's Stone", 'Someone Else', 1, 1997))).toBe(false);
  });

  it('rejects same work, same series, same-author runs and obscure books', () => {
    expect(distractorProblem(answer, bk('b', "Harry Potter and the Philosopher's Stone", 'J. K. Rowling', 1, 1999))).toBe('same_work');
    expect(distractorProblem(answer, bk('c', 'Harry Potter and the Chamber of Secrets', 'J. K. Rowling', 1, 1998))).toBe('same_run');
    const s1 = bk('s1', 'The Ashen Crown (The Ember Throne, #1)', 'Mara Vell', 2, 2020);
    expect(distractorProblem(s1, bk('s2', 'A Court of Cinders (The Ember Throne, #2)', 'Mara Vell', 2, 2021))).toBe('same_series');
    expect(distractorProblem(answer, bk('o', 'Unknown Book', 'Nobody', 1, 1997, { curated: false, popularity: 1 }))).toBe('obscure');
    expect(distractorProblem(answer, bk('h', 'The Hobbit', 'J. R. R. Tolkien', 1, 1937))).toBeNull();
    // Another book by the same author is fine when it is not part of the run.
    expect(distractorProblem(answer, bk('r', 'The Casual Vacancy', 'J. K. Rowling', 3, 2012))).toBeNull();
  });

  it('calls same genre or same era plausible', () => {
    expect(isPlausible(answer, bk('g', 'X', 'Y', 1, 1800))).toBe(true);
    expect(isPlausible(answer, bk('e', 'X', 'Y', 9, 1980))).toBe(true);
    expect(isPlausible(answer, bk('n', 'X', 'Y', 9, 1800))).toBe(false);
  });

  it('picks genre first, then era, one record per work, never the answer', () => {
    const pool = [
      answer,
      bk('c', 'Harry Potter and the Chamber of Secrets', 'J. K. Rowling', 1, 1998),
      bk('far', 'Don Quixote', 'Miguel de Cervantes', 9, 1605),
      bk('era', 'Beloved', 'Toni Morrison', 9, 1987),
      bk('g1', 'The Hobbit', 'J. R. R. Tolkien', 1, 1937),
      bk('g1b', 'The Hobbit', 'J. R. R. Tolkien', 1, 1937, { curated: false, popularity: 50 }),
      bk('g2', 'A Wizard of Earthsea', 'Ursula K. Le Guin', 1, 1968),
    ];
    const picked = pickDistractors(answer, pool, 4).map((b) => b.id);
    // g2 is same genre and same era, g1 same genre only.
    expect(picked).toEqual(['g2', 'g1', 'era', 'far']);
    expect(picked).not.toContain('a');
    expect(picked).not.toContain('c');
  });

  it('audits a scheduled list', () => {
    const list = [answer, bk('c', 'Harry Potter and the Chamber of Secrets', 'J. K. Rowling', 1, 1998), bk('h', 'The Hobbit', 'J. R. R. Tolkien', 1, 1937), bk('h2', 'The Hobbit', 'J. R. R. Tolkien', 1, 1937)];
    const p = candidateListProblems(answer, list, 3);
    expect(p.some((x) => x.includes('same_run'))).toBe(true);
    expect(p.some((x) => x.startsWith('duplicate works'))).toBe(true);
    expect(candidateListProblems(answer, [answer], 50)[0]).toContain('only 1');
  });
});

describe('clue checks', () => {
  it('ignores short and stop words in titles', () => {
    expect(titleWords('The Name of the Rose')).toEqual(['name', 'rose']);
    expect(titleWords('O Nome da Rosa')).toEqual(['nome', 'rosa']);
  });

  it('flags title words in any language, length and count', () => {
    const issues = checkClues(
      ['Published in 1980', 'Set in an Italian abbey', 'A monk investigates murders', 'Short', 'A rosa is in the title'],
      ['The Name of the Rose', 'O Nome da Rosa'],
    );
    expect(issues).toEqual(expect.arrayContaining([{ kind: 'too_short', clue: 3, length: 5 }, { kind: 'title_word', clue: 4, word: 'rosa' }]));
    expect(checkClues(['A long enough first clue', 'Another clue here'], ['Dune'])).toEqual([{ kind: 'count', found: 2 }]);
  });

  it('accepts a clean set', () => {
    expect(
      checkClues(
        ['Published in the early 1980s', 'A historical mystery novel', 'Set in a remote Italian abbey in 1327', 'A Franciscan friar investigates a series of deaths', 'The killer guards a lost book by Aristotle'],
        ['The Name of the Rose', 'O Nome da Rosa', 'El nombre de la rosa'],
      ),
    ).toEqual([]);
  });
});
