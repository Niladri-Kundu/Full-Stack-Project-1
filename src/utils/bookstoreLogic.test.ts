import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateCartTotals,
  DEFAULT_FILTERS,
  evaluateCoupon,
  filterAndSortBooks,
  getDiscountPercent,
  getFormatPrice,
  isSafeAssetUrl,
} from './bookstoreLogic';
import type { Book, CartItem } from '../types/bookstore';

const SAMPLE_BOOKS: Book[] = [
  {
    id: 'b1',
    title: 'The Salt Lantern',
    authorId: 'a1',
    authorName: 'Meera Krishnan',
    category: 'Fiction',
    tags: ['coastal', 'literary'],
    originalPrice: 599,
    price: 449,
    currency: 'INR',
    rating: 4.8,
    reviewCount: 42,
    stock: 15,
    publisher: 'Alder House',
    isbn: '978-93-5520-101-1',
    language: 'English',
    publicationYear: 2025,
    publicationDate: '2025-09-10',
    pages: 344,
    formats: ['Paperback', 'Hardcover', 'E-book'],
    description: 'Coastal literary fiction.',
    synopsis: 'A lighthouse keeper preserves letters from strangers.',
    coverTheme: 'forest',
    coverMotif: 'waves',
    popularityScore: 95,
  },
  {
    id: 'b2',
    title: 'Crimson Moon Ronin Vol. 1',
    authorId: 'a2',
    authorName: 'Kenji Takahashi',
    category: 'Comics & Manga',
    tags: ['samurai', 'manga'],
    originalPrice: 699,
    price: 549,
    currency: 'INR',
    rating: 4.9,
    reviewCount: 88,
    stock: 0,
    publisher: 'Kuro Ink Press',
    isbn: '978-93-5520-204-9',
    language: 'English',
    publicationYear: 2024,
    publicationDate: '2024-06-14',
    pages: 212,
    formats: ['Paperback', 'E-book'],
    description: 'Shonen samurai manga.',
    synopsis: 'A wandering bladesmith protects Kyoto rooftops.',
    coverTheme: 'burgundy',
    coverMotif: 'ink',
    comicSubgenre: 'Manga Collection',
    seriesName: 'Crimson Moon Ronin',
    volumeNumber: 1,
    popularityScore: 98,
  },
  {
    id: 'b3',
    title: 'Atlas of Quiet Minds',
    authorId: 'a3',
    authorName: 'Dr. Elena Rostova',
    category: 'Philosophy',
    tags: ['stoicism', 'essays'],
    originalPrice: 499,
    price: 499,
    currency: 'INR',
    rating: 4.3,
    reviewCount: 19,
    stock: 8,
    publisher: 'Linden Press',
    isbn: '978-93-5520-308-4',
    language: 'Hindi',
    publicationYear: 2019,
    publicationDate: '2019-11-02',
    pages: 268,
    formats: ['Paperback', 'Hardcover'],
    description: 'Contemplative essays.',
    synopsis: 'Essays on attention in a noisy century.',
    coverTheme: 'slate',
    coverMotif: 'compass',
    popularityScore: 72,
  },
];

test('discount percentage and format prices calculate accurately', () => {
  assert.equal(getDiscountPercent(599, 449), 25);
  assert.equal(getDiscountPercent(499, 499), 0);
  assert.equal(getFormatPrice(400, 'Paperback'), 400);
  assert.equal(getFormatPrice(400, 'Hardcover'), 540);
  assert.equal(getFormatPrice(400, 'E-book'), 260);
});

test('filterAndSortBooks filters by query, ISBN, category, stock, and sorts', () => {
  const byIsbn = filterAndSortBooks(SAMPLE_BOOKS, {
    ...DEFAULT_FILTERS,
    query: '978-93-5520-204-9',
  });
  assert.equal(byIsbn.length, 1);
  assert.equal(byIsbn[0].id, 'b2');

  const inStockOnly = filterAndSortBooks(SAMPLE_BOOKS, {
    ...DEFAULT_FILTERS,
    inStockOnly: true,
    sortBy: 'price-asc',
  });
  assert.deepEqual(
    inStockOnly.map((b) => b.id),
    ['b1', 'b3']
  );

  const pre2020 = filterAndSortBooks(SAMPLE_BOOKS, {
    ...DEFAULT_FILTERS,
    year: 'pre-2020',
  });
  assert.deepEqual(
    pre2020.map((b) => b.id),
    ['b3']
  );
});

test('coupons and cart totals compute shipping, discounts, and free-shipping threshold', () => {
  const items: CartItem[] = [
    {
      bookId: 'b1',
      title: 'The Salt Lantern',
      authorName: 'Meera Krishnan',
      format: 'Paperback',
      unitPrice: 449,
      originalUnitPrice: 599,
      quantity: 1,
      coverTheme: 'forest',
      coverMotif: 'waves',
      category: 'Fiction',
    },
  ];

  const baseTotals = calculateCartTotals(items);
  assert.equal(baseTotals.subtotal, 449);
  assert.equal(baseTotals.catalogSavings, 150);
  assert.equal(baseTotals.shippingCharge, 69);
  assert.equal(baseTotals.total, 518);

  const withReader15 = calculateCartTotals(items, 'READER15');
  assert.equal(withReader15.couponDiscount, 67);
  assert.equal(withReader15.total, 449 - 67 + 69);

  const invalidManga = evaluateCoupon('MANGA20', items);
  assert.equal(invalidManga.valid, false);

  const twoBooks: CartItem[] = [
    ...items,
    {
      bookId: 'b2',
      title: 'Crimson Moon Ronin Vol. 1',
      authorName: 'Kenji Takahashi',
      format: 'Paperback',
      unitPrice: 549,
      originalUnitPrice: 699,
      quantity: 1,
      coverTheme: 'burgundy',
      coverMotif: 'ink',
      category: 'Comics & Manga',
    },
  ];
  const freeShippingTotals = calculateCartTotals(twoBooks, 'MANGA20');
  assert.equal(freeShippingTotals.couponDiscount, 110);
  assert.equal(freeShippingTotals.shippingCharge, 0);
  assert.equal(freeShippingTotals.total, 449 + 549 - 110);
});

test('isSafeAssetUrl blocks javascript and data schemes', () => {
  assert.equal(isSafeAssetUrl('/src/assets/images/test.jpg'), true);
  assert.equal(isSafeAssetUrl('/uploads/cover.png'), true);
  assert.equal(isSafeAssetUrl('https://example.com/book.jpg'), true);
  assert.equal(isSafeAssetUrl('javascript:alert(1)'), false);
  assert.equal(isSafeAssetUrl('data:text/html,<script>alert(1)</script>'), false);
  assert.equal(isSafeAssetUrl('/uploads/../secret.txt'), false);
});
