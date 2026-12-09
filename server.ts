import crypto from 'crypto';
import express from 'express';
import path from 'path';
import type { Request, Response, NextFunction } from 'express';
import { createServer as createViteServer } from 'vite';
import {
  BOOK_CATEGORIES,
  type AdminOverviewData,
  type Book,
  type BookCategory,
  type BookFormat,
  type Order,
  type OrderStatus,
  type PaymentMethod,
  type UserProfile,
} from './src/types/bookstore';
import {
  evaluateCoupon,
  FREE_SHIPPING_THRESHOLD,
  getFormatPrice,
  isSafeAssetUrl,
  STANDARD_SHIPPING_FEE,
} from './src/utils/bookstoreLogic';
import {
  getStore,
  hashPassword,
  persistStore,
  saveUploadedCoverImage,
  signAuthToken,
  timingSafeStringEqual,
  UPLOADS_DIR,
  verifyAuthToken,
  verifyPassword,
  type StoredUser,
  type TokenPayload,
} from './server/db';

const PORT = 3000;

interface AuthedRequest extends Request {
  auth?: TokenPayload;
}

function sanitizeUser(user: StoredUser): UserProfile {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    createdAt: user.createdAt,
    addresses: user.addresses,
    wishlist: user.wishlist,
  };
}

function extractBearer(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  return header.slice(7).trim();
}

function requireCustomerAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const token = extractBearer(req);
  if (!token) {
    res.status(401).json({ error: 'Please sign in to continue.' });
    return;
  }
  const payload = verifyAuthToken(token);
  if (!payload || payload.role !== 'customer') {
    res.status(401).json({ error: 'Session expired. Please sign in again.' });
    return;
  }
  req.auth = payload;
  next();
}

function requireAdminAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const token = extractBearer(req);
  if (!token) {
    res.status(401).json({ error: 'Admin sign-in required.' });
    return;
  }
  const payload = verifyAuthToken(token);
  if (!payload || payload.role !== 'admin') {
    res.status(403).json({ error: 'Admin authorization required.' });
    return;
  }
  req.auth = payload;
  next();
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

