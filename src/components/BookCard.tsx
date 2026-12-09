import { Heart, ShoppingBag, Star } from 'lucide-react';
import type { Book } from '../types/bookstore';
import { formatINR, getDiscountPercent } from '../utils/bookstoreLogic';
import { BookCover } from './BookCover';

interface BookCardProps {
  book: Book;
  isWishlisted: boolean;
  onSelectBook: (book: Book) => void;
  onAddToCart: (book: Book) => void;
  onToggleWishlist: (bookId: string) => void;
}

export function BookCard({
  book,
  isWishlisted,
  onSelectBook,
  onAddToCart,
  onToggleWishlist,
}: BookCardProps) {
  const discount = getDiscountPercent(book.originalPrice, book.price);
  const outOfStock = book.stock <= 0 && !book.isPreOrder;

  return (
    <article className="group flex flex-col bg-white border border-[#E6DDD0] rounded-lg overflow-hidden transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <div className="relative bg-[#F3ECE1] p-5 sm:p-6 flex items-center justify-center">
        <button
          type="button"
          onClick={() => onSelectBook(book)}
          aria-label={`View details for ${book.title}`}
          className="w-full max-w-[190px] block focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1B4332] rounded-[4px] transition-transform duration-200 group-hover:scale-[1.02] cursor-pointer"
        >
          <BookCover
            title={book.title}
            authorName={book.authorName}
            category={book.category}
            coverImage={book.coverImage}
            coverTheme={book.coverTheme}
            coverMotif={book.coverMotif}
            volumeNumber={book.volumeNumber}
          />
        </button>

        <button
          type="button"
          onClick={() => onToggleWishlist(book.id)}
          aria-label={isWishlisted ? `Remove ${book.title} from wishlist` : `Save ${book.title} to wishlist`}
          className={`absolute top-3 right-3 h-9 w-9 rounded-full flex items-center justify-center border transition-colors cursor-pointer ${
            isWishlisted
              ? 'bg-[#7C2D36] border-[#7C2D36] text-white'
              : 'bg-white/90 border-[#E6DDD0] text-[#57534E] hover:text-[#7C2D36] hover:border-[#7C2D36]/40'
          }`}
        >
          <Heart className={`h-4 w-4 ${isWishlisted ? 'fill-current' : ''}`} />
        </button>
      </div>

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <div className="flex items-center gap-1.5 text-xs text-[#57534E] mb-1.5">
          <span className="truncate">{book.category}</span>
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-0.5 tabular-nums text-[#1C1917] font-medium shrink-0">
            <Star className="h-3.5 w-3.5 fill-[#B47B2B] text-[#B47B2B]" aria-hidden="true" />
            {book.rating.toFixed(1)}
          </span>
        </div>

        <button
          type="button"
          onClick={() => onSelectBook(book)}
          className="text-left group-hover:text-[#1B4332] transition-colors cursor-pointer"
        >
          <h3 className="font-serif text-lg font-semibold text-[#1C1917] leading-snug line-clamp-2 group-hover:text-[#1B4332]">
            {book.title}
          </h3>
        </button>

        <p className="text-sm text-[#57534E] mt-1 truncate">{book.authorName}</p>

        <div className="mt-auto pt-4">
          <div className="flex items-baseline justify-between gap-2 mb-3">
            <div className="flex items-baseline gap-2 tabular-nums">
              <span className="text-base font-semibold text-[#1C1917]">
                {formatINR(book.price)}
              </span>
              {discount > 0 ? (
                <>
                  <span className="text-xs text-[#78716C] line-through">
                    {formatINR(book.originalPrice)}
                  </span>
                  <span className="text-xs font-medium text-[#7C2D36]">
                    Save {discount}%
                  </span>
                </>
              ) : null}
            </div>
            <span
              className={`text-xs font-medium whitespace-nowrap ${
                outOfStock
                  ? 'text-[#7C2D36]'
                  : book.isPreOrder
                    ? 'text-[#8E5B24]'
                    : 'text-[#1B4332]'
              }`}
            >
              {outOfStock ? 'Out of stock' : book.isPreOrder ? 'Pre-order' : 'In stock'}
            </span>
          </div>

          <button
            type="button"
            disabled={outOfStock}
            onClick={() => onAddToCart(book)}
            className={`w-full py-2.5 px-4 rounded-md text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap ${
              outOfStock
                ? 'bg-[#F3ECE1] text-[#78716C] cursor-not-allowed'
                : 'bg-[#1B4332] text-[#FBF8F3] hover:bg-[#143326] cursor-pointer'
            }`}
          >
            <ShoppingBag className="h-4 w-4" aria-hidden="true" />
            <span>{outOfStock ? 'Currently Unavailable' : book.isPreOrder ? 'Pre-Order Now' : 'Add to Bag'}</span>
          </button>
        </div>
      </div>
    </article>
  );
}
