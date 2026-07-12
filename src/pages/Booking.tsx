import { useState, useEffect, useMemo } from 'react';
import { useParams, useSearchParams, useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft, Calendar, Clock, MapPin, Car as CarIcon, User, Loader2,
  CheckCircle2, AlertCircle, ChevronRight, FileText,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { Skeleton } from '../components/ui/Skeleton';
import { ErrorState } from '../components/ui/States';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type Car = {
  id: string;
  owner_id: string;
  make: string;
  model: string;
  year: number;
  category: string;
  transmission: string;
  fuel_type: string;
  seats: number;
  images: string[];
  daily_rate: number;
  city: string | null;
  location: string | null;
};

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const FALLBACK_IMAGE =
  'https://images.pexels.com/photos/170811/pexels-photo-170811.jpeg?auto=compress&cs=tinysrgb&w=800';

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export default function Booking() {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { user, loading: authLoading } = useAuth();

  // --- Read dates/times from URL ---
  const pickupDate = searchParams.get('pickupDate') || '';
  const returnDate = searchParams.get('returnDate') || '';
  const pickupTime = searchParams.get('pickupTime') || '10:00';
  const returnTime = searchParams.get('returnTime') || '10:00';

  // --- Data state ---
  const [car, setCar] = useState<Car | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // --- Form state ---
  const [pickupLocation, setPickupLocation] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // -------------------------------------------------------------------------
  // Fetch car
  // -------------------------------------------------------------------------
  useEffect(() => {
    if (!id) return;
    let cancelled = false;

    const fetchCar = async () => {
      setLoading(true);
      setError(null);
      try {
        const { data, error: dbError } = await supabase
          .from('cars')
          .select(
            'id, owner_id, make, model, year, category, transmission, fuel_type, seats, images, daily_rate, city, location'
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
        setCar(data as Car);
        // Pre-fill pickup location from car data
        setPickupLocation((data as Car).location || (data as Car).city || '');
      } catch (err) {
        if (!cancelled) {
          console.error('Error fetching car:', err);
          setError(err instanceof Error ? err.message : 'Failed to load car');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchCar();
    return () => {
      cancelled = true;
    };
  }, [id]);

  // -------------------------------------------------------------------------
  // Derived: total days & price
  // -------------------------------------------------------------------------
  const totalDays = useMemo(() => {
    if (!pickupDate || !returnDate) return 0;
    const start = new Date(pickupDate);
    const end = new Date(returnDate);
    const diff = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
    return diff > 0 ? diff : 0;
  }, [pickupDate, returnDate]);

  const totalPrice = useMemo(() => totalDays * (car?.daily_rate || 0), [totalDays, car]);

  // -------------------------------------------------------------------------
  // Auth guard — redirect to login if not authenticated
  // -------------------------------------------------------------------------
  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/login', { replace: true });
    }
  }, [authLoading, user, navigate]);

  // -------------------------------------------------------------------------
  // Confirm booking
  // -------------------------------------------------------------------------
  const handleConfirmBooking = async () => {
    if (!user || !car || !id) return;
    if (!pickupDate || !returnDate) {
      setSubmitError(t('booking.datesRequired'));
      return;
    }

    setSubmitting(true);
    setSubmitError(null);
    try {
      // 1. Insert booking
      const { data: bookingData, error: bookingError } = await supabase
        .from('bookings')
        .insert({
          car_id: id,
          renter_id: user.id,
          start_date: pickupDate,
          end_date: returnDate,
          pickup_time: pickupTime,
          return_time: returnTime,
          total_price: totalPrice,
          daily_rate: car.daily_rate,
          status: 'pending',
          payment_status: 'pending',
          pickup_location: pickupLocation || null,
          notes: notes || null,
        })
        .select('id')
        .single();

      if (bookingError) throw bookingError;
      if (!bookingData) throw new Error('Failed to create booking');

      // 2. Insert notification for car owner
      await supabase.from('notifications').insert({
        user_id: car.owner_id,
        type: 'booking_request',
        title: 'New booking request',
        body: `You have a new booking request for ${car.make} ${car.model}`,
        data: {
          booking_id: bookingData.id,
          car_id: id,
          renter_id: user.id,
          start_date: pickupDate,
          end_date: returnDate,
        },
        is_read: false,
      });

      // 3. Navigate to checkout
      navigate(`/bookings/${bookingData.id}/checkout`);
    } catch (err) {
      console.error('Booking error:', err);
      setSubmitError(err instanceof Error ? err.message : t('booking.bookingFailed'));
    } finally {
      setSubmitting(false);
    }
  };

  // -------------------------------------------------------------------------
  // Loading state
  // -------------------------------------------------------------------------
  if (loading || authLoading) {
    return (
      <div className="min-h-screen bg-background pt-20">
        <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 lg:px-8">
          <Skeleton className="mb-6 h-10 w-40" />
          <div className="grid gap-6 md:grid-cols-2">
            <Skeleton className="h-64 w-full rounded-3xl" />
            <Skeleton className="h-64 w-full rounded-3xl" />
          </div>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // Error state
  // -------------------------------------------------------------------------
  if (error === 'not_found' || !car) {
    return (
      <div className="min-h-screen bg-background pt-20">
        <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 lg:px-8">
          <ErrorState
            title={t('booking.carNotFound')}
            onRetry={() => navigate('/search-results')}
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
  // Auth redirect state (will redirect via useEffect, but show fallback)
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
          <p className="mt-2 text-sm text-gray-500 dark:text-slate-400">
            {t('booking.loginRequiredDesc')}
          </p>
          <Link to="/login" className="btn-primary mt-6">
            {t('booking.login')}
          </Link>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // Missing dates guard
  // -------------------------------------------------------------------------
  if (!pickupDate || !returnDate) {
    return (
      <div className="min-h-screen bg-background pt-20">
        <div className="mx-auto max-w-md px-4 py-20 text-center">
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-3xl bg-warning-50 text-warning-600 dark:bg-warning-900/20">
            <AlertCircle className="h-8 w-8" />
          </div>
          <h2 className="font-heading text-xl font-bold text-primary-900 dark:text-white">
            {t('booking.datesRequired')}
          </h2>
          <Link to={`/cars/${id}`} className="btn-primary mt-6">
            {t('carDetails.selectDates')}
          </Link>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // Main render
  // -------------------------------------------------------------------------
  const carImage = car.images?.[0] || FALLBACK_IMAGE;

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
            {t('booking.title')}
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">{t('booking.subtitle')}</p>
        </motion.div>

        <div className="grid gap-6 lg:grid-cols-5">
          {/* ===================== LEFT: Form ===================== */}
          <div className="space-y-6 lg:col-span-3">
            {/* Car info card */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.05 }}
              className="card overflow-hidden"
            >
              <div className="flex flex-col sm:flex-row">
                <div className="h-40 w-full overflow-hidden bg-gray-100 dark:bg-slate-800 sm:h-auto sm:w-48">
                  <img src={carImage} alt={`${car.make} ${car.model}`} className="h-full w-full object-cover" />
                </div>
                <div className="flex-1 p-5">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary-50 px-2.5 py-0.5 text-[11px] font-semibold text-secondary-700 dark:bg-secondary-900/20 dark:text-secondary-300">
                    {t(`categories.${car.category}`)}
                  </span>
                  <h2 className="mt-2 font-heading text-lg font-bold text-primary-900 dark:text-white">
                    {car.make} {car.model}
                  </h2>
                  <p className="text-sm text-gray-500 dark:text-slate-400">{car.year}</p>
                  <div className="mt-3 flex flex-wrap gap-3 text-xs text-gray-500 dark:text-slate-400">
                    <span className="flex items-center gap-1">
                      <User className="h-3.5 w-3.5" /> {car.seats} {t('carDetails.seats')}
                    </span>
                    <span className="flex items-center gap-1">
                      <CarIcon className="h-3.5 w-3.5" /> {t(`car.${car.transmission}`)}
                    </span>
                    {car.city && (
                      <span className="flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5" /> {car.city}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Dates & times summary */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.1 }}
              className="card p-6"
            >
              <h3 className="mb-4 font-heading text-base font-bold text-primary-900 dark:text-white">
                {t('booking.bookingSummary')}
              </h3>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-2xl bg-gray-50 p-4 dark:bg-slate-700/40">
                  <div className="flex items-center gap-2 text-xs font-semibold text-secondary-600 dark:text-secondary-400">
                    <Calendar className="h-4 w-4" />
                    {t('carDetails.pickupDate')}
                  </div>
                  <p className="mt-1.5 text-sm font-bold text-primary-900 dark:text-white">
                    {new Date(pickupDate).toLocaleDateString(undefined, {
                      weekday: 'short',
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                    })}
                  </p>
                  <div className="mt-2 flex items-center gap-1.5 text-xs text-gray-500 dark:text-slate-400">
                    <Clock className="h-3.5 w-3.5" />
                    {pickupTime}
                  </div>
                </div>

                <div className="rounded-2xl bg-gray-50 p-4 dark:bg-slate-700/40">
                  <div className="flex items-center gap-2 text-xs font-semibold text-secondary-600 dark:text-secondary-400">
                    <Calendar className="h-4 w-4" />
                    {t('carDetails.returnDate')}
                  </div>
                  <p className="mt-1.5 text-sm font-bold text-primary-900 dark:text-white">
                    {new Date(returnDate).toLocaleDateString(undefined, {
                      weekday: 'short',
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                    })}
                  </p>
                  <div className="mt-2 flex items-center gap-1.5 text-xs text-gray-500 dark:text-slate-400">
                    <Clock className="h-3.5 w-3.5" />
                    {returnTime}
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Pickup location */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.15 }}
              className="card p-6"
            >
              <label htmlFor="pickup-location" className="mb-1.5 block text-sm font-semibold text-primary-800 dark:text-slate-200">
                {t('booking.pickupLocation')}
              </label>
              <div className="relative">
                <MapPin className="pointer-events-none absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 text-gray-400" />
                <input
                  id="pickup-location"
                  type="text"
                  value={pickupLocation}
                  onChange={(e) => setPickupLocation(e.target.value)}
                  placeholder={t('booking.pickupLocationPlaceholder')}
                  className="input-field pl-12"
                />
              </div>

              <label htmlFor="notes" className="mb-1.5 mt-5 block text-sm font-semibold text-primary-800 dark:text-slate-200">
                {t('booking.additionalNotes')}
              </label>
              <div className="relative">
                <FileText className="pointer-events-none absolute top-4 left-4 h-5 w-5 text-gray-400" />
                <textarea
                  id="notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder={t('booking.notesPlaceholder')}
                  rows={4}
                  className="input-field pl-12 resize-none"
                />
              </div>
            </motion.div>
          </div>

          {/* ===================== RIGHT: Price summary ===================== */}
          <div className="lg:col-span-2">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.1 }}
              className="sticky top-24 card p-6"
            >
              <h3 className="mb-4 font-heading text-lg font-bold text-primary-900 dark:text-white">
                {t('booking.priceSummary')}
              </h3>

              <div className="space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-500 dark:text-slate-400">{t('booking.dailyRate')}</span>
                  <span className="font-semibold text-primary-900 dark:text-white">
                    {car.daily_rate.toLocaleString()} {t('common.currency')}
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
                    {t('booking.totalPrice')}
                  </span>
                  <span className="font-heading text-2xl font-extrabold text-secondary-600 dark:text-secondary-400">
                    {totalPrice.toLocaleString()} {t('common.currency')}
                  </span>
                </div>
              </div>

              {/* Submit error */}
              {submitError && (
                <div className="mt-4 flex items-start gap-2 rounded-2xl border border-error-200 bg-error-50 px-4 py-3 dark:border-error-900/30 dark:bg-error-900/20">
                  <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0 text-error-600" />
                  <p className="text-xs font-medium text-error-700 dark:text-error-400">{submitError}</p>
                </div>
              )}

              {/* Buttons */}
              <div className="mt-6 space-y-3">
                <button
                  onClick={handleConfirmBooking}
                  disabled={submitting}
                  className="btn-primary w-full"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      {t('booking.creating')}
                    </>
                  ) : (
                    <>
                      {t('booking.confirmBooking')}
                      <ChevronRight className="h-4 w-4 rtl:rotate-180" />
                    </>
                  )}
                </button>
                <button
                  onClick={() => navigate(-1)}
                  disabled={submitting}
                  className="btn-ghost w-full"
                >
                  {t('booking.cancel')}
                </button>
              </div>

              {/* Trust badge */}
              <div className="mt-4 flex items-center justify-center gap-2 text-xs text-gray-400 dark:text-slate-500">
                <CheckCircle2 className="h-3.5 w-3.5 text-accent-500" />
                {t('checkout.securePayment')}
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
}
