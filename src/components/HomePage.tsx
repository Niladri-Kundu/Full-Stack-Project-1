import { useState, type FormEvent } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  Gift,
  Mail,
  Search,
  Send,
  Sparkles,
  Truck,
  X,
} from 'lucide-react';
import {
  BOOK_CATEGORIES,
  type Book,
  type BookCategory,
  type CuratedList,
  type StoreBanners,
} from '../types/bookstore';
import { apiRequest } from '../utils/api';
import {
  formatINR,
  getDiscountPercent,
  getPersonalizedRecommendations,
} from '../utils/bookstoreLogic';
import { BookCard } from './BookCard';
import { BookCover } from './BookCover';
import type { ActivePage } from './Navbar';

const HERO_IMAGE =
  '/src/assets/images/hero_bookstore_sanctuary_1796795346198.jpg';

interface HomePageProps {
  books: Book[];
  curatedLists: CuratedList[];
  banners: StoreBanners;
  wishlist: string[];
  recentlyViewed: string[];
  onSelectBook: (book: Book) => void;
  onAddToCart: (book: Book) => void;
  onAddGiftCard: (amount: number, recipientEmail: string, message: string) => void;
  onToggleWishlist: (bookId: string) => void;
  onBrowseCategory: (category: BookCategory) => void;
  onSearchCatalogue: (query: string) => void;
  onNavigate: (page: ActivePage, sectionId?: string) => void;
}

type ShelfTab = 'featured' | 'new' | 'staff' | 'offers';

