import { useState } from 'react';
import { X } from 'lucide-react';
import type { ActivePage } from './Navbar';

interface FooterProps {
  onNavigate: (page: ActivePage, sectionId?: string) => void;
  onOpenOrderTracker: () => void;
}

export function Footer({ onNavigate, onOpenOrderTracker }: FooterProps) {
  const [legalDialog, setLegalDialog] = useState<'privacy' | 'terms' | null>(null);

  return (
    <footer className="bg-[#1C1917] text-[#E6DDD0] border-t border-[#2E2925]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10 pb-10 border-b border-[#2E2925]">
          <div className="md:col-span-2">
            <p className="font-serif text-2xl font-semibold text-[#FBF8F3]">
              Reader&apos;s Paradise
            </p>
            <p className="mt-3 text-sm text-[#A8A29E] max-w-md leading-relaxed">
              An independent online bookshop devoted to thoughtful editions, graphic
              storytelling, and the quiet pleasure of discovering your next favorite author.
              Packed by hand and shipped nationwide.
            </p>
          </div>

          <div>
            <h3 className="font-sans text-xs font-semibold tracking-wider uppercase text-[#D8C39E] mb-4">
              Explore
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('catalogue')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Full Book Catalogue
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('comics')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Comics, Manga &amp; Graphic Novels
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('home', 'curated-lists')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Curated Reading Lists
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('home', 'gift-cards')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Digital Gift Cards
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-sans text-xs font-semibold tracking-wider uppercase text-[#D8C39E] mb-4">
              Reader Care
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('account')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  My Account &amp; Wishlist
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenOrderTracker}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Track an Order
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('home', 'contact')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Contact Booksellers
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('admin')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Admin Dashboard
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#A8A29E]">
          <p>Copyright &copy; 2025–2026 Reader&apos;s Paradise. All rights reserved.</p>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setLegalDialog('privacy')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Privacy Policy
            </button>
            <span aria-hidden="true">|</span>
            <button
              type="button"
              onClick={() => setLegalDialog('terms')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Terms
            </button>
            <span aria-hidden="true">|</span>
            <button
              type="button"
              onClick={() => onNavigate('home', 'contact')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Contact
            </button>
          </div>
        </div>
      </div>

      {legalDialog ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={legalDialog === 'privacy' ? 'Privacy Policy' : 'Terms of Service'}
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
        >
          <div className="bg-[#FBF8F3] text-[#1C1917] max-w-lg w-full rounded-lg border border-[#E6DDD0] p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-serif text-xl font-semibold">
                {legalDialog === 'privacy' ? 'Privacy Policy' : 'Terms of Service'}
              </h3>
              <button
                type="button"
                onClick={() => setLegalDialog(null)}
                aria-label="Close dialog"
                className="h-9 w-9 inline-flex items-center justify-center rounded-md hover:bg-[#F3ECE1] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-3 text-sm text-[#44403C] leading-relaxed">
              {legalDialog === 'privacy' ? (
                <>
                  <p>
                    Reader&apos;s Paradise collects only the details required to fulfill your book
                    orders, manage your wishlist, and deliver reading updates when you subscribe.
                  </p>
                  <p>
                    Account passwords are protected with salted cryptographic hashing on our
                    server, and payment checkout currently runs in verified test mode without
                    storing live banking credentials.
                  </p>
                </>
              ) : (
                <>
                  <p>
                    All physical books ship within 24–48 business hours. Orders above ₹799 qualify
                    for complimentary standard shipping nationwide.
                  </p>
                  <p>
                    Pre-ordered titles are reserved upon checkout and dispatched on their
                    announced publication date. Unread books may be returned within 14 days of
                    delivery.
                  </p>
                </>
              )}
            </div>
            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setLegalDialog(null)}
                className="px-4 py-2 rounded-md bg-[#1B4332] text-[#FBF8F3] text-sm font-medium hover:bg-[#143326] cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </footer>
  );
}
