import { useCallback, useEffect, useState } from 'react';
import type {
  Author,
  Book,
  BookCategory,
  BookFormat,
  BookReview,
  CartItem,
  CuratedList,
  Order,
  StoreBanners,
  UserProfile,
} from './types/bookstore';
import { apiRequest } from './utils/api';
import {
  DEFAULT_FILTERS,
  getFormatPrice,
  type CatalogueFilters,
} from './utils/bookstoreLogic';
import { Navbar, type ActivePage } from './components/Navbar';
import { Footer } from './components/Footer';
import { HomePage } from './components/HomePage';
import { CataloguePage } from './components/CataloguePage';
import { BookDetailPage } from './components/BookDetailPage';
import { ComicsMangaPage } from './components/ComicsMangaPage';
import { CartCheckoutDrawer } from './components/CartCheckoutDrawer';
import { OrderTrackerModal } from './components/OrderTrackerModal';
import { AccountPage } from './components/AccountPage';
import { AdminDashboardPage } from './components/AdminDashboardPage';

const DEFAULT_BANNERS: StoreBanners = {
  announcement: 'Complimentary delivery across India on orders over ₹799 · Use READER15 for 15% off',
  heroEyebrow: 'Independent Online Bookshop · Est. 2021',
  heroHeadline: 'Every Book Opens a New World.',
  heroTagline:
    'Discover hand-curated literary fiction, timeless non-fiction, collector manga, and graphic novels—wrapped with care and delivered to your reading chair.',
  heroCtaLabel: 'Explore the Catalogue',
  featuredCollectionTitle: 'From Our Curated Tables',
  featuredCollectionSubtitle:
    'Browse this month’s bestsellers, freshly printed arrivals, staff picks, and seasonal savings.',
  seasonalOfferHeadline: 'Winter Reading Festival — Save up to 30% + extra 15% with READER15',
  seasonalOfferCode: 'READER15',
};

