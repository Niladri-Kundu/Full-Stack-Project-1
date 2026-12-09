export const BOOK_CATEGORIES = [
  'Fiction',
  'Non-Fiction',
  'Science Fiction & Fantasy',
  'Mystery & Thriller',
  'Romance',
  'Self-Help & Personal Development',
  'Business & Finance',
  'History & Biography',
  'Science & Technology',
  'Philosophy',
  "Children's Books",
  'Academic & Educational',
  'Comics & Manga',
  'Graphic Novels',
  'Poetry',
] as const;

export type BookCategory = (typeof BOOK_CATEGORIES)[number];

export type BookFormat = 'Paperback' | 'Hardcover' | 'E-book';

export type ComicSubgenre =
  | 'Manga Collection'
  | 'Superhero Comics'
  | 'Graphic Novel'
  | 'Indie Series';

export type CoverStyleTheme =
  | 'forest'
  | 'burgundy'
  | 'ochre'
  | 'slate'
  | 'indigo'
  | 'terracotta'
  | 'espresso'
  | 'sage';

export type CoverMotif =
  | 'botanical'
  | 'celestial'
  | 'arch'
  | 'geometric'
  | 'waves'
  | 'compass'
  | 'ink'
  | 'quill';

export interface Author {
  id: string;
  name: string;
  nationality: string;
  bio: string;
  notableWorks?: string[];
}

export interface BookReview {
  id: string;
  bookId: string;
  userId: string;
  userName: string;
  rating: number;
  title: string;
  comment: string;
  createdAt: string;
  verifiedPurchase?: boolean;
}

export interface Book {
  id: string;
  title: string;
  subtitle?: string;
  authorId: string;
  authorName: string;
  category: BookCategory;
  tags: string[];
  originalPrice: number;
  price: number;
  currency: string;
  rating: number;
  reviewCount: number;
  stock: number;
  isPreOrder?: boolean;
  releaseDate?: string;
  isFeatured?: boolean;
  isBestseller?: boolean;
  isNewRelease?: boolean;
  isTrending?: boolean;
  isStaffPick?: boolean;
  staffNote?: string;
  publisher: string;
  isbn: string;
  language: string;
  publicationYear: number;
  publicationDate: string;
  pages: number;
  formats: BookFormat[];
  description: string;
  synopsis: string;
  coverImage?: string;
  coverTheme: CoverStyleTheme;
  coverMotif: CoverMotif;
  comicSubgenre?: ComicSubgenre;
  seriesName?: string;
  volumeNumber?: number;
  popularityScore: number;
}

export interface CuratedList {
  id: string;
  title: string;
  curator: string;
  description: string;
  season: string;
  bookIds: string[];
}

export interface StoreBanners {
  announcement: string;
  heroEyebrow: string;
  heroHeadline: string;
  heroTagline: string;
  heroCtaLabel: string;
  featuredCollectionTitle: string;
  featuredCollectionSubtitle: string;
  seasonalOfferHeadline: string;
  seasonalOfferCode: string;
}

export interface SavedAddress {
  id: string;
  label: string;
  fullName: string;
  phone: string;
  line1: string;
  city: string;
  state: string;
  postalCode: string;
  isDefault?: boolean;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  phone?: string;
  createdAt: string;
  addresses: SavedAddress[];
  wishlist: string[];
}

export interface CartItem {
  bookId: string;
  title: string;
  authorName: string;
  format: BookFormat;
  unitPrice: number;
  originalUnitPrice: number;
  quantity: number;
  coverImage?: string;
  coverTheme: CoverStyleTheme;
  coverMotif: CoverMotif;
  category: BookCategory;
  isGiftCard?: boolean;
  giftRecipientEmail?: string;
  giftMessage?: string;
}

export type PaymentMethod = 'UPI' | 'CARD' | 'NETBANKING' | 'WALLET';

export type OrderStatus =
  | 'Confirmed'
  | 'Packed'
  | 'Shipped'
  | 'Out for Delivery'
  | 'Delivered'
  | 'Cancelled';

export interface OrderItem {
  bookId: string;
  title: string;
  authorName: string;
  format: BookFormat;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  invoiceNumber: string;
  userId?: string;
  isGuest: boolean;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: {
    line1: string;
    city: string;
    state: string;
    postalCode: string;
  };
  items: OrderItem[];
  subtotal: number;
  discountAmount: number;
  couponCode?: string;
  shippingCharge: number;
  total: number;
  paymentMethod: PaymentMethod;
  paymentReference: string;
  paymentStatus: 'Paid (Test Mode)';
  status: OrderStatus;
  trackingCode: string;
  createdAt: string;
  estimatedDelivery: string;
}

export interface CouponValidationResult {
  valid: boolean;
  code?: string;
  description?: string;
  discountAmount: number;
  message: string;
}

export interface AdminOverviewData {
  metrics: {
    totalRevenue: number;
    totalOrders: number;
    totalBooks: number;
    lowStockCount: number;
    outOfStockCount: number;
    totalCustomers: number;
    newsletterSubscribers: number;
  };
  categoryBreakdown: Array<{
    category: string;
    bookCount: number;
    totalStock: number;
    revenue: number;
  }>;
  orders: Order[];
  customers: Array<{
    id: string;
    name: string;
    email: string;
    createdAt: string;
    orderCount: number;
    totalSpend: number;
  }>;
}
