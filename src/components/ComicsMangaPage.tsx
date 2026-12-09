import { useMemo, useState } from 'react';
import { Layers, ShoppingBag, Sparkles } from 'lucide-react';
import type { Book, ComicSubgenre } from '../types/bookstore';
import { formatINR } from '../utils/bookstoreLogic';
import { BookCard } from './BookCard';
import { BookCover } from './BookCover';

interface ComicsMangaPageProps {
  books: Book[];
  wishlist: string[];
  onSelectBook: (book: Book) => void;
  onAddToCart: (book: Book) => void;
  onAddSeriesBundle: (seriesBooks: Book[]) => void;
  onToggleWishlist: (bookId: string) => void;
}

type ComicFilter = 'All' | ComicSubgenre;

export function ComicsMangaPage({
  books,
  wishlist,
  onSelectBook,
  onAddToCart,
  onAddSeriesBundle,
  onToggleWishlist,
}: ComicsMangaPageProps) {
  const [activeSubgenre, setActiveSubgenre] = useState<ComicFilter>('All');

  const visualBooks = useMemo(
    () =>
      books.filter(
        (b) =>
          b.category === 'Comics & Manga' ||
          b.category === 'Graphic Novels' ||
          Boolean(b.comicSubgenre)
      ),
    [books]
  );

  const filteredBooks = useMemo(() => {
    if (activeSubgenre === 'All') return visualBooks;
    return visualBooks.filter((b) => b.comicSubgenre === activeSubgenre);
  }, [visualBooks, activeSubgenre]);

  const seriesGroups = useMemo(() => {
    const map = new Map<string, Book[]>();
    for (const book of visualBooks) {
      if (!book.seriesName) continue;
      const list = map.get(book.seriesName) ?? [];
      list.push(book);
      map.set(book.seriesName, list);
    }
    return Array.from(map.entries()).map(([name, items]) => ({
      name,
      volumes: [...items].sort((a, b) => (a.volumeNumber ?? 0) - (b.volumeNumber ?? 0)),
    }));
  }, [visualBooks]);

  const crossoverRecommendations = useMemo(
    () =>
      books
        .filter((b) => b.category === 'Science Fiction & Fantasy' || b.category === 'Mystery & Thriller')
        .slice(0, 4),
    [books]
  );

  return (
    <div>
      {/* Dark Ink Editorial Hero */}
      <section className="bg-[#1C1917] text-[#FBF8F3] border-b border-[#2E2925]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
          <p className="text-xs font-medium tracking-wider uppercase text-[#E4CFA8]">
            Reader&apos;s Paradise Visual Wing
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl font-semibold mt-2">
            Comics, Manga &amp; Graphic Novels
          </h1>
          <p className="mt-3 text-[#D6CFC7] max-w-2xl text-base leading-relaxed">
            Explore serialized Japanese manga collections, prestige superhero editions, and
            archival graphic novels. Apply promo code{' '}
            <strong className="text-[#E4CFA8]">MANGA20</strong> at checkout for 20% off every
            visual edition.
          </p>

          <div
            role="tablist"
            aria-label="Comics and manga collections"
            className="mt-8 flex flex-wrap gap-2"
          >
            {(
              [
                'All',
                'Manga Collection',
                'Superhero Comics',
                'Graphic Novel',
              ] as const
            ).map((tab) => (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={activeSubgenre === tab}
                onClick={() => setActiveSubgenre(tab)}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  activeSubgenre === tab
                    ? 'bg-[#7C2D36] text-[#FBF8F3]'
                    : 'bg-[#292522] text-[#D6CFC7] hover:bg-[#3A3531] hover:text-white'
                }`}
              >
                {tab === 'All' ? 'All Visual Editions' : `${tab}s`}
              </button>
            ))}
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-16">
        {/* Volume-wise Series Browser */}
        <section>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#7C2D36] mb-1">
            <Layers className="h-4 w-4" aria-hidden="true" />
            <span>Volume-Wise Browsing</span>
          </div>
          <h2 className="font-serif text-3xl font-semibold text-[#1C1917] mb-8">
            Popular Ongoing Series
          </h2>

          <div className="space-y-8">
            {seriesGroups.map((series) => {
              const bundlePrice = series.volumes.reduce((sum, v) => sum + v.price, 0);
              return (
                <div
                  key={series.name}
                  className="bg-white border border-[#E6DDD0] rounded-lg p-6 sm:p-8"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#E6DDD0]">
                    <div>
                      <h3 className="font-serif text-2xl font-semibold text-[#1C1917]">
                        {series.name}
                      </h3>
                      <p className="text-sm text-[#57534E] mt-1">
                        By {series.volumes[0]?.authorName} · {series.volumes.length} Volumes
                        available to order or pre-order
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onAddSeriesBundle(series.volumes)}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-[#1B4332] text-[#FBF8F3] text-sm font-semibold hover:bg-[#143326] transition-colors whitespace-nowrap self-start sm:self-auto cursor-pointer"
                    >
                      <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                      <span className="tabular-nums">
                        Add All {series.volumes.length} Volumes ({formatINR(bundlePrice)})
                      </span>
                    </button>
                  </div>

                  <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {series.volumes.map((vol) => (
                      <div
                        key={vol.id}
                        className="flex gap-4 items-start bg-[#FBF8F3] border border-[#E6DDD0] rounded-md p-4"
                      >
                        <button
                          type="button"
                          onClick={() => onSelectBook(vol)}
                          className="w-24 shrink-0 cursor-pointer"
                        >
                          <BookCover
                            title={vol.title}
                            authorName={vol.authorName}
                            category={vol.comicSubgenre ?? vol.category}
                            coverImage={vol.coverImage}
                            coverTheme={vol.coverTheme}
                            coverMotif={vol.coverMotif}
                            volumeNumber={vol.volumeNumber}
                            size="sm"
                          />
                        </button>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold text-[#7C2D36] tabular-nums">
                            Volume {vol.volumeNumber}
                            {vol.isPreOrder ? ` · Pre-Order (${vol.releaseDate})` : ''}
                          </p>
                          <button
                            type="button"
                            onClick={() => onSelectBook(vol)}
                            className="text-left font-serif text-base font-semibold text-[#1C1917] hover:text-[#1B4332] mt-0.5 line-clamp-2 cursor-pointer"
                          >
                            {vol.subtitle ?? vol.title}
                          </button>
                          <p className="text-xs text-[#57534E] mt-1 line-clamp-2">
                            {vol.description}
                          </p>
                          <div className="mt-3 flex items-center justify-between gap-2">
                            <span className="text-sm font-semibold tabular-nums text-[#1C1917]">
                              {formatINR(vol.price)}
                            </span>
                            <button
                              type="button"
                              onClick={() => onAddToCart(vol)}
                              className="text-xs font-semibold text-[#1B4332] hover:underline cursor-pointer"
                            >
                              {vol.isPreOrder ? 'Reserve Vol.' : '+ Add Volume'}
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Filtered Grid */}
        <section>
          <h2 className="font-serif text-3xl font-semibold text-[#1C1917] mb-6">
            {activeSubgenre === 'All' ? 'Complete Comics & Manga Shelf' : `${activeSubgenre}s`}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {filteredBooks.map((book) => (
              <BookCard
                key={book.id}
                book={book}
                isWishlisted={wishlist.includes(book.id)}
                onSelectBook={onSelectBook}
                onAddToCart={onAddToCart}
                onToggleWishlist={onToggleWishlist}
              />
            ))}
          </div>
        </section>

        {/* Series-Based Crossover Recommendations */}
        <section className="pt-10 border-t border-[#E6DDD0]">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#1B4332] mb-1">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Because You Enjoy Graphic Storytelling</span>
          </div>
          <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#1C1917] mb-6">
            Speculative &amp; Noir Novels Recommended for Manga Fans
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {crossoverRecommendations.map((book) => (
              <BookCard
                key={book.id}
                book={book}
                isWishlisted={wishlist.includes(book.id)}
                onSelectBook={onSelectBook}
                onAddToCart={onAddToCart}
                onToggleWishlist={onToggleWishlist}
              />
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