export function HomePage({
  books,
  curatedLists,
  banners,
  wishlist,
  recentlyViewed,
  onSelectBook,
  onAddToCart,
  onAddGiftCard,
  onToggleWishlist,
  onBrowseCategory,
  onSearchCatalogue,
  onNavigate,
}: HomePageProps) {
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [heroSearch, setHeroSearch] = useState('');
  const [activeTab, setActiveTab] = useState<ShelfTab>('featured');
  const [activeListId, setActiveListId] = useState<string>(curatedLists[0]?.id ?? '');

  // Gift card configurator
  const [giftAmount, setGiftAmount] = useState<number>(1000);
  const [giftEmail, setGiftEmail] = useState('');
  const [giftMessage, setGiftMessage] = useState('');
  const [giftFeedback, setGiftFeedback] = useState<string | null>(null);

  // Newsletter state
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterStatus, setNewsletterStatus] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [newsletterBusy, setNewsletterBusy] = useState(false);

  // Contact form state
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactSubject, setContactSubject] = useState('Book Recommendation Request');
  const [contactMessage, setContactMessage] = useState('');
  const [contactStatus, setContactStatus] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [contactBusy, setContactBusy] = useState(false);

  const featuredBooks = books
    .filter((b) => b.isFeatured || b.isBestseller)
    .slice(0, 8);
  const newAndUpcoming = books
    .filter((b) => b.isNewRelease || b.isPreOrder)
    .slice(0, 8);
  const staffAndTrending = books
    .filter((b) => b.isStaffPick || b.isTrending)
    .slice(0, 8);
  const specialOffers = [...books]
    .filter((b) => getDiscountPercent(b.originalPrice, b.price) >= 20)
    .sort(
      (a, b) =>
        getDiscountPercent(b.originalPrice, b.price) -
        getDiscountPercent(a.originalPrice, a.price)
    )
    .slice(0, 8);

  const tabBooks: Record<ShelfTab, Book[]> = {
    featured: featuredBooks,
    new: newAndUpcoming,
    staff: staffAndTrending,
    offers: specialOffers,
  };

  const comicSpotlight = books
    .filter((b) => b.category === 'Comics & Manga' || b.category === 'Graphic Novels')
    .slice(0, 4);

  const personalizedBooks = getPersonalizedRecommendations(
    books,
    recentlyViewed,
    wishlist,
    4
  );

  const selectedList =
    curatedLists.find((l) => l.id === activeListId) ?? curatedLists[0] ?? null;
  const selectedListBooks = selectedList
    ? selectedList.bookIds
        .map((id) => books.find((b) => b.id === id))
        .filter((b): b is Book => Boolean(b))
    : [];

  function handleHeroSearchSubmit(e: FormEvent) {
    e.preventDefault();
    onSearchCatalogue(heroSearch);
  }

  function handleGiftCardSubmit(e: FormEvent) {
    e.preventDefault();
    if (giftEmail.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(giftEmail.trim())) {
      setGiftFeedback('Please enter a valid recipient email address.');
      return;
    }
    onAddGiftCard(giftAmount, giftEmail.trim(), giftMessage.trim());
    setGiftFeedback(`Added ₹${giftAmount.toLocaleString('en-IN')} E-Gift Card to your bag.`);
    setGiftEmail('');
    setGiftMessage('');
  }

  async function handleNewsletterSubmit(e: FormEvent) {
    e.preventDefault();
    setNewsletterBusy(true);
    setNewsletterStatus(null);
    try {
      const res = await apiRequest<{ message: string }>('/api/newsletter', {
        method: 'POST',
        body: { email: newsletterEmail },
      });
      setNewsletterStatus({ type: 'success', text: res.message });
      setNewsletterEmail('');
    } catch (err) {
      setNewsletterStatus({
        type: 'error',
        text: err instanceof Error ? err.message : 'Subscription failed.',
      });
    } finally {
      setNewsletterBusy(false);
    }
  }

  async function handleContactSubmit(e: FormEvent) {
    e.preventDefault();
    setContactBusy(true);
    setContactStatus(null);
    try {
      const res = await apiRequest<{ message: string }>('/api/contact', {
        method: 'POST',
        body: {
          name: contactName,
          email: contactEmail,
          subject: contactSubject,
          message: contactMessage,
        },
      });
      setContactStatus({ type: 'success', text: res.message });
      setContactName('');
      setContactEmail('');
      setContactMessage('');
    } catch (err) {
      setContactStatus({
        type: 'error',
        text: err instanceof Error ? err.message : 'Could not send message.',
      });
    } finally {
      setContactBusy(false);
    }
  }

  return (
    <div>
      {/* Slim Dismissible Announcement Strip */}
      {!bannerDismissed && banners.announcement ? (
        <div className="bg-[#1B4332] text-[#FBF8F3] text-xs py-2 px-4">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
            <p className="mx-auto text-center truncate">{banners.announcement}</p>
            <button
              type="button"
              onClick={() => setBannerDismissed(true)}
              aria-label="Dismiss announcement"
              className="text-[#FBF8F3]/80 hover:text-white shrink-0 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      ) : null}

      {/* Hero Section (Full-bleed Bookstore Photograph + Warm Gradient Scrim) */}
      <section
        id="hero"
        className="relative overflow-hidden bg-[#162920] text-[#FBF8F3]"
      >
        <img
          src={HERO_IMAGE}
          alt="Warm sunlit oak shelves inside Reader's Paradise independent bookshop"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover object-center opacity-50"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(120deg, rgba(18, 42, 32, 0.90) 0%, rgba(27, 67, 50, 0.78) 48%, rgba(68, 26, 33, 0.72) 100%)',
          }}
          aria-hidden="true"
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 sm:py-28 lg:py-32">
          <div className="max-w-2xl">
            <p className="text-xs sm:text-sm font-medium tracking-wider uppercase text-[#E4CFA8] mb-4">
              {banners.heroEyebrow}
            </p>
            <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-tight leading-[1.08] text-[#FBF8F3]">
              {banners.heroHeadline}
            </h1>
            <p className="mt-5 text-base sm:text-lg text-[#F3ECE1]/90 leading-relaxed max-w-xl">
              {banners.heroTagline}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => onNavigate('catalogue')}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-md bg-[#FBF8F3] text-[#1B4332] text-sm sm:text-base font-semibold hover:bg-[#F3ECE1] transition-colors whitespace-nowrap cursor-pointer shadow-sm"
              >
                <span>{banners.heroCtaLabel}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('comics')}
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-md border border-[#FBF8F3]/40 text-[#FBF8F3] text-sm sm:text-base font-medium hover:bg-[#FBF8F3]/10 transition-colors whitespace-nowrap cursor-pointer"
              >
                <span>Comics &amp; Manga Room</span>
              </button>
            </div>

            {/* Instant Search Bar */}
            <form
              onSubmit={handleHeroSearchSubmit}
              className="mt-8 max-w-xl flex items-center bg-[#FBF8F3] rounded-md p-1.5 shadow-lg"
            >
              <label htmlFor="hero-book-search" className="sr-only">
                Search books by title, author, or ISBN
              </label>
              <Search className="h-4 w-4 text-[#57534E] ml-3 shrink-0" aria-hidden="true" />
              <input
                id="hero-book-search"
                type="search"
                value={heroSearch}
                onChange={(e) => setHeroSearch(e.target.value)}
                placeholder="Search by title, author, ISBN, or genre..."
                className="w-full px-3 py-2 text-sm text-[#1C1917] bg-transparent placeholder:text-[#78716C] focus:outline-none"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded bg-[#1B4332] text-[#FBF8F3] text-sm font-medium hover:bg-[#143326] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Search
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* Features Section (4 Bookstore Feature Cards) */}
      <section id="features" className="py-16 sm:py-20 border-b border-[#E6DDD0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-10">
            <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#1C1917]">
              Crafted for Unhurried Discovery
            </h2>
            <p className="mt-3 text-[#57534E] text-base leading-relaxed">
              Every shelf at Reader&apos;s Paradise pairs independent bookshop curation with
              fast, reliable nationwide delivery.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                icon: BookOpen,
                title: '15 Curated Genres',
                desc: 'From literary fiction and philosophy to Japanese manga volumes, academic texts, and collector poetry.',
              },
              {
                icon: Truck,
                title: '24-Hour Dispatch & Tracking',
                desc: 'Protective archival packaging, complimentary delivery above ₹799, and transparent order tracking.',
              },
              {
                icon: Award,
                title: 'Bookseller Notes & Reviews',
                desc: 'Verified reader ratings, full author biographies, and genuine editorial picks—never algorithmic clutter.',
              },
              {
                icon: Gift,
                title: 'Pre-Orders & Gift Editions',
                desc: 'Reserve upcoming collector printings early or send instant Reader’s Paradise e-gift cards.',
              },
            ].map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.title}
                  className="bg-white border border-[#E6DDD0] rounded-lg p-6 transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-sm"
                >
                  <div className="h-10 w-10 rounded-md bg-[#F3ECE1] text-[#1B4332] flex items-center justify-center mb-4">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="font-serif text-xl font-semibold text-[#1C1917]">
                    {feat.title}
                  </h3>
                  <p className="mt-2 text-sm text-[#57534E] leading-relaxed">{feat.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Curated Tables: Tabbed Featured / New Releases / Staff Picks / Special Offers */}
      <section className="py-16 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
            <div className="min-w-0">
              <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#1C1917]">
                {banners.featuredCollectionTitle}
              </h2>
              <p className="mt-2 text-[#57534E] max-w-lg">
                {banners.featuredCollectionSubtitle}
              </p>
            </div>

            <div
              role="tablist"
              aria-label="Bookstore collections"
              className="flex flex-wrap lg:flex-nowrap shrink-0 items-center gap-1 p-1 bg-[#F3ECE1] rounded-lg self-start lg:self-auto"
            >
              {(
                [
                  { id: 'featured', label: 'Featured & Bestsellers' },
                  { id: 'new', label: 'New & Pre-Orders' },
                  { id: 'staff', label: 'Staff Picks' },
                  { id: 'offers', label: 'Special Offers' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3 py-2 rounded-md text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeTab === tab.id
                      ? 'bg-[#1B4332] text-[#FBF8F3]'
                      : 'text-[#44403C] hover:text-[#1C1917]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {tabBooks[activeTab].map((book) => (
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

          <div className="mt-10 flex flex-col sm:flex-row items-center justify-between gap-4 pt-6 border-t border-[#E6DDD0]">
            <p className="text-sm text-[#57534E]">
              <strong className="font-semibold text-[#7C2D36]">{banners.seasonalOfferHeadline}</strong>
            </p>
            <button
              type="button"
              onClick={() => onNavigate('catalogue')}
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#1B4332] hover:underline whitespace-nowrap cursor-pointer"
            >
              <span>View all {books.length} books in catalogue</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      {/* Explore by Genre (All 15 Requested Categories) */}
      <section className="py-16 bg-[#F3ECE1]/65 border-y border-[#E6DDD0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="font-serif text-3xl font-semibold text-[#1C1917]">
                Explore by Genre
              </h2>
              <p className="mt-2 text-sm sm:text-base text-[#57534E]">
                Step directly into any of our fifteen curated reading rooms.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('catalogue')}
              className="text-sm font-medium text-[#1B4332] hover:underline self-start sm:self-auto cursor-pointer"
            >
              Browse complete index
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {BOOK_CATEGORIES.map((category) => {
              const count = books.filter((b) => b.category === category).length;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => onBrowseCategory(category)}
                  className="text-left bg-[#FBF8F3] hover:bg-white border border-[#E6DDD0] hover:border-[#1B4332] rounded-md p-4 transition-all group cursor-pointer"
                >
                  <p className="font-serif text-base font-semibold text-[#1C1917] group-hover:text-[#1B4332] leading-snug">
                    {category}
                  </p>
                  <p className="mt-1 text-xs text-[#57534E] tabular-nums">
                    {count} {count === 1 ? 'edition' : 'editions'}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Dedicated Comics, Manga & Graphic Novels Spotlight */}
      <section className="py-16 sm:py-20 bg-[#1F1C1A] text-[#FBF8F3]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
            <div className="max-w-2xl">
              <p className="text-xs font-medium tracking-wider uppercase text-[#E4CFA8] mb-2">
                Dedicated Visual Storytelling Wing
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#FBF8F3]">
                Comics, Manga &amp; Graphic Novels
              </h2>
              <p className="mt-3 text-[#D6CFC7] leading-relaxed">
                Volume-wise manga arcs, collector art-deco superhero runs, and archival graphic
                memoirs. Enjoy 20% off with code <span className="font-semibold text-[#E4CFA8]">MANGA20</span>.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('comics')}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-md bg-[#FBF8F3] text-[#1C1917] text-sm font-semibold hover:bg-[#E4CFA8] transition-colors whitespace-nowrap self-start md:self-auto cursor-pointer"
            >
              <span>Enter Comics &amp; Manga Room</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {comicSpotlight.map((book) => (
              <div
                key={book.id}
                className="bg-[#292522] border border-[#3C3632] rounded-lg p-4 flex flex-col"
              >
                <button
                  type="button"
                  onClick={() => onSelectBook(book)}
                  className="w-full max-w-[180px] mx-auto block mb-4 transition-transform duration-200 hover:scale-[1.02] cursor-pointer"
                >
                  <BookCover
                    title={book.title}
                    authorName={book.authorName}
                    category={book.comicSubgenre ?? book.category}
                    coverImage={book.coverImage}
                    coverTheme={book.coverTheme}
                    coverMotif={book.coverMotif}
                    volumeNumber={book.volumeNumber}
                  />
                </button>
                <p className="text-xs text-[#D8C39E]">
                  {book.comicSubgenre ?? book.category}
                  {book.volumeNumber ? ` · Vol. ${book.volumeNumber}` : ''}
                </p>
                <button
                  type="button"
                  onClick={() => onSelectBook(book)}
                  className="text-left font-serif text-lg font-semibold text-[#FBF8F3] hover:text-[#E4CFA8] mt-1 line-clamp-2 cursor-pointer"
                >
                  {book.title}
                </button>
                <p className="text-xs text-[#A8A29E] mt-1">{book.authorName}</p>
                <div className="mt-auto pt-4 flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold tabular-nums text-[#FBF8F3]">
                    {formatINR(book.price)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onAddToCart(book)}
                    className="px-3 py-1.5 rounded bg-[#7C2D36] text-[#FBF8F3] text-xs font-medium hover:bg-[#933641] transition-colors cursor-pointer"
                  >
                    {book.isPreOrder ? 'Pre-Order' : 'Add to Bag'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Curated Reading Lists + Personalized "Books You May Like" + Gift Cards */}
      <section id="curated-lists" className="py-16 sm:py-20 border-b border-[#E6DDD0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
          {/* Curated Reading Lists */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-4 space-y-3">
              <p className="text-xs font-medium tracking-wider uppercase text-[#7C2D36]">
                Curated Reading Lists
              </p>
              <h2 className="font-serif text-3xl font-semibold text-[#1C1917]">
                Seasonal Shelves by Our Booksellers
              </h2>
              <p className="text-sm text-[#57534E] leading-relaxed">
                Handpicked trios organized around mood, craft, and season.
              </p>
              <div className="pt-2 space-y-2">
                {curatedLists.map((list) => (
                  <button
                    key={list.id}
                    type="button"
                    onClick={() => setActiveListId(list.id)}
                    className={`w-full text-left p-4 rounded-md border transition-colors cursor-pointer ${
                      selectedList?.id === list.id
                        ? 'bg-white border-[#1B4332]'
                        : 'bg-[#F3ECE1]/50 border-[#E6DDD0] hover:bg-white'
                    }`}
                  >
                    <p className="font-serif text-base font-semibold text-[#1C1917]">
                      {list.title}
                    </p>
                    <p className="text-xs text-[#57534E] mt-0.5">
                      {list.curator} · {list.season}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            <div className="lg:col-span-8 bg-white border border-[#E6DDD0] rounded-lg p-6 sm:p-8">
              {selectedList ? (
                <>
                  <div className="mb-6">
                    <h3 className="font-serif text-2xl font-semibold text-[#1C1917]">
                      {selectedList.title}
                    </h3>
                    <p className="mt-1 text-sm text-[#57534E]">{selectedList.description}</p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                    {selectedListBooks.map((book) => (
                      <div key={book.id} className="flex flex-col">
                        <button
                          type="button"
                          onClick={() => onSelectBook(book)}
                          className="w-full max-w-[160px] mx-auto block mb-3 cursor-pointer"
                        >
                          <BookCover
                            title={book.title}
                            authorName={book.authorName}
                            category={book.category}
                            coverImage={book.coverImage}
                            coverTheme={book.coverTheme}
                            coverMotif={book.coverMotif}
                          />
                        </button>
                        <button
                          type="button"
                          onClick={() => onSelectBook(book)}
                          className="text-left font-serif text-base font-semibold text-[#1C1917] hover:text-[#1B4332] line-clamp-2 cursor-pointer"
                        >
                          {book.title}
                        </button>
                        <p className="text-xs text-[#57534E] mt-0.5">{book.authorName}</p>
                        <div className="mt-auto pt-3 flex items-center justify-between">
                          <span className="text-sm font-semibold tabular-nums">
                            {formatINR(book.price)}
                          </span>
                          <button
                            type="button"
                            onClick={() => onAddToCart(book)}
                            className="text-xs font-semibold text-[#1B4332] hover:underline cursor-pointer"
                          >
                            + Add
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              ) : null}
            </div>
          </div>

          {/* Personalized "Books You May Like" */}
          <div>
            <div className="flex items-center justify-between gap-4 mb-6">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1B4332] mb-1">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {recentlyViewed.length > 0 || wishlist.length > 0
                      ? 'Tailored to your browsing & wishlist'
                      : 'Monthly Reader Favorites'}
                  </span>
                </div>
                <h2 className="font-serif text-3xl font-semibold text-[#1C1917]">
                  Books You May Like
                </h2>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {personalizedBooks.map((book) => (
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
          </div>

          {/* Digital Gift Cards Configurator */}
          <div
            id="gift-cards"
            className="bg-[#F3ECE1] border border-[#E6DDD0] rounded-lg p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center"
          >
            <div className="lg:col-span-6">
              <p className="text-xs font-medium tracking-wider uppercase text-[#7C2D36] mb-2">
                Gift a Reading Sanctuary
              </p>
              <h2 className="font-serif text-3xl font-semibold text-[#1C1917]">
                Reader&apos;s Paradise Gift Cards
              </h2>
              <p className="mt-3 text-sm sm:text-base text-[#44403C] leading-relaxed">
                Unsure which title is already on their shelf? Send an instant digital gift card
                redeemable across all hardcover, paperback, e-book, and collector manga editions.
              </p>
              <div className="mt-6 bg-gradient-to-br from-[#1B4332] to-[#122D21] text-[#FBF8F3] rounded-lg p-6 max-w-sm border border-[#D8C39E]/30 shadow-md">
                <div className="flex items-center justify-between text-xs text-[#D8C39E]">
                  <span>Reader&apos;s Paradise</span>
                  <span>Digital Voucher</span>
                </div>
                <p className="font-serif text-3xl font-semibold mt-6 tabular-nums">
                  {formatINR(giftAmount)}
                </p>
                <p className="text-xs text-[#F3ECE1]/80 mt-2">
                  Valid online · Never expires · Instant delivery
                </p>
              </div>
            </div>

            <form onSubmit={handleGiftCardSubmit} className="lg:col-span-6 bg-white border border-[#E6DDD0] rounded-lg p-6 space-y-4">
              <div>
                <span className="block text-sm font-medium text-[#1C1917] mb-2">
                  Select Gift Value
                </span>
                <div className="grid grid-cols-4 gap-2">
                  {[500, 1000, 2000, 5000].map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setGiftAmount(val)}
                      className={`py-2.5 rounded-md text-sm font-semibold tabular-nums border transition-colors cursor-pointer ${
                        giftAmount === val
                          ? 'bg-[#1B4332] text-[#FBF8F3] border-[#1B4332]'
                          : 'bg-[#FBF8F3] text-[#1C1917] border-[#E6DDD0] hover:border-[#1B4332]'
                      }`}
                    >
                      {formatINR(val)}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="gift-recipient-email" className="block text-sm font-medium text-[#1C1917] mb-1">
                  Recipient Email (Optional)
                </label>
                <input
                  id="gift-recipient-email"
                  type="email"
                  value={giftEmail}
                  onChange={(e) => setGiftEmail(e.target.value)}
                  placeholder="friend@example.com"
                  className="w-full px-3.5 py-2.5 rounded-md border border-[#E6DDD0] bg-[#FBF8F3] text-sm focus:border-[#1B4332] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="gift-note" className="block text-sm font-medium text-[#1C1917] mb-1">
                  Personal Inscription (Optional)
                </label>
                <input
                  id="gift-note"
                  type="text"
                  maxLength={140}
                  value={giftMessage}
                  onChange={(e) => setGiftMessage(e.target.value)}
                  placeholder="Happy birthday—may this open a wonderful new world!"
                  className="w-full px-3.5 py-2.5 rounded-md border border-[#E6DDD0] bg-[#FBF8F3] text-sm focus:border-[#1B4332] focus:outline-none"
                />
              </div>

              {giftFeedback ? (
                <p className="text-xs font-medium text-[#1B4332]">{giftFeedback}</p>
              ) : null}

              <button
                type="submit"
                className="w-full py-3 px-5 rounded-md bg-[#1B4332] text-[#FBF8F3] text-sm font-semibold hover:bg-[#143326] transition-colors cursor-pointer"
              >
                Add {formatINR(giftAmount)} Gift Card to Bag
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* Newsletter & Contact Section */}
      <section id="contact" className="py-16 sm:py-20 bg-[#FBF8F3]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10">
          {/* Newsletter */}
          <div className="lg:col-span-5 bg-[#1B4332] text-[#FBF8F3] rounded-lg p-8 flex flex-col justify-between">
            <div>
              <Mail className="h-6 w-6 text-[#D8C39E] mb-4" aria-hidden="true" />
              <h2 className="font-serif text-3xl font-semibold">
                The Sunday Reading Letter
              </h2>
              <p className="mt-3 text-sm text-[#F3ECE1]/85 leading-relaxed">
                Join readers receiving our fortnightly dispatch of newly arrived paperbacks,
                pre-order alerts, manga restocks, and an instant 15% welcome code.
              </p>
            </div>

            <form onSubmit={handleNewsletterSubmit} className="mt-8 space-y-3">
              <label htmlFor="newsletter-email" className="sr-only">
                Email address for newsletter
              </label>
              <input
                id="newsletter-email"
                type="email"
                required
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                placeholder="Enter your email address"
                className="w-full px-4 py-3 rounded-md bg-[#FBF8F3] text-[#1C1917] text-sm placeholder:text-[#78716C] focus:outline-none"
              />
              <button
                type="submit"
                disabled={newsletterBusy}
                className="w-full py-3 px-5 rounded-md bg-[#D8C39E] text-[#1C1917] text-sm font-semibold hover:bg-[#E5D3B3] transition-colors cursor-pointer disabled:opacity-60"
              >
                {newsletterBusy ? 'Subscribing...' : 'Subscribe & Get READER15'}
              </button>
              {newsletterStatus ? (
                <p
                  className={`text-xs pt-1 ${
                    newsletterStatus.type === 'success' ? 'text-[#D8C39E]' : 'text-red-200'
                  }`}
                >
                  {newsletterStatus.text}
                </p>
              ) : null}
            </form>
          </div>

          {/* Contact Booksellers */}
          <div className="lg:col-span-7 bg-white border border-[#E6DDD0] rounded-lg p-8">
            <h2 className="font-serif text-3xl font-semibold text-[#1C1917]">
              Write to Our Booksellers
            </h2>
            <p className="mt-2 text-sm text-[#57534E]">
              Looking for a rare edition, school/library bulk pricing, or a personalized reading
              suggestion? Send us a note.
            </p>

            <form onSubmit={handleContactSubmit} className="mt-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="contact-name" className="block text-sm font-medium text-[#1C1917] mb-1">
                    Your Name
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    required
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    placeholder="Aarav Mehta"
                    className="w-full px-3.5 py-2.5 rounded-md border border-[#E6DDD0] bg-[#FBF8F3] text-sm focus:border-[#1B4332] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="contact-email" className="block text-sm font-medium text-[#1C1917] mb-1">
                    Email Address
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    required
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    placeholder="aarav@example.com"
                    className="w-full px-3.5 py-2.5 rounded-md border border-[#E6DDD0] bg-[#FBF8F3] text-sm focus:border-[#1B4332] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="contact-subject" className="block text-sm font-medium text-[#1C1917] mb-1">
                  Topic
                </label>
                <select
                  id="contact-subject"
                  value={contactSubject}
                  onChange={(e) => setContactSubject(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-md border border-[#E6DDD0] bg-[#FBF8F3] text-sm focus:border-[#1B4332] focus:outline-none"
                >
                  <option>Book Recommendation Request</option>
                  <option>Order &amp; Delivery Inquiry</option>
                  <option>Bulk / Institutional Order</option>
                  <option>Author Event or Publishing</option>
                </select>
              </div>

              <div>
                <label htmlFor="contact-message" className="block text-sm font-medium text-[#1C1917] mb-1">
                  Message
                </label>
                <textarea
                  id="contact-message"
                  rows={3}
                  required
                  value={contactMessage}
                  onChange={(e) => setContactMessage(e.target.value)}
                  placeholder="Tell us what you love reading or how we can help..."
                  className="w-full px-3.5 py-2.5 rounded-md border border-[#E6DDD0] bg-[#FBF8F3] text-sm focus:border-[#1B4332] focus:outline-none"
                />
              </div>

              {contactStatus ? (
                <p
                  className={`text-sm font-medium ${
                    contactStatus.type === 'success' ? 'text-[#1B4332]' : 'text-[#7C2D36]'
                  }`}
                >
                  {contactStatus.text}
                </p>
              ) : null}

              <button
                type="submit"
                disabled={contactBusy}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-md bg-[#1B4332] text-[#FBF8F3] text-sm font-semibold hover:bg-[#143326] transition-colors cursor-pointer disabled:opacity-60"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
                <span>{contactBusy ? 'Sending...' : 'Send Message'}</span>
              </button>
            </form>
          </div>
        </div>
      </section>
    </div>
  );
}