function readLocalArray<T>(key: string): T[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [books, setBooks] = useState<Book[]>([]);
  const [authors, setAuthors] = useState<Author[]>([]);
  const [reviews, setReviews] = useState<BookReview[]>([]);
  const [curatedLists, setCuratedLists] = useState<CuratedList[]>([]);
  const [banners, setBanners] = useState<StoreBanners>(DEFAULT_BANNERS);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Navigation & UI state
  const [activePage, setActivePage] = useState<ActivePage>('home');
  const [selectedBookId, setSelectedBookId] = useState<string | null>(null);
  const [filters, setFilters] = useState<CatalogueFilters>(DEFAULT_FILTERS);
  const [cartOpen, setCartOpen] = useState(false);
  const [cartInitialStep, setCartInitialStep] = useState<'bag' | 'checkout'>('bag');
  const [trackerOpen, setTrackerOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Client shopping bag, guest wishlist, and recently viewed (non-sensitive preferences only)
  const [cart, setCart] = useState<CartItem[]>(() => readLocalArray<CartItem>('rp_cart_v1'));
  const [guestWishlist, setGuestWishlist] = useState<string[]>(() =>
    readLocalArray<string>('rp_wishlist_v1')
  );
  const [recentlyViewed, setRecentlyViewed] = useState<string[]>(() =>
    readLocalArray<string>('rp_recent_v1')
  );

  // Auth tokens kept strictly in React memory (never persisted to localStorage)
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [userOrders, setUserOrders] = useState<Order[]>([]);
  const [userReviews, setUserReviews] = useState<BookReview[]>([]);
  const [adminToken, setAdminToken] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem('rp_cart_v1', JSON.stringify(cart));
    } catch {
      // ignore storage quota errors
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem('rp_wishlist_v1', JSON.stringify(guestWishlist));
    } catch {
      // ignore
    }
  }, [guestWishlist]);

  useEffect(() => {
    try {
      localStorage.setItem('rp_recent_v1', JSON.stringify(recentlyViewed));
    } catch {
      // ignore
    }
  }, [recentlyViewed]);

  const showToast = useCallback((message: string) => {
    setToast(message);
    setTimeout(() => {
      setToast((current) => (current === message ? null : current));
    }, 3000);
  }, []);

  useEffect(() => {
    apiRequest<{
      books: Book[];
      authors: Author[];
      reviews: BookReview[];
      curatedLists: CuratedList[];
      banners: StoreBanners;
    }>('/api/bootstrap')
      .then((data) => {
        setBooks(data.books);
        setAuthors(data.authors);
        setReviews(data.reviews);
        setCuratedLists(data.curatedLists);
        setBanners(data.banners);
      })
      .catch((err) => {
        setLoadError(err instanceof Error ? err.message : 'Unable to load bookstore catalogue.');
      })
      .finally(() => setLoading(false));
  }, []);

  const refreshAccountDetails = useCallback(async (token: string) => {
    try {
      const res = await apiRequest<{
        user: UserProfile;
        orders: Order[];
        reviews: BookReview[];
      }>('/api/auth/me', { token });
      setUser(res.user);
      setUserOrders(res.orders);
      setUserReviews(res.reviews);
    } catch {
      setAuthToken(null);
      setUser(null);
    }
  }, []);

  const activeWishlist = user ? user.wishlist : guestWishlist;
  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  function handleNavigate(page: ActivePage, sectionId?: string) {
    setActivePage(page);
    if (sectionId) {
      setTimeout(() => {
        const el = document.getElementById(sectionId);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  function handleSelectBook(book: Book) {
    setSelectedBookId(book.id);
    setActivePage('book-detail');
    setRecentlyViewed((prev) => [book.id, ...prev.filter((id) => id !== book.id)].slice(0, 10));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleBrowseCategory(category: BookCategory) {
    setFilters({ ...DEFAULT_FILTERS, category });
    setActivePage('catalogue');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleSearchCatalogue(query: string) {
    setFilters({ ...DEFAULT_FILTERS, query });
    setActivePage('catalogue');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function addBookToCart(book: Book, format?: BookFormat, quantity = 1, openCheckout = false) {
    const chosenFormat = format ?? book.formats[0] ?? 'Paperback';
    const unitPrice = getFormatPrice(book.price, chosenFormat);
    const originalUnitPrice = getFormatPrice(book.originalPrice, chosenFormat);

    setCart((prev) => {
      const idx = prev.findIndex(
        (i) => i.bookId === book.id && i.format === chosenFormat
      );
      if (idx >= 0) {
        const updated = [...prev];
        updated[idx] = {
          ...updated[idx],
          quantity: Math.min(20, updated[idx].quantity + quantity),
        };
        return updated;
      }
      return [
        ...prev,
        {
          bookId: book.id,
          title: book.title,
          authorName: book.authorName,
          format: chosenFormat,
          unitPrice,
          originalUnitPrice,
          quantity,
          coverImage: book.coverImage,
          coverTheme: book.coverTheme,
          coverMotif: book.coverMotif,
          category: book.category,
        },
      ];
    });

    if (openCheckout) {
      setCartInitialStep('checkout');
      setCartOpen(true);
    } else {
      showToast(`Added "${book.title}" (${chosenFormat}) to your bag.`);
    }
  }

  function handleAddSeriesBundle(seriesBooks: Book[]) {
    for (const book of seriesBooks) {
      addBookToCart(book, book.formats[0] ?? 'Paperback', 1, false);
    }
    showToast(`Added all ${seriesBooks.length} volumes to your bag.`);
    setCartInitialStep('bag');
    setCartOpen(true);
  }

  function handleAddGiftCard(amount: number, recipientEmail: string, message: string) {
    const giftId = `gift-${amount}`;
    setCart((prev) => {
      const idx = prev.findIndex((i) => i.bookId === giftId);
      if (idx >= 0) {
        const updated = [...prev];
        updated[idx] = { ...updated[idx], quantity: updated[idx].quantity + 1 };
        return updated;
      }
      return [
        ...prev,
        {
          bookId: giftId,
          title: `Reader's Paradise E-Gift Card (₹${amount})`,
          authorName: "Reader's Paradise",
          format: 'E-book',
          unitPrice: amount,
          originalUnitPrice: amount,
          quantity: 1,
          coverTheme: 'forest',
          coverMotif: 'quill',
          category: 'Fiction',
          isGiftCard: true,
          giftRecipientEmail: recipientEmail || undefined,
          giftMessage: message || undefined,
        },
      ];
    });
    showToast(`Added ₹${amount.toLocaleString('en-IN')} Gift Card to your bag.`);
  }

  function handleUpdateCartQty(bookId: string, format: BookFormat, qty: number) {
    if (qty <= 0) {
      setCart((prev) => prev.filter((i) => !(i.bookId === bookId && i.format === format)));
      return;
    }
    setCart((prev) =>
      prev.map((i) =>
        i.bookId === bookId && i.format === format
          ? { ...i, quantity: Math.min(20, qty) }
          : i
      )
    );
  }

  function handleRemoveCartItem(bookId: string, format: BookFormat) {
    setCart((prev) => prev.filter((i) => !(i.bookId === bookId && i.format === format)));
  }

  async function handleToggleWishlist(bookId: string) {
    if (user && authToken) {
      try {
        const res = await apiRequest<{ user: UserProfile }>(
          `/api/auth/wishlist/${bookId}`,
          { method: 'POST', token: authToken }
        );
        setUser(res.user);
        const saved = res.user.wishlist.includes(bookId);
        showToast(saved ? 'Saved to your wishlist.' : 'Removed from your wishlist.');
        return;
      } catch {
        // fallback toast
      }
    }
    setGuestWishlist((prev) => {
      const exists = prev.includes(bookId);
      showToast(exists ? 'Removed from your wishlist.' : 'Saved to your wishlist.');
      return exists ? prev.filter((id) => id !== bookId) : [...prev, bookId];
    });
  }

  function handleOrderCompleted(order: Order, updatedBooks: Book[]) {
    setBooks(updatedBooks);
    setCart([]);
    if (authToken) {
      refreshAccountDetails(authToken);
    }
    showToast(`Order ${order.orderNumber} confirmed!`);
  }

  const selectedBook = books.find((b) => b.id === selectedBookId) ?? books[0] ?? null;

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF8F3] text-[#1C1917]">
      <Navbar
        activePage={activePage}
        cartCount={cartCount}
        user={user}
        onNavigate={handleNavigate}
        onOpenCart={() => {
          setCartInitialStep('bag');
          setCartOpen(true);
        }}
        onOpenOrderTracker={() => setTrackerOpen(true)}
      />

      <main className="flex-1">
        {loading ? (
          <div className="max-w-7xl mx-auto px-4 py-24 text-center">
            <p className="font-serif text-2xl text-[#1C1917]">
              Opening Reader&apos;s Paradise...
            </p>
          </div>
        ) : loadError ? (
          <div className="max-w-xl mx-auto px-4 py-24 text-center">
            <h1 className="font-serif text-3xl font-semibold text-[#1C1917]">
              Could not reach the bookshop catalogue
            </h1>
            <p className="mt-2 text-sm text-[#57534E]">{loadError}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 px-5 py-2.5 rounded-md bg-[#1B4332] text-[#FBF8F3] text-sm font-semibold cursor-pointer"
            >
              Retry
            </button>
          </div>
        ) : activePage === 'home' ? (
          <HomePage
            books={books}
            curatedLists={curatedLists}
            banners={banners}
            wishlist={activeWishlist}
            recentlyViewed={recentlyViewed}
            onSelectBook={handleSelectBook}
            onAddToCart={(book) => addBookToCart(book)}
            onAddGiftCard={handleAddGiftCard}
            onToggleWishlist={handleToggleWishlist}
            onBrowseCategory={handleBrowseCategory}
            onSearchCatalogue={handleSearchCatalogue}
            onNavigate={handleNavigate}
          />
        ) : activePage === 'catalogue' ? (
          <CataloguePage
            books={books}
            filters={filters}
            wishlist={activeWishlist}
            onChangeFilters={setFilters}
            onSelectBook={handleSelectBook}
            onAddToCart={(book) => addBookToCart(book)}
            onToggleWishlist={handleToggleWishlist}
          />
        ) : activePage === 'comics' ? (
          <ComicsMangaPage
            books={books}
            wishlist={activeWishlist}
            onSelectBook={handleSelectBook}
            onAddToCart={(book) => addBookToCart(book)}
            onAddSeriesBundle={handleAddSeriesBundle}
            onToggleWishlist={handleToggleWishlist}
          />
        ) : activePage === 'book-detail' && selectedBook ? (
          <BookDetailPage
            key={selectedBook.id}
            book={selectedBook}
            allBooks={books}
            authors={authors}
            reviews={reviews}
            wishlist={activeWishlist}
            user={user}
            authToken={authToken}
            onBack={() => handleNavigate('catalogue')}
            onSelectBook={handleSelectBook}
            onAddToCart={(b, fmt, qty) => addBookToCart(b, fmt, qty, false)}
            onBuyNow={(b, fmt, qty) => addBookToCart(b, fmt, qty, true)}
            onToggleWishlist={handleToggleWishlist}
            onReviewAdded={(review, updatedBook) => {
              setReviews((prev) => [review, ...prev]);
              setBooks((prev) =>
                prev.map((b) => (b.id === updatedBook.id ? updatedBook : b))
              );
              if (authToken) refreshAccountDetails(authToken);
              showToast('Thank you! Your review is now live.');
            }}
            onPromptSignIn={() => handleNavigate('account')}
          />
        ) : activePage === 'account' ? (
          <AccountPage
            user={user}
            authToken={authToken}
            orders={userOrders}
            userReviews={userReviews}
            allBooks={books}
            wishlist={activeWishlist}
            recentlyViewed={recentlyViewed}
            onAuthSuccess={(token, nextUser) => {
              setAuthToken(token);
              setUser(nextUser);
              refreshAccountDetails(token);
              showToast(`Welcome, ${nextUser.name}!`);
            }}
            onUserUpdated={setUser}
            onLogout={() => {
              setAuthToken(null);
              setUser(null);
              setUserOrders([]);
              setUserReviews([]);
              showToast('Signed out.');
            }}
            onSelectBook={handleSelectBook}
            onAddToCart={(book) => addBookToCart(book)}
            onToggleWishlist={handleToggleWishlist}
          />
        ) : activePage === 'admin' ? (
          <AdminDashboardPage
            books={books}
            authors={authors}
            banners={banners}
            adminToken={adminToken}
            onAdminTokenChange={setAdminToken}
            onBooksUpdated={setBooks}
            onAuthorsUpdated={setAuthors}
            onBannersUpdated={setBanners}
          />
        ) : null}
      </main>

      <Footer
        onNavigate={handleNavigate}
        onOpenOrderTracker={() => setTrackerOpen(true)}
      />

      <CartCheckoutDrawer
        key={`${cartOpen}-${cartInitialStep}`}
        open={cartOpen}
        items={cart}
        user={user}
        authToken={authToken}
        initialStep={cartInitialStep}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateCartQty}
        onRemoveItem={handleRemoveCartItem}
        onOrderCompleted={handleOrderCompleted}
      />

      <OrderTrackerModal open={trackerOpen} onClose={() => setTrackerOpen(false)} />

      {/* Subtle Bottom Toast Feedback */}
      {toast ? (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 bg-[#1C1917] text-[#FBF8F3] px-4 py-3 rounded-md shadow-lg text-sm font-medium border border-[#3C3632]"
        >
          {toast}
        </div>
      ) : null}
    </div>
  );
}
