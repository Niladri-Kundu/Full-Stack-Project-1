import type {
  Book,
  BookCategory,
  BookFormat,
  CartItem,
  CouponValidationResult,
} from '../types/bookstore';

export const FREE_SHIPPING_THRESHOLD = 799;
export const STANDARD_SHIPPING_FEE = 69;

export interface CatalogueFilters {
  query: string;
  category: BookCategory | 'All';
  author: string;
  language: string;
  minPrice: number | null;
  maxPrice: number | null;
  minRating: number;
  year: string;
  inStockOnly: boolean;
  sortBy: 'popularity' | 'newest' | 'price-asc' | 'price-desc' | 'rating';
}

export const DEFAULT_FILTERS: CatalogueFilters = {
  query: '',
  category: 'All',
  author: 'All',
  language: 'All',
  minPrice: null,
  maxPrice: null,
  minRating: 0,
  year: 'All',
  inStockOnly: false,
  sortBy: 'popularity',
};

export function formatINR(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `₹${safe.toLocaleString('en-IN')}`;
}

export function getDiscountPercent(originalPrice: number, price: number): number {
  if (originalPrice <= 0 || price >= originalPrice) return 0;
  return Math.round(((originalPrice - price) / originalPrice) * 100);
}

export function getFormatPrice(basePrice: number, format: BookFormat): number {
  if (format === 'Hardcover') return Math.round(basePrice * 1.35);
  if (format === 'E-book') return Math.round(basePrice * 0.65);
  return Math.round(basePrice);
}

export function isSafeAssetUrl(url?: string): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (trimmed.startsWith('/src/assets/') || trimmed.startsWith('/uploads/') || trimmed.startsWith('/assets/')) {
    return !trimmed.includes('..');
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function filterAndSortBooks(books: Book[], filters: CatalogueFilters): Book[] {
  const q = filters.query.trim().toLowerCase();

  const filtered = books.filter((book) => {
    if (q) {
      const searchable = [
        book.title,
        book.subtitle ?? '',
        book.authorName,
        book.isbn,
        book.category,
        book.publisher,
        book.seriesName ?? '',
        ...book.tags,
      ]
        .join(' ')
        .toLowerCase();
      if (!searchable.includes(q)) return false;
    }

    if (filters.category !== 'All' && book.category !== filters.category) {
      return false;
    }

    if (filters.author !== 'All' && book.authorName !== filters.author) {
      return false;
    }

    if (filters.language !== 'All' && book.language !== filters.language) {
      return false;
    }

    if (filters.minPrice !== null && book.price < filters.minPrice) {
      return false;
    }

    if (filters.maxPrice !== null && book.price > filters.maxPrice) {
      return false;
    }

    if (filters.minRating > 0 && book.rating < filters.minRating) {
      return false;
    }

    if (filters.year !== 'All') {
      if (filters.year === 'pre-2020' && book.publicationYear >= 2020) return false;
      if (filters.year !== 'pre-2020' && String(book.publicationYear) !== filters.year) {
        return false;
      }
    }

    if (filters.inStockOnly && book.stock <= 0 && !book.isPreOrder) {
      return false;
    }

    return true;
  });

  const sorted = [...filtered];
  switch (filters.sortBy) {
    case 'newest':
      sorted.sort((a, b) => b.publicationDate.localeCompare(a.publicationDate));
      break;
    case 'price-asc':
      sorted.sort((a, b) => a.price - b.price);
      break;
    case 'price-desc':
      sorted.sort((a, b) => b.price - a.price);
      break;
    case 'rating':
      sorted.sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount);
      break;
    case 'popularity':
    default:
      sorted.sort((a, b) => b.popularityScore - a.popularityScore);
      break;
  }

  return sorted;
}

