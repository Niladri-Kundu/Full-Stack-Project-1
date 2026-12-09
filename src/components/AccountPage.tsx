import { useState, type FormEvent } from 'react';
import {
  Clock,
  Heart,
  LogOut,
  MapPin,
  Package,
  Star,
  Trash2,
  User,
} from 'lucide-react';
import type { Book, BookReview, Order, UserProfile } from '../types/bookstore';
import { apiRequest } from '../utils/api';
import { formatINR } from '../utils/bookstoreLogic';
import { BookCard } from './BookCard';

interface AccountPageProps {
  user: UserProfile | null;
  authToken: string | null;
  orders: Order[];
  userReviews: BookReview[];
  allBooks: Book[];
  wishlist: string[];
  recentlyViewed: string[];
  onAuthSuccess: (token: string, user: UserProfile) => void;
  onUserUpdated: (user: UserProfile) => void;
  onLogout: () => void;
  onSelectBook: (book: Book) => void;
  onAddToCart: (book: Book) => void;
  onToggleWishlist: (bookId: string) => void;
}

type AccountTab = 'profile' | 'orders' | 'wishlist' | 'reviews' | 'recent';

export function AccountPage({
  user,
  authToken,
  orders,
  userReviews,
  allBooks,
  wishlist,
  recentlyViewed,
  onAuthSuccess,
  onUserUpdated,
  onLogout,
  onSelectBook,
  onAddToCart,
  onToggleWishlist,
}: AccountPageProps) {
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);

  const [activeTab, setActiveTab] = useState<AccountTab>('profile');

  // Profile & Address editing
  const [profileName, setProfileName] = useState(user?.name ?? '');
  const [profilePhone, setProfilePhone] = useState(user?.phone ?? '');
  const [profileSaved, setProfileSaved] = useState<string | null>(null);

  const [addrLabel, setAddrLabel] = useState('Home');
  const [addrLine1, setAddrLine1] = useState('');
  const [addrCity, setAddrCity] = useState('');
  const [addrState, setAddrState] = useState('');
  const [addrPostal, setAddrPostal] = useState('');
  const [addrError, setAddrError] = useState<string | null>(null);

  async function handleAuthSubmit(e: FormEvent) {
    e.preventDefault();
    setAuthBusy(true);
    setAuthError(null);
    try {
      const endpoint =
        authMode === 'register' ? '/api/auth/register' : '/api/auth/login';
      const payload =
        authMode === 'register'
          ? { name, email, password, phone }
          : { email, password };
      const res = await apiRequest<{ token: string; user: UserProfile }>(endpoint, {
        method: 'POST',
        body: payload,
      });
      setProfileName(res.user.name);
      setProfilePhone(res.user.phone ?? '');
      onAuthSuccess(res.token, res.user);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleSaveProfile(e: FormEvent) {
    e.preventDefault();
    if (!authToken) return;
    setProfileSaved(null);
    try {
      const res = await apiRequest<{ user: UserProfile }>('/api/auth/profile', {
        method: 'PUT',
        token: authToken,
        body: { name: profileName, phone: profilePhone },
      });
      onUserUpdated(res.user);
      setProfileSaved('Profile updated.');
    } catch (err) {
      setProfileSaved(err instanceof Error ? err.message : 'Update failed.');
    }
  }

  async function handleAddAddress(e: FormEvent) {
    e.preventDefault();
    if (!authToken || !user) return;
    setAddrError(null);
    try {
      const res = await apiRequest<{ user: UserProfile }>('/api/auth/addresses', {
        method: 'POST',
        token: authToken,
        body: {
          label: addrLabel,
          fullName: user.name,
          phone: user.phone ?? '',
          line1: addrLine1,
          city: addrCity,
          state: addrState,
          postalCode: addrPostal,
        },
      });
      onUserUpdated(res.user);
      setAddrLine1('');
      setAddrCity('');
      setAddrState('');
      setAddrPostal('');
    } catch (err) {
      setAddrError(err instanceof Error ? err.message : 'Could not save address.');
    }
  }

  async function handleDeleteAddress(addressId: string) {
    if (!authToken) return;
    try {
      const res = await apiRequest<{ user: UserProfile }>(
        `/api/auth/addresses/${addressId}`,
        {
          method: 'DELETE',
          token: authToken,
        }
      );
      onUserUpdated(res.user);
    } catch {
      // ignore transient error
    }
  }

  const wishlistBooks = allBooks.filter((b) => wishlist.includes(b.id));
  const recentBooks = recentlyViewed
    .map((id) => allBooks.find((b) => b.id === id))
    .filter((b): b is Book => Boolean(b));

  if (!user) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-6 bg-white border border-[#E6DDD0] rounded-lg p-6 sm:p-8">
            <div className="flex gap-2 p-1 bg-[#F3ECE1] rounded-md mb-6">
              <button
                type="button"
                onClick={() => {
                  setAuthMode('login');
                  setAuthError(null);
                }}
                className={`flex-1 py-2 rounded text-sm font-semibold transition-colors cursor-pointer ${
                  authMode === 'login'
                    ? 'bg-[#1B4332] text-[#FBF8F3]'
                    : 'text-[#44403C]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMode('register');
                  setAuthError(null);
                }}
                className={`flex-1 py-2 rounded text-sm font-semibold transition-colors cursor-pointer ${
                  authMode === 'register'
                    ? 'bg-[#1B4332] text-[#FBF8F3]'
                    : 'text-[#44403C]'
                }`}
              >
                Create Account
              </button>
            </div>

            <h1 className="font-serif text-3xl font-semibold text-[#1C1917]">
              {authMode === 'login'
                ? 'Welcome Back, Reader'
                : 'Join Reader’s Paradise'}
            </h1>
            <p className="text-sm text-[#57534E] mt-1">
              {authMode === 'login'
                ? 'Sign in to access saved addresses, order history, wishlist, and reviews.'
                : 'Create your reader profile for faster checkout and personalized shelves.'}
            </p>

            <form onSubmit={handleAuthSubmit} className="mt-6 space-y-4">
              {authMode === 'register' ? (
                <>
                  <div>
                    <label htmlFor="auth-name" className="block text-sm font-medium text-[#1C1917] mb-1">
                      Full Name
                    </label>
                    <input
                      id="auth-name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Riya Kapoor"
                      className="w-full px-3.5 py-2.5 rounded-md border border-[#E6DDD0] bg-[#FBF8F3] text-sm focus:border-[#1B4332] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="auth-phone" className="block text-sm font-medium text-[#1C1917] mb-1">
                      Phone (Optional)
                    </label>
                    <input
                      id="auth-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98201 55555"
                      className="w-full px-3.5 py-2.5 rounded-md border border-[#E6DDD0] bg-[#FBF8F3] text-sm focus:border-[#1B4332] focus:outline-none"
                    />
                  </div>
                </>
              ) : null}

              <div>
                <label htmlFor="auth-email" className="block text-sm font-medium text-[#1C1917] mb-1">
                  Email Address
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="reader@example.com"
                  className="w-full px-3.5 py-2.5 rounded-md border border-[#E6DDD0] bg-[#FBF8F3] text-sm focus:border-[#1B4332] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="auth-password" className="block text-sm font-medium text-[#1C1917] mb-1">
                  Password
                </label>
                <input
                  id="auth-password"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full px-3.5 py-2.5 rounded-md border border-[#E6DDD0] bg-[#FBF8F3] text-sm focus:border-[#1B4332] focus:outline-none"
                />
              </div>

              {authError ? (
                <p className="text-sm font-medium text-[#7C2D36]">{authError}</p>
              ) : null}

              <button
                type="submit"
                disabled={authBusy}
                className="w-full py-3 px-5 rounded-md bg-[#1B4332] text-[#FBF8F3] text-sm font-semibold hover:bg-[#143326] transition-colors cursor-pointer disabled:opacity-60"
              >
                {authBusy
                  ? 'Please wait...'
                  : authMode === 'login'
                    ? 'Sign In'
                    : 'Create Reader Account'}
              </button>
            </form>
          </div>

          {/* Guest Wishlist & Recently Viewed Preview */}
          <div className="lg:col-span-6 space-y-6">
            <div className="bg-[#F3ECE1] border border-[#E6DDD0] rounded-lg p-6">
              <h2 className="font-serif text-2xl font-semibold text-[#1C1917]">
                Saved Wishlist ({wishlistBooks.length})
              </h2>
              {wishlistBooks.length === 0 ? (
                <p className="mt-2 text-sm text-[#57534E]">
                  Tap the heart icon on any book to build your reading list.
                </p>
              ) : (
                <ul className="mt-4 space-y-2.5">
                  {wishlistBooks.map((book) => (
                    <li
                      key={book.id}
                      className="flex items-center justify-between gap-3 bg-white border border-[#E6DDD0] rounded p-3"
                    >
                      <button
                        type="button"
                        onClick={() => onSelectBook(book)}
                        className="text-left hover:text-[#1B4332] cursor-pointer"
                      >
                        <p className="font-serif font-semibold text-sm text-[#1C1917]">
                          {book.title}
                        </p>
                        <p className="text-xs text-[#57534E]">
                          {book.authorName} · {formatINR(book.price)}
                        </p>
                      </button>
                      <button
                        type="button"
                        onClick={() => onAddToCart(book)}
                        className="text-xs font-semibold text-[#1B4332] hover:underline whitespace-nowrap cursor-pointer"
                      >
                        Add to Bag
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {recentBooks.length > 0 ? (
              <div className="bg-white border border-[#E6DDD0] rounded-lg p-6">
                <h2 className="font-serif text-xl font-semibold text-[#1C1917] mb-3">
                  Recently Viewed
                </h2>
                <div className="space-y-2">
                  {recentBooks.slice(0, 4).map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => onSelectBook(b)}
                      className="w-full text-left flex justify-between items-center py-2 border-b last:border-0 border-[#F3ECE1] hover:text-[#1B4332] text-sm cursor-pointer"
                    >
                      <span className="font-medium truncate pr-2">{b.title}</span>
                      <span className="tabular-nums text-[#57534E] shrink-0">
                        {formatINR(b.price)}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#E6DDD0]">
        <div>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#1C1917]">
            {user.name}
          </h1>
          <p className="text-sm text-[#57534E] mt-1">{user.email}</p>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-md border border-[#E6DDD0] bg-white text-sm font-medium text-[#44403C] hover:border-[#7C2D36] hover:text-[#7C2D36] self-start sm:self-auto cursor-pointer"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          <span>Sign Out</span>
        </button>
      </div>

      {/* Tabs */}
      <div className="mt-6 flex flex-wrap gap-2 border-b border-[#E6DDD0] pb-4">
        {(
          [
            { id: 'profile', label: 'Profile & Addresses', icon: User },
            { id: 'orders', label: `Orders (${orders.length})`, icon: Package },
            { id: 'wishlist', label: `Wishlist (${wishlistBooks.length})`, icon: Heart },
            { id: 'reviews', label: `Reviews (${userReviews.length})`, icon: Star },
            { id: 'recent', label: `Recently Viewed (${recentBooks.length})`, icon: Clock },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-colors cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-[#1B4332] text-[#FBF8F3]'
                  : 'bg-[#F3ECE1] text-[#44403C] hover:bg-[#E6DDD0]'
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-8">
        {activeTab === 'profile' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <form
              onSubmit={handleSaveProfile}
              className="lg:col-span-5 bg-white border border-[#E6DDD0] rounded-lg p-6 space-y-4"
            >
              <h2 className="font-serif text-2xl font-semibold text-[#1C1917]">
                Personal Profile
              </h2>
              <div>
                <label htmlFor="prof-name" className="block text-xs font-medium text-[#44403C] mb-1">
                  Full Name
                </label>
                <input
                  id="prof-name"
                  type="text"
                  required
                  value={profileName || user.name}
                  onChange={(e) => setProfileName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-md border border-[#E6DDD0] bg-[#FBF8F3] text-sm"
                />
              </div>
              <div>
                <label htmlFor="prof-phone" className="block text-xs font-medium text-[#44403C] mb-1">
                  Phone Number
                </label>
                <input
                  id="prof-phone"
                  type="tel"
                  value={profilePhone}
                  onChange={(e) => setProfilePhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-md border border-[#E6DDD0] bg-[#FBF8F3] text-sm"
                />
              </div>
              {profileSaved ? (
                <p className="text-xs font-medium text-[#1B4332]">{profileSaved}</p>
              ) : null}
              <button
                type="submit"
                className="px-5 py-2.5 rounded-md bg-[#1B4332] text-[#FBF8F3] text-sm font-semibold hover:bg-[#143326] cursor-pointer"
              >
                Save Changes
              </button>
            </form>

            <div className="lg:col-span-7 bg-white border border-[#E6DDD0] rounded-lg p-6 space-y-6">
              <div>
                <h2 className="font-serif text-2xl font-semibold text-[#1C1917]">
                  Saved Shipping Addresses
                </h2>
                {user.addresses.length === 0 ? (
                  <p className="text-sm text-[#57534E] mt-2">
                    No saved addresses yet. Add one below for instant checkout.
                  </p>
                ) : (
                  <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {user.addresses.map((addr) => (
                      <div
                        key={addr.id}
                        className="border border-[#E6DDD0] rounded-md p-4 bg-[#FBF8F3] flex justify-between gap-2"
                      >
                        <div className="text-sm">
                          <p className="font-semibold text-[#1C1917] inline-flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5 text-[#1B4332]" aria-hidden="true" />
                            {addr.label}
                          </p>
                          <p className="text-xs text-[#44403C] mt-1">{addr.line1}</p>
                          <p className="text-xs text-[#57534E]">
                            {addr.city}, {addr.state} {addr.postalCode}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteAddress(addr.id)}
                          aria-label={`Delete ${addr.label} address`}
                          className="text-[#78716C] hover:text-[#7C2D36] self-start cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <form onSubmit={handleAddAddress} className="pt-4 border-t border-[#E6DDD0] space-y-3">
                <h3 className="font-serif text-lg font-semibold text-[#1C1917]">
                  Add a New Address
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    required
                    aria-label="Address label"
                    value={addrLabel}
                    onChange={(e) => setAddrLabel(e.target.value)}
                    placeholder="Label (Home, Office)"
                    className="px-3 py-2 rounded-md border border-[#E6DDD0] bg-[#FBF8F3] text-sm"
                  />
                  <input
                    type="text"
                    required
                    aria-label="Street address"
                    value={addrLine1}
                    onChange={(e) => setAddrLine1(e.target.value)}
                    placeholder="Street Address"
                    className="sm:col-span-2 px-3 py-2 rounded-md border border-[#E6DDD0] bg-[#FBF8F3] text-sm"
                  />
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <input
                    type="text"
                    required
                    aria-label="City"
                    value={addrCity}
                    onChange={(e) => setAddrCity(e.target.value)}
                    placeholder="City"
                    className="px-3 py-2 rounded-md border border-[#E6DDD0] bg-[#FBF8F3] text-sm"
                  />
                  <input
                    type="text"
                    required
                    aria-label="State"
                    value={addrState}
                    onChange={(e) => setAddrState(e.target.value)}
                    placeholder="State"
                    className="px-3 py-2 rounded-md border border-[#E6DDD0] bg-[#FBF8F3] text-sm"
                  />
                  <input
                    type="text"
                    required
                    aria-label="PIN code"
                    value={addrPostal}
                    onChange={(e) => setAddrPostal(e.target.value)}
                    placeholder="PIN Code"
                    className="px-3 py-2 rounded-md border border-[#E6DDD0] bg-[#FBF8F3] text-sm"
                  />
                </div>
                {addrError ? <p className="text-xs text-[#7C2D36]">{addrError}</p> : null}
                <button
                  type="submit"
                  className="px-4 py-2 rounded-md bg-[#1B4332] text-[#FBF8F3] text-sm font-semibold hover:bg-[#143326] cursor-pointer"
                >
                  Save Address
                </button>
              </form>
            </div>
          </div>
        ) : activeTab === 'orders' ? (
          orders.length === 0 ? (
            <div className="bg-white border border-[#E6DDD0] rounded-lg p-10 text-center text-sm text-[#57534E]">
              You have not placed any orders yet.
            </div>
          ) : (
            <div className="space-y-4">
              {orders.map((order) => (
                <div
                  key={order.id}
                  className="bg-white border border-[#E6DDD0] rounded-lg p-6 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E6DDD0] pb-3">
                    <div>
                      <p className="font-serif text-lg font-semibold text-[#1C1917] tabular-nums">
                        Order #{order.orderNumber}
                      </p>
                      <p className="text-xs text-[#57534E] tabular-nums">
                        Placed {new Date(order.createdAt).toLocaleDateString('en-IN')} · Tracking{' '}
                        {order.trackingCode} · Invoice {order.invoiceNumber}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold text-[#1B4332]">{order.status}</p>
                      <p className="text-sm font-semibold tabular-nums">
                        {formatINR(order.total)}
                      </p>
                    </div>
                  </div>
                  <ul className="space-y-1 text-sm">
                    {order.items.map((item, idx) => (
                      <li key={`${item.bookId}-${idx}`} className="flex justify-between">
                        <span>
                          {item.title} ({item.format}) × {item.quantity}
                        </span>
                        <span className="tabular-nums font-medium">
                          {formatINR(item.lineTotal)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )
        ) : activeTab === 'wishlist' ? (
          wishlistBooks.length === 0 ? (
            <div className="bg-white border border-[#E6DDD0] rounded-lg p-10 text-center text-sm text-[#57534E]">
              Your wishlist is empty. Save books while browsing to find them here.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {wishlistBooks.map((book) => (
                <BookCard
                  key={book.id}
                  book={book}
                  isWishlisted
                  onSelectBook={onSelectBook}
                  onAddToCart={onAddToCart}
                  onToggleWishlist={onToggleWishlist}
                />
              ))}
            </div>
          )
        ) : activeTab === 'reviews' ? (
          userReviews.length === 0 ? (
            <div className="bg-white border border-[#E6DDD0] rounded-lg p-10 text-center text-sm text-[#57534E]">
              You have not written any book reviews yet. Open any book page to share your rating.
            </div>
          ) : (
            <div className="space-y-4">
              {userReviews.map((rev) => {
                const book = allBooks.find((b) => b.id === rev.bookId);
                return (
                  <div
                    key={rev.id}
                    className="bg-white border border-[#E6DDD0] rounded-lg p-5"
                  >
                    <p className="text-xs font-semibold text-[#1B4332]">
                      {book?.title ?? 'Book'} · {rev.rating} / 5 ★
                    </p>
                    <h3 className="font-serif text-lg font-semibold mt-1">{rev.title}</h3>
                    <p className="text-sm text-[#44403C] mt-1">{rev.comment}</p>
                  </div>
                );
              })}
            </div>
          )
        ) : recentBooks.length === 0 ? (
          <div className="bg-white border border-[#E6DDD0] rounded-lg p-10 text-center text-sm text-[#57534E]">
            Books you open will appear here for easy return.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {recentBooks.map((book) => (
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
  );
}
