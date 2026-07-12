import { useEffect, useState, useCallback, useMemo } from 'react';
import { Navigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import {
  Receipt, TrendingUp, Clock, CheckCircle2, XCircle,
  RotateCcw, Wallet,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { Skeleton } from '../components/ui/Skeleton';
import { EmptyState } from '../components/ui/States';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface PaymentRow {
  id: string;
  booking_id: string;
  user_id: string;
  amount: number;
  currency: string;
  status: 'pending' | 'completed' | 'failed' | 'refunded';
  payment_method: string | null;
  transaction_id: string | null;
  created_at: string;
  bookings: {
    id: string;
    start_date: string;
    end_date: string;
    cars: {
      id: string;
      make: string;
      model: string;
      year: number;
      images: string[];
    } | null;
  } | null;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const STATUS_CONFIG: Record<
  string,
  { icon: typeof Clock; classes: string; label: string }
> = {
  pending: {
    icon: Clock,
    classes: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400',
    label: 'Pending',
  },
  completed: {
    icon: CheckCircle2,
    classes: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
    label: 'Completed',
  },
  failed: {
    icon: XCircle,
    classes: 'bg-error-100 text-error-700 dark:bg-error-900/30 dark:text-error-400',
    label: 'Failed',
  },
  refunded: {
    icon: RotateCcw,
    classes: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
    label: 'Refunded',
  },
};

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString([], {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

export default function Payments() {
  const { t } = useTranslation();
  const { user, loading: authLoading } = useAuth();

  const [payments, setPayments] = useState<PaymentRow[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchPayments = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    const { data } = await supabase
      .from('payments')
      .select(
        'id, booking_id, user_id, amount, currency, status, payment_method, transaction_id, created_at, bookings:booking_id(id, start_date, end_date, cars:car_id(id, make, model, year, images))'
      )
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });
    setPayments((data as unknown as PaymentRow[]) || []);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    fetchPayments();
  }, [fetchPayments]);

  // ---- Summary ----
  const summary = useMemo(() => {
    const completed = payments.filter((p) => p.status === 'completed');
    const totalSpent = completed.reduce((sum, p) => sum + Number(p.amount), 0);
    const pending = payments.filter((p) => p.status === 'pending');
    const pendingAmount = pending.reduce((sum, p) => sum + Number(p.amount), 0);
    const refunded = payments.filter((p) => p.status === 'refunded');
    const refundedAmount = refunded.reduce((sum, p) => sum + Number(p.amount), 0);
    return {
      totalSpent,
      pendingAmount,
      refundedAmount,
      totalTransactions: payments.length,
    };
  }, [payments]);

  // ---- Guards ----
  if (authLoading) {
    return (
      <div className="min-h-screen bg-background pt-24">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-8">
          <Skeleton className="h-10 w-48 mb-6" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 mb-6">
            <Skeleton className="h-28" />
            <Skeleton className="h-28" />
            <Skeleton className="h-28" />
          </div>
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-24" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;

  return (
    <div className="min-h-screen bg-background pt-24">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="font-heading text-2xl font-bold text-ink dark:text-white sm:text-3xl">
            {t('nav.payments') || 'Payments'}
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">
            View your payment history and transaction details
          </p>
        </motion.div>

        {/* Summary cards */}
        <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 }}
            className="card p-5"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400">
                <TrendingUp className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs text-gray-500 dark:text-slate-400">Total Spent</p>
                <p className="font-heading text-xl font-bold text-ink dark:text-white">
                  {summary.totalSpent.toLocaleString()}{' '}
                  <span className="text-sm font-medium text-gray-400">EGP</span>
                </p>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="card p-5"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-yellow-100 text-yellow-600 dark:bg-yellow-900/30 dark:text-yellow-400">
                <Clock className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs text-gray-500 dark:text-slate-400">Pending</p>
                <p className="font-heading text-xl font-bold text-ink dark:text-white">
                  {summary.pendingAmount.toLocaleString()}{' '}
                  <span className="text-sm font-medium text-gray-400">EGP</span>
                </p>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="card p-5"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400">
                <RotateCcw className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs text-gray-500 dark:text-slate-400">Refunded</p>
                <p className="font-heading text-xl font-bold text-ink dark:text-white">
                  {summary.refundedAmount.toLocaleString()}{' '}
                  <span className="text-sm font-medium text-gray-400">EGP</span>
                </p>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Payment history */}
        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-24" />
            ))}
          </div>
        ) : payments.length === 0 ? (
          <div className="card">
            <EmptyState
              icon={<Receipt className="h-8 w-8" />}
              title="No payment history"
              description="Your completed bookings and payments will show up here."
              action={
                <Link to="/search" className="btn-primary">
                  Browse cars
                </Link>
              }
            />
          </div>
        ) : (
          <div className="space-y-3">
            {payments.map((payment, idx) => {
              const status = STATUS_CONFIG[payment.status] || STATUS_CONFIG.pending;
              const StatusIcon = status.icon;
              const car = payment.bookings?.cars;
              const carImage = car?.images?.[0] || 'https://images.pexels.com/photos/3802510/pexels-photo-3802510.jpeg?auto=compress&cs=tinysrgb&w=400';
              return (
                <motion.div
                  key={payment.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: Math.min(idx * 0.04, 0.4) }}
                  className="card p-4 sm:p-5"
                >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                    {/* Car image */}
                    <div className="h-16 w-16 shrink-0 overflow-hidden rounded-2xl bg-gray-100 dark:bg-slate-700">
                      <img
                        src={carImage}
                        alt={car ? `${car.make} ${car.model}` : 'Car'}
                        className="h-full w-full object-cover"
                      />
                    </div>

                    {/* Info */}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate font-heading text-sm font-bold text-ink dark:text-white">
                            {car ? `${car.make} ${car.model} (${car.year})` : 'Booking'}
                          </p>
                          <p className="mt-0.5 text-xs text-gray-500 dark:text-slate-400">
                            {formatDate(payment.created_at)}
                          </p>
                          {payment.payment_method && (
                            <p className="mt-1 flex items-center gap-1 text-xs text-gray-400 dark:text-slate-500">
                              <Wallet className="h-3 w-3" />
                              {payment.payment_method}
                            </p>
                          )}
                        </div>
                        <span
                          className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${status.classes}`}
                        >
                          <StatusIcon className="h-3 w-3" />
                          {status.label}
                        </span>
                      </div>
                    </div>

                    {/* Amount */}
                    <div className="text-right sm:text-right">
                      <p className="font-heading text-lg font-bold text-ink dark:text-white">
                        {Number(payment.amount).toLocaleString()}{' '}
                        <span className="text-xs font-medium text-gray-400">EGP</span>
                      </p>
                      <p className="text-[10px] text-gray-400 dark:text-slate-500">
                        ID: {payment.transaction_id || payment.id.slice(0, 8)}
                      </p>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
