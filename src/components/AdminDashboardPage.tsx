import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  BarChart3,
  BookMarked,
  Check,
  Image as ImageIcon,
  LayoutTemplate,
  Lock,
  LogOut,
  Package,
  Plus,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import {
  BOOK_CATEGORIES,
  type AdminOverviewData,
  type Author,
  type Book,
  type BookCategory,
  type CoverMotif,
  type CoverStyleTheme,
  type OrderStatus,
  type StoreBanners,
} from '../types/bookstore';
import { apiRequest } from '../utils/api';
import { formatINR } from '../utils/bookstoreLogic';

interface AdminDashboardPageProps {
  books: Book[];
  authors: Author[];
  banners: StoreBanners;
  adminToken: string | null;
  onAdminTokenChange: (token: string | null) => void;
  onBooksUpdated: (books: Book[]) => void;
  onAuthorsUpdated: (authors: Author[]) => void;
  onBannersUpdated: (banners: StoreBanners) => void;
}

type AdminTab = 'overview' | 'books' | 'orders' | 'authors' | 'banners';

const ORDER_STATUSES: OrderStatus[] = [
  'Confirmed',
  'Packed',
  'Shipped',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
];

export function AdminDashboardPage({
  books,
  authors,
  banners,
  adminToken,
  onAdminTokenChange,
  onBooksUpdated,
  onAuthorsUpdated,
  onBannersUpdated,
}: AdminDashboardPageProps) {
  const [statusLoading, setStatusLoading] = useState(true);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [overview, setOverview] = useState<AdminOverviewData | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Add Book Form
  const [newTitle, setNewTitle] = useState('');
  const [newAuthor, setNewAuthor] = useState('');
  const [newCategory, setNewCategory] = useState<BookCategory>('Fiction');
  const [newPrice, setNewPrice] = useState('499');
  const [newOriginalPrice, setNewOriginalPrice] = useState('649');
  const [newStock, setNewStock] = useState('20');
  const [newPublisher, setNewPublisher] = useState("Reader's Paradise Press");
  const [newIsbn, setNewIsbn] = useState('');
  const [newLanguage, setNewLanguage] = useState('English');
  const [newYear, setNewYear] = useState('2026');
  const [newPages, setNewPages] = useState('320');
  const [newDesc, setNewDesc] = useState('');
  const [newCoverTheme, setNewCoverTheme] = useState<CoverStyleTheme>('forest');
  const [newCoverMotif, setNewCoverMotif] = useState<CoverMotif>('botanical');
  const [newCoverImage, setNewCoverImage] = useState('');
  const [newFeatured, setNewFeatured] = useState(true);
  const [uploadingCover, setUploadingCover] = useState(false);

  // Inline Edit Book
  const [editingBookId, setEditingBookId] = useState<string | null>(null);
  const [editPrice, setEditPrice] = useState('');
  const [editOriginalPrice, setEditOriginalPrice] = useState('');
  const [editStock, setEditStock] = useState('');

  // Add Author Form
  const [authorName, setAuthorName] = useState('');
  const [authorNationality, setAuthorNationality] = useState('Indian');
  const [authorBio, setAuthorBio] = useState('');

  // Banner Editor
  const [bannerDraft, setBannerDraft] = useState<StoreBanners>(banners);

  useEffect(() => {
    setBannerDraft(banners);
  }, [banners]);

  useEffect(() => {
    apiRequest<{ needsSetup: boolean }>('/api/admin/status')
      .then((res) => setNeedsSetup(res.needsSetup))
      .catch(() => {})
      .finally(() => setStatusLoading(false));
  }, []);

  useEffect(() => {
    if (!adminToken) return;
    apiRequest<AdminOverviewData>('/api/admin/overview', { token: adminToken })
      .then((data) => setOverview(data))
      .catch(() => {
        onAdminTokenChange(null);
      });
  }, [adminToken, onAdminTokenChange]);

  function notify(msg: string) {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 3500);
  }

  async function refreshOverview(token: string) {
    const data = await apiRequest<AdminOverviewData>('/api/admin/overview', { token });
    setOverview(data);
  }

  async function handleAdminAuth(e: FormEvent) {
    e.preventDefault();
    setAuthError(null);

    if (needsSetup) {
      if (passwordInput.length < 8) {
        setAuthError('Please choose a password of at least 8 characters.');
        return;
      }
      if (passwordInput !== confirmPassword) {
        setAuthError('Passwords do not match.');
        return;
      }
    }

    setAuthBusy(true);
    try {
      const endpoint = needsSetup ? '/api/admin/setup' : '/api/admin/login';
      const res = await apiRequest<{ token: string }>(endpoint, {
        method: 'POST',
        body: { password: passwordInput },
      });
      setNeedsSetup(false);
      setPasswordInput('');
      setConfirmPassword('');
      onAdminTokenChange(res.token);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Admin authentication failed.');
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleCoverFileUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !adminToken) return;
    if (file.size > 2 * 1024 * 1024) {
      notify('Please choose an image smaller than 2 MB.');
      return;
    }
    setUploadingCover(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('Failed to read image file.'));
        reader.readAsDataURL(file);
      });
      const res = await apiRequest<{ coverUrl: string }>('/api/admin/upload-cover', {
        method: 'POST',
        token: adminToken,
        body: { dataUrl },
      });
      setNewCoverImage(res.coverUrl);
      notify('Cover image uploaded successfully.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploadingCover(false);
    }
  }

  async function handleAddBook(e: FormEvent) {
    e.preventDefault();
    if (!adminToken) return;
    try {
      const res = await apiRequest<{ books: Book[]; authors: Author[] }>(
        '/api/admin/books',
        {
          method: 'POST',
          token: adminToken,
          body: {
            title: newTitle,
            authorName: newAuthor,
            category: newCategory,
            price: Number(newPrice),
            originalPrice: Number(newOriginalPrice),
            stock: Number(newStock),
            publisher: newPublisher,
            isbn: newIsbn || undefined,
            language: newLanguage,
            publicationYear: Number(newYear),
            pages: Number(newPages),
            description: newDesc,
            synopsis: newDesc,
            coverTheme: newCoverTheme,
            coverMotif: newCoverMotif,
            coverImage: newCoverImage || undefined,
            isFeatured: newFeatured,
            isNewRelease: true,
          },
        }
      );
      onBooksUpdated(res.books);
      onAuthorsUpdated(res.authors);
      await refreshOverview(adminToken);
      setNewTitle('');
      setNewAuthor('');
      setNewIsbn('');
      setNewDesc('');
      setNewCoverImage('');
      notify('Book added to live catalogue.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not add book.');
    }
  }

  function startEditing(book: Book) {
    setEditingBookId(book.id);
    setEditPrice(String(book.price));
    setEditOriginalPrice(String(book.originalPrice));
    setEditStock(String(book.stock));
  }

  async function saveBookEdit(bookId: string) {
    if (!adminToken) return;
    try {
      const res = await apiRequest<{ books: Book[] }>(`/api/admin/books/${bookId}`, {
        method: 'PUT',
        token: adminToken,
        body: {
          price: Number(editPrice),
          originalPrice: Number(editOriginalPrice),
          stock: Number(editStock),
        },
      });
      onBooksUpdated(res.books);
      await refreshOverview(adminToken);
      setEditingBookId(null);
      notify('Book pricing & inventory updated.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Update failed.');
    }
  }

  async function handleDeleteBook(bookId: string) {
    if (!adminToken) return;
    try {
      const res = await apiRequest<{ books: Book[] }>(`/api/admin/books/${bookId}`, {
        method: 'DELETE',
        token: adminToken,
      });
      onBooksUpdated(res.books);
      await refreshOverview(adminToken);
      notify('Book removed from catalogue.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Delete failed.');
    }
  }

  async function handleOrderStatusUpdate(orderId: string, status: OrderStatus) {
    if (!adminToken) return;
    try {
      await apiRequest(`/api/admin/orders/${orderId}/status`, {
        method: 'PUT',
        token: adminToken,
        body: { status },
      });
      await refreshOverview(adminToken);
      notify(`Order updated to ${status}.`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Status update failed.');
    }
  }

  async function handleAddAuthor(e: FormEvent) {
    e.preventDefault();
    if (!adminToken) return;
    try {
      const res = await apiRequest<{ authors: Author[] }>('/api/admin/authors', {
        method: 'POST',
        token: adminToken,
        body: {
          name: authorName,
          nationality: authorNationality,
          bio: authorBio,
        },
      });
      onAuthorsUpdated(res.authors);
      setAuthorName('');
      setAuthorBio('');
      notify('Author profile added.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to add author.');
    }
  }

  async function handleSaveBanners(e: FormEvent) {
    e.preventDefault();
    if (!adminToken) return;
    try {
      const res = await apiRequest<{ banners: StoreBanners }>('/api/admin/banners', {
        method: 'PUT',
        token: adminToken,
        body: bannerDraft,
      });
      onBannersUpdated(res.banners);
      notify('Homepage banners updated live.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to update banners.');
    }
  }

  if (statusLoading) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center text-sm text-[#57534E]">
        Checking admin session...
      </div>
    );
  }

  if (!adminToken) {
    return (
      <div className="max-w-md mx-auto px-4 py-14 sm:py-20">
        <div className="bg-white border border-[#E6DDD0] rounded-lg p-6 sm:p-8 shadow-sm">
          <div className="h-11 w-11 rounded-md bg-[#F3ECE1] text-[#1B4332] flex items-center justify-center mb-4">
            <Lock className="h-5 w-5" aria-hidden="true" />
          </div>
          <h1 className="font-serif text-3xl font-semibold text-[#1C1917]">
            {needsSetup ? 'Set Up Admin Password' : 'Admin Sign In'}
          </h1>
          <p className="mt-2 text-sm text-[#57534E] leading-relaxed">
            {needsSetup
              ? 'Claim the Reader’s Paradise bookstore admin dashboard by setting a secure password (stored with salted hashing on the server).'
              : 'Enter your bookstore admin password to manage books, inventory, orders, and homepage banners.'}
          </p>

          <form onSubmit={handleAdminAuth} className="mt-6 space-y-4">
            <div>
              <label htmlFor="admin-password" className="block text-sm font-medium text-[#1C1917] mb-1">
                {needsSetup ? 'Create Admin Password' : 'Admin Password'}
              </label>
              <input
                id="admin-password"
                type="password"
                required
                minLength={needsSetup ? 8 : 1}
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                placeholder={needsSetup ? 'At least 8 characters' : 'Enter password'}
                className="w-full px-3.5 py-2.5 rounded-md border border-[#E6DDD0] bg-[#FBF8F3] text-sm focus:border-[#1B4332] focus:outline-none"
              />
            </div>

            {needsSetup ? (
              <div>
                <label htmlFor="admin-password-confirm" className="block text-sm font-medium text-[#1C1917] mb-1">
                  Confirm Password
                </label>
                <input
                  id="admin-password-confirm"
                  type="password"
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  className="w-full px-3.5 py-2.5 rounded-md border border-[#E6DDD0] bg-[#FBF8F3] text-sm focus:border-[#1B4332] focus:outline-none"
                />
              </div>
            ) : null}

            {authError ? (
              <p className="text-sm font-medium text-[#7C2D36]">{authError}</p>
            ) : null}

            <button
              type="submit"
              disabled={authBusy}
              className="w-full py-3 px-5 rounded-md bg-[#1B4332] text-[#FBF8F3] text-sm font-semibold hover:bg-[#143326] transition-colors cursor-pointer disabled:opacity-60"
            >
              {authBusy
                ? 'Verifying...'
                : needsSetup
                  ? 'Save Admin Password & Open Dashboard'
                  : 'Sign In to Dashboard'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#E6DDD0]">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#1B4332]">
            Bookstore Operations
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#1C1917] mt-1">
            Reader&apos;s Paradise Admin Dashboard
          </h1>
        </div>
        <button
          type="button"
          onClick={() => onAdminTokenChange(null)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-md border border-[#E6DDD0] bg-white text-sm font-medium text-[#44403C] hover:border-[#7C2D36] hover:text-[#7C2D36] self-start sm:self-auto cursor-pointer"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          <span>Lock Admin</span>
        </button>
      </div>

      {feedback ? (
        <div
          role="status"
          className="mt-4 bg-[#1B4332] text-[#FBF8F3] px-4 py-2.5 rounded-md text-sm flex items-center gap-2"
        >
          <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{feedback}</span>
        </div>
      ) : null}

      {/* Admin Navigation Tabs */}
      <div className="mt-6 flex flex-wrap gap-2 border-b border-[#E6DDD0] pb-4">
        {(
          [
            { id: 'overview', label: 'Sales & Revenue', icon: BarChart3 },
            { id: 'books', label: `Books & Inventory (${books.length})`, icon: BookMarked },
            { id: 'orders', label: `Orders (${overview?.orders.length ?? 0})`, icon: Package },
            { id: 'authors', label: `Authors & Customers`, icon: Users },
            { id: 'banners', label: 'Homepage Banners', icon: LayoutTemplate },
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
        {activeTab === 'overview' && overview ? (
          <div className="space-y-8">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: 'Total Revenue', value: formatINR(overview.metrics.totalRevenue) },
                { label: 'Total Orders', value: String(overview.metrics.totalOrders) },
                { label: 'Books in Catalogue', value: String(overview.metrics.totalBooks) },
                {
                  label: 'Low / Out of Stock',
                  value: `${overview.metrics.lowStockCount} / ${overview.metrics.outOfStockCount}`,
                },
              ].map((kpi) => (
                <div
                  key={kpi.label}
                  className="bg-white border border-[#E6DDD0] rounded-lg p-5"
                >
                  <p className="text-xs font-medium text-[#57534E]">{kpi.label}</p>
                  <p className="font-serif text-2xl sm:text-3xl font-semibold text-[#1C1917] mt-2 tabular-nums">
                    {kpi.value}
                  </p>
                </div>
              ))}
            </div>

            <div className="bg-white border border-[#E6DDD0] rounded-lg p-6 overflow-x-auto">
              <h2 className="font-serif text-2xl font-semibold text-[#1C1917] mb-4">
                Inventory &amp; Sales by Genre
              </h2>
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="border-b border-[#E6DDD0] text-xs uppercase text-[#57534E]">
                    <th className="py-2.5 pr-4">Genre</th>
                    <th className="py-2.5 px-4 text-right">Titles</th>
                    <th className="py-2.5 px-4 text-right">Stock Units</th>
                    <th className="py-2.5 pl-4 text-right">Recorded Sales</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F3ECE1] tabular-nums">
                  {overview.categoryBreakdown.map((row) => (
                    <tr key={row.category}>
                      <td className="py-2.5 pr-4 font-medium text-[#1C1917]">{row.category}</td>
                      <td className="py-2.5 px-4 text-right">{row.bookCount}</td>
                      <td className="py-2.5 px-4 text-right">{row.totalStock}</td>
                      <td className="py-2.5 pl-4 text-right font-semibold text-[#1B4332]">
                        {formatINR(row.revenue)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : activeTab === 'books' ? (
          <div className="space-y-10">
            {/* Add Book Form */}
            <form
              onSubmit={handleAddBook}
              className="bg-white border border-[#E6DDD0] rounded-lg p-6 space-y-4"
            >
              <div className="flex items-center gap-2">
                <Plus className="h-5 w-5 text-[#1B4332]" aria-hidden="true" />
                <h2 className="font-serif text-2xl font-semibold text-[#1C1917]">
                  Add a New Book
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="adm-title" className="block text-xs font-medium text-[#44403C] mb-1">
                    Book Title
                  </label>
                  <input
                    id="adm-title"
                    type="text"
                    required
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="The Clockmaker's Atlas"
                    className="w-full px-3 py-2 rounded-md border border-[#E6DDD0] bg-[#FBF8F3] text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="adm-author" className="block text-xs font-medium text-[#44403C] mb-1">
                    Author Name
                  </label>
                  <input
                    id="adm-author"
                    type="text"
                    required
                    value={newAuthor}
                    onChange={(e) => setNewAuthor(e.target.value)}
                    placeholder="Meera Krishnan"
                    className="w-full px-3 py-2 rounded-md border border-[#E6DDD0] bg-[#FBF8F3] text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="adm-cat" className="block text-xs font-medium text-[#44403C] mb-1">
                    Category
                  </label>
                  <select
                    id="adm-cat"
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as BookCategory)}
                    className="w-full px-3 py-2 rounded-md border border-[#E6DDD0] bg-[#FBF8F3] text-sm"
                  >
                    {BOOK_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="adm-price" className="block text-xs font-medium text-[#44403C] mb-1">
                    Sale Price (₹)
                  </label>
                  <input
                    id="adm-price"
                    type="number"
                    min={49}
                    required
                    value={newPrice}
                    onChange={(e) => setNewPrice(e.target.value)}
                    className="w-full px-3 py-2 rounded-md border border-[#E6DDD0] bg-[#FBF8F3] text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label htmlFor="adm-orig" className="block text-xs font-medium text-[#44403C] mb-1">
                    Original MRP (₹)
                  </label>
                  <input
                    id="adm-orig"
                    type="number"
                    min={49}
                    required
                    value={newOriginalPrice}
                    onChange={(e) => setNewOriginalPrice(e.target.value)}
                    className="w-full px-3 py-2 rounded-md border border-[#E6DDD0] bg-[#FBF8F3] text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label htmlFor="adm-stock" className="block text-xs font-medium text-[#44403C] mb-1">
                    Inventory Stock
                  </label>
                  <input
                    id="adm-stock"
                    type="number"
                    min={0}
                    required
                    value={newStock}
                    onChange={(e) => setNewStock(e.target.value)}
                    className="w-full px-3 py-2 rounded-md border border-[#E6DDD0] bg-[#FBF8F3] text-sm tabular-nums"
                  />
                </div>

                <div>
                  <label htmlFor="adm-pub" className="block text-xs font-medium text-[#44403C] mb-1">
                    Publisher
                  </label>
                  <input
                    id="adm-pub"
                    type="text"
                    value={newPublisher}
                    onChange={(e) => setNewPublisher(e.target.value)}
                    className="w-full px-3 py-2 rounded-md border border-[#E6DDD0] bg-[#FBF8F3] text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="adm-isbn" className="block text-xs font-medium text-[#44403C] mb-1">
                    ISBN (Optional)
                  </label>
                  <input
                    id="adm-isbn"
                    type="text"
                    value={newIsbn}
                    onChange={(e) => setNewIsbn(e.target.value)}
                    placeholder="Auto-generated if empty"
                    className="w-full px-3 py-2 rounded-md border border-[#E6DDD0] bg-[#FBF8F3] text-sm tabular-nums"
                  />
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label htmlFor="adm-lang" className="block text-xs font-medium text-[#44403C] mb-1">
                      Language
                    </label>
                    <input
                      id="adm-lang"
                      type="text"
                      value={newLanguage}
                      onChange={(e) => setNewLanguage(e.target.value)}
                      className="w-full px-2 py-2 rounded-md border border-[#E6DDD0] bg-[#FBF8F3] text-xs"
                    />
                  </div>
                  <div>
                    <label htmlFor="adm-year" className="block text-xs font-medium text-[#44403C] mb-1">
                      Year
                    </label>
                    <input
                      id="adm-year"
                      type="number"
                      value={newYear}
                      onChange={(e) => setNewYear(e.target.value)}
                      className="w-full px-2 py-2 rounded-md border border-[#E6DDD0] bg-[#FBF8F3] text-xs tabular-nums"
                    />
                  </div>
                  <div>
                    <label htmlFor="adm-pages" className="block text-xs font-medium text-[#44403C] mb-1">
                      Pages
                    </label>
                    <input
                      id="adm-pages"
                      type="number"
                      value={newPages}
                      onChange={(e) => setNewPages(e.target.value)}
                      className="w-full px-2 py-2 rounded-md border border-[#E6DDD0] bg-[#FBF8F3] text-xs tabular-nums"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
                <div>
                  <label htmlFor="adm-theme" className="block text-xs font-medium text-[#44403C] mb-1">
                    Clothbound Cover Theme
                  </label>
                  <select
                    id="adm-theme"
                    value={newCoverTheme}
                    onChange={(e) => setNewCoverTheme(e.target.value as CoverStyleTheme)}
                    className="w-full px-3 py-2 rounded-md border border-[#E6DDD0] bg-[#FBF8F3] text-sm"
                  >
                    {['forest', 'burgundy', 'ochre', 'slate', 'indigo', 'terracotta', 'espresso', 'sage'].map(
                      (t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      )
                    )}
                  </select>
                </div>
                <div>
                  <label htmlFor="adm-motif" className="block text-xs font-medium text-[#44403C] mb-1">
                    Cover Motif
                  </label>
                  <select
                    id="adm-motif"
                    value={newCoverMotif}
                    onChange={(e) => setNewCoverMotif(e.target.value as CoverMotif)}
                    className="w-full px-3 py-2 rounded-md border border-[#E6DDD0] bg-[#FBF8F3] text-sm"
                  >
                    {['botanical', 'celestial', 'arch', 'geometric', 'waves', 'compass', 'ink', 'quill'].map(
                      (m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      )
                    )}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#44403C] mb-1">
                    Upload Cover Artwork (PNG/JPG/WebP)
                  </label>
                  <label className="w-full px-3 py-2 rounded-md border border-dashed border-[#1B4332] bg-[#FBF8F3] text-xs font-medium text-[#1B4332] inline-flex items-center justify-center gap-2 cursor-pointer hover:bg-[#F3ECE1]">
                    <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {uploadingCover
                        ? 'Uploading...'
                        : newCoverImage
                          ? 'Cover uploaded (replace)'
                          : 'Upload Cover File'}
                    </span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleCoverFileUpload}
                      className="sr-only"
                    />
                  </label>
                </div>
              </div>

              <div>
                <label htmlFor="adm-desc" className="block text-xs font-medium text-[#44403C] mb-1">
                  Synopsis / Description
                </label>
                <textarea
                  id="adm-desc"
                  rows={2}
                  required
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="Write a concise editorial summary of the book..."
                  className="w-full px-3 py-2 rounded-md border border-[#E6DDD0] bg-[#FBF8F3] text-sm"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                <label className="inline-flex items-center gap-2 text-sm text-[#1C1917] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newFeatured}
                    onChange={(e) => setNewFeatured(e.target.checked)}
                    className="h-4 w-4 accent-[#1B4332]"
                  />
                  <span>Feature on Homepage Spotlight</span>
                </label>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-md bg-[#1B4332] text-[#FBF8F3] text-sm font-semibold hover:bg-[#143326] cursor-pointer"
                >
                  Add Book to Catalogue
                </button>
              </div>
            </form>

            {/* Inventory Table */}
            <div className="bg-white border border-[#E6DDD0] rounded-lg p-6 overflow-x-auto">
              <h2 className="font-serif text-2xl font-semibold text-[#1C1917] mb-4">
                Manage Catalogue, Pricing &amp; Inventory
              </h2>
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="border-b border-[#E6DDD0] text-xs uppercase text-[#57534E]">
                    <th className="py-2.5 pr-4">Title &amp; Author</th>
                    <th className="py-2.5 px-3">Genre</th>
                    <th className="py-2.5 px-3 text-right">Sale Price</th>
                    <th className="py-2.5 px-3 text-right">MRP</th>
                    <th className="py-2.5 px-3 text-right">Stock</th>
                    <th className="py-2.5 pl-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F3ECE1]">
                  {books.map((book) => {
                    const isEditing = editingBookId === book.id;
                    return (
                      <tr key={book.id}>
                        <td className="py-3 pr-4">
                          <p className="font-medium text-[#1C1917]">{book.title}</p>
                          <p className="text-xs text-[#57534E]">
                            {book.authorName}
                            {book.coverImage ? (
                              <span className="inline-flex items-center gap-0.5 ml-2 text-[#1B4332]">
                                <ImageIcon className="h-3 w-3" aria-hidden="true" /> Art
                              </span>
                            ) : null}
                          </p>
                        </td>
                        <td className="py-3 px-3 text-xs text-[#57534E]">{book.category}</td>
                        <td className="py-3 px-3 text-right tabular-nums">
                          {isEditing ? (
                            <input
                              type="number"
                              aria-label="Edit sale price"
                              value={editPrice}
                              onChange={(e) => setEditPrice(e.target.value)}
                              className="w-20 px-2 py-1 border border-[#1B4332] rounded text-right text-xs"
                            />
                          ) : (
                            formatINR(book.price)
                          )}
                        </td>
                        <td className="py-3 px-3 text-right tabular-nums text-[#78716C]">
                          {isEditing ? (
                            <input
                              type="number"
                              aria-label="Edit original MRP"
                              value={editOriginalPrice}
                              onChange={(e) => setEditOriginalPrice(e.target.value)}
                              className="w-20 px-2 py-1 border border-[#1B4332] rounded text-right text-xs"
                            />
                          ) : (
                            formatINR(book.originalPrice)
                          )}
                        </td>
                        <td className="py-3 px-3 text-right tabular-nums">
                          {isEditing ? (
                            <input
                              type="number"
                              aria-label="Edit inventory stock"
                              value={editStock}
                              onChange={(e) => setEditStock(e.target.value)}
                              className="w-16 px-2 py-1 border border-[#1B4332] rounded text-right text-xs"
                            />
                          ) : (
                            <span
                              className={
                                book.stock === 0
                                  ? 'text-[#7C2D36] font-semibold'
                                  : book.stock <= 10
                                    ? 'text-[#8E5B24] font-semibold'
                                    : 'text-[#1B4332]'
                              }
                            >
                              {book.stock}
                            </span>
                          )}
                        </td>
                        <td className="py-3 pl-3 text-right whitespace-nowrap">
                          {isEditing ? (
                            <div className="inline-flex gap-2">
                              <button
                                type="button"
                                onClick={() => saveBookEdit(book.id)}
                                className="px-2.5 py-1 rounded bg-[#1B4332] text-white text-xs font-medium cursor-pointer"
                              >
                                Save
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingBookId(null)}
                                className="px-2.5 py-1 rounded border border-[#E6DDD0] text-xs cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <div className="inline-flex items-center gap-3">
                              <button
                                type="button"
                                onClick={() => startEditing(book)}
                                className="text-xs font-semibold text-[#1B4332] hover:underline cursor-pointer"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteBook(book.id)}
                                aria-label={`Delete ${book.title}`}
                                className="text-[#78716C] hover:text-[#7C2D36] cursor-pointer"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ) : activeTab === 'orders' && overview ? (
          <div className="bg-white border border-[#E6DDD0] rounded-lg p-6 overflow-x-auto">
            <h2 className="font-serif text-2xl font-semibold text-[#1C1917] mb-4">
              Customer Orders ({overview.orders.length})
            </h2>
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b border-[#E6DDD0] text-xs uppercase text-[#57534E]">
                  <th className="py-2.5 pr-4">Order</th>
                  <th className="py-2.5 px-3">Customer</th>
                  <th className="py-2.5 px-3">Items</th>
                  <th className="py-2.5 px-3 text-right">Total</th>
                  <th className="py-2.5 pl-3">Fulfillment Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3ECE1]">
                {overview.orders.map((ord) => (
                  <tr key={ord.id}>
                    <td className="py-3 pr-4 tabular-nums">
                      <p className="font-semibold text-[#1C1917]">{ord.orderNumber}</p>
                      <p className="text-xs text-[#57534E]">{ord.paymentMethod}</p>
                    </td>
                    <td className="py-3 px-3">
                      <p className="font-medium text-[#1C1917]">{ord.customerName}</p>
                      <p className="text-xs text-[#57534E]">{ord.customerEmail}</p>
                    </td>
                    <td className="py-3 px-3 text-xs text-[#44403C]">
                      {ord.items.map((i) => `${i.title} ×${i.quantity}`).join(', ')}
                    </td>
                    <td className="py-3 px-3 text-right font-semibold tabular-nums">
                      {formatINR(ord.total)}
                    </td>
                    <td className="py-3 pl-3">
                      <select
                        aria-label={`Status for order ${ord.orderNumber}`}
                        value={ord.status}
                        onChange={(e) =>
                          handleOrderStatusUpdate(ord.id, e.target.value as OrderStatus)
                        }
                        className="px-2.5 py-1.5 rounded-md border border-[#E6DDD0] bg-[#FBF8F3] text-xs font-medium"
                      >
                        {ORDER_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : activeTab === 'authors' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-6 space-y-6">
              <form
                onSubmit={handleAddAuthor}
                className="bg-white border border-[#E6DDD0] rounded-lg p-6 space-y-4"
              >
                <h2 className="font-serif text-2xl font-semibold text-[#1C1917]">
                  Add Author Profile
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    required
                    aria-label="Author name"
                    value={authorName}
                    onChange={(e) => setAuthorName(e.target.value)}
                    placeholder="Author Full Name"
                    className="px-3 py-2 rounded-md border border-[#E6DDD0] bg-[#FBF8F3] text-sm"
                  />
                  <input
                    type="text"
                    required
                    aria-label="Author nationality"
                    value={authorNationality}
                    onChange={(e) => setAuthorNationality(e.target.value)}
                    placeholder="Nationality"
                    className="px-3 py-2 rounded-md border border-[#E6DDD0] bg-[#FBF8F3] text-sm"
                  />
                </div>
                <textarea
                  rows={3}
                  required
                  aria-label="Author biography"
                  value={authorBio}
                  onChange={(e) => setAuthorBio(e.target.value)}
                  placeholder="Short author biography..."
                  className="w-full px-3 py-2 rounded-md border border-[#E6DDD0] bg-[#FBF8F3] text-sm"
                />
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-md bg-[#1B4332] text-[#FBF8F3] text-sm font-semibold hover:bg-[#143326] cursor-pointer"
                >
                  Save Author
                </button>
              </form>

              <div className="bg-white border border-[#E6DDD0] rounded-lg p-6">
                <h3 className="font-serif text-xl font-semibold text-[#1C1917] mb-3">
                  Authors Directory ({authors.length})
                </h3>
                <ul className="divide-y divide-[#F3ECE1] text-sm">
                  {authors.map((a) => (
                    <li key={a.id} className="py-2.5">
                      <p className="font-semibold text-[#1C1917]">
                        {a.name}{' '}
                        <span className="text-xs font-normal text-[#57534E]">
                          · {a.nationality}
                        </span>
                      </p>
                      <p className="text-xs text-[#57534E] line-clamp-2 mt-0.5">{a.bio}</p>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="lg:col-span-6 bg-white border border-[#E6DDD0] rounded-lg p-6">
              <h2 className="font-serif text-2xl font-semibold text-[#1C1917] mb-4">
                Registered Customers ({overview?.customers.length ?? 0})
              </h2>
              {!overview || overview.customers.length === 0 ? (
                <p className="text-sm text-[#57534E]">
                  Customers who register an account on Reader&apos;s Paradise will appear here
                  with their order count and lifetime spend.
                </p>
              ) : (
                <ul className="divide-y divide-[#F3ECE1] text-sm">
                  {overview.customers.map((c) => (
                    <li key={c.id} className="py-3 flex items-center justify-between gap-3">
                      <div>
                        <p className="font-medium text-[#1C1917]">{c.name}</p>
                        <p className="text-xs text-[#57534E]">{c.email}</p>
                      </div>
                      <div className="text-right tabular-nums text-xs">
                        <p className="font-semibold text-[#1B4332]">
                          {formatINR(c.totalSpend)}
                        </p>
                        <p className="text-[#57534E]">{c.orderCount} orders</p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        ) : activeTab === 'banners' ? (
          <form
            onSubmit={handleSaveBanners}
            className="bg-white border border-[#E6DDD0] rounded-lg p-6 max-w-3xl space-y-4"
          >
            <h2 className="font-serif text-2xl font-semibold text-[#1C1917]">
              Manage Homepage Banners &amp; Featured Collections
            </h2>
            <div>
              <label htmlFor="ban-ann" className="block text-xs font-medium text-[#44403C] mb-1">
                Top Announcement Strip
              </label>
              <input
                id="ban-ann"
                type="text"
                value={bannerDraft.announcement}
                onChange={(e) =>
                  setBannerDraft({ ...bannerDraft, announcement: e.target.value })
                }
                className="w-full px-3.5 py-2 rounded-md border border-[#E6DDD0] bg-[#FBF8F3] text-sm"
              />
            </div>
            <div>
              <label htmlFor="ban-hero" className="block text-xs font-medium text-[#44403C] mb-1">
                Hero Headline
              </label>
              <input
                id="ban-hero"
                type="text"
                value={bannerDraft.heroHeadline}
                onChange={(e) =>
                  setBannerDraft({ ...bannerDraft, heroHeadline: e.target.value })
                }
                className="w-full px-3.5 py-2 rounded-md border border-[#E6DDD0] bg-[#FBF8F3] text-sm"
              />
            </div>
            <div>
              <label htmlFor="ban-tag" className="block text-xs font-medium text-[#44403C] mb-1">
                Hero Tagline
              </label>
              <textarea
                id="ban-tag"
                rows={2}
                value={bannerDraft.heroTagline}
                onChange={(e) =>
                  setBannerDraft({ ...bannerDraft, heroTagline: e.target.value })
                }
                className="w-full px-3.5 py-2 rounded-md border border-[#E6DDD0] bg-[#FBF8F3] text-sm"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="ban-cta" className="block text-xs font-medium text-[#44403C] mb-1">
                  Hero CTA Button Text
                </label>
                <input
                  id="ban-cta"
                  type="text"
                  value={bannerDraft.heroCtaLabel}
                  onChange={(e) =>
                    setBannerDraft({ ...bannerDraft, heroCtaLabel: e.target.value })
                  }
                  className="w-full px-3.5 py-2 rounded-md border border-[#E6DDD0] bg-[#FBF8F3] text-sm"
                />
              </div>
              <div>
                <label htmlFor="ban-feat" className="block text-xs font-medium text-[#44403C] mb-1">
                  Featured Collection Heading
                </label>
                <input
                  id="ban-feat"
                  type="text"
                  value={bannerDraft.featuredCollectionTitle}
                  onChange={(e) =>
                    setBannerDraft({
                      ...bannerDraft,
                      featuredCollectionTitle: e.target.value,
                    })
                  }
                  className="w-full px-3.5 py-2 rounded-md border border-[#E6DDD0] bg-[#FBF8F3] text-sm"
                />
              </div>
            </div>
            <div>
              <label htmlFor="ban-offer" className="block text-xs font-medium text-[#44403C] mb-1">
                Seasonal Offer Banner Text
              </label>
              <input
                id="ban-offer"
                type="text"
                value={bannerDraft.seasonalOfferHeadline}
                onChange={(e) =>
                  setBannerDraft({
                    ...bannerDraft,
                    seasonalOfferHeadline: e.target.value,
                  })
                }
                className="w-full px-3.5 py-2 rounded-md border border-[#E6DDD0] bg-[#FBF8F3] text-sm"
              />
            </div>

            <button
              type="submit"
              className="px-6 py-2.5 rounded-md bg-[#1B4332] text-[#FBF8F3] text-sm font-semibold hover:bg-[#143326] cursor-pointer"
            >
              Publish Homepage Changes
            </button>
          </form>
        ) : null}
      </div>
    </div>
  );
}
