import { useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  Check,
  Heart,
  Share2,
  ShoppingBag,
  Star,
  Zap,
} from 'lucide-react';
import type { Author, Book, BookFormat, BookReview, UserProfile } from '../types/bookstore';
import { apiRequest } from '../utils/api';
import {
  formatINR,
  getDiscountPercent,
  getFormatPrice,
} from '../utils/bookstoreLogic';
import { BookCard } from './BookCard';
import { BookCover } from './BookCover';

interface BookDetailPageProps {
  book: Book;
  allBooks: Book[];
  authors: Author[];
  reviews: BookReview[];
  wishlist: string[];
  user: UserProfile | null;
  authToken: string | null;
  onBack: () => void;
  onSelectBook: (book: Book) => void;
  onAddToCart: (book: Book, format: BookFormat, quantity: number) => void;
  onBuyNow: (book: Book, format: BookFormat, quantity: number) => void;
  onToggleWishlist: (bookId: string) => void;
  onReviewAdded: (review: BookReview, updatedBook: Book) => void;
  onPromptSignIn: () => void;
}

export function BookDetailPage({
  book,
  allBooks,
  authors,
  reviews,
  wishlist,
  user,
  authToken,
  onBack,
  onSelectBook,
  onAddToCart,
  onBuyNow,
  onToggleWishlist,
  onReviewAdded,
  onPromptSignIn,
}: BookDetailPageProps) {
  const [selectedFormat, setSelectedFormat] = useState<BookFormat>(
    book.formats[0] ?? 'Paperback'
  );
  const [quantity, setQuantity] = useState(1);
  const [shareCopied, setShareCopied] = useState(false);

  // Review form state
  const [rating, setRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [reviewSubmitting, setReviewSubmitting] = useState(false);

  const author = authors.find((a) => a.id === book.authorId);
  const bookReviews = reviews.filter((r) => r.bookId === book.id);
  const otherByAuthor = allBooks.filter(
    (b) => b.authorId === book.authorId && b.id !== book.id
  );
  const similarBooks = allBooks
    .filter(
      (b) =>
        b.id !== book.id &&
        (b.category === book.category ||
          (book.seriesName && b.seriesName === book.seriesName))
    )
    .slice(0, 4);

  const formatPrice = getFormatPrice(book.price, selectedFormat);
  const formatOriginal = getFormatPrice(book.originalPrice, selectedFormat);
  const discount = getDiscountPercent(formatOriginal, formatPrice);
  const outOfStock = selectedFormat !== 'E-book' && book.stock <= 0 && !book.isPreOrder;
  const isWishlisted = wishlist.includes(book.id);

  function handleShare() {
    const shareText = `${book.title} by ${book.authorName} — Reader's Paradise`;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(`${shareText} (${window.location.href})`).catch(() => {});
    }
    setShareCopied(true);
    setTimeout(() => setShareCopied(false), 2500);
  }

  async function handleReviewSubmit(e: FormEvent) {
    e.preventDefault();
    if (!authToken) {
      onPromptSignIn();
      return;
    }
    setReviewSubmitting(true);
    setReviewError(null);
    try {
      const res = await apiRequest<{ review: BookReview; book: Book }>(
        `/api/books/${book.id}/reviews`,
        {
          method: 'POST',
          token: authToken,
          body: { rating, title: reviewTitle, comment: reviewComment },
        }
      );
      onReviewAdded(res.review, res.book);
      setReviewTitle('');
      setReviewComment('');
      setRating(5);
    } catch (err) {
      setReviewError(err instanceof Error ? err.message : 'Could not publish review.');
    } finally {
      setReviewSubmitting(false);
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm font-medium text-[#57534E] hover:text-[#1B4332] mb-8 cursor-pointer"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>Back to Catalogue</span>
      </button>

      {/* Main Contiguous Purchase Module */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
        <div className="lg:col-span-5 bg-[#F3ECE1] border border-[#E6DDD0] rounded-lg p-8 sm:p-12 flex items-center justify-center">
          <div className="w-full max-w-[300px]">
            <BookCover
              title={book.title}
              authorName={book.authorName}
              category={book.category}
              coverImage={book.coverImage}
              coverTheme={book.coverTheme}
              coverMotif={book.coverMotif}
              volumeNumber={book.volumeNumber}
              size="lg"
            />
          </div>
        </div>

        <div className="lg:col-span-7 space-y-6">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#57534E]">
              <span>{book.category}</span>
              <span aria-hidden="true">·</span>
              <span>{book.publisher}</span>
              {book.seriesName ? (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#7C2D36]">
                    {book.seriesName}
                    {book.volumeNumber ? ` #${book.volumeNumber}` : ''}
                  </span>
                </>
              ) : null}
            </div>

            <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#1C1917] mt-2 leading-tight">
              {book.title}
            </h1>
            {book.subtitle ? (
              <p className="text-base sm:text-lg text-[#57534E] mt-1">{book.subtitle}</p>
            ) : null}

            <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
              <span className="text-[#44403C]">
                By <strong className="font-semibold text-[#1C1917]">{book.authorName}</strong>
              </span>
              <span aria-hidden="true" className="text-[#A8A29E]">
                ·
              </span>
              <span className="inline-flex items-center gap-1 tabular-nums font-medium text-[#1C1917]">
                <Star className="h-4 w-4 fill-[#B47B2B] text-[#B47B2B]" aria-hidden="true" />
                {book.rating.toFixed(1)}
                <span className="text-[#57534E] font-normal">
                  ({book.reviewCount} ratings)
                </span>
              </span>
            </div>
          </div>

          {book.staffNote ? (
            <div className="bg-[#F3ECE1]/80 border border-[#E6DDD0] rounded-md p-4 text-sm text-[#44403C]">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#1B4332] mb-1">
                Bookseller&apos;s Note
              </p>
              <p className="italic">&ldquo;{book.staffNote}&rdquo;</p>
            </div>
          ) : null}

          {/* Format Selector */}
          <div>
            <span className="block text-xs font-semibold uppercase tracking-wider text-[#57534E] mb-2">
              Select Edition Format
            </span>
            <div className="flex flex-wrap gap-2.5">
              {book.formats.map((fmt) => {
                const fmtPrice = getFormatPrice(book.price, fmt);
                const active = selectedFormat === fmt;
                return (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => setSelectedFormat(fmt)}
                    className={`px-4 py-2.5 rounded-md border text-left transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#1B4332] text-[#FBF8F3] border-[#1B4332]'
                        : 'bg-white text-[#1C1917] border-[#E6DDD0] hover:border-[#1B4332]'
                    }`}
                  >
                    <p className="text-sm font-medium whitespace-nowrap">{fmt}</p>
                    <p
                      className={`text-xs tabular-nums ${
                        active ? 'text-[#D8C39E]' : 'text-[#57534E]'
                      }`}
                    >
                      {formatINR(fmtPrice)}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Price & Stock */}
          <div className="py-4 border-y border-[#E6DDD0] flex flex-wrap items-baseline justify-between gap-4">
            <div className="flex items-baseline gap-3 tabular-nums">
              <span className="text-3xl font-semibold text-[#1C1917]">
                {formatINR(formatPrice)}
              </span>
              {discount > 0 ? (
                <>
                  <span className="text-base text-[#78716C] line-through">
                    {formatINR(formatOriginal)}
                  </span>
                  <span className="text-sm font-semibold text-[#7C2D36]">
                    Save {discount}%
                  </span>
                </>
              ) : null}
            </div>

            <div className="text-sm font-medium">
              {outOfStock ? (
                <span className="text-[#7C2D36]">Out of stock — awaiting reprint</span>
              ) : book.isPreOrder ? (
                <span className="text-[#8E5B24]">
                  Pre-order · Releases {book.releaseDate ?? 'Soon'}
                </span>
              ) : selectedFormat === 'E-book' ? (
                <span className="text-[#1B4332]">Instant Digital Delivery</span>
              ) : (
                <span className="text-[#1B4332] tabular-nums">
                  In stock ({book.stock} copies ready to ship)
                </span>
              )}
            </div>
          </div>

          {/* Quantity & Primary Purchase CTAs */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center border border-[#E6DDD0] rounded-md bg-white">
              <button
                type="button"
                aria-label="Decrease quantity"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="h-11 w-10 text-lg font-medium text-[#1C1917] hover:bg-[#F3ECE1] cursor-pointer"
              >
                −
              </button>
              <span className="w-10 text-center text-sm font-semibold tabular-nums">
                {quantity}
              </span>
              <button
                type="button"
                aria-label="Increase quantity"
                onClick={() =>
                  setQuantity((q) =>
                    Math.min(
                      selectedFormat === 'E-book' || book.isPreOrder ? 10 : Math.max(1, book.stock),
                      q + 1
                    )
                  )
                }
                className="h-11 w-10 text-lg font-medium text-[#1C1917] hover:bg-[#F3ECE1] cursor-pointer"
              >
                +
              </button>
            </div>

            <button
              type="button"
              disabled={outOfStock}
              onClick={() => onAddToCart(book, selectedFormat, quantity)}
              className="flex-1 min-w-[160px] py-3 px-6 rounded-md bg-[#1B4332] text-[#FBF8F3] text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#143326] transition-colors disabled:bg-[#D6CFC7] disabled:text-[#78716C] cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
            >
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              <span>{book.isPreOrder ? 'Pre-Order to Bag' : 'Add to Cart'}</span>
            </button>

            <button
              type="button"
              disabled={outOfStock}
              onClick={() => onBuyNow(book, selectedFormat, quantity)}
              className="flex-1 min-w-[140px] py-3 px-6 rounded-md bg-[#7C2D36] text-[#FBF8F3] text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#64222B] transition-colors disabled:bg-[#D6CFC7] disabled:text-[#78716C] cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
            >
              <Zap className="h-4 w-4" aria-hidden="true" />
              <span>Buy Now</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-1">
            <button
              type="button"
              onClick={() => onToggleWishlist(book.id)}
              className="inline-flex items-center gap-2 text-sm font-medium text-[#44403C] hover:text-[#7C2D36] cursor-pointer"
            >
              <Heart
                className={`h-4 w-4 ${isWishlisted ? 'fill-[#7C2D36] text-[#7C2D36]' : ''}`}
                aria-hidden="true"
              />
              <span>{isWishlisted ? 'Saved in Wishlist' : 'Save to Wishlist'}</span>
            </button>

            <button
              type="button"
              onClick={handleShare}
              className="inline-flex items-center gap-2 text-sm font-medium text-[#44403C] hover:text-[#1B4332] cursor-pointer"
            >
              {shareCopied ? (
                <>
                  <Check className="h-4 w-4 text-[#1B4332]" aria-hidden="true" />
                  <span className="text-[#1B4332]">Book link copied to share!</span>
                </>
              ) : (
                <>
                  <Share2 className="h-4 w-4" aria-hidden="true" />
                  <span>Share with a Friend</span>
                </>
              )}
            </button>
          </div>

          {/* Synopsis */}
          <div className="pt-4">
            <h2 className="font-serif text-xl font-semibold text-[#1C1917] mb-2">
              About This Edition
            </h2>
            <p className="text-sm sm:text-base text-[#44403C] leading-relaxed">
              {book.synopsis}
            </p>
          </div>

          {/* Specifications Table */}
          <div className="bg-white border border-[#E6DDD0] rounded-lg p-5">
            <h3 className="font-serif text-lg font-semibold text-[#1C1917] mb-3">
              Bibliographic Details
            </h3>
            <dl className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm">
              <div>
                <dt className="text-xs text-[#78716C]">Publisher</dt>
                <dd className="font-medium text-[#1C1917] mt-0.5">{book.publisher}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#78716C]">ISBN-13</dt>
                <dd className="font-medium text-[#1C1917] mt-0.5 tabular-nums">{book.isbn}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#78716C]">Language</dt>
                <dd className="font-medium text-[#1C1917] mt-0.5">{book.language}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#78716C]">Publication Date</dt>
                <dd className="font-medium text-[#1C1917] mt-0.5 tabular-nums">
                  {book.publicationDate}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#78716C]">Page Count</dt>
                <dd className="font-medium text-[#1C1917] mt-0.5 tabular-nums">
                  {book.pages} pages
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#78716C]">Available Formats</dt>
                <dd className="font-medium text-[#1C1917] mt-0.5">
                  {book.formats.join(', ')}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </div>

      {/* Author Biography & More by Author */}
      {author ? (
        <section className="mt-14 bg-[#F3ECE1]/70 border border-[#E6DDD0] rounded-lg p-6 sm:p-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-5">
              <p className="text-xs font-medium uppercase tracking-wider text-[#7C2D36]">
                Author Biography · {author.nationality}
              </p>
              <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#1C1917] mt-1">
                {author.name}
              </h2>
              <p className="mt-3 text-sm sm:text-base text-[#44403C] leading-relaxed">
                {author.bio}
              </p>
            </div>
            <div className="lg:col-span-7">
              <h3 className="font-serif text-lg font-semibold text-[#1C1917] mb-4">
                Other Books by {author.name}
              </h3>
              {otherByAuthor.length === 0 ? (
                <p className="text-sm text-[#57534E]">
                  This is currently our featured edition by {author.name}.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {otherByAuthor.map((other) => (
                    <button
                      key={other.id}
                      type="button"
                      onClick={() => onSelectBook(other)}
                      className="flex items-center gap-4 bg-white border border-[#E6DDD0] rounded-md p-3 text-left hover:border-[#1B4332] transition-colors cursor-pointer"
                    >
                      <div className="w-16 shrink-0">
                        <BookCover
                          title={other.title}
                          authorName={other.authorName}
                          category={other.category}
                          coverImage={other.coverImage}
                          coverTheme={other.coverTheme}
                          coverMotif={other.coverMotif}
                          size="sm"
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="font-serif text-base font-semibold text-[#1C1917] line-clamp-2">
                          {other.title}
                        </p>
                        <p className="text-xs text-[#57534E] mt-0.5">{other.category}</p>
                        <p className="text-sm font-semibold text-[#1B4332] tabular-nums mt-1">
                          {formatINR(other.price)}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>
      ) : null}

      {/* Customer Ratings & Reviews */}
      <section className="mt-14 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div className="lg:col-span-5 bg-white border border-[#E6DDD0] rounded-lg p-6">
          <h2 className="font-serif text-2xl font-semibold text-[#1C1917]">
            Write a Reader Review
          </h2>
          {user ? (
            <form onSubmit={handleReviewSubmit} className="mt-4 space-y-4">
              <div>
                <span className="block text-sm font-medium text-[#1C1917] mb-1.5">
                  Your Rating
                </span>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      aria-label={`Rate ${star} out of 5 stars`}
                      className="p-1 cursor-pointer"
                    >
                      <Star
                        className={`h-6 w-6 ${
                          star <= rating
                            ? 'fill-[#B47B2B] text-[#B47B2B]'
                            : 'text-[#D6CFC7]'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="review-title" className="block text-sm font-medium text-[#1C1917] mb-1">
                  Review Headline
                </label>
                <input
                  id="review-title"
                  type="text"
                  required
                  value={reviewTitle}
                  onChange={(e) => setReviewTitle(e.target.value)}
                  placeholder="What stood out most?"
                  className="w-full px-3.5 py-2 rounded-md border border-[#E6DDD0] bg-[#FBF8F3] text-sm focus:border-[#1B4332] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="review-comment" className="block text-sm font-medium text-[#1C1917] mb-1">
                  Your Thoughts
                </label>
                <textarea
                  id="review-comment"
                  rows={4}
                  required
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="Share your impressions with fellow readers..."
                  className="w-full px-3.5 py-2 rounded-md border border-[#E6DDD0] bg-[#FBF8F3] text-sm focus:border-[#1B4332] focus:outline-none"
                />
              </div>

              {reviewError ? <p className="text-xs text-[#7C2D36]">{reviewError}</p> : null}

              <button
                type="submit"
                disabled={reviewSubmitting}
                className="w-full py-2.5 px-4 rounded-md bg-[#1B4332] text-[#FBF8F3] text-sm font-semibold hover:bg-[#143326] cursor-pointer disabled:opacity-60"
              >
                {reviewSubmitting ? 'Publishing...' : 'Publish Review'}
              </button>
            </form>
          ) : (
            <div className="mt-4">
              <p className="text-sm text-[#57534E]">
                Sign in to your Reader&apos;s Paradise account to rate this edition and share your
                review.
              </p>
              <button
                type="button"
                onClick={onPromptSignIn}
                className="mt-4 px-5 py-2.5 rounded-md bg-[#1B4332] text-[#FBF8F3] text-sm font-medium hover:bg-[#143326] cursor-pointer"
              >
                Sign In to Review
              </button>
            </div>
          )}
        </div>

        <div className="lg:col-span-7 space-y-4">
          <h2 className="font-serif text-2xl font-semibold text-[#1C1917]">
            Reader Reviews ({bookReviews.length})
          </h2>
          {bookReviews.length === 0 ? (
            <div className="bg-white border border-[#E6DDD0] rounded-lg p-6 text-sm text-[#57534E]">
              Be the first reader to review <em>{book.title}</em>.
            </div>
          ) : (
            bookReviews.map((rev) => (
              <article
                key={rev.id}
                className="bg-white border border-[#E6DDD0] rounded-lg p-5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={`h-3.5 w-3.5 ${
                          i < rev.rating ? 'fill-[#B47B2B] text-[#B47B2B]' : 'text-[#E6DDD0]'
                        }`}
                        aria-hidden="true"
                      />
                    ))}
                  </div>
                  <span className="text-xs text-[#78716C] tabular-nums">
                    {new Date(rev.createdAt).toLocaleDateString('en-IN', {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                    })}
                  </span>
                </div>
                <h3 className="font-serif text-lg font-semibold text-[#1C1917] mt-2">
                  {rev.title}
                </h3>
                <p className="text-sm text-[#44403C] mt-1.5 leading-relaxed">{rev.comment}</p>
                <p className="text-xs text-[#57534E] mt-3">
                  {rev.userName}
                  {rev.verifiedPurchase ? ' · Verified Reader Purchase' : ''}
                </p>
              </article>
            ))
          )}
        </div>
      </section>

      {/* Similar Books & Recommendations */}
      {similarBooks.length > 0 ? (
        <section className="mt-16 pt-12 border-t border-[#E6DDD0]">
          <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#1C1917] mb-6">
            Similar Books &amp; Recommendations
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {similarBooks.map((sim) => (
              <BookCard
                key={sim.id}
                book={sim}
                isWishlisted={wishlist.includes(sim.id)}
                onSelectBook={onSelectBook}
                onAddToCart={(b) => onAddToCart(b, b.formats[0] ?? 'Paperback', 1)}
                onToggleWishlist={onToggleWishlist}
              />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