export function evaluateCoupon(
  rawCode: string,
  items: Pick<CartItem, 'unitPrice' | 'quantity' | 'category' | 'isGiftCard'>[]
): CouponValidationResult {
  const code = rawCode.trim().toUpperCase();
  const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);

  if (!code) {
    return { valid: false, discountAmount: 0, message: 'Enter a promo code to apply.' };
  }
  if (subtotal <= 0) {
    return { valid: false, discountAmount: 0, message: 'Add books to your bag first.' };
  }

  if (code === 'READER15') {
    const discount = Math.min(Math.round(subtotal * 0.15), 600);
    return {
      valid: true,
      code,
      description: '15% off your order (up to ₹600)',
      discountAmount: discount,
      message: `Applied READER15 — saved ${formatINR(discount)}.`,
    };
  }

  if (code === 'WELCOME100') {
    if (subtotal < 499) {
      return {
        valid: false,
        discountAmount: 0,
        message: 'WELCOME100 requires a minimum subtotal of ₹499.',
      };
    }
    return {
      valid: true,
      code,
      description: 'Flat ₹100 off orders above ₹499',
      discountAmount: 100,
      message: 'Applied WELCOME100 — saved ₹100.',
    };
  }

  if (code === 'MANGA20') {
    const comicsSubtotal = items
      .filter((i) => i.category === 'Comics & Manga' || i.category === 'Graphic Novels')
      .reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);

    if (comicsSubtotal <= 0) {
      return {
        valid: false,
        discountAmount: 0,
        message: 'MANGA20 applies only to Comics, Manga, or Graphic Novels.',
      };
    }
    const discount = Math.round(comicsSubtotal * 0.2);
    return {
      valid: true,
      code,
      description: '20% off all Comics, Manga & Graphic Novels',
      discountAmount: discount,
      message: `Applied MANGA20 — saved ${formatINR(discount)} on comics & manga.`,
    };
  }

  return {
    valid: false,
    discountAmount: 0,
    message: 'Invalid code. Try READER15, WELCOME100, or MANGA20.',
  };
}

export interface CartTotals {
  itemCount: number;
  subtotal: number;
  catalogSavings: number;
  couponDiscount: number;
  shippingCharge: number;
  total: number;
  freeShippingRemaining: number;
}

export function calculateCartTotals(
  items: CartItem[],
  couponCode?: string
): CartTotals {
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const catalogSavings = items.reduce(
    (sum, item) =>
      sum + Math.max(0, item.originalUnitPrice - item.unitPrice) * item.quantity,
    0
  );

  const couponResult = couponCode ? evaluateCoupon(couponCode, items) : null;
  const couponDiscount = couponResult?.valid ? couponResult.discountAmount : 0;

  const hasPhysicalItem = items.some((i) => i.format !== 'E-book' && !i.isGiftCard);
  const discountedSubtotal = Math.max(0, subtotal - couponDiscount);
  const shippingCharge =
    !hasPhysicalItem || discountedSubtotal === 0 || discountedSubtotal >= FREE_SHIPPING_THRESHOLD
      ? 0
      : STANDARD_SHIPPING_FEE;

  const total = Math.max(0, discountedSubtotal + shippingCharge);
  const freeShippingRemaining =
    hasPhysicalItem && discountedSubtotal < FREE_SHIPPING_THRESHOLD
      ? FREE_SHIPPING_THRESHOLD - discountedSubtotal
      : 0;

  return {
    itemCount,
    subtotal,
    catalogSavings,
    couponDiscount,
    shippingCharge,
    total,
    freeShippingRemaining,
  };
}

export function getPersonalizedRecommendations(
  allBooks: Book[],
  recentBookIds: string[],
  wishlistIds: string[],
  limit = 4
): Book[] {
  const preferredIds = new Set([...recentBookIds, ...wishlistIds]);
  const preferredCategories = new Set<string>();
  const preferredAuthors = new Set<string>();

  for (const book of allBooks) {
    if (preferredIds.has(book.id)) {
      preferredCategories.add(book.category);
      preferredAuthors.add(book.authorId);
    }
  }

  const scored = allBooks
    .filter((b) => !recentBookIds.slice(0, 2).includes(b.id))
    .map((book) => {
      let score = book.popularityScore * 0.1 + book.rating * 10;
      if (preferredCategories.has(book.category)) score += 35;
      if (preferredAuthors.has(book.authorId)) score += 25;
      if (book.isStaffPick) score += 8;
      return { book, score };
    })
    .sort((a, b) => b.score - a.score);

  return scored.slice(0, limit).map((s) => s.book);
}
