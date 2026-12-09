import { useState, type FormEvent } from 'react';
import { PackageCheck, Search, X } from 'lucide-react';
import type { OrderStatus } from '../types/bookstore';
import { apiRequest } from '../utils/api';
import { formatINR } from '../utils/bookstoreLogic';

interface OrderTrackerModalProps {
  open: boolean;
  onClose: () => void;
}

const STEPS: OrderStatus[] = [
  'Confirmed',
  'Packed',
  'Shipped',
  'Out for Delivery',
  'Delivered',
];

export function OrderTrackerModal({ open, onClose }: OrderTrackerModalProps) {
  const [orderNumber, setOrderNumber] = useState('RP-2026-1043');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    orderNumber: string;
    status: OrderStatus;
    trackingCode: string;
    estimatedDelivery: string;
    createdAt: string;
    itemCount: number;
    total: number;
  } | null>(null);

  if (!open) return null;

  async function handleTrack(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const qs = email.trim() ? `?email=${encodeURIComponent(email.trim())}` : '';
      const res = await apiRequest<{ order: typeof result }>(
        `/api/orders/track/${encodeURIComponent(orderNumber.trim())}${qs}`
      );
      setResult(res.order);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Order not found.');
    } finally {
      setLoading(false);
    }
  }

  const currentStepIdx = result ? STEPS.indexOf(result.status) : -1;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Track your book order"
      className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4"
    >
      <div className="bg-[#FBF8F3] border border-[#E6DDD0] rounded-lg max-w-lg w-full p-6 shadow-xl">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <PackageCheck className="h-5 w-5 text-[#1B4332]" aria-hidden="true" />
            <h2 className="font-serif text-2xl font-semibold text-[#1C1917]">
              Track Your Order
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close order tracker"
            className="h-9 w-9 inline-flex items-center justify-center rounded-md hover:bg-[#F3ECE1] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleTrack} className="space-y-3">
          <div>
            <label htmlFor="track-order-num" className="block text-xs font-medium text-[#44403C] mb-1">
              Order Number
            </label>
            <input
              id="track-order-num"
              type="text"
              required
              value={orderNumber}
              onChange={(e) => setOrderNumber(e.target.value)}
              placeholder="e.g. RP-2026-1043"
              className="w-full px-3.5 py-2.5 rounded-md border border-[#E6DDD0] bg-white text-sm uppercase focus:border-[#1B4332] focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="track-order-email" className="block text-xs font-medium text-[#44403C] mb-1">
              Email Address (Optional)
            </label>
            <input
              id="track-order-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Optional verification email"
              className="w-full px-3.5 py-2.5 rounded-md border border-[#E6DDD0] bg-white text-sm focus:border-[#1B4332] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 rounded-md bg-[#1B4332] text-[#FBF8F3] text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#143326] cursor-pointer"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
            <span>{loading ? 'Looking up shipment...' : 'Check Order Status'}</span>
          </button>
        </form>

        {error ? <p className="mt-4 text-sm text-[#7C2D36]">{error}</p> : null}

        {result ? (
          <div className="mt-6 bg-white border border-[#E6DDD0] rounded-lg p-5 space-y-4">
            <div className="flex items-center justify-between text-sm">
              <div>
                <p className="font-semibold text-[#1C1917] tabular-nums">
                  {result.orderNumber}
                </p>
                <p className="text-xs text-[#57534E] tabular-nums">
                  Tracking: {result.trackingCode}
                </p>
              </div>
              <div className="text-right tabular-nums">
                <p className="font-semibold text-[#1B4332]">{result.status}</p>
                <p className="text-xs text-[#57534E]">
                  {result.itemCount} {result.itemCount === 1 ? 'item' : 'items'} ·{' '}
                  {formatINR(result.total)}
                </p>
              </div>
            </div>

            {result.status === 'Cancelled' ? (
              <p className="text-xs text-[#7C2D36] font-medium">
                This order was cancelled. Please contact our booksellers for assistance.
              </p>
            ) : (
              <ol className="grid grid-cols-5 gap-1 pt-2">
                {STEPS.map((st, idx) => {
                  const done = idx <= currentStepIdx;
                  return (
                    <li key={st} className="text-center">
                      <div
                        className={`h-2 rounded-full mb-1.5 ${
                          done ? 'bg-[#1B4332]' : 'bg-[#E6DDD0]'
                        }`}
                      />
                      <span
                        className={`block text-[10px] leading-tight ${
                          done ? 'text-[#1C1917] font-semibold' : 'text-[#78716C]'
                        }`}
                      >
                        {st}
                      </span>
                    </li>
                  );
                })}
              </ol>
            )}

            <p className="text-xs text-[#57534E] tabular-nums">
              Estimated delivery: {result.estimatedDelivery}
            </p>
          </div>
        ) : null}
      </div>
    </div>
  );
}
