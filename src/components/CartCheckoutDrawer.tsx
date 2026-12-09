import { useState, type FormEvent } from 'react';
import {
  Building2,
  CheckCircle2,
  CreditCard,
  Printer,
  ShieldCheck,
  Smartphone,
  Tag,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import type {
  Book,
  CartItem,
  Order,
  PaymentMethod,
  UserProfile,
} from '../types/bookstore';
import { apiRequest } from '../utils/api';
import {
  calculateCartTotals,
  formatINR,
  FREE_SHIPPING_THRESHOLD,
} from '../utils/bookstoreLogic';
import { BookCover } from './BookCover';

interface CartCheckoutDrawerProps {
  open: boolean;
  items: CartItem[];
  user: UserProfile | null;
  authToken: string | null;
  initialStep?: 'bag' | 'checkout';
  onClose: () => void;
  onUpdateQty: (bookId: string, format: CartItem['format'], qty: number) => void;
  onRemoveItem: (bookId: string, format: CartItem['format']) => void;
  onOrderCompleted: (order: Order, updatedBooks: Book[]) => void;
}

export function CartCheckoutDrawer({
  open,
  items,
  user,
  authToken,
  initialStep = 'bag',
  onClose,
  onUpdateQty,
  onRemoveItem,
  onOrderCompleted,
}: CartCheckoutDrawerProps) {
  const [step, setStep] = useState<'bag' | 'checkout' | 'confirmed'>(initialStep);
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<string>('');
  const [couponMessage, setCouponMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Checkout customer & shipping fields
  const defaultAddr = user?.addresses[0];
  const [customerName, setCustomerName] = useState(user?.name ?? '');
  const [customerEmail, setCustomerEmail] = useState(user?.email ?? '');
  const [customerPhone, setCustomerPhone] = useState(
    defaultAddr?.phone ?? user?.phone ?? ''
  );
  const [line1, setLine1] = useState(defaultAddr?.line1 ?? '');
  const [city, setCity] = useState(defaultAddr?.city ?? '');
  const [stateName, setStateName] = useState(defaultAddr?.state ?? '');
  const [postalCode, setPostalCode] = useState(defaultAddr?.postalCode ?? '');

  // Test payment gateway fields
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI');
  const [upiId, setUpiId] = useState('reader@okhdfcbank');
  const [cardLast4, setCardLast4] = useState('4242 4242 4242 4242');
  const [cardExpiry, setCardExpiry] = useState('12/29');
  const [selectedBank, setSelectedBank] = useState('HDFC Bank');
  const [selectedWallet, setSelectedWallet] = useState('PhonePe Wallet');

  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [completedOrder, setCompletedOrder] = useState<Order | null>(null);

  if (!open) return null;

  const totals = calculateCartTotals(items, appliedCoupon);

  function goToCheckout() {
    if (user) {
      if (!customerName) setCustomerName(user.name);
      if (!customerEmail) setCustomerEmail(user.email);
      if (!customerPhone && user.phone) setCustomerPhone(user.phone);
      const addr = user.addresses[0];
      if (addr && !line1) {
        setLine1(addr.line1);
        setCity(addr.city);
        setStateName(addr.state);
        setPostalCode(addr.postalCode);
      }
    }
    setCheckoutError(null);
    setStep('checkout');
  }

  async function handleApplyCoupon(e: FormEvent) {
    e.preventDefault();
    setCouponMessage(null);
    try {
      const res = await apiRequest<{
        valid: boolean;
        code?: string;
        message: string;
      }>('/api/coupons/validate', {
        method: 'POST',
        body: { code: couponInput, items },
      });
      if (res.valid && res.code) {
        setAppliedCoupon(res.code);
        setCouponMessage({ type: 'success', text: res.message });
      } else {
        setAppliedCoupon('');
        setCouponMessage({ type: 'error', text: res.message });
      }
    } catch (err) {
      setCouponMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Coupon check failed.',
      });
    }
  }

  async function handlePlaceOrder(e: FormEvent) {
    e.preventDefault();
    setCheckoutError(null);

    if (paymentMethod === 'UPI' && !upiId.includes('@')) {
      setCheckoutError('Please enter a valid test UPI ID (e.g. name@okaxis).');
      return;
    }
    if (paymentMethod === 'CARD' && cardLast4.replace(/\s+/g, '').length < 12) {
      setCheckoutError('Please enter a valid 16-digit test card number.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiRequest<{ order: Order; books: Book[] }>('/api/orders', {
        method: 'POST',
        token: authToken,
        body: {
          customerName,
          customerEmail,
          customerPhone,
          shippingAddress: {
            line1,
            city,
            state: stateName,
            postalCode,
          },
          items,
          couponCode: appliedCoupon || undefined,
          paymentMethod,
        },
      });
      setCompletedOrder(res.order);
      setStep('confirmed');
      onOrderCompleted(res.order, res.books);
    } catch (err) {
      setCheckoutError(
        err instanceof Error ? err.message : 'Order could not be completed.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  function handleCloseDrawer() {
    if (step === 'confirmed') {
      setStep('bag');
      setCompletedOrder(null);
      setAppliedCoupon('');
      setCouponInput('');
    }
    onClose();
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Shopping bag and checkout"
      className="fixed inset-0 z-50 flex justify-end bg-black/55"
    >
      <div className="relative w-full max-w-xl bg-[#FBF8F3] h-full flex flex-col shadow-2xl border-l border-[#E6DDD0]">
        {/* Header */}
        <div className="px-6 py-4 bg-white border-b border-[#E6DDD0] flex items-center justify-between">
          <div>
            <h2 className="font-serif text-2xl font-semibold text-[#1C1917]">
              {step === 'bag'
                ? `Shopping Bag (${totals.itemCount})`
                : step === 'checkout'
                  ? 'Secure Checkout'
                  : 'Order Confirmed'}
            </h2>
            {step === 'checkout' ? (
              <p className="text-xs text-[#57534E]">
                {user ? `Signed in as ${user.email}` : 'Checking out as Guest'} · Test Payment Gateway
              </p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={handleCloseDrawer}
            aria-label="Close shopping bag"
            className="h-10 w-10 rounded-md inline-flex items-center justify-center hover:bg-[#F3ECE1] text-[#1C1917] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {step === 'bag' ? (
            items.length === 0 ? (
              <div className="py-16 text-center">
                <p className="font-serif text-2xl font-semibold text-[#1C1917]">
                  Your reading bag is empty
                </p>
                <p className="mt-2 text-sm text-[#57534E]">
                  Explore our 15 curated genres, collector manga, and seasonal reading lists.
                </p>
                <button
                  type="button"
                  onClick={handleCloseDrawer}
                  className="mt-6 px-5 py-2.5 rounded-md bg-[#1B4332] text-[#FBF8F3] text-sm font-semibold hover:bg-[#143326] cursor-pointer"
                >
                  Continue Browsing
                </button>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Free Shipping Progress */}
                <div className="bg-[#F3ECE1] border border-[#E6DDD0] rounded-md p-3.5 text-xs text-[#44403C]">
                  {totals.freeShippingRemaining > 0 ? (
                    <p>
                      Add <strong className="tabular-nums text-[#1B4332]">{formatINR(totals.freeShippingRemaining)}</strong> more
                      for complimentary delivery (free above {formatINR(FREE_SHIPPING_THRESHOLD)}).
                    </p>
                  ) : (
                    <p className="font-medium text-[#1B4332]">
                      Your order qualifies for complimentary nationwide delivery.
                    </p>
                  )}
                </div>

                {/* Line Items */}
                <ul className="divide-y divide-[#E6DDD0]">
                  {items.map((item) => (
                    <li
                      key={`${item.bookId}-${item.format}`}
                      className="py-4 flex gap-4 items-start"
                    >
                      <div className="w-16 shrink-0">
                        <BookCover
                          title={item.title}
                          authorName={item.authorName}
                          category={item.category}
                          coverImage={item.coverImage}
                          coverTheme={item.coverTheme}
                          coverMotif={item.coverMotif}
                          size="sm"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="font-serif text-base font-semibold text-[#1C1917] leading-snug">
                              {item.title}
                            </p>
                            <p className="text-xs text-[#57534E] mt-0.5">
                              {item.authorName} · {item.isGiftCard ? 'Digital Voucher' : item.format}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => onRemoveItem(item.bookId, item.format)}
                            aria-label={`Remove ${item.title}`}
                            className="text-[#78716C] hover:text-[#7C2D36] p-1 cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>

                        <div className="mt-3 flex items-center justify-between">
                          <div className="inline-flex items-center border border-[#E6DDD0] rounded bg-white">
                            <button
                              type="button"
                              aria-label={`Decrease quantity of ${item.title}`}
                              onClick={() =>
                                onUpdateQty(item.bookId, item.format, item.quantity - 1)
                              }
                              className="h-8 w-8 text-sm font-medium hover:bg-[#F3ECE1] cursor-pointer"
                            >
                              −
                            </button>
                            <span className="w-8 text-center text-xs font-semibold tabular-nums">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              aria-label={`Increase quantity of ${item.title}`}
                              onClick={() =>
                                onUpdateQty(item.bookId, item.format, item.quantity + 1)
                              }
                              className="h-8 w-8 text-sm font-medium hover:bg-[#F3ECE1] cursor-pointer"
                            >
                              +
                            </button>
                          </div>

                          <p className="text-sm font-semibold tabular-nums text-[#1C1917]">
                            {formatINR(item.unitPrice * item.quantity)}
                          </p>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>

                {/* Coupon Code */}
                <form onSubmit={handleApplyCoupon} className="pt-2">
                  <label htmlFor="promo-code" className="block text-xs font-semibold uppercase tracking-wider text-[#57534E] mb-1.5">
                    Promo &amp; Discount Code
                  </label>
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Tag
                        className="h-4 w-4 text-[#78716C] absolute left-3 top-1/2 -translate-y-1/2"
                        aria-hidden="true"
                      />
                      <input
                        id="promo-code"
                        type="text"
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value)}
                        placeholder="Try READER15, WELCOME100, MANGA20"
                        className="w-full pl-9 pr-3 py-2 rounded-md border border-[#E6DDD0] bg-white text-sm uppercase focus:border-[#1B4332] focus:outline-none"
                      />
                    </div>
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-md border border-[#1B4332] text-[#1B4332] text-sm font-semibold hover:bg-[#1B4332] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Apply
                    </button>
                  </div>
                  {couponMessage ? (
                    <p
                      className={`mt-1.5 text-xs font-medium ${
                        couponMessage.type === 'success'
                          ? 'text-[#1B4332]'
                          : 'text-[#7C2D36]'
                      }`}
                    >
                      {couponMessage.text}
                    </p>
                  ) : null}
                </form>
              </div>
            )
          ) : step === 'checkout' ? (
            <form id="checkout-form" onSubmit={handlePlaceOrder} className="space-y-6">
              {user && user.addresses.length > 0 ? (
                <div className="bg-white border border-[#E6DDD0] rounded-md p-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#57534E] mb-2">
                    Use Saved Address
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {user.addresses.map((addr) => (
                      <button
                        key={addr.id}
                        type="button"
                        onClick={() => {
                          setCustomerName(addr.fullName);
                          setCustomerPhone(addr.phone);
                          setLine1(addr.line1);
                          setCity(addr.city);
                          setStateName(addr.state);
                          setPostalCode(addr.postalCode);
                        }}
                        className="px-3 py-1.5 rounded border border-[#E6DDD0] bg-[#FBF8F3] hover:border-[#1B4332] text-xs font-medium cursor-pointer"
                      >
                        {addr.label}: {addr.city}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}

              {/* Contact & Shipping */}
              <div className="space-y-3">
                <h3 className="font-serif text-lg font-semibold text-[#1C1917]">
                  1. Reader &amp; Shipping Details
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="chk-name" className="block text-xs font-medium text-[#44403C] mb-1">
                      Full Name
                    </label>
                    <input
                      id="chk-name"
                      type="text"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Meera Sharma"
                      className="w-full px-3 py-2 rounded-md border border-[#E6DDD0] bg-white text-sm focus:border-[#1B4332] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="chk-phone" className="block text-xs font-medium text-[#44403C] mb-1">
                      Phone Number
                    </label>
                    <input
                      id="chk-phone"
                      type="tel"
                      required
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="+91 98201 00000"
                      className="w-full px-3 py-2 rounded-md border border-[#E6DDD0] bg-white text-sm focus:border-[#1B4332] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="chk-email" className="block text-xs font-medium text-[#44403C] mb-1">
                    Email for Invoice &amp; Tracking
                  </label>
                  <input
                    id="chk-email"
                    type="email"
                    required
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="reader@example.com"
                    className="w-full px-3 py-2 rounded-md border border-[#E6DDD0] bg-white text-sm focus:border-[#1B4332] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="chk-address" className="block text-xs font-medium text-[#44403C] mb-1">
                    Street Address
                  </label>
                  <input
                    id="chk-address"
                    type="text"
                    required
                    value={line1}
                    onChange={(e) => setLine1(e.target.value)}
                    placeholder="House / Flat No., Street, Landmark"
                    className="w-full px-3 py-2 rounded-md border border-[#E6DDD0] bg-white text-sm focus:border-[#1B4332] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label htmlFor="chk-city" className="block text-xs font-medium text-[#44403C] mb-1">
                      City
                    </label>
                    <input
                      id="chk-city"
                      type="text"
                      required
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="Bengaluru"
                      className="w-full px-3 py-2 rounded-md border border-[#E6DDD0] bg-white text-sm focus:border-[#1B4332] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="chk-state" className="block text-xs font-medium text-[#44403C] mb-1">
                      State
                    </label>
                    <input
                      id="chk-state"
                      type="text"
                      required
                      value={stateName}
                      onChange={(e) => setStateName(e.target.value)}
                      placeholder="Karnataka"
                      className="w-full px-3 py-2 rounded-md border border-[#E6DDD0] bg-white text-sm focus:border-[#1B4332] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="chk-zip" className="block text-xs font-medium text-[#44403C] mb-1">
                      PIN Code
                    </label>
                    <input
                      id="chk-zip"
                      type="text"
                      required
                      value={postalCode}
                      onChange={(e) => setPostalCode(e.target.value)}
                      placeholder="560038"
                      className="w-full px-3 py-2 rounded-md border border-[#E6DDD0] bg-white text-sm tabular-nums focus:border-[#1B4332] focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Payment Gateway (Test Mode) */}
              <div className="space-y-3 pt-2">
                <div className="flex items-center justify-between">
                  <h3 className="font-serif text-lg font-semibold text-[#1C1917]">
                    2. Payment Method
                  </h3>
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-[#1B4332]">
                    <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    Test Mode Active
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {(
                    [
                      { id: 'UPI', label: 'UPI', icon: Smartphone },
                      { id: 'CARD', label: 'Card', icon: CreditCard },
                      { id: 'NETBANKING', label: 'Net Banking', icon: Building2 },
                      { id: 'WALLET', label: 'Wallets', icon: Wallet },
                    ] as const
                  ).map((m) => {
                    const Icon = m.icon;
                    const active = paymentMethod === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setPaymentMethod(m.id)}
                        className={`p-2.5 rounded-md border text-xs font-semibold flex flex-col items-center gap-1.5 transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#1B4332] text-[#FBF8F3] border-[#1B4332]'
                            : 'bg-white text-[#1C1917] border-[#E6DDD0] hover:border-[#1B4332]'
                        }`}
                      >
                        <Icon className="h-4 w-4" aria-hidden="true" />
                        <span>{m.label}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="bg-white border border-[#E6DDD0] rounded-md p-4">
                  {paymentMethod === 'UPI' ? (
                    <div>
                      <label htmlFor="pay-upi" className="block text-xs font-medium text-[#44403C] mb-1">
                        UPI ID (GPay, PhonePe, BHIM)
                      </label>
                      <input
                        id="pay-upi"
                        type="text"
                        value={upiId}
                        onChange={(e) => setUpiId(e.target.value)}
                        placeholder="reader@okhdfcbank"
                        className="w-full px-3 py-2 rounded-md border border-[#E6DDD0] bg-[#FBF8F3] text-sm focus:border-[#1B4332] focus:outline-none"
                      />
                    </div>
                  ) : paymentMethod === 'CARD' ? (
                    <div className="grid grid-cols-3 gap-3">
                      <div className="col-span-2">
                        <label htmlFor="pay-card" className="block text-xs font-medium text-[#44403C] mb-1">
                          Test Card Number
                        </label>
                        <input
                          id="pay-card"
                          type="text"
                          value={cardLast4}
                          onChange={(e) => setCardLast4(e.target.value)}
                          className="w-full px-3 py-2 rounded-md border border-[#E6DDD0] bg-[#FBF8F3] text-sm tabular-nums"
                        />
                      </div>
                      <div>
                        <label htmlFor="pay-exp" className="block text-xs font-medium text-[#44403C] mb-1">
                          Expiry
                        </label>
                        <input
                          id="pay-exp"
                          type="text"
                          value={cardExpiry}
                          onChange={(e) => setCardExpiry(e.target.value)}
                          className="w-full px-3 py-2 rounded-md border border-[#E6DDD0] bg-[#FBF8F3] text-sm tabular-nums"
                        />
                      </div>
                    </div>
                  ) : paymentMethod === 'NETBANKING' ? (
                    <div>
                      <label htmlFor="pay-bank" className="block text-xs font-medium text-[#44403C] mb-1">
                        Select Bank (Test Sandbox)
                      </label>
                      <select
                        id="pay-bank"
                        value={selectedBank}
                        onChange={(e) => setSelectedBank(e.target.value)}
                        className="w-full px-3 py-2 rounded-md border border-[#E6DDD0] bg-[#FBF8F3] text-sm"
                      >
                        <option>HDFC Bank</option>
                        <option>ICICI Bank</option>
                        <option>State Bank of India</option>
                        <option>Axis Bank</option>
                        <option>Kotak Mahindra Bank</option>
                      </select>
                    </div>
                  ) : (
                    <div>
                      <label htmlFor="pay-wallet" className="block text-xs font-medium text-[#44403C] mb-1">
                        Select Digital Wallet
                      </label>
                      <select
                        id="pay-wallet"
                        value={selectedWallet}
                        onChange={(e) => setSelectedWallet(e.target.value)}
                        className="w-full px-3 py-2 rounded-md border border-[#E6DDD0] bg-[#FBF8F3] text-sm"
                      >
                        <option>PhonePe Wallet</option>
                        <option>Paytm Wallet</option>
                        <option>Amazon Pay Balance</option>
                      </select>
                    </div>
                  )}
                </div>
              </div>

              {checkoutError ? (
                <p className="text-sm font-medium text-[#7C2D36]">{checkoutError}</p>
              ) : null}
            </form>
          ) : completedOrder ? (
            /* Step 3: Order Confirmation & Printable Invoice */
            <div id="printable-invoice" className="space-y-6">
              <div className="bg-[#1B4332] text-[#FBF8F3] rounded-lg p-6">
                <div className="flex items-center gap-2 text-[#D8C39E] text-xs font-semibold uppercase tracking-wider">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  <span>Order Confirmed &amp; Paid</span>
                </div>
                <h3 className="font-serif text-2xl font-semibold mt-1">
                  Thank you, {completedOrder.customerName}
                </h3>
                <p className="text-sm text-[#F3ECE1]/85 mt-1 tabular-nums">
                  Order #{completedOrder.orderNumber} · Tracking {completedOrder.trackingCode}
                </p>
              </div>

              <div className="bg-white border border-[#E6DDD0] rounded-lg p-5 space-y-4 text-sm">
                <div className="flex items-start justify-between border-b border-[#E6DDD0] pb-4">
                  <div>
                    <p className="font-serif text-lg font-semibold text-[#1C1917]">
                      Reader&apos;s Paradise — Tax Invoice
                    </p>
                    <p className="text-xs text-[#57534E] tabular-nums">
                      Invoice: {completedOrder.invoiceNumber}
                    </p>
                  </div>
                  <div className="text-right text-xs text-[#57534E] tabular-nums">
                    <p>Date: {new Date(completedOrder.createdAt).toLocaleDateString('en-IN')}</p>
                    <p>Est. Delivery: {completedOrder.estimatedDelivery}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 text-xs">
                  <div>
                    <p className="font-semibold text-[#1C1917] mb-1">Ship To</p>
                    <p>{completedOrder.customerName}</p>
                    <p>{completedOrder.shippingAddress.line1}</p>
                    <p>
                      {completedOrder.shippingAddress.city}, {completedOrder.shippingAddress.state}{' '}
                      {completedOrder.shippingAddress.postalCode}
                    </p>
                  </div>
                  <div>
                    <p className="font-semibold text-[#1C1917] mb-1">Payment Details</p>
                    <p>Method: {completedOrder.paymentMethod}</p>
                    <p className="tabular-nums">Ref: {completedOrder.paymentReference}</p>
                    <p className="text-[#1B4332] font-medium">{completedOrder.paymentStatus}</p>
                  </div>
                </div>

                <table className="w-full text-xs border-t border-[#E6DDD0]">
                  <thead>
                    <tr className="text-left text-[#57534E] border-b border-[#E6DDD0]">
                      <th className="py-2 font-medium">Item</th>
                      <th className="py-2 font-medium text-center">Qty</th>
                      <th className="py-2 font-medium text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F3ECE1]">
                    {completedOrder.items.map((item, idx) => (
                      <tr key={`${item.bookId}-${idx}`}>
                        <td className="py-2 pr-2">
                          <p className="font-medium text-[#1C1917]">{item.title}</p>
                          <p className="text-[#78716C]">{item.format}</p>
                        </td>
                        <td className="py-2 text-center tabular-nums">{item.quantity}</td>
                        <td className="py-2 text-right font-medium tabular-nums">
                          {formatINR(item.lineTotal)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                <div className="border-t border-[#E6DDD0] pt-3 space-y-1.5 text-xs tabular-nums">
                  <div className="flex justify-between">
                    <span className="text-[#57534E]">Subtotal</span>
                    <span>{formatINR(completedOrder.subtotal)}</span>
                  </div>
                  {completedOrder.discountAmount > 0 ? (
                    <div className="flex justify-between text-[#7C2D36]">
                      <span>Discount ({completedOrder.couponCode})</span>
                      <span>−{formatINR(completedOrder.discountAmount)}</span>
                    </div>
                  ) : null}
                  <div className="flex justify-between">
                    <span className="text-[#57534E]">Shipping</span>
                    <span>
                      {completedOrder.shippingCharge === 0
                        ? 'Complimentary'
                        : formatINR(completedOrder.shippingCharge)}
                    </span>
                  </div>
                  <div className="flex justify-between text-base font-semibold text-[#1C1917] pt-2 border-t border-[#E6DDD0]">
                    <span>Total Paid</span>
                    <span>{formatINR(completedOrder.total)}</span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="flex-1 py-2.5 px-4 rounded-md border border-[#1B4332] text-[#1B4332] text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#F3ECE1] cursor-pointer"
                >
                  <Printer className="h-4 w-4" aria-hidden="true" />
                  <span>Print Invoice</span>
                </button>
                <button
                  type="button"
                  onClick={handleCloseDrawer}
                  className="flex-1 py-2.5 px-4 rounded-md bg-[#1B4332] text-[#FBF8F3] text-sm font-semibold hover:bg-[#143326] cursor-pointer"
                >
                  Continue Shopping
                </button>
              </div>
            </div>
          ) : null}
        </div>

        {/* Footer Totals & Action Bar */}
        {step !== 'confirmed' && items.length > 0 ? (
          <div className="px-6 py-5 bg-white border-t border-[#E6DDD0] space-y-3">
            <div className="space-y-1.5 text-sm tabular-nums">
              <div className="flex justify-between text-[#57534E]">
                <span>Subtotal</span>
                <span>{formatINR(totals.subtotal)}</span>
              </div>
              {totals.catalogSavings > 0 ? (
                <div className="flex justify-between text-xs text-[#1B4332]">
                  <span>Bookstore edition savings</span>
                  <span>Saved {formatINR(totals.catalogSavings)}</span>
                </div>
              ) : null}
              {totals.couponDiscount > 0 ? (
                <div className="flex justify-between text-[#7C2D36]">
                  <span>Coupon ({appliedCoupon})</span>
                  <span>−{formatINR(totals.couponDiscount)}</span>
                </div>
              ) : null}
              <div className="flex justify-between text-[#57534E]">
                <span>Shipping</span>
                <span>
                  {totals.shippingCharge === 0
                    ? 'Free'
                    : formatINR(totals.shippingCharge)}
                </span>
              </div>
              <div className="flex justify-between text-base font-semibold text-[#1C1917] pt-2 border-t border-[#E6DDD0]">
                <span>Total</span>
                <span>{formatINR(totals.total)}</span>
              </div>
            </div>

            {step === 'bag' ? (
              <button
                type="button"
                onClick={goToCheckout}
                className="w-full py-3 px-5 rounded-md bg-[#1B4332] text-[#FBF8F3] text-sm font-semibold hover:bg-[#143326] transition-colors cursor-pointer"
              >
                Proceed to Checkout
              </button>
            ) : (
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setStep('bag')}
                  className="px-4 py-3 rounded-md border border-[#E6DDD0] text-sm font-medium text-[#44403C] hover:bg-[#F3ECE1] cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="submit"
                  form="checkout-form"
                  disabled={submitting}
                  className="flex-1 py-3 px-5 rounded-md bg-[#1B4332] text-[#FBF8F3] text-sm font-semibold hover:bg-[#143326] transition-colors cursor-pointer disabled:opacity-60 tabular-nums"
                >
                  {submitting
                    ? 'Processing Test Payment...'
                    : `Pay ${formatINR(totals.total)} (Test Mode)`}
                </button>
              </div>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
}
