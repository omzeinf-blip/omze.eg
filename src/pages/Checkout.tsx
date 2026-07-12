import { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  CreditCard, Wallet, Check, Loader2, Calendar, Car as CarIcon,
  Lock, ArrowLeft, CheckCircle2, AlertCircle, User,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { Skeleton } from '../components/ui/Skeleton';
import { ErrorState } from '../components/ui/States';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type Booking = {
  id: string;
  car_id: string;
  renter_id: string;
  start_date: string;
  end_date: string;
  pickup_time: string | null;
  return_time: string | null;
  total_price: number;
  daily_rate: number;
  status: 'pending' | 'confirmed' | 'active' | 'completed' | 'cancelled' | 'rejected';
  payment_status: 'pending' | 'paid' | 'refunded' | 'failed';
  pickup_location: string | null;
  notes: string | null;
  created_at: string;
  car: {
    id: string;
    make: string;
    model: string;
    year: number;
    images: string[];
    category: string;
    city: string | null;
  } | null;
};

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const FALLBACK_IMAGE =
  'https://images.pexels.com/photos/170811/pexels-photo-170811.jpeg?auto=compress&cs=tinysrgb&w=800';

type PaymentMethod = 'card' | 'cash';

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export default function Checkout() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { user, loading: authLoading } = useAuth();

  // --- Data state ---
  const [booking, setBooking] = useState<Booking | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // --- Payment state ---
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('card');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [cardName, setCardName] = useState('');
  const [processing, setProcessing] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);

  // --- Success state ---
  const [success, setSuccess] = useState<'paid' | 'confirmed' | null>(null);

  // -------------------------------------------------------------------------
  // Fetch booking with car details
  // -------------------------------------------------------------------------
  useEffect(() => {
    if (!id) return;
    let cancelled = false;

    const fetchBooking = async () => {
      setLoading(true);
      setError(null);
      try {
        const { data, error: dbError } = await supabase
          .from('bookings')
          .select(
            `
            id, car_id, renter_id, start_date, end_date, pickup_time, return_time,
            total_price, daily_rate, status, payment_status, pickup_location, notes, created_at,
            car:cars!bookings_car_id_fkey(id, make, model, year, images, category, city)
          `
          )
          .eq('id', id)
          .maybeSingle();

        if (cancelled) return;
        if (dbError) throw dbError;
        if (!data) {
          setError('not_found');
          setLoading(false);
          return;
        }
        setBooking(data as unknown as Booking);
      } catch (err) {
        if (!cancelled) {
          console.error('Error fetching booking:', err);
          setError(err instanceof Error ? err.message : 'Failed to load booking');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchBooking();
    return () => {
      cancelled = true;
    };
  }, [id]);

  // -------------------------------------------------------------------------
  // Auth guard
  // -------------------------------------------------------------------------
  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/login', { replace: true });
    }
  }, [authLoading, user, navigate]);

  // -------------------------------------------------------------------------
  // Derived: total days
  // -------------------------------------------------------------------------
  const totalDays = useMemo(() => {
    if (!booking) return 0;
    const start = new Date(booking.start_date);
    const end = new Date(booking.end_date);
    const diff = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
    return diff > 0 ? diff : 0;
  }, [booking]);

  // -------------------------------------------------------------------------
  // Format card number with spaces
  // -------------------------------------------------------------------------
  const formatCardNumber = (value: string) => {
    const digits = value.replace(/\D/g, '').slice(0, 16);
    return digits.replace(/(.{4})/g, '$1 ').trim();
  };

  const formatExpiry = (value: string) => {
    const digits = value.replace(/\D/g, '').slice(0, 4);
    if (digits.length >= 3) {
      return `${digits.slice(0, 2)}/${digits.slice(2)}`;
    }
    return digits;
  };

  // -------------------------------------------------------------------------
  // Validate card form
  // -------------------------------------------------------------------------
  const validateCard = (): boolean => {
    if (!cardNumber.replace(/\s/g, '') || cardNumber.replace(/\s/g, '').length < 13) return false;
    if (!cardExpiry || cardExpiry.length < 5) return false;
    if (!cardCvv || cardCvv.length < 3) return false;
    if (!cardName.trim()) return false;
    return true;
  };

  // -------------------------------------------------------------------------
  // Pay Now (card)
  // -------------------------------------------------------------------------
  const handlePayNow = async () => {
    if (!booking || !user || !id) return;
    if (!validateCard()) {
      setPaymentError(t('checkout.cardNumber') + ' — ' + t('common.error'));
      return;
    }

    setProcessing(true);
    setPaymentError(null);
    try {
      // 1. Update booking payment_status to 'paid' and status to 'confirmed'
      const { error: updateError } = await supabase
        .from('bookings')
        .update({
          payment_status: 'paid',
          status: 'confirmed',
        })
        .eq('id', id);

      if (updateError) throw updateError;

      // 2. Insert into payments table
      const { error: paymentError } = await supabase.from('payments').insert({
        booking_id: id,
        user_id: user.id,
        amount: booking.total_price,
        currency: 'EGP',
        status: 'completed',
        payment_method: 'card',
        transaction_id: `txn_${Date.now()}`,
      });

      if (paymentError) throw paymentError;

      // 3. Show success state
      setSuccess('paid');
    } catch (err) {
      console.error('Payment error:', err);
      setPaymentError(err instanceof Error ? err.message : t('checkout.processing'));
    } finally {
      setProcessing(false);
    }
  };

  // -------------------------------------------------------------------------
  // Pay at Pickup (cash)
  // -------------------------------------------------------------------------
  const handlePayAtPickup = async () => {
    if (!booking || !user || !id) return;

    setProcessing(true);
    setPaymentError(null);
    try {
      // 1. Update booking status to 'confirmed'
      const { error: updateError } = await supabase
        .from('bookings')
        .update({
          status: 'confirmed',
        })
        .eq('id', id);

      if (updateError) throw updateError;

      // 2. Show success state
      setSuccess('confirmed');
    } catch (err) {
      console.error('Confirm error:', err);
      setPaymentError(err instanceof Error ? err.message : t('checkout.processing'));
    } finally {
      setProcessing(false);
    }
  };

  // -------------------------------------------------------------------------
  // Loading state
  // -------------------------------------------------------------------------
  if (loading || authLoading) {
    return (
      <div className="min-h-screen bg-background pt-20">
        <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 lg:px-8">
          <Skeleton className="mb-6 h-10 w-32" />
          <div className="grid gap-6 md:grid-cols-2">
            <Skeleton className="h-80 w-full rounded-3xl" />
            <Skeleton className="h-80 w-full rounded-3xl" />
          </div>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // Error state
  // -------------------------------------------------------------------------
  if (error === 'not_found' || !booking) {
    return (
      <div className="min-h-screen bg-background pt-20">
        <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 lg:px-8">
          <ErrorState
            title={t('checkout.bookingNotFound')}
            onRetry={() => navigate('/dashboard')}
          />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-background pt-20">
        <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 lg:px-8">
          <ErrorState title={t('common.error')} description={error} onRetry={() => window.location.reload()} />
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // Auth redirect fallback
  // -------------------------------------------------------------------------
  if (!user) {
    return (
      <div className="min-h-screen bg-background pt-20">
        <div className="mx-auto max-w-md px-4 py-20 text-center">
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-3xl bg-secondary-50 text-secondary-600 dark:bg-secondary-900/20">
            <User className="h-8 w-8" />
          </div>
          <h2 className="font-heading text-xl font-bold text-primary-900 dark:text-white">
            {t('booking.loginRequired')}
          </h2>
          <Link to="/login" className="btn-primary mt-6">
            {t('booking.login')}
          </Link>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // Success state
  // -------------------------------------------------------------------------
  if (success) {
    return (
      <div className="min-h-screen bg-background pt-20">
        <div className="mx-auto max-w-md px-4 py-12 sm:px-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="card p-8 text-center"
          >
            {/* Animated checkmark */}
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 200, damping: 15, delay: 0.2 }}
              className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-accent-50 dark:bg-accent-900/20"
            >
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 300, damping: 20, delay: 0.4 }}
                className="flex h-16 w-16 items-center justify-center rounded-full bg-accent-500"
              >
                <Check className="h-9 w-9 text-white" strokeWidth={3} />
              </motion.div>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
              className="font-heading text-2xl font-extrabold text-primary-900 dark:text-white"
            >
              {success === 'paid' ? t('checkout.paymentSuccess') : t('checkout.bookingConfirmed')}
            </motion.h1>
            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6 }}
              className="mt-2 text-sm text-gray-500 dark:text-slate-400"
            >
              {success === 'paid'
                ? t('checkout.paymentSuccessDesc')
                : t('checkout.bookingConfirmedDesc')}
            </motion.p>

            {/* Booking reference */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.7 }}
              className="mt-6 rounded-2xl bg-gray-50 p-4 dark:bg-slate-700/40"
            >
              <p className="text-xs text-gray-400 dark:text-slate-500">{t('checkout.orderSummary')}</p>
              <p className="mt-1 font-mono text-sm font-bold text-primary-900 dark:text-white">
                #{booking.id.slice(0, 8).toUpperCase()}
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.8 }}
              className="mt-6 flex flex-col gap-3"
            >
              <Link to="/dashboard" className="btn-primary w-full">
                <CheckCircle2 className="h-4 w-4" />
                {t('checkout.viewBooking')}
              </Link>
              <Link to="/" className="btn-ghost w-full">
                {t('carDetails.backToCars')}
              </Link>
            </motion.div>
          </motion.div>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // Main render
  // -------------------------------------------------------------------------
  const carImage = booking.car?.images?.[0] || FALLBACK_IMAGE;

  return (
    <div className="min-h-screen bg-background pt-20">
      <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
        {/* Back button */}
        <motion.button
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.3 }}
          onClick={() => navigate(-1)}
          className="mb-6 inline-flex items-center gap-2 rounded-2xl bg-white px-4 py-2.5 text-sm font-semibold text-primary-700 shadow-soft transition-all hover:shadow-card dark:bg-slate-800 dark:text-slate-200"
        >
          <ArrowLeft className="h-4 w-4 rtl:rotate-180" />
          {t('booking.cancel')}
        </motion.button>

        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="mb-6"
        >
          <h1 className="font-heading text-2xl font-extrabold text-primary-900 dark:text-white sm:text-3xl">
            {t('checkout.title')}
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">{t('checkout.subtitle')}</p>
        </motion.div>

        <div className="grid gap-6 lg:grid-cols-5">
          {/* ===================== LEFT: Payment methods ===================== */}
          <div className="space-y-6 lg:col-span-3">
            {/* Payment method selection */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.05 }}
              className="card p-6"
            >
              <h2 className="mb-4 font-heading text-lg font-bold text-primary-900 dark:text-white">
                {t('checkout.paymentMethod')}
              </h2>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {/* Credit card option */}
                <button
                  onClick={() => setPaymentMethod('card')}
                  className={`relative flex items-center gap-3 rounded-2xl border-2 p-4 text-start transition-all ${
                    paymentMethod === 'card'
                      ? 'border-secondary-500 bg-secondary-50 dark:bg-secondary-900/20'
                      : 'border-gray-200 hover:border-gray-300 dark:border-slate-700 dark:hover:border-slate-600'
                  }`}
                >
                  <div
                    className={`flex h-11 w-11 items-center justify-center rounded-xl transition-colors ${
                      paymentMethod === 'card'
                        ? 'bg-secondary-600 text-white'
                        : 'bg-gray-100 text-gray-500 dark:bg-slate-700 dark:text-slate-400'
                    }`}
                  >
                    <CreditCard className="h-5 w-5" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-bold text-primary-900 dark:text-white">
                      {t('checkout.creditCard')}
                    </p>
                    <p className="text-xs text-gray-400 dark:text-slate-500">
                      {t('checkout.payNow')}
                    </p>
                  </div>
                  {paymentMethod === 'card' && (
                    <Check className="h-5 w-5 text-secondary-600" />
                  )}
                </button>

                {/* Cash on pickup option */}
                <button
                  onClick={() => setPaymentMethod('cash')}
                  className={`relative flex items-center gap-3 rounded-2xl border-2 p-4 text-start transition-all ${
                    paymentMethod === 'cash'
                      ? 'border-secondary-500 bg-secondary-50 dark:bg-secondary-900/20'
                      : 'border-gray-200 hover:border-gray-300 dark:border-slate-700 dark:hover:border-slate-600'
                  }`}
                >
                  <div
                    className={`flex h-11 w-11 items-center justify-center rounded-xl transition-colors ${
                      paymentMethod === 'cash'
                        ? 'bg-secondary-600 text-white'
                        : 'bg-gray-100 text-gray-500 dark:bg-slate-700 dark:text-slate-400'
                    }`}
                  >
                    <Wallet className="h-5 w-5" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-bold text-primary-900 dark:text-white">
                      {t('checkout.cashOnPickup')}
                    </p>
                    <p className="text-xs text-gray-400 dark:text-slate-500">
                      {t('checkout.payAtPickup')}
                    </p>
                  </div>
                  {paymentMethod === 'cash' && (
                    <Check className="h-5 w-5 text-secondary-600" />
                  )}
                </button>
              </div>
            </motion.div>

            {/* Card form (animated show/hide) */}
            <AnimatePresence mode="wait">
              {paymentMethod === 'card' && (
                <motion.div
                  key="card-form"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.3 }}
                  className="overflow-hidden"
                >
                  <div className="card p-6">
                    <div className="mb-5 flex items-center gap-2">
                      <Lock className="h-4 w-4 text-accent-500" />
                      <h2 className="font-heading text-base font-bold text-primary-900 dark:text-white">
                        {t('checkout.creditCard')}
                      </h2>
                    </div>

                    <div className="space-y-4">
                      {/* Card number */}
                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-primary-800 dark:text-slate-200">
                          {t('checkout.cardNumber')}
                        </label>
                        <div className="relative">
                          <CreditCard className="pointer-events-none absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 text-gray-400" />
                          <input
                            type="text"
                            inputMode="numeric"
                            value={cardNumber}
                            onChange={(e) => setCardNumber(formatCardNumber(e.target.value))}
                            placeholder={t('checkout.cardNumberPlaceholder')}
                            className="input-field pl-12 font-mono tracking-wider"
                            maxLength={19}
                          />
                        </div>
                      </div>

                      {/* Expiry & CVV */}
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="mb-1.5 block text-xs font-semibold text-primary-800 dark:text-slate-200">
                            {t('checkout.cardExpiry')}
                          </label>
                          <input
                            type="text"
                            inputMode="numeric"
                            value={cardExpiry}
                            onChange={(e) => setCardExpiry(formatExpiry(e.target.value))}
                            placeholder={t('checkout.cardExpiryPlaceholder')}
                            className="input-field font-mono"
                            maxLength={5}
                          />
                        </div>
                        <div>
                          <label className="mb-1.5 block text-xs font-semibold text-primary-800 dark:text-slate-200">
                            {t('checkout.cardCvv')}
                          </label>
                          <input
                            type="password"
                            inputMode="numeric"
                            value={cardCvv}
                            onChange={(e) => setCardCvv(e.target.value.replace(/\D/g, '').slice(0, 4))}
                            placeholder={t('checkout.cardCvvPlaceholder')}
                            className="input-field font-mono"
                            maxLength={4}
                          />
                        </div>
                      </div>

                      {/* Name on card */}
                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-primary-800 dark:text-slate-200">
                          {t('checkout.cardName')}
                        </label>
                        <input
                          type="text"
                          value={cardName}
                          onChange={(e) => setCardName(e.target.value)}
                          placeholder={t('checkout.cardNamePlaceholder')}
                          className="input-field"
                        />
                      </div>
                    </div>

                    {/* Pay now button */}
                    <button
                      onClick={handlePayNow}
                      disabled={processing || !validateCard()}
                      className="btn-primary mt-6 w-full"
                    >
                      {processing ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          {t('checkout.processing')}
                        </>
                      ) : (
                        <>
                          <Lock className="h-4 w-4" />
                          {t('checkout.payNow')} — {booking.total_price.toLocaleString()} {t('common.currency')}
                        </>
                      )}
                    </button>
                  </div>
                </motion.div>
              )}

              {paymentMethod === 'cash' && (
                <motion.div
                  key="cash-info"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.3 }}
                  className="overflow-hidden"
                >
                  <div className="card p-6">
                    <div className="flex items-start gap-4">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-accent-50 text-accent-600 dark:bg-accent-900/20">
                        <Wallet className="h-6 w-6" />
                      </div>
                      <div>
                        <h3 className="font-heading text-base font-bold text-primary-900 dark:text-white">
                          {t('checkout.cashOnPickup')}
                        </h3>
                        <p className="mt-1 text-sm leading-relaxed text-gray-500 dark:text-slate-400">
                          {t('checkout.bookingConfirmedDesc')}
                        </p>
                      </div>
                    </div>

                    <button
                      onClick={handlePayAtPickup}
                      disabled={processing}
                      className="btn-primary mt-6 w-full"
                    >
                      {processing ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          {t('checkout.processing')}
                        </>
                      ) : (
                        <>
                          <Check className="h-4 w-4" />
                          {t('checkout.payAtPickup')}
                        </>
                      )}
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Payment error */}
            {paymentError && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex items-start gap-2 rounded-2xl border border-error-200 bg-error-50 px-4 py-3 dark:border-error-900/30 dark:bg-error-900/20"
              >
                <AlertCircle className="mt-0.5 h-5 w-5 flex-shrink-0 text-error-600" />
                <p className="text-sm font-medium text-error-700 dark:text-error-400">{paymentError}</p>
              </motion.div>
            )}
          </div>

          {/* ===================== RIGHT: Order summary ===================== */}
          <div className="lg:col-span-2">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.1 }}
              className="sticky top-24 card p-6"
            >
              <h3 className="mb-4 font-heading text-lg font-bold text-primary-900 dark:text-white">
                {t('checkout.orderSummary')}
              </h3>

              {/* Car image & info */}
              <div className="flex items-center gap-3 rounded-2xl bg-gray-50 p-3 dark:bg-slate-700/40">
                <div className="h-16 w-20 shrink-0 overflow-hidden rounded-xl bg-gray-200 dark:bg-slate-600">
                  <img src={carImage} alt={`${booking.car?.make} ${booking.car?.model}`} className="h-full w-full object-cover" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-primary-900 dark:text-white">
                    {booking.car?.make} {booking.car?.model}
                  </p>
                  <p className="text-xs text-gray-400 dark:text-slate-500">{booking.car?.year}</p>
                  {booking.car?.city && (
                    <p className="mt-0.5 flex items-center gap-1 text-xs text-gray-400 dark:text-slate-500">
                      <CarIcon className="h-3 w-3" /> {booking.car.city}
                    </p>
                  )}
                </div>
              </div>

              {/* Dates */}
              <div className="mt-4 space-y-3">
                <div className="flex items-center gap-3 rounded-2xl border border-gray-100 p-3 dark:border-slate-700">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-secondary-50 text-secondary-600 dark:bg-secondary-900/20 dark:text-secondary-400">
                    <Calendar className="h-4 w-4" />
                  </div>
                  <div className="flex-1">
                    <p className="text-[11px] font-medium uppercase tracking-wide text-gray-400 dark:text-slate-500">
                      {t('checkout.dates')}
                    </p>
                    <p className="text-sm font-semibold text-primary-900 dark:text-white">
                      {new Date(booking.start_date).toLocaleDateString(undefined, {
                        month: 'short',
                        day: 'numeric',
                      })}{' '}
                      →{' '}
                      {new Date(booking.end_date).toLocaleDateString(undefined, {
                        month: 'short',
                        day: 'numeric',
                      })}
                    </p>
                  </div>
                </div>
              </div>

              {/* Price breakdown */}
              <div className="mt-5 space-y-2.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-500 dark:text-slate-400">{t('booking.dailyRate')}</span>
                  <span className="font-semibold text-primary-900 dark:text-white">
                    {booking.daily_rate.toLocaleString()} {t('common.currency')}
                  </span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-500 dark:text-slate-400">{t('booking.totalDays')}</span>
                  <span className="font-semibold text-primary-900 dark:text-white">
                    {totalDays} {t('carDetails.perDay')}
                  </span>
                </div>

                <div className="my-3 h-px bg-gray-200 dark:bg-slate-600" />

                <div className="flex items-center justify-between">
                  <span className="font-heading text-sm font-bold text-primary-900 dark:text-white">
                    {t('checkout.totalAmount')}
                  </span>
                  <span className="font-heading text-2xl font-extrabold text-secondary-600 dark:text-secondary-400">
                    {booking.total_price.toLocaleString()} {t('common.currency')}
                  </span>
                </div>
              </div>

              {/* Trust badge */}
              <div className="mt-5 flex items-center justify-center gap-2 rounded-2xl bg-accent-50 py-3 text-xs font-semibold text-accent-700 dark:bg-accent-900/20 dark:text-accent-400">
                <Lock className="h-3.5 w-3.5" />
                {t('checkout.securePayment')}
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
}
