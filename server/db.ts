import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import type {
  Author,
  Book,
  BookReview,
  CuratedList,
  Order,
  SavedAddress,
  StoreBanners,
} from '../src/types/bookstore';
import {
  SEED_AUTHORS,
  SEED_BANNERS,
  SEED_BOOKS,
  SEED_CURATED_LISTS,
  SEED_ORDERS,
  SEED_REVIEWS,
} from './seedData';

export interface StoredUser {
  id: string;
  name: string;
  email: string;
  phone?: string;
  passwordSalt: string;
  passwordHash: string;
  createdAt: string;
  addresses: SavedAddress[];
  wishlist: string[];
}

export interface AdminCredentialRecord {
  salt: string;
  hash: string;
  claimedAt: string;
}

export interface StoreSchema {
  books: Book[];
  authors: Author[];
  reviews: BookReview[];
  curatedLists: CuratedList[];
  banners: StoreBanners;
  users: StoredUser[];
  orders: Order[];
  newsletterEmails: string[];
  contactMessages: Array<{
    id: string;
    name: string;
    email: string;
    subject: string;
    message: string;
    createdAt: string;
  }>;
  adminCredential: AdminCredentialRecord | null;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.join(DATA_DIR, 'store.json');
export const UPLOADS_DIR = path.resolve(process.cwd(), 'public', 'uploads');

// Runtime session signing secret: uses env var if provided, otherwise ephemeral random 32 bytes.
const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim().length >= 16
    ? process.env.SESSION_SECRET.trim()
    : crypto.randomBytes(32).toString('hex');

function createInitialStore(): StoreSchema {
  return {
    books: structuredClone(SEED_BOOKS),
    authors: structuredClone(SEED_AUTHORS),
    reviews: structuredClone(SEED_REVIEWS),
    curatedLists: structuredClone(SEED_CURATED_LISTS),
    banners: structuredClone(SEED_BANNERS),
    users: [],
    orders: structuredClone(SEED_ORDERS),
    newsletterEmails: ['anika.reader@example.com'],
    contactMessages: [],
    adminCredential: null,
  };
}

let cachedStore: StoreSchema | null = null;

export function getStore(): StoreSchema {
  if (cachedStore) return cachedStore;

  try {
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, 'utf8');
      const parsed = JSON.parse(raw) as Partial<StoreSchema>;
      const base = createInitialStore();
      cachedStore = {
        ...base,
        ...parsed,
        books: Array.isArray(parsed.books) && parsed.books.length > 0 ? parsed.books : base.books,
        authors:
          Array.isArray(parsed.authors) && parsed.authors.length > 0 ? parsed.authors : base.authors,
        reviews: Array.isArray(parsed.reviews) ? parsed.reviews : base.reviews,
        curatedLists:
          Array.isArray(parsed.curatedLists) && parsed.curatedLists.length > 0
            ? parsed.curatedLists
            : base.curatedLists,
        banners: parsed.banners ? { ...base.banners, ...parsed.banners } : base.banners,
        users: Array.isArray(parsed.users) ? parsed.users : [],
        orders: Array.isArray(parsed.orders) ? parsed.orders : base.orders,
        newsletterEmails: Array.isArray(parsed.newsletterEmails)
          ? parsed.newsletterEmails
          : base.newsletterEmails,
        contactMessages: Array.isArray(parsed.contactMessages) ? parsed.contactMessages : [],
        adminCredential: parsed.adminCredential ?? null,
      };
      return cachedStore;
    }
  } catch (err) {
    console.error('Failed to read store.json, initializing fresh seed store:', err);
  }

  cachedStore = createInitialStore();
  persistStore(cachedStore);
  return cachedStore;
}

export function persistStore(store: StoreSchema): void {
  cachedStore = store;
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmpPath = `${STORE_PATH}.${crypto.randomBytes(4).toString('hex')}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(store, null, 2), 'utf8');
  fs.renameSync(tmpPath, STORE_PATH);
}

export function hashPassword(password: string): { salt: string; hash: string } {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash: derived };
}

export function verifyPassword(password: string, salt: string, expectedHash: string): boolean {
  const actual = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHash, 'hex');
  if (actual.length !== expected.length) return false;
  return crypto.timingSafeEqual(actual, expected);
}

export function timingSafeStringEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export interface TokenPayload {
  sub: string;
  role: 'customer' | 'admin';
  email?: string;
  exp: number;
}

export function signAuthToken(payload: Omit<TokenPayload, 'exp'>, ttlSeconds = 60 * 60 * 24): string {
  const fullPayload: TokenPayload = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifyAuthToken(token: string): TokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');

  if (!timingSafeStringEqual(sig, expectedSig)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as TokenPayload;
    if (!parsed || typeof parsed.exp !== 'number' || parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveUploadedCoverImage(dataUrl: string): string {
  const match = /^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl.trim());
  if (!match) {
    throw new Error('Only PNG, JPEG, or WebP images are supported.');
  }

  const mime = match[1];
  const base64Body = match[2];
  const buffer = Buffer.from(base64Body, 'base64');

  if (buffer.length === 0 || buffer.length > 2 * 1024 * 1024) {
    throw new Error('Cover image must be under 2 MB.');
  }

  // Validate magic bytes
  const isPng =
    mime === 'image/png' &&
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47;
  const isJpeg =
    mime === 'image/jpeg' &&
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff;
  const isWebp =
    mime === 'image/webp' &&
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP';

  if (!isPng && !isJpeg && !isWebp) {
    throw new Error('Invalid image file signature.');
  }

  const ext = mime === 'image/png' ? 'png' : mime === 'image/webp' ? 'webp' : 'jpg';
  const fileName = `cover-${crypto.randomUUID()}.${ext}`;
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  const resolvedPath = path.resolve(UPLOADS_DIR, fileName);

  if (!resolvedPath.startsWith(UPLOADS_DIR + path.sep)) {
    throw new Error('Invalid upload target path.');
  }

  fs.writeFileSync(resolvedPath, buffer);
  return `/uploads/${fileName}`;
}
