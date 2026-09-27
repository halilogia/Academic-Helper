import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { fetchCitationRecord, fetchFromCrossRef, fetchFromOpenLibrary } from '../citationService';
import { TranslationKeys } from '../../i18n';
import { translations } from '../../i18n';

const t = (key: keyof TranslationKeys): string => translations.en[key];

const crossRefPayload = {
  message: {
    title: ['A Deep Study'],
    'container-title': ['Journal of Things'],
    author: [
      { family: 'Yılmaz', given: 'Ahmet' },
      { family: 'Kaya', given: 'Elif Jane' },
    ],
    published: { 'date-parts': [[2019, 4, 2]] },
    volume: '7',
    issue: '2',
    page: '101-115',
    URL: 'https://doi.org/10.5555/xyz',
  },
};

const openLibraryPayload = {
  'ISBN:9780521000000': {
    title: 'Critique of Pure Reason',
    authors: [{ name: 'Kant, Immanuel' }, { name: 'Mary Wollstonecraft' }],
    publish_date: 'July 1781',
    publishers: [{ name: 'Cambridge' }],
  },
};

const mockFetch = (payload: unknown, ok = true) => {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue({ ok, json: () => Promise.resolve(payload) }),
  );
};

describe('citationService', () => {
  beforeEach(() => vi.unstubAllGlobals());
  afterEach(() => vi.restoreAllMocks());

  it('maps a CrossRef work to an article record', async () => {
    mockFetch(crossRefPayload);
    const record = await fetchFromCrossRef('10.5555/xyz', 'en', t);

    expect(record.kind).toBe('article');
    expect(record.title).toBe('A Deep Study');
    expect(record.container).toBe('Journal of Things');
    expect(record.year).toBe('2019');
    expect(record.volume).toBe('7');
    expect(record.issue).toBe('2');
    expect(record.pages).toBe('101-115');
    expect(record.doi).toBe('10.5555/xyz');
    expect(record.authors).toEqual([
      { family: 'Yılmaz', given: 'Ahmet' },
      { family: 'Kaya', given: 'Elif Jane' },
    ]);
  });

  it('maps an OpenLibrary book to a book record and splits names', async () => {
    mockFetch(openLibraryPayload);
    const record = await fetchFromOpenLibrary('9780521000000', 'en', t);

    expect(record.kind).toBe('book');
    expect(record.year).toBe('1781');
    expect(record.publisher).toBe('Cambridge');
    expect(record.isbn).toBe('9780521000000');
    expect(record.authors).toEqual([
      { family: 'Kant', given: 'Immanuel' },
      { family: 'Wollstonecraft', given: 'Mary' },
    ]);
  });

  it('routes DOI input to CrossRef and ISBN input to OpenLibrary', async () => {
    mockFetch(crossRefPayload);
    await expect(fetchCitationRecord('10.5555/xyz', 'en', t)).resolves.toMatchObject({ kind: 'article' });

    mockFetch(openLibraryPayload);
    await expect(fetchCitationRecord('978-0-521-00000-0', 'en', t)).resolves.toMatchObject({ kind: 'book' });
  });

  it('rejects unknown input formats with the localized message', async () => {
    await expect(fetchCitationRecord('not-an-id', 'en', t)).rejects.toThrow(
      translations.en.invalid_format_error,
    );
  });

  it('rejects when the API responds with an error', async () => {
    mockFetch({}, false);
    await expect(fetchFromCrossRef('10.5555/xyz', 'en', t)).rejects.toThrow(
      translations.en.no_article_found,
    );
  });

  it('rejects when the ISBN has no book', async () => {
    mockFetch({});
    await expect(fetchFromOpenLibrary('9780000000000', 'en', t)).rejects.toThrow(
      translations.en.no_book_found,
    );
  });
});
