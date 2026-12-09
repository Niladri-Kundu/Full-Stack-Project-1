import { useMemo } from 'react';
import { RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { BOOK_CATEGORIES, type Book, type BookCategory } from '../types/bookstore';
import {
  DEFAULT_FILTERS,
  filterAndSortBooks,
  type CatalogueFilters,
} from '../utils/bookstoreLogic';
import { BookCard } from './BookCard';

interface CataloguePageProps {
  books: Book[];
  filters: CatalogueFilters;
  wishlist: string[];
  onChangeFilters: (next: CatalogueFilters) => void;
  onSelectBook: (book: Book) => void;
  onAddToCart: (book: Book) => void;
  onToggleWishlist: (bookId: string) => void;
}

export function CataloguePage({
  books,
  filters,
  wishlist,
  onChangeFilters,
  onSelectBook,
  onAddToCart,
  onToggleWishlist,
}: CataloguePageProps) {
  const uniqueAuthors = useMemo(
    () => Array.from(new Set(books.map((b) => b.authorName))).sort(),
    [books]
  );
  const uniqueLanguages = useMemo(
    () => Array.from(new Set(books.map((b) => b.language))).sort(),
    [books]
  );
  const uniqueYears = useMemo(
    () =>
      Array.from(new Set(books.map((b) => b.publicationYear)))
        .filter((y) => y >= 2020)
        .sort((a, b) => b - a),
    [books]
  );

  const filteredBooks = useMemo(
    () => filterAndSortBooks(books, filters),
    [books, filters]
  );

  const hasActiveFilters =
    filters.query.trim() !== '' ||
    filters.category !== 'All' ||
    filters.author !== 'All' ||
    filters.language !== 'All' ||
    filters.minPrice !== null ||
    filters.maxPrice !== null ||
    filters.minRating > 0 ||
    filters.year !== 'All' ||
    filters.inStockOnly;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-8 border-b border-[#E6DDD0]">
        <div>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#1C1917]">
            {filters.category === 'All' ? 'Book Catalogue' : filters.category}
          </h1>
          <p className="mt-2 text-sm text-[#57534E] tabular-nums">
            Showing {filteredBooks.length} of {books.length} curated titles
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 sm:w-72">
            <label htmlFor="catalogue-search" className="sr-only">
              Search by title, author, ISBN, or keyword
            </label>
            <Search
              className="h-4 w-4 text-[#78716C] absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              id="catalogue-search"
              type="search"
              value={filters.query}
              onChange={(e) => onChangeFilters({ ...filters, query: e.target.value })}
              placeholder="Title, author, ISBN, keyword..."
              className="w-full pl-9 pr-3 py-2.5 rounded-md border border-[#E6DDD0] bg-white text-sm focus:border-[#1B4332] focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="catalogue-sort" className="text-xs font-medium text-[#57534E] whitespace-nowrap">
              Sort by
            </label>
            <select
              id="catalogue-sort"
              value={filters.sortBy}
              onChange={(e) =>
                onChangeFilters({
                  ...filters,
                  sortBy: e.target.value as CatalogueFilters['sortBy'],
                })
              }
              className="px-3 py-2.5 rounded-md border border-[#E6DDD0] bg-white text-sm text-[#1C1917] focus:border-[#1B4332] focus:outline-none"
            >
              <option value="popularity">Popularity</option>
              <option value="newest">Newest Arrivals</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="rating">Customer Ratings</option>
            </select>
          </div>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Sidebar Filters */}
        <aside
          aria-label="Catalogue filters"
          className="lg:col-span-3 bg-white border border-[#E6DDD0] rounded-lg p-5 space-y-5"
        >
          <div className="flex items-center justify-between">
            <div className="inline-flex items-center gap-2 text-sm font-semibold text-[#1C1917]">
              <SlidersHorizontal className="h-4 w-4 text-[#1B4332]" aria-hidden="true" />
              <span>Filter Shelves</span>
            </div>
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={() => onChangeFilters(DEFAULT_FILTERS)}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#7C2D36] hover:underline cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                <span>Reset</span>
              </button>
            ) : null}
          </div>

          {/* Genre */}
          <div>
            <label htmlFor="filter-genre" className="block text-xs font-semibold uppercase tracking-wider text-[#57534E] mb-1.5">
              Genre &amp; Category
            </label>
            <select
              id="filter-genre"
              value={filters.category}
              onChange={(e) =>
                onChangeFilters({
                  ...filters,
                  category: e.target.value as BookCategory | 'All',
                })
              }
              className="w-full px-3 py-2 rounded-md border border-[#E6DDD0] bg-[#FBF8F3] text-sm focus:border-[#1B4332] focus:outline-none"
            >
              <option value="All">All 15 Categories</option>
              {BOOK_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          {/* Author */}
          <div>
            <label htmlFor="filter-author" className="block text-xs font-semibold uppercase tracking-wider text-[#57534E] mb-1.5">
              Author
            </label>
            <select
              id="filter-author"
              value={filters.author}
              onChange={(e) => onChangeFilters({ ...filters, author: e.target.value })}
              className="w-full px-3 py-2 rounded-md border border-[#E6DDD0] bg-[#FBF8F3] text-sm focus:border-[#1B4332] focus:outline-none"
            >
              <option value="All">All Authors</option>
              {uniqueAuthors.map((author) => (
                <option key={author} value={author}>
                  {author}
                </option>
              ))}
            </select>
          </div>

          {/* Language */}
          <div>
            <label htmlFor="filter-language" className="block text-xs font-semibold uppercase tracking-wider text-[#57534E] mb-1.5">
              Language
            </label>
            <select
              id="filter-language"
              value={filters.language}
              onChange={(e) => onChangeFilters({ ...filters, language: e.target.value })}
              className="w-full px-3 py-2 rounded-md border border-[#E6DDD0] bg-[#FBF8F3] text-sm focus:border-[#1B4332] focus:outline-none"
            >
              <option value="All">All Languages</option>
              {uniqueLanguages.map((lang) => (
                <option key={lang} value={lang}>
                  {lang}
                </option>
              ))}
            </select>
          </div>

          {/* Price Range */}
          <div>
            <span className="block text-xs font-semibold uppercase tracking-wider text-[#57534E] mb-1.5">
              Price Range (₹)
            </span>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                min={0}
                aria-label="Minimum price in rupees"
                value={filters.minPrice ?? ''}
                onChange={(e) =>
                  onChangeFilters({
                    ...filters,
                    minPrice: e.target.value === '' ? null : Number(e.target.value),
                  })
                }
                placeholder="Min ₹"
                className="w-full px-2.5 py-2 rounded-md border border-[#E6DDD0] bg-[#FBF8F3] text-sm tabular-nums focus:border-[#1B4332] focus:outline-none"
              />
              <input
                type="number"
                min={0}
                aria-label="Maximum price in rupees"
                value={filters.maxPrice ?? ''}
                onChange={(e) =>
                  onChangeFilters({
                    ...filters,
                    maxPrice: e.target.value === '' ? null : Number(e.target.value),
                  })
                }
                placeholder="Max ₹"
                className="w-full px-2.5 py-2 rounded-md border border-[#E6DDD0] bg-[#FBF8F3] text-sm tabular-nums focus:border-[#1B4332] focus:outline-none"
              />
            </div>
          </div>

          {/* Minimum Rating */}
          <div>
            <label htmlFor="filter-rating" className="block text-xs font-semibold uppercase tracking-wider text-[#57534E] mb-1.5">
              Customer Rating
            </label>
            <select
              id="filter-rating"
              value={filters.minRating}
              onChange={(e) =>
                onChangeFilters({ ...filters, minRating: Number(e.target.value) })
              }
              className="w-full px-3 py-2 rounded-md border border-[#E6DDD0] bg-[#FBF8F3] text-sm focus:border-[#1B4332] focus:outline-none"
            >
              <option value={0}>Any Rating</option>
              <option value={4.8}>4.8 ★ &amp; above</option>
              <option value={4.5}>4.5 ★ &amp; above</option>
              <option value={4}>4.0 ★ &amp; above</option>
            </select>
          </div>

          {/* Publication Year */}
          <div>
            <label htmlFor="filter-year" className="block text-xs font-semibold uppercase tracking-wider text-[#57534E] mb-1.5">
              Publication Year
            </label>
            <select
              id="filter-year"
              value={filters.year}
              onChange={(e) => onChangeFilters({ ...filters, year: e.target.value })}
              className="w-full px-3 py-2 rounded-md border border-[#E6DDD0] bg-[#FBF8F3] text-sm focus:border-[#1B4332] focus:outline-none"
            >
              <option value="All">All Years</option>
              {uniqueYears.map((yr) => (
                <option key={yr} value={String(yr)}>
                  {yr}
                </option>
              ))}
              <option value="pre-2020">Before 2020</option>
            </select>
          </div>

          {/* Availability */}
          <label className="flex items-center gap-2.5 text-sm text-[#1C1917] pt-1 cursor-pointer">
            <input
              type="checkbox"
              checked={filters.inStockOnly}
              onChange={(e) =>
                onChangeFilters({ ...filters, inStockOnly: e.target.checked })
              }
              className="h-4 w-4 accent-[#1B4332] rounded"
            />
            <span>Available to order only</span>
          </label>
        </aside>

        {/* Books Grid */}
        <div className="lg:col-span-9">
          {filteredBooks.length === 0 ? (
            <div className="bg-white border border-[#E6DDD0] rounded-lg p-12 text-center">
              <h2 className="font-serif text-2xl font-semibold text-[#1C1917]">
                No books match your filters
              </h2>
              <p className="mt-2 text-sm text-[#57534E]">
                Try broadening your price range, clearing the search term, or exploring all genres.
              </p>
              <button
                type="button"
                onClick={() => onChangeFilters(DEFAULT_FILTERS)}
                className="mt-6 px-5 py-2.5 rounded-md bg-[#1B4332] text-[#FBF8F3] text-sm font-medium hover:bg-[#143326] cursor-pointer"
              >
                Reset All Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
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
          )}
        </div>
      </div>
    </div>
  );
}