function getConfiguredAdminPasscode(): string {
  return (process.env.ADMIN_PASSCODE ?? '').trim();
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '4mb' }));

  // Serve uploaded cover images safely
  app.use('/uploads', express.static(UPLOADS_DIR));

  // ---------- PUBLIC BOOTSTRAP & CATALOGUE ROUTES ----------

  app.get('/api/bootstrap', (_req, res) => {
    const store = getStore();
    res.json({
      books: store.books,
      authors: store.authors,
      reviews: store.reviews,
      curatedLists: store.curatedLists,
      banners: store.banners,
    });
  });

  app.get('/api/books', (_req, res) => {
    const store = getStore();
    res.json({ books: store.books });
  });

  app.get('/api/books/:id', (req, res) => {
    const store = getStore();
    const book = store.books.find((b) => b.id === req.params.id);
    if (!book) {
      res.status(404).json({ error: 'Book not found.' });
      return;
    }
    const author = store.authors.find((a) => a.id === book.authorId) ?? null;
    const reviews = store.reviews.filter((r) => r.bookId === book.id);
    res.json({ book, author, reviews });
  });

  app.post('/api/books/:id/reviews', requireCustomerAuth, (req: AuthedRequest, res) => {
    const store = getStore();
    const book = store.books.find((b) => b.id === req.params.id);
    if (!book) {
      res.status(404).json({ error: 'Book not found.' });
      return;
    }
    const user = store.users.find((u) => u.id === req.auth?.sub);
    if (!user) {
      res.status(401).json({ error: 'User account not found.' });
      return;
    }

    const rating = Number(req.body?.rating);
    const title = String(req.body?.title ?? '').trim().slice(0, 120);
    const comment = String(req.body?.comment ?? '').trim().slice(0, 1200);

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      res.status(400).json({ error: 'Rating must be between 1 and 5 stars.' });
      return;
    }
    if (title.length < 3 || comment.length < 8) {
      res.status(400).json({ error: 'Please include a short headline and review comment.' });
      return;
    }

    const verifiedPurchase = store.orders.some(
      (ord) =>
        (ord.userId === user.id || ord.customerEmail.toLowerCase() === user.email.toLowerCase()) &&
        ord.items.some((item) => item.bookId === book.id)
    );

    const review = {
      id: `rev-${crypto.randomUUID().slice(0, 8)}`,
      bookId: book.id,
      userId: user.id,
      userName: user.name,
      rating,
      title,
      comment,
      createdAt: new Date().toISOString(),
      verifiedPurchase,
    };

    store.reviews.unshift(review);
    const bookReviews = store.reviews.filter((r) => r.bookId === book.id);
    const avg =
      bookReviews.reduce((sum, r) => sum + r.rating, 0) / Math.max(1, bookReviews.length);
    book.rating = Number(avg.toFixed(1));
    book.reviewCount = Math.max(book.reviewCount + 1, bookReviews.length);
    persistStore(store);

    res.status(201).json({ review, book });
  });

  app.post('/api/coupons/validate', (req, res) => {
    const code = String(req.body?.code ?? '');
    const items = Array.isArray(req.body?.items) ? req.body.items : [];
    const store = getStore();

    // Compute authoritative prices from DB when bookId matches
    const normalizedItems = items.map((item: { bookId?: string; format?: BookFormat; quantity?: number; isGiftCard?: boolean; unitPrice?: number }) => {
      const qty = Math.max(1, Math.min(20, Math.floor(Number(item.quantity) || 1)));
      if (item.isGiftCard) {
        const giftAmt = Math.max(250, Math.min(10000, Math.round(Number(item.unitPrice) || 500)));
        return {
          unitPrice: giftAmt,
          quantity: qty,
          category: 'Fiction' as BookCategory,
          isGiftCard: true,
        };
      }
      const book = store.books.find((b) => b.id === item.bookId);
      const format: BookFormat =
        item.format === 'Hardcover' || item.format === 'E-book' ? item.format : 'Paperback';
      return {
        unitPrice: book ? getFormatPrice(book.price, format) : 0,
        quantity: qty,
        category: (book?.category ?? 'Fiction') as BookCategory,
        isGiftCard: false,
      };
    });

    const result = evaluateCoupon(code, normalizedItems);
    res.json(result);
  });

  // ---------- ORDERS & TEST PAYMENT GATEWAY ----------

  app.post('/api/orders', (req: AuthedRequest, res) => {
    const store = getStore();
    const token = extractBearer(req);
    const authPayload = token ? verifyAuthToken(token) : null;
    const customerUser =
      authPayload?.role === 'customer'
        ? store.users.find((u) => u.id === authPayload.sub)
        : undefined;

    const customerName = String(req.body?.customerName ?? '').trim().slice(0, 100);
    const customerEmail = String(req.body?.customerEmail ?? '').trim().toLowerCase().slice(0, 120);
    const customerPhone = String(req.body?.customerPhone ?? '').trim().slice(0, 24);
    const shippingAddress = {
      line1: String(req.body?.shippingAddress?.line1 ?? '').trim().slice(0, 180),
      city: String(req.body?.shippingAddress?.city ?? '').trim().slice(0, 80),
      state: String(req.body?.shippingAddress?.state ?? '').trim().slice(0, 80),
      postalCode: String(req.body?.shippingAddress?.postalCode ?? '').trim().slice(0, 16),
    };

    const paymentMethod = req.body?.paymentMethod as PaymentMethod;
    const validPaymentMethods: PaymentMethod[] = ['UPI', 'CARD', 'NETBANKING', 'WALLET'];
    if (!validPaymentMethods.includes(paymentMethod)) {
      res.status(400).json({ error: 'Please choose a valid payment method.' });
      return;
    }

    if (customerName.length < 2 || !isValidEmail(customerEmail) || customerPhone.length < 7) {
      res.status(400).json({ error: 'Please enter valid contact details (name, email, phone).' });
      return;
    }
    if (
      shippingAddress.line1.length < 4 ||
      shippingAddress.city.length < 2 ||
      shippingAddress.state.length < 2 ||
      shippingAddress.postalCode.length < 4
    ) {
      res.status(400).json({ error: 'Please complete your full shipping address.' });
      return;
    }

    const rawItems = Array.isArray(req.body?.items) ? req.body.items : [];
    if (rawItems.length === 0) {
      res.status(400).json({ error: 'Your shopping bag is empty.' });
      return;
    }

    const orderItems: Order['items'] = [];
    const couponItems: Array<{
      unitPrice: number;
      quantity: number;
      category: BookCategory;
      isGiftCard?: boolean;
    }> = [];
    let hasPhysical = false;

    for (const raw of rawItems) {
      const qty = Math.floor(Number(raw?.quantity));
      if (!Number.isInteger(qty) || qty < 1 || qty > 20) {
        res.status(400).json({ error: 'Invalid item quantity.' });
        return;
      }

      if (raw?.isGiftCard) {
        const giftValue = Math.round(Number(raw?.unitPrice));
        if (![500, 1000, 2000, 5000].includes(giftValue)) {
          res.status(400).json({ error: 'Invalid gift card denomination.' });
          return;
        }
        orderItems.push({
          bookId: String(raw.bookId || `gift-${giftValue}`),
          title: `Reader's Paradise E-Gift Card (₹${giftValue})`,
          authorName: "Reader's Paradise",
          format: 'E-book',
          quantity: qty,
          unitPrice: giftValue,
          lineTotal: giftValue * qty,
        });
        couponItems.push({
          unitPrice: giftValue,
          quantity: qty,
          category: 'Fiction',
          isGiftCard: true,
        });
        continue;
      }

      const book = store.books.find((b) => b.id === raw?.bookId);
      if (!book) {
        res.status(400).json({ error: 'One or more books in your bag could not be found.' });
        return;
      }
      const format: BookFormat =
        raw?.format === 'Hardcover' || raw?.format === 'E-book' ? raw.format : 'Paperback';
      if (format !== 'E-book' && !book.isPreOrder && book.stock < qty) {
        res
          .status(400)
          .json({ error: `Only ${book.stock} copies of "${book.title}" remain in stock.` });
        return;
      }

      const unitPrice = getFormatPrice(book.price, format);
      orderItems.push({
        bookId: book.id,
        title: book.title,
        authorName: book.authorName,
        format,
        quantity: qty,
        unitPrice,
        lineTotal: unitPrice * qty,
      });
      couponItems.push({
        unitPrice,
        quantity: qty,
        category: book.category,
      });
      if (format !== 'E-book') hasPhysical = true;
    }

    const subtotal = orderItems.reduce((sum, item) => sum + item.lineTotal, 0);
    const rawCoupon = String(req.body?.couponCode ?? '').trim();
    const couponCheck = rawCoupon ? evaluateCoupon(rawCoupon, couponItems) : null;
    const discountAmount = couponCheck?.valid ? couponCheck.discountAmount : 0;
    const afterDiscount = Math.max(0, subtotal - discountAmount);
    const shippingCharge =
      !hasPhysical || afterDiscount >= FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING_FEE;
    const total = afterDiscount + shippingCharge;

    // Decrement physical inventory
    for (const item of orderItems) {
      if (item.format === 'E-book') continue;
      const book = store.books.find((b) => b.id === item.bookId);
      if (book && !book.isPreOrder) {
        book.stock = Math.max(0, book.stock - item.quantity);
      }
    }

    const seq = 1044 + store.orders.length;
    const orderNumber = `RP-2026-${seq}`;
    const invoiceNumber = `INV-2026-${seq}`;
    const paymentRef = `TEST-${paymentMethod}-${crypto.randomInt(100000, 999999)}`;
    const trackingCode = `RPTRK-${crypto.randomInt(100000, 999999)}`;
    const estDate = new Date(Date.now() + 4 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

    const newOrder: Order = {
      id: `ord-${crypto.randomUUID().slice(0, 8)}`,
      orderNumber,
      invoiceNumber,
      userId: customerUser?.id,
      isGuest: !customerUser,
      customerName,
      customerEmail,
      customerPhone,
      shippingAddress,
      items: orderItems,
      subtotal,
      discountAmount,
      couponCode: couponCheck?.valid ? couponCheck.code : undefined,
      shippingCharge,
      total,
      paymentMethod,
      paymentReference: paymentRef,
      paymentStatus: 'Paid (Test Mode)',
      status: 'Confirmed',
      trackingCode,
      createdAt: new Date().toISOString(),
      estimatedDelivery: estDate,
    };

    store.orders.unshift(newOrder);
    persistStore(store);

    res.status(201).json({ order: newOrder, books: store.books });
  });

  app.get('/api/orders/track/:orderNumber', (req, res) => {
    const store = getStore();
    const orderNum = String(req.params.orderNumber ?? '').trim().toUpperCase();
    const email = String(req.query.email ?? '').trim().toLowerCase();
    const order = store.orders.find((o) => o.orderNumber.toUpperCase() === orderNum);
    if (!order || (email && order.customerEmail.toLowerCase() !== email)) {
      res.status(404).json({ error: 'Order not found. Check your order number and email.' });
      return;
    }
    res.json({
      order: {
        orderNumber: order.orderNumber,
        status: order.status,
        trackingCode: order.trackingCode,
        estimatedDelivery: order.estimatedDelivery,
        createdAt: order.createdAt,
        itemCount: order.items.reduce((s, i) => s + i.quantity, 0),
        total: order.total,
      },
    });
  });

  // ---------- CUSTOMER AUTHENTICATION & ACCOUNT ROUTES ----------

  app.post('/api/auth/register', (req, res) => {
    const store = getStore();
    const name = String(req.body?.name ?? '').trim().slice(0, 80);
    const email = String(req.body?.email ?? '').trim().toLowerCase().slice(0, 120);
    const password = String(req.body?.password ?? '');
    const phone = String(req.body?.phone ?? '').trim().slice(0, 24);

    if (name.length < 2) {
      res.status(400).json({ error: 'Please enter your full name.' });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (password.length < 6) {
      res.status(400).json({ error: 'Password must be at least 6 characters long.' });
      return;
    }
    if (store.users.some((u) => u.email.toLowerCase() === email)) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const { salt, hash } = hashPassword(password);
    const newUser: StoredUser = {
      id: `usr-${crypto.randomUUID().slice(0, 8)}`,
      name,
      email,
      phone: phone || undefined,
      passwordSalt: salt,
      passwordHash: hash,
      createdAt: new Date().toISOString(),
      addresses: [],
      wishlist: [],
    };

    store.users.push(newUser);
    persistStore(store);

    const token = signAuthToken({ sub: newUser.id, role: 'customer', email: newUser.email });
    res.status(201).json({ token, user: sanitizeUser(newUser) });
  });

  app.post('/api/auth/login', (req, res) => {
    const store = getStore();
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const password = String(req.body?.password ?? '');

    const user = store.users.find((u) => u.email.toLowerCase() === email);
    if (!user || !verifyPassword(password, user.passwordSalt, user.passwordHash)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const token = signAuthToken({ sub: user.id, role: 'customer', email: user.email });
    res.json({ token, user: sanitizeUser(user) });
  });

  app.get('/api/auth/me', requireCustomerAuth, (req: AuthedRequest, res) => {
    const store = getStore();
    const user = store.users.find((u) => u.id === req.auth?.sub);
    if (!user) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    const orders = store.orders.filter(
      (o) => o.userId === user.id || o.customerEmail.toLowerCase() === user.email.toLowerCase()
    );
    const reviews = store.reviews.filter((r) => r.userId === user.id);
    res.json({ user: sanitizeUser(user), orders, reviews });
  });

  app.put('/api/auth/profile', requireCustomerAuth, (req: AuthedRequest, res) => {
    const store = getStore();
    const user = store.users.find((u) => u.id === req.auth?.sub);
    if (!user) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    const name = String(req.body?.name ?? '').trim().slice(0, 80);
    const phone = String(req.body?.phone ?? '').trim().slice(0, 24);
    if (name.length < 2) {
      res.status(400).json({ error: 'Name must be at least 2 characters.' });
      return;
    }
    user.name = name;
    user.phone = phone || undefined;
    persistStore(store);
    res.json({ user: sanitizeUser(user) });
  });

  app.post('/api/auth/addresses', requireCustomerAuth, (req: AuthedRequest, res) => {
    const store = getStore();
    const user = store.users.find((u) => u.id === req.auth?.sub);
    if (!user) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }

    const label = String(req.body?.label ?? 'Home').trim().slice(0, 40);
    const fullName = String(req.body?.fullName ?? user.name).trim().slice(0, 80);
    const phone = String(req.body?.phone ?? '').trim().slice(0, 24);
    const line1 = String(req.body?.line1 ?? '').trim().slice(0, 180);
    const city = String(req.body?.city ?? '').trim().slice(0, 80);
    const state = String(req.body?.state ?? '').trim().slice(0, 80);
    const postalCode = String(req.body?.postalCode ?? '').trim().slice(0, 16);

    if (line1.length < 4 || city.length < 2 || state.length < 2 || postalCode.length < 4) {
      res.status(400).json({ error: 'Please complete all address fields.' });
      return;
    }

    const address = {
      id: `addr-${crypto.randomUUID().slice(0, 8)}`,
      label,
      fullName,
      phone,
      line1,
      city,
      state,
      postalCode,
      isDefault: user.addresses.length === 0,
    };
    user.addresses.push(address);
    persistStore(store);
    res.status(201).json({ user: sanitizeUser(user) });
  });

  app.delete('/api/auth/addresses/:id', requireCustomerAuth, (req: AuthedRequest, res) => {
    const store = getStore();
    const user = store.users.find((u) => u.id === req.auth?.sub);
    if (!user) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    user.addresses = user.addresses.filter((a) => a.id !== req.params.id);
    persistStore(store);
    res.json({ user: sanitizeUser(user) });
  });

  app.post('/api/auth/wishlist/:bookId', requireCustomerAuth, (req: AuthedRequest, res) => {
    const store = getStore();
    const user = store.users.find((u) => u.id === req.auth?.sub);
    if (!user) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    const bookId = req.params.bookId;
    if (!store.books.some((b) => b.id === bookId)) {
      res.status(404).json({ error: 'Book not found.' });
      return;
    }
    if (user.wishlist.includes(bookId)) {
      user.wishlist = user.wishlist.filter((id) => id !== bookId);
    } else {
      user.wishlist.push(bookId);
    }
    persistStore(store);
    res.json({ user: sanitizeUser(user) });
  });

  // ---------- NEWSLETTER & CONTACT ROUTES ----------

  app.post('/api/newsletter', (req, res) => {
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    const store = getStore();
    if (!store.newsletterEmails.includes(email)) {
      store.newsletterEmails.push(email);
      persistStore(store);
    }
    res.status(201).json({
      message: 'Welcome to the Reader’s Paradise letter. Your 15% code is READER15.',
    });
  });

  app.post('/api/contact', (req, res) => {
    const name = String(req.body?.name ?? '').trim().slice(0, 80);
    const email = String(req.body?.email ?? '').trim().toLowerCase().slice(0, 120);
    const subject = String(req.body?.subject ?? 'General Inquiry').trim().slice(0, 120);
    const message = String(req.body?.message ?? '').trim().slice(0, 1500);

    if (name.length < 2 || !isValidEmail(email) || message.length < 8) {
      res.status(400).json({ error: 'Please provide your name, email, and message.' });
      return;
    }
    const store = getStore();
    store.contactMessages.unshift({
      id: `msg-${crypto.randomUUID().slice(0, 8)}`,
      name,
      email,
      subject,
      message,
      createdAt: new Date().toISOString(),
    });
    persistStore(store);
    res.status(201).json({ message: 'Thank you for writing. Our booksellers will respond within 24 hours.' });
  });

  // ---------- ADMIN AUTH & MANAGEMENT ROUTES ----------

  app.get('/api/admin/status', (_req, res) => {
    const store = getStore();
    const envPasscode = getConfiguredAdminPasscode();
    const needsSetup = !envPasscode && !store.adminCredential;
    res.json({
      needsSetup,
      usesEnvPasscode: Boolean(envPasscode),
    });
  });

  app.post('/api/admin/setup', (req, res) => {
    const store = getStore();
    if (getConfiguredAdminPasscode() || store.adminCredential) {
      res.status(409).json({ error: 'Admin password is already configured.' });
      return;
    }
    const password = String(req.body?.password ?? '');
    if (password.length < 8) {
      res.status(400).json({ error: 'Choose an admin password of at least 8 characters.' });
      return;
    }
    const { salt, hash } = hashPassword(password);
    store.adminCredential = {
      salt,
      hash,
      claimedAt: new Date().toISOString(),
    };
    persistStore(store);

    const token = signAuthToken({ sub: 'admin', role: 'admin' }, 60 * 60 * 12);
    res.status(201).json({ token });
  });

  app.post('/api/admin/login', (req, res) => {
    const store = getStore();
    const password = String(req.body?.password ?? '');
    const envPasscode = getConfiguredAdminPasscode();

    if (envPasscode) {
      if (!timingSafeStringEqual(password, envPasscode)) {
        res.status(401).json({ error: 'Incorrect admin password.' });
        return;
      }
      const token = signAuthToken({ sub: 'admin', role: 'admin' }, 60 * 60 * 12);
      res.json({ token });
      return;
    }

    if (!store.adminCredential) {
      res.status(400).json({ error: 'Please complete first-run admin setup first.' });
      return;
    }

    if (!verifyPassword(password, store.adminCredential.salt, store.adminCredential.hash)) {
      res.status(401).json({ error: 'Incorrect admin password.' });
      return;
    }

    const token = signAuthToken({ sub: 'admin', role: 'admin' }, 60 * 60 * 12);
    res.json({ token });
  });

  app.get('/api/admin/overview', requireAdminAuth, (_req, res) => {
    const store = getStore();
    const nonCancelledOrders = store.orders.filter((o) => o.status !== 'Cancelled');
    const totalRevenue = nonCancelledOrders.reduce((sum, o) => sum + o.total, 0);
    const lowStockCount = store.books.filter((b) => b.stock > 0 && b.stock <= 10).length;
    const outOfStockCount = store.books.filter((b) => b.stock <= 0 && !b.isPreOrder).length;

    const categoryMap = new Map<
      string,
      { category: string; bookCount: number; totalStock: number; revenue: number }
    >();
    for (const cat of BOOK_CATEGORIES) {
      categoryMap.set(cat, { category: cat, bookCount: 0, totalStock: 0, revenue: 0 });
    }
    for (const b of store.books) {
      const entry = categoryMap.get(b.category) ?? {
        category: b.category,
        bookCount: 0,
        totalStock: 0,
        revenue: 0,
      };
      entry.bookCount += 1;
      entry.totalStock += b.stock;
      categoryMap.set(b.category, entry);
    }
    for (const ord of nonCancelledOrders) {
      for (const item of ord.items) {
        const book = store.books.find((b) => b.id === item.bookId);
        if (book) {
          const entry = categoryMap.get(book.category);
          if (entry) entry.revenue += item.lineTotal;
        }
      }
    }

    const customers = store.users.map((u) => {
      const uOrders = nonCancelledOrders.filter(
        (o) => o.userId === u.id || o.customerEmail.toLowerCase() === u.email.toLowerCase()
      );
      return {
        id: u.id,
        name: u.name,
        email: u.email,
        createdAt: u.createdAt,
        orderCount: uOrders.length,
        totalSpend: uOrders.reduce((s, o) => s + o.total, 0),
      };
    });

    const data: AdminOverviewData = {
      metrics: {
        totalRevenue,
        totalOrders: store.orders.length,
        totalBooks: store.books.length,
        lowStockCount,
        outOfStockCount,
        totalCustomers: store.users.length,
        newsletterSubscribers: store.newsletterEmails.length,
      },
      categoryBreakdown: Array.from(categoryMap.values()).filter((c) => c.bookCount > 0),
      orders: store.orders,
      customers,
    };

    res.json(data);
  });

  app.post('/api/admin/upload-cover', requireAdminAuth, (req, res) => {
    try {
      const dataUrl = String(req.body?.dataUrl ?? '');
      const coverUrl = saveUploadedCoverImage(dataUrl);
      res.status(201).json({ coverUrl });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Failed to upload cover image.',
      });
    }
  });

  app.post('/api/admin/books', requireAdminAuth, (req, res) => {
    const store = getStore();
    const title = String(req.body?.title ?? '').trim().slice(0, 140);
    const authorName = String(req.body?.authorName ?? '').trim().slice(0, 100);
    const category = req.body?.category as BookCategory;
    const price = Math.round(Number(req.body?.price));
    const originalPrice = Math.round(Number(req.body?.originalPrice) || price);
    const stock = Math.max(0, Math.floor(Number(req.body?.stock) || 0));

    if (title.length < 2 || authorName.length < 2) {
      res.status(400).json({ error: 'Book title and author name are required.' });
      return;
    }
    if (!BOOK_CATEGORIES.includes(category)) {
      res.status(400).json({ error: 'Please select a valid category.' });
      return;
    }
    if (!Number.isFinite(price) || price < 49) {
      res.status(400).json({ error: 'Price must be at least ₹49.' });
      return;
    }

    const rawCover = String(req.body?.coverImage ?? '').trim();
    if (rawCover && !isSafeAssetUrl(rawCover)) {
      res.status(400).json({ error: 'Cover URL must be an uploaded asset or valid HTTPS image URL.' });
      return;
    }

    let author = store.authors.find(
      (a) => a.name.toLowerCase() === authorName.toLowerCase()
    );
    if (!author) {
      author = {
        id: `auth-${crypto.randomUUID().slice(0, 8)}`,
        name: authorName,
        nationality: 'International',
        bio: `${authorName} is a featured author at Reader’s Paradise.`,
      };
      store.authors.push(author);
    }

    const pubYear = Math.max(1900, Math.min(2030, Math.floor(Number(req.body?.publicationYear) || 2026)));
    const newBook: Book = {
      id: `book-${crypto.randomUUID().slice(0, 8)}`,
      title,
      subtitle: String(req.body?.subtitle ?? '').trim().slice(0, 140) || undefined,
      authorId: author.id,
      authorName: author.name,
      category,
      tags: Array.isArray(req.body?.tags)
        ? req.body.tags.map((t: unknown) => String(t).trim()).filter(Boolean).slice(0, 8)
        : [category.toLowerCase()],
      originalPrice: Math.max(price, originalPrice),
      price,
      currency: 'INR',
      rating: 4.7,
      reviewCount: 0,
      stock,
      isPreOrder: Boolean(req.body?.isPreOrder),
      releaseDate: req.body?.isPreOrder ? String(req.body?.releaseDate || '2027-03-01') : undefined,
      isFeatured: Boolean(req.body?.isFeatured),
      isBestseller: Boolean(req.body?.isBestseller),
      isNewRelease: Boolean(req.body?.isNewRelease ?? true),
      isTrending: Boolean(req.body?.isTrending),
      isStaffPick: Boolean(req.body?.isStaffPick),
      staffNote: String(req.body?.staffNote ?? '').trim().slice(0, 220) || undefined,
      publisher: String(req.body?.publisher ?? "Reader's Paradise Press").trim().slice(0, 100),
      isbn: String(req.body?.isbn ?? `978-93-8910-${crypto.randomInt(100, 999)}-0`).trim().slice(0, 32),
      language: String(req.body?.language ?? 'English').trim().slice(0, 40),
      publicationYear: pubYear,
      publicationDate: `${pubYear}-06-01`,
      pages: Math.max(24, Math.min(2500, Math.floor(Number(req.body?.pages) || 320))),
      formats: Array.isArray(req.body?.formats) && req.body.formats.length > 0
        ? req.body.formats
        : ['Paperback', 'Hardcover', 'E-book'],
      description: String(req.body?.description ?? 'A newly curated title at Reader’s Paradise.').trim().slice(0, 400),
      synopsis: String(req.body?.synopsis ?? req.body?.description ?? 'A newly curated title at Reader’s Paradise.').trim().slice(0, 1600),
      coverImage: rawCover || undefined,
      coverTheme: req.body?.coverTheme || 'forest',
      coverMotif: req.body?.coverMotif || 'botanical',
      comicSubgenre: req.body?.comicSubgenre || undefined,
      seriesName: String(req.body?.seriesName ?? '').trim().slice(0, 80) || undefined,
      volumeNumber: req.body?.volumeNumber ? Number(req.body.volumeNumber) : undefined,
      popularityScore: 85,
    };

    store.books.unshift(newBook);
    persistStore(store);
    res.status(201).json({ book: newBook, books: store.books, authors: store.authors });
  });

  app.put('/api/admin/books/:id', requireAdminAuth, (req, res) => {
    const store = getStore();
    const book = store.books.find((b) => b.id === req.params.id);
    if (!book) {
      res.status(404).json({ error: 'Book not found.' });
      return;
    }

    if (req.body?.title !== undefined) {
      const title = String(req.body.title).trim().slice(0, 140);
      if (title.length >= 2) book.title = title;
    }
    if (req.body?.price !== undefined) {
      const price = Math.round(Number(req.body.price));
      if (Number.isFinite(price) && price >= 49) book.price = price;
    }
    if (req.body?.originalPrice !== undefined) {
      const orig = Math.round(Number(req.body.originalPrice));
      if (Number.isFinite(orig) && orig >= book.price) book.originalPrice = orig;
    }
    if (req.body?.stock !== undefined) {
      const stock = Math.max(0, Math.floor(Number(req.body.stock)));
      if (Number.isFinite(stock)) book.stock = stock;
    }
    if (req.body?.category && BOOK_CATEGORIES.includes(req.body.category)) {
      book.category = req.body.category;
    }
    if (req.body?.description !== undefined) {
      book.description = String(req.body.description).trim().slice(0, 400);
    }
    if (req.body?.coverImage !== undefined) {
      const rawCover = String(req.body.coverImage).trim();
      if (rawCover && !isSafeAssetUrl(rawCover)) {
        res.status(400).json({ error: 'Invalid cover image URL.' });
        return;
      }
      book.coverImage = rawCover || undefined;
    }
    if (req.body?.isFeatured !== undefined) book.isFeatured = Boolean(req.body.isFeatured);
    if (req.body?.isBestseller !== undefined) book.isBestseller = Boolean(req.body.isBestseller);
    if (req.body?.isStaffPick !== undefined) book.isStaffPick = Boolean(req.body.isStaffPick);
    if (req.body?.isPreOrder !== undefined) book.isPreOrder = Boolean(req.body.isPreOrder);

    persistStore(store);
    res.json({ book, books: store.books });
  });

  app.delete('/api/admin/books/:id', requireAdminAuth, (req, res) => {
    const store = getStore();
    const before = store.books.length;
    store.books = store.books.filter((b) => b.id !== req.params.id);
    if (store.books.length === before) {
      res.status(404).json({ error: 'Book not found.' });
      return;
    }
    persistStore(store);
    res.json({ books: store.books });
  });

  app.post('/api/admin/authors', requireAdminAuth, (req, res) => {
    const store = getStore();
    const name = String(req.body?.name ?? '').trim().slice(0, 100);
    const nationality = String(req.body?.nationality ?? 'International').trim().slice(0, 60);
    const bio = String(req.body?.bio ?? '').trim().slice(0, 800);
    if (name.length < 2 || bio.length < 10) {
      res.status(400).json({ error: 'Author name and biography are required.' });
      return;
    }
    const author = {
      id: `auth-${crypto.randomUUID().slice(0, 8)}`,
      name,
      nationality,
      bio,
    };
    store.authors.unshift(author);
    persistStore(store);
    res.status(201).json({ author, authors: store.authors });
  });

  app.put('/api/admin/orders/:id/status', requireAdminAuth, (req, res) => {
    const store = getStore();
    const order = store.orders.find((o) => o.id === req.params.id);
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    const allowed: OrderStatus[] = [
      'Confirmed',
      'Packed',
      'Shipped',
      'Out for Delivery',
      'Delivered',
      'Cancelled',
    ];
    const nextStatus = req.body?.status as OrderStatus;
    if (!allowed.includes(nextStatus)) {
      res.status(400).json({ error: 'Invalid order status.' });
      return;
    }
    order.status = nextStatus;
    persistStore(store);
    res.json({ order, orders: store.orders });
  });

  app.put('/api/admin/banners', requireAdminAuth, (req, res) => {
    const store = getStore();
    const b = req.body ?? {};
    store.banners = {
      announcement: String(b.announcement ?? store.banners.announcement).trim().slice(0, 180),
      heroEyebrow: String(b.heroEyebrow ?? store.banners.heroEyebrow).trim().slice(0, 80),
      heroHeadline: String(b.heroHeadline ?? store.banners.heroHeadline).trim().slice(0, 120),
      heroTagline: String(b.heroTagline ?? store.banners.heroTagline).trim().slice(0, 320),
      heroCtaLabel: String(b.heroCtaLabel ?? store.banners.heroCtaLabel).trim().slice(0, 48),
      featuredCollectionTitle: String(
        b.featuredCollectionTitle ?? store.banners.featuredCollectionTitle
      )
        .trim()
        .slice(0, 80),
      featuredCollectionSubtitle: String(
        b.featuredCollectionSubtitle ?? store.banners.featuredCollectionSubtitle
      )
        .trim()
        .slice(0, 220),
      seasonalOfferHeadline: String(
        b.seasonalOfferHeadline ?? store.banners.seasonalOfferHeadline
      )
        .trim()
        .slice(0, 160),
      seasonalOfferCode: String(b.seasonalOfferCode ?? store.banners.seasonalOfferCode)
        .trim()
        .toUpperCase()
        .slice(0, 24),
    };
    persistStore(store);
    res.json({ banners: store.banners });
  });

  // ---------- VITE DEV MIDDLEWARE / PRODUCTION STATIC ----------

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Reader's Paradise server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
