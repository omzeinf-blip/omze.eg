import { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft, Heart, Star, MapPin, Calendar, Clock, Users, DoorOpen,
  Settings2, Fuel, Palette, Gauge, CheckCircle2, ShieldCheck, ChevronRight,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { CarCard } from '../components/CarCard';
import { Skeleton } from '../components/ui/Skeleton';
import { ErrorState, EmptyState } from '../components/ui/States';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type Car = {
  id: string;
  owner_id: string;
  make: string;
  model: string;
  year: number;
  category: 'sedan' | 'suv' | 'sports' | 'luxury' | 'electric' | 'van' | 'pickup';
  transmission: 'automatic' | 'manual';
  fuel_type: 'petrol' | 'diesel' | 'electric' | 'hybrid';
  seats: number;
  doors: number;
  color: string | null;
  description: string | null;
  location: string | null;
  city: string | null;
  daily_rate: number;
  weekly_rate: number | null;
  monthly_rate: number | null;
  currency: string;
  mileage: number;
  features: string[];
  images: string[];
  status: string;
  is_featured: boolean;
  created_at: string;
};

type Owner = {
  id: string;
  full_name: string | null;
  phone: string | null;
  avatar_url: string | null;
  is_verified: boolean;
  bio: string | null;
  created_at: string;
};

type Review = {
  id: string;
  rating: number;
  comment: string | null;
  created_at: string;
  reviewer: { full_name: string | null; avatar_url: string | null } | null;
};

type SimilarCar = {
  id: string;
  make: string;
  model: string;
  year: number;
  daily_rate: number;
  images: string[];
  category: string;
  transmission: string;
  fuel_type: string;
  seats: number;
  city: string | null;
  status: string;
};

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const FALLBACK_IMAGE =
  'https://images.pexels.com/photos/170811/pexels-photo-170811.jpeg?auto=compress&cs=tinysrgb&w=800';

const FALLBACK_GALLERY = [
  'https://images.pexels.com/photos/170811/pexels-photo-170811.jpeg?auto=compress&cs=tinysrgb&w=1200',
  'https://images.pexels.com/photos/120049/pexels-photo-120049.jpeg?auto=compress&cs=tinysrgb&w=1200',
  'https://images.pexels.com/photos/1592384/pexels-photo-1592384.jpeg?auto=compress&cs=tinysrgb&w=1200',
];

const DEFAULT_AVATAR =
  'https://images.pexels.com/photos/220453/pexels-photo-220453.jpeg?auto=compress&cs=tinysrgb&w=200';

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export default function CarDetails() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { user } = useAuth();

  // --- Data state ---
  const [car, setCar] = useState<Car | null>(null);
  const [owner, setOwner] = useState<Owner | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [similarCars, setSimilarCars] = useState<SimilarCar[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // --- Gallery state ---
  const images = useMemo(() => {
    const imgs = car?.images?.length ? car.images : FALLBACK_GALLERY;
    return imgs.length ? imgs : [FALLBACK_IMAGE];
  }, [car]);
  const [activeImage, setActiveImage] = useState(0);

  // --- Booking widget state ---
  const today = new Date().toISOString().split('T')[0];
  const [pickupDate, setPickupDate] = useState(today);
  const [returnDate, setReturnDate] = useState('');
  const [pickupTime, setPickupTime] = useState('10:00');
  const [returnTime, setReturnTime] = useState('10:00');

  // --- Favorite state ---
  const [isFavorite, setIsFavorite] = useState(false);
  const [favLoading, setFavLoading] = useState(false);

  // -------------------------------------------------------------------------
  // Fetch car, owner, reviews, similar cars, favorite
  // -------------------------------------------------------------------------
  useEffect(() => {
    if (!id) return;
    let cancelled = false;

    const fetchAll = async () => {
      setLoading(true);
      setError(null);
      try {
        // 1. Fetch car
        const { data: carData, error: carError } = await supabase
          .from('cars')
          .select('*')
          .eq('id', id)
          .maybeSingle();

        if (cancelled) return;
        if (carError) throw carError;
        if (!carData) {
          setError('not_found');
          setLoading(false);
          return;
        }

        setCar(carData as Car);
        setActiveImage(0);

        // 2. Fetch owner profile (parallel-able)
        const ownerPromise = supabase
          .from('profiles')
          .select('*')
          .eq('id', (carData as Car).owner_id)
          .maybeSingle();

        // 3. Fetch reviews with reviewer profile
        const reviewsPromise = supabase
          .from('reviews')
          .select(
            'id, rating, comment, created_at, reviewer:profiles!reviews_reviewer_id_fkey(full_name, avatar_url)'
          )
          .eq('car_id', id)
          .order('created_at', { ascending: false });

        // 4. Fetch similar cars (same category, exclude current)
        const similarPromise = supabase
          .from('cars')
          .select(
            'id, make, model, year, daily_rate, images, category, transmission, fuel_type, seats, city, status'
          )
          .eq('category', (carData as Car).category)
          .eq('status', 'active')
          .neq('id', id)
          .limit(3);

        // 5. Fetch favorite status if logged in
        const favPromise = user
          ? supabase
              .from('favorites')
              .select('id')
              .eq('car_id', id)
              .eq('user_id', user.id)
              .maybeSingle()
          : Promise.resolve({ data: null, error: null });

        const [ownerRes, reviewsRes, similarRes, favRes] = await Promise.all([
          ownerPromise,
          reviewsPromise,
          similarPromise,
          favPromise,
        ]);

        if (cancelled) return;

        if (ownerRes.data) setOwner(ownerRes.data as Owner);
        setReviews((reviewsRes.data || []) as unknown as Review[]);
        setSimilarCars((similarRes.data || []) as SimilarCar[]);
        setIsFavorite(!!favRes.data);
      } catch (err) {
        if (!cancelled) {
          console.error('Error fetching car details:', err);
          setError(err instanceof Error ? err.message : 'Failed to load car');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchAll();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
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

  const totalPrice = useMemo(() => {
    return totalDays * (car?.daily_rate || 0);
  }, [totalDays, car]);

  const datesValid = pickupDate && returnDate && totalDays > 0;

  // -------------------------------------------------------------------------
  // Favorite toggle
  // -------------------------------------------------------------------------
  const toggleFavorite = async () => {
    if (!user || !id || favLoading) return;
    setFavLoading(true);
    try {
      if (isFavorite) {
        await supabase.from('favorites').delete().eq('car_id', id).eq('user_id', user.id);
        setIsFavorite(false);
      } else {
        await supabase.from('favorites').insert({ car_id: id, user_id: user.id });
        setIsFavorite(true);
      }
    } catch (err) {
      console.error('Favorite toggle error:', err);
    } finally {
      setFavLoading(false);
    }
  };

  // -------------------------------------------------------------------------
  // Book now handler
  // -------------------------------------------------------------------------
  const handleBookNow = () => {
    if (!id) return;
    if (!datesValid) return;
    const params = new URLSearchParams({
      pickupDate,
      returnDate,
      pickupTime,
      returnTime,
    });
    navigate(`/cars/${id}/book?${params.toString()}`);
  };

  // -------------------------------------------------------------------------
  // Average rating
  // -------------------------------------------------------------------------
  const avgRating = useMemo(() => {
    if (reviews.length === 0) return 0;
    return reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length;
  }, [reviews]);

  // -------------------------------------------------------------------------
  // Loading skeleton
  // -------------------------------------------------------------------------
  if (loading) {
    return (
      <div className="min-h-screen bg-background pt-20">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <Skeleton className="mb-6 h-10 w-40" />
          <div className="grid gap-8 lg:grid-cols-3">
            <div className="lg:col-span-2 space-y-6">
              <Skeleton className="h-[400px] w-full rounded-3xl" />
              <div className="flex gap-3">
                <Skeleton className="h-20 w-28" />
                <Skeleton className="h-20 w-28" />
                <Skeleton className="h-20 w-28" />
              </div>
              <Skeleton className="h-8 w-3/4" />
              <Skeleton className="h-6 w-1/2" />
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                {Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton key={i} className="h-24 w-full" />
                ))}
              </div>
              <Skeleton className="h-40 w-full" />
            </div>
            <div className="space-y-6">
              <Skeleton className="h-96 w-full rounded-3xl" />
            </div>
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
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <ErrorState
            title={t('carDetails.carNotFound') || 'Car not found'}
            description={t('carDetails.noReviewsDesc')}
            onRetry={() => navigate('/search-results')}
          />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-background pt-20">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <ErrorState title={t('common.error')} description={error} onRetry={() => window.location.reload()} />
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // Main render
  // -------------------------------------------------------------------------
  return (
    <div className="min-h-screen bg-background pt-20">
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {/* Back button */}
        <motion.button
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.3 }}
          onClick={() => navigate(-1)}
          className="mb-6 inline-flex items-center gap-2 rounded-2xl bg-white px-4 py-2.5 text-sm font-semibold text-primary-700 shadow-soft transition-all hover:shadow-card dark:bg-slate-800 dark:text-slate-200"
        >
          <ArrowLeft className="h-4 w-4 rtl:rotate-180" />
          {t('carDetails.backToCars')}
        </motion.button>

        <div className="grid gap-8 lg:grid-cols-3">
          {/* ===================== LEFT: Main content ===================== */}
          <div className="space-y-6 lg:col-span-2">
            {/* --- Image gallery --- */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="card overflow-hidden"
            >
              <div className="relative h-[300px] overflow-hidden bg-gray-100 dark:bg-slate-800 sm:h-[420px]">
                <img
                  src={images[activeImage] || FALLBACK_IMAGE}
                  alt={`${car.make} ${car.model}`}
                  className="h-full w-full object-cover"
                />
                {car.is_featured && (
                  <div className="absolute top-4 left-4 inline-flex items-center gap-1.5 rounded-full bg-accent-500 px-3 py-1.5 text-xs font-bold text-white shadow-float">
                    <Star className="h-3.5 w-3.5 fill-white" />
                    {t('carDetails.featured')}
                  </div>
                )}
                {user && (
                  <button
                    onClick={toggleFavorite}
                    disabled={favLoading}
                    className="absolute top-4 right-4 flex h-11 w-11 items-center justify-center rounded-full bg-white/90 backdrop-blur-sm transition-all hover:scale-110 dark:bg-slate-900/90"
                    aria-label="Toggle favorite"
                  >
                    <Heart
                      className={`h-5 w-5 transition-colors ${
                        isFavorite ? 'fill-error-500 text-error-500' : 'text-primary-700 dark:text-white'
                      }`}
                    />
                  </button>
                )}
              </div>

              {/* Thumbnail strip */}
              {images.length > 1 && (
                <div className="flex gap-2 overflow-x-auto p-3 scrollbar-hide">
                  {images.map((img, idx) => (
                    <button
                      key={idx}
                      onClick={() => setActiveImage(idx)}
                      className={`relative h-16 w-24 shrink-0 overflow-hidden rounded-xl border-2 transition-all sm:h-20 sm:w-32 ${
                        activeImage === idx
                          ? 'border-secondary-500 ring-2 ring-secondary-500/20'
                          : 'border-transparent opacity-60 hover:opacity-100'
                      }`}
                    >
                      <img src={img} alt={`Thumbnail ${idx + 1}`} className="h-full w-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </motion.div>

            {/* --- Title & meta --- */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.05 }}
              className="card p-6"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary-50 px-3 py-1 text-xs font-semibold text-secondary-700 dark:bg-secondary-900/20 dark:text-secondary-300">
                    {t(`categories.${car.category}`)}
                  </span>
                  <h1 className="mt-3 font-heading text-2xl font-extrabold text-primary-900 dark:text-white sm:text-3xl">
                    {car.make} {car.model}
                  </h1>
                  <div className="mt-2 flex flex-wrap items-center gap-4 text-sm text-gray-500 dark:text-slate-400">
                    <span className="font-semibold text-primary-800 dark:text-slate-200">{car.year}</span>
                    {car.city && (
                      <span className="flex items-center gap-1">
                        <MapPin className="h-4 w-4 text-secondary-500" />
                        {car.city}
                      </span>
                    )}
                    {reviews.length > 0 && (
                      <span className="flex items-center gap-1">
                        <Star className="h-4 w-4 fill-accent-500 text-accent-500" />
                        <span className="font-bold text-primary-800 dark:text-white">{avgRating.toFixed(1)}</span>
                        <span>
                          ({reviews.length} {t('carDetails.reviewsCount')})
                        </span>
                      </span>
                    )}
                  </div>
                </div>
                <div className="text-left rtl:text-right">
                  <p className="text-xs text-gray-400 dark:text-slate-500">{t('car.from')}</p>
                  <p className="font-heading text-3xl font-extrabold text-primary-900 dark:text-white">
                    {car.daily_rate.toLocaleString()}{' '}
                    <span className="text-sm font-medium text-gray-500 dark:text-slate-400">
                      {t('common.currency')}
                    </span>
                  </p>
                  <p className="text-xs text-gray-400 dark:text-slate-500">{t('carDetails.perDay')}</p>
                </div>
              </div>
            </motion.div>

            {/* --- Specifications grid --- */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.1 }}
              className="card p-6"
            >
              <h2 className="mb-4 font-heading text-lg font-bold text-primary-900 dark:text-white">
                {t('carDetails.transmission')}
              </h2>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                <SpecCard icon={<Calendar className="h-5 w-5" />} label={t('carDetails.rating')} value={`${car.year}`} />
                <SpecCard icon={<Users className="h-5 w-5" />} label={t('carDetails.seats')} value={`${car.seats}`} />
                <SpecCard icon={<DoorOpen className="h-5 w-5" />} label={t('carDetails.doors')} value={`${car.doors}`} />
                <SpecCard
                  icon={<Settings2 className="h-5 w-5" />}
                  label={t('carDetails.transmission')}
                  value={t(`car.${car.transmission}`)}
                />
                <SpecCard
                  icon={<Fuel className="h-5 w-5" />}
                  label={t('carDetails.fuelType')}
                  value={t(`car.${car.fuel_type}`)}
                />
                <SpecCard
                  icon={<Palette className="h-5 w-5" />}
                  label={t('car.color')}
                  value={car.color || '—'}
                />
                <SpecCard
                  icon={<Gauge className="h-5 w-5" />}
                  label={t('carDetails.km')}
                  value={car.mileage ? `${car.mileage.toLocaleString()} ${t('carDetails.km')}` : '—'}
                />
                <SpecCard
                  icon={<Star className="h-5 w-5" />}
                  label={t('carDetails.rating')}
                  value={reviews.length > 0 ? avgRating.toFixed(1) : '—'}
                />
              </div>
            </motion.div>

            {/* --- Features --- */}
            {car.features && car.features.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.15 }}
                className="card p-6"
              >
                <h2 className="mb-4 font-heading text-lg font-bold text-primary-900 dark:text-white">
                  {t('carDetails.gallery')}
                </h2>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {car.features.map((feature, idx) => (
                    <div
                      key={idx}
                      className="flex items-center gap-2.5 rounded-2xl bg-gray-50 px-4 py-3 dark:bg-slate-700/40"
                    >
                      <CheckCircle2 className="h-5 w-5 shrink-0 text-accent-500" />
                      <span className="text-sm font-medium text-primary-800 dark:text-slate-200">{feature}</span>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}

            {/* --- Description --- */}
            {car.description && (
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.2 }}
                className="card p-6"
              >
                <h2 className="mb-3 font-heading text-lg font-bold text-primary-900 dark:text-white">
                  {t('carDetails.gallery')}
                </h2>
                <p className="text-sm leading-relaxed text-gray-600 dark:text-slate-300">{car.description}</p>
              </motion.div>
            )}

            {/* --- Owner info --- */}
            {owner && (
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.25 }}
                className="card p-6"
              >
                <h2 className="mb-4 font-heading text-lg font-bold text-primary-900 dark:text-white">
                  {t('carDetails.ownerVerified')}
                </h2>
                <div className="flex items-center gap-4">
                  <div className="relative">
                    <img
                      src={owner.avatar_url || DEFAULT_AVATAR}
                      alt={owner.full_name || 'Owner'}
                      className="h-16 w-16 rounded-full object-cover ring-2 ring-secondary-500/20"
                    />
                    {owner.is_verified && (
                      <div className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-accent-500 ring-2 ring-white dark:ring-slate-800">
                        <ShieldCheck className="h-4 w-4 text-white" />
                      </div>
                    )}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <h3 className="font-heading text-base font-bold text-primary-900 dark:text-white">
                        {owner.full_name || 'OMZE Host'}
                      </h3>
                      {owner.is_verified && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-accent-50 px-2 py-0.5 text-[10px] font-bold text-accent-700 dark:bg-accent-900/20 dark:text-accent-400">
                          <CheckCircle2 className="h-3 w-3" />
                          {t('carDetails.ownerVerified')}
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-gray-400 dark:text-slate-500">
                      {t('carDetails.memberSince')} {new Date(owner.created_at).getFullYear()}
                    </p>
                    {owner.bio && (
                      <p className="mt-2 text-sm text-gray-500 dark:text-slate-400 line-clamp-2">{owner.bio}</p>
                    )}
                  </div>
                  <Link
                    to={`/profile`}
                    className="hidden shrink-0 items-center gap-1 rounded-2xl border border-gray-200 px-4 py-2.5 text-xs font-semibold text-primary-700 transition-all hover:bg-gray-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-700 sm:inline-flex"
                  >
                    {t('carDetails.viewProfile')}
                    <ChevronRight className="h-4 w-4 rtl:rotate-180" />
                  </Link>
                </div>
              </motion.div>
            )}

            {/* --- Reviews --- */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.3 }}
              className="card p-6"
            >
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-heading text-lg font-bold text-primary-900 dark:text-white">
                  {t('carDetails.reviewsCount')} ({reviews.length})
                </h2>
                {reviews.length > 0 && (
                  <div className="flex items-center gap-2 rounded-2xl bg-accent-50 px-3 py-1.5 dark:bg-accent-900/20">
                    <Star className="h-4 w-4 fill-accent-500 text-accent-500" />
                    <span className="font-heading text-sm font-bold text-accent-700 dark:text-accent-400">
                      {avgRating.toFixed(1)}
                    </span>
                  </div>
                )}
              </div>

              {reviews.length === 0 ? (
                <EmptyState
                  icon={<Star className="h-8 w-8" />}
                  title={t('carDetails.noReviews')}
                  description={t('carDetails.noReviewsDesc')}
                />
              ) : (
                <div className="space-y-4">
                  {reviews.map((review) => (
                    <div
                      key={review.id}
                      className="rounded-2xl border border-gray-100 p-4 dark:border-slate-700"
                    >
                      <div className="flex items-center gap-3">
                        <img
                          src={review.reviewer?.avatar_url || DEFAULT_AVATAR}
                          alt={review.reviewer?.full_name || 'Reviewer'}
                          className="h-10 w-10 rounded-full object-cover"
                        />
                        <div className="flex-1">
                          <p className="text-sm font-semibold text-primary-900 dark:text-white">
                            {review.reviewer?.full_name || 'Anonymous'}
                          </p>
                          <div className="mt-0.5 flex items-center gap-1">
                            {Array.from({ length: 5 }).map((_, i) => (
                              <Star
                                key={i}
                                className={`h-3.5 w-3.5 ${
                                  i < review.rating
                                    ? 'fill-accent-500 text-accent-500'
                                    : 'text-gray-300 dark:text-slate-600'
                                }`}
                              />
                            ))}
                          </div>
                        </div>
                        <span className="text-xs text-gray-400 dark:text-slate-500">
                          {new Date(review.created_at).toLocaleDateString()}
                        </span>
                      </div>
                      {review.comment && (
                        <p className="mt-3 text-sm leading-relaxed text-gray-600 dark:text-slate-300">
                          {review.comment}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          </div>

          {/* ===================== RIGHT: Booking widget ===================== */}
          <div className="lg:col-span-1">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.1 }}
              className="sticky top-24 card p-6"
            >
              <h2 className="mb-1 font-heading text-xl font-bold text-primary-900 dark:text-white">
                {t('carDetails.selectDates')}
              </h2>
              <p className="mb-5 text-sm text-gray-500 dark:text-slate-400">
                {car.daily_rate.toLocaleString()} {t('common.currency')} {t('carDetails.perDay')}
              </p>

              {/* Date pickers */}
              <div className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-primary-800 dark:text-slate-200">
                    {t('carDetails.pickupDate')}
                  </label>
                  <div className="relative">
                    <Calendar className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-gray-400" />
                    <input
                      type="date"
                      value={pickupDate}
                      min={today}
                      onChange={(e) => setPickupDate(e.target.value)}
                      className="input-field pl-11 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-primary-800 dark:text-slate-200">
                    {t('carDetails.returnDate')}
                  </label>
                  <div className="relative">
                    <Calendar className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-gray-400" />
                    <input
                      type="date"
                      value={returnDate}
                      min={pickupDate || today}
                      onChange={(e) => setReturnDate(e.target.value)}
                      className="input-field pl-11 text-sm"
                    />
                  </div>
                </div>

                {/* Time pickers */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-primary-800 dark:text-slate-200">
                      {t('carDetails.pickupTime')}
                    </label>
                    <div className="relative">
                      <Clock className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-400" />
                      <input
                        type="time"
                        value={pickupTime}
                        onChange={(e) => setPickupTime(e.target.value)}
                        className="input-field pl-10 text-sm"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-primary-800 dark:text-slate-200">
                      {t('carDetails.returnTime')}
                    </label>
                    <div className="relative">
                      <Clock className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-400" />
                      <input
                        type="time"
                        value={returnTime}
                        onChange={(e) => setReturnTime(e.target.value)}
                        className="input-field pl-10 text-sm"
                      />
                    </div>
                  </div>
                </div>

                {/* Validation message */}
                {pickupDate && returnDate && !datesValid && (
                  <p className="text-xs font-medium text-error-600">{t('carDetails.invalidDates')}</p>
                )}

                {/* Price summary */}
                <div className="rounded-2xl bg-gray-50 p-4 dark:bg-slate-700/40">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-500 dark:text-slate-400">
                      {car.daily_rate.toLocaleString()} {t('common.currency')} × {totalDays} {t('carDetails.totalDays')}
                    </span>
                    <span className="font-semibold text-primary-900 dark:text-white">
                      {totalPrice.toLocaleString()} {t('common.currency')}
                    </span>
                  </div>
                  <div className="my-3 h-px bg-gray-200 dark:bg-slate-600" />
                  <div className="flex items-center justify-between">
                    <span className="font-heading text-sm font-bold text-primary-900 dark:text-white">
                      {t('carDetails.totalPrice')}
                    </span>
                    <span className="font-heading text-xl font-extrabold text-secondary-600 dark:text-secondary-400">
                      {totalPrice.toLocaleString()} {t('common.currency')}
                    </span>
                  </div>
                </div>

                {/* Book Now button */}
                <button
                  onClick={handleBookNow}
                  disabled={!datesValid}
                  className="btn-primary w-full"
                >
                  {t('carDetails.bookNow')}
                  <ChevronRight className="h-4 w-4 rtl:rotate-180" />
                </button>

                {!datesValid && (
                  <p className="text-center text-xs text-gray-400 dark:text-slate-500">
                    {t('carDetails.selectDatesFirst')}
                  </p>
                )}
              </div>
            </motion.div>
          </div>
        </div>

        {/* ===================== Similar cars ===================== */}
        {similarCars.length > 0 && (
          <motion.section
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.35 }}
            className="mt-12"
          >
            <h2 className="mb-5 font-heading text-2xl font-bold text-primary-900 dark:text-white">
              {t('carDetails.noSimilarCars')}
            </h2>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {similarCars.map((sc) => (
                <CarCard key={sc.id} car={sc} />
              ))}
            </div>
          </motion.section>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// SpecCard sub-component
// ---------------------------------------------------------------------------

function SpecCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-gray-100 p-4 transition-all hover:border-secondary-200 hover:shadow-soft dark:border-slate-700 dark:hover:border-slate-600">
      <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-xl bg-secondary-50 text-secondary-600 dark:bg-secondary-900/20 dark:text-secondary-400">
        {icon}
      </div>
      <p className="text-[11px] font-medium uppercase tracking-wide text-gray-400 dark:text-slate-500">
        {label}
      </p>
      <p className="mt-0.5 text-sm font-bold text-primary-900 dark:text-white">{value}</p>
    </div>
  );
}
