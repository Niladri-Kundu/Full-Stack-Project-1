import { useState, useRef, useEffect } from 'react';
import { ChevronDown, Menu, ShoppingBag, User, X } from 'lucide-react';
import type { UserProfile } from '../types/bookstore';

export type ActivePage =
  | 'home'
  | 'catalogue'
  | 'comics'
  | 'book-detail'
  | 'account'
  | 'admin';

interface NavbarProps {
  activePage: ActivePage;
  cartCount: number;
  user: UserProfile | null;
  onNavigate: (page: ActivePage, sectionId?: string) => void;
  onOpenCart: () => void;
  onOpenOrderTracker: () => void;
}

export function Navbar({
  activePage,
  cartCount,
  user,
  onNavigate,
  onOpenCart,
  onOpenOrderTracker,
}: NavbarProps) {
  const [servicesHoverOpen, setServicesHoverOpen] = useState(false);
  const [servicesPinnedOpen, setServicesPinnedOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const servicesOpen = servicesHoverOpen || servicesPinnedOpen;

  const closeServicesMenu = () => {
    setServicesHoverOpen(false);
    setServicesPinnedOpen(false);
  };

  useEffect(() => {
    function handleOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        closeServicesMenu();
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        closeServicesMenu();
        setMobileMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const linkClass = (active: boolean) =>
    `text-sm font-medium whitespace-nowrap shrink-0 pb-0.5 border-b-2 transition-colors cursor-pointer ${
      active
        ? 'text-[#1B4332] border-[#1B4332]'
        : 'text-[#44403C] border-transparent hover:text-[#1B4332] hover:border-[#1B4332]/40'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-[#FBF8F3]/95 backdrop-blur-sm border-b border-[#E6DDD0]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="font-serif text-xl sm:text-2xl font-bold tracking-tight text-[#1C1917] whitespace-nowrap shrink-0 hover:text-[#1B4332] transition-colors cursor-pointer"
        >
          Reader&apos;s Paradise
        </button>

        {/* Zone 2: Clean Single-Line Navigation with Services Dropdown */}
        <nav aria-label="Main navigation" className="hidden md:flex items-center gap-7">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className={linkClass(activePage === 'home')}
          >
            Home
          </button>

          <button
            type="button"
            onClick={() => onNavigate('catalogue')}
            className={linkClass(activePage === 'catalogue' || activePage === 'book-detail')}
          >
            Catalogue
          </button>

          <button
            type="button"
            onClick={() => onNavigate('comics')}
            className={linkClass(activePage === 'comics')}
          >
            Comics &amp; Manga
          </button>

          <div
            ref={dropdownRef}
            className="relative"
            onMouseEnter={() => setServicesHoverOpen(true)}
            onMouseLeave={() => setServicesHoverOpen(false)}
          >
            <button
              type="button"
              aria-expanded={servicesOpen}
              aria-haspopup="menu"
              onClick={() => {
                if (servicesPinnedOpen) {
                  closeServicesMenu();
                } else {
                  setServicesPinnedOpen(true);
                }
              }}
              className={`inline-flex items-center gap-1 ${linkClass(activePage === 'admin')}`}
            >
              <span>Services</span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform duration-150 ${
                  servicesOpen ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </button>

            {servicesOpen ? (
              <div
                role="menu"
                className="absolute left-0 top-full pt-2 w-60 z-50"
              >
                <div className="bg-white border border-[#E6DDD0] rounded-lg shadow-lg py-2">
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      closeServicesMenu();
                      onNavigate('home', 'features');
                    }}
                    className="w-full text-left px-4 py-2.5 text-sm text-[#1C1917] hover:bg-[#F3ECE1] hover:text-[#1B4332] transition-colors cursor-pointer"
                  >
                    Bookstore Features
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      closeServicesMenu();
                      onNavigate('home', 'curated-lists');
                    }}
                    className="w-full text-left px-4 py-2.5 text-sm text-[#1C1917] hover:bg-[#F3ECE1] hover:text-[#1B4332] transition-colors cursor-pointer"
                  >
                    Curated Reading Lists
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      closeServicesMenu();
                      onNavigate('home', 'gift-cards');
                    }}
                    className="w-full text-left px-4 py-2.5 text-sm text-[#1C1917] hover:bg-[#F3ECE1] hover:text-[#1B4332] transition-colors cursor-pointer"
                  >
                    Gift Cards &amp; Gifting
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      closeServicesMenu();
                      onOpenOrderTracker();
                    }}
                    className="w-full text-left px-4 py-2.5 text-sm text-[#1C1917] hover:bg-[#F3ECE1] hover:text-[#1B4332] transition-colors cursor-pointer"
                  >
                    Track Your Order
                  </button>
                  <div className="my-1.5 border-t border-[#E6DDD0]" />
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      closeServicesMenu();
                      onNavigate('admin');
                    }}
                    className="w-full text-left px-4 py-2.5 text-sm font-medium text-[#1B4332] hover:bg-[#F3ECE1] transition-colors cursor-pointer"
                  >
                    Admin Dashboard
                  </button>
                </div>
              </div>
            ) : null}
          </div>

          <button
            type="button"
            onClick={() => onNavigate('home', 'contact')}
            className={linkClass(false)}
          >
            Contact
          </button>
        </nav>

        {/* Zone 3: Account + Single Primary Bag Action */}
        <div className="flex items-center gap-4 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('account')}
            className={`hidden sm:inline-flex items-center gap-1.5 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activePage === 'account' ? 'text-[#1B4332]' : 'text-[#44403C] hover:text-[#1B4332]'
            }`}
          >
            <User className="h-4 w-4" aria-hidden="true" />
            <span className="max-w-[110px] truncate">{user ? user.name.split(' ')[0] : 'Account'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenCart}
            aria-label={`Open shopping bag with ${cartCount} items`}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[#1B4332] text-[#FBF8F3] text-sm font-medium hover:bg-[#143326] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ShoppingBag className="h-4 w-4" aria-hidden="true" />
            <span className="tabular-nums">Bag ({cartCount})</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className="md:hidden h-11 w-11 inline-flex items-center justify-center rounded-md border border-[#E6DDD0] text-[#1C1917] cursor-pointer"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Drawer */}
      {mobileMenuOpen ? (
        <div className="md:hidden bg-[#FBF8F3] border-t border-[#E6DDD0] px-4 py-4 space-y-1">
          {[
            { label: 'Home', action: () => onNavigate('home') },
            { label: 'Catalogue', action: () => onNavigate('catalogue') },
            { label: 'Comics & Manga', action: () => onNavigate('comics') },
            { label: 'Bookstore Features', action: () => onNavigate('home', 'features') },
            { label: 'Curated Lists & Gift Cards', action: () => onNavigate('home', 'curated-lists') },
            { label: 'Track Your Order', action: () => onOpenOrderTracker() },
            { label: 'Contact', action: () => onNavigate('home', 'contact') },
            { label: user ? `Account (${user.name})` : 'Sign In / Account', action: () => onNavigate('account') },
            { label: 'Admin Dashboard', action: () => onNavigate('admin') },
          ].map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                item.action();
              }}
              className="w-full text-left px-3 py-3 rounded-md text-sm font-medium text-[#1C1917] hover:bg-[#F3ECE1] transition-colors cursor-pointer"
            >
              {item.label}
            </button>
          ))}
        </div>
      ) : null}
    </header>
  );
}
