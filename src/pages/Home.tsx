import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Search, MapPin, Calendar, Clock, Car as CarIcon, ChevronDown,
  ShieldCheck, BadgeCheck, Headphones, Lock, Star, Quote,
  Smartphone, Apple, Play, Check, ArrowRight, Car, Users, CalendarCheck, TrendingUp,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { supabase } from '../lib/supabase';
import { CarCard } from '../components/CarCard';
import { Button } from '../components/ui/Button';
import { FadeIn, Stagger, StaggerItem } from '../components/ui/Animation';

// ---------------------------------------------------------------------------
// Types & constants
// ---------------------------------------------------------------------------

interface CarRow {
  id: string;
  make: string;
  model: string;
  year: number;
  daily_rate: number;
  images: string[];
  category: 'sedan' | 'suv' | 'sports' | 'luxury' | 'electric' | 'van' | 'pickup';
  transmission: 'automatic' | 'manual';
  fuel_type: 'petrol' | 'diesel' | 'electric' | 'hybrid';
  seats: number;
  city: string | null;
  status: string;
}

const HERO_IMAGE =
  'https://images.pexels.com/photos/3802510/pexels-photo-3802510.jpeg?auto=compress&cs=tinysrgb&w=1600';

const FALLBACK_IMAGES = [
  'https://images.pexels.com/photos/170811/pexels-photo-170811.jpeg?auto=compress&cs=tinysrgb&w=800',
  'https://images.pexels.com/photos/120049/pexels-photo-120049.jpeg?auto=compress&cs=tinysrgb&w=800',
  'https://images.pexels.com/photos/1592384/pexels-photo-1592384.jpeg?auto=compress&cs=tinysrgb&w=800',
];

const FALLBACK_CARS: CarRow[] = [
  {
    id: 'fallback-1',
    make: 'Mercedes-Benz',
    model: 'C-Class',
    year: 2023,
    daily_rate: 2500,
    images: [FALLBACK_IMAGES[0]],
    category: 'luxury',
    transmission: 'automatic',
    fuel_type: 'petrol',
    seats: 5,
    city: 'Cairo',
    status: 'active',
  },
  {
    id: 'fallback-2',
    make: 'BMW',
    model: 'X5',
    year: 2022,
    daily_rate: 2200,
    images: [FALLBACK_IMAGES[1]],
    category: 'suv',
    transmission: 'automatic',
    fuel_type: 'diesel',
    seats: 7,
    city: 'Alexandria',
    status: 'active',
  },
  {
    id: 'fallback-3',
    make: 'Tesla',
    model: 'Model 3',
    year: 2023,
    daily_rate: 2800,
    images: [FALLBACK_IMAGES[2]],
    category: 'electric',
    transmission: 'automatic',
    fuel_type: 'electric',
    seats: 5,
    city: 'Giza',
    status: 'active',
  },
  {
    id: 'fallback-4',
    make: 'Audi',
    model: 'A6',
    year: 2022,
    daily_rate: 2400,
    images: [FALLBACK_IMAGES[0]],
    category: 'sedan',
    transmission: 'automatic',
    fuel_type: 'petrol',
    seats: 5,
    city: 'Cairo',
    status: 'active',
  },
  {
    id: 'fallback-5',
    make: 'Porsche',
    model: '911',
    year: 2023,
    daily_rate: 5500,
    images: [FALLBACK_IMAGES[1]],
    category: 'sports',
    transmission: 'automatic',
    fuel_type: 'petrol',
    seats: 2,
    city: 'Cairo',
    status: 'active',
  },
  {
    id: 'fallback-6',
    make: 'Toyota',
    model: 'Hiace',
    year: 2022,
    daily_rate: 1800,
    images: [FALLBACK_IMAGES[2]],
    category: 'van',
    transmission: 'manual',
    fuel_type: 'diesel',
    seats: 12,
    city: 'Alexandria',
    status: 'active',
  },
];

const CATEGORY_LIST = ['sedan', 'suv', 'sports', 'luxury', 'electric', 'van', 'pickup'] as const;

const CATEGORY_ICONS: Record<string, React.FC<React.SVGProps<SVGSVGElement>>> = {
  sedan: Car,
  suv: CarIcon,
  sports: TrendingUp,
  luxury: Star,
  electric: Zap,
  van: Users,
  pickup: Car,
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Tiny inline Zap icon (lucide-react does not export a dedicated EV icon). */
function Zap(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
    </svg>
  );
}

// ---------------------------------------------------------------------------
// Animated counter hook
// ---------------------------------------------------------------------------

function useCountUp(target: number, duration = 2000, start = false) {
  const [count, setCount] = useState(0);
  const startedRef = useRef(false);

  useEffect(() => {
    if (!start || startedRef.current) return;
    startedRef.current = true;

    const steps = 60;
    const interval = duration / steps;
    let current = 0;
    const increment = target / steps;

    const id = setInterval(() => {
      current += increment;
      if (current >= target) {
        setCount(target);
        clearInterval(id);
      } else {
        setCount(Math.floor(current));
      }
    }, interval);

    return () => clearInterval(id);
  }, [target, duration, start]);

  return count;
}

// ---------------------------------------------------------------------------
// Section: Hero + Search Widget
// ---------------------------------------------------------------------------

function HeroSection() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const [location, setLocation] = useState('');
  const [pickupDate, setPickupDate] = useState('');
  const [pickupTime, setPickupTime] = useState('');
  const [returnDate, setReturnDate] = useState('');
  const [returnTime, setReturnTime] = useState('');
  const [category, setCategory] = useState('');

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (location) params.set('location', location);
    if (pickupDate) params.set('pickupDate', pickupDate);
    if (pickupTime) params.set('pickupTime', pickupTime);
    if (returnDate) params.set('returnDate', returnDate);
    if (returnTime) params.set('returnTime', returnTime);
    if (category) params.set('category', category);
    navigate(`/search-results?${params.toString()}`);
  };

  return (
    <section className="relative min-h-[92vh] overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0">
        <img
          src={HERO_IMAGE}
          alt=""
          className="h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-primary-950/90 via-primary-900/80 to-primary-950/95" />
        <div className="absolute inset-0 bg-gradient-to-r from-primary-950/80 to-transparent" />
      </div>

      {/* Content */}
      <div className="relative mx-auto flex min-h-[92vh] max-w-7xl flex-col justify-center px-4 pt-32 pb-16 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <FadeIn delay={0.1}>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-xs font-medium text-white backdrop-blur-md">
              <BadgeCheck className="h-4 w-4 text-accent-400" />
              {t('hero.subtitle').split('.')[0]}
            </span>
          </FadeIn>

          <FadeIn delay={0.2}>
            <h1 className="mt-6 font-heading text-4xl font-extrabold leading-tight text-white sm:text-5xl lg:text-6xl">
              {t('hero.title')}
            </h1>
          </FadeIn>

          <FadeIn delay={0.3}>
            <p className="mt-5 max-w-2xl text-base text-gray-200 sm:text-lg">
              {t('hero.subtitle')}
            </p>
          </FadeIn>

          {/* Hero stats */}
          <FadeIn delay={0.4}>
            <div className="mt-8 flex flex-wrap gap-8">
              {[
                { value: '500+', label: t('hero.stats.cars') },
                { value: '12', label: t('hero.stats.cities') },
                { value: '800+', label: t('hero.stats.users') },
                { value: '4.9', label: t('hero.stats.rating') },
              ].map((s) => (
                <div key={s.label}>
                  <p className="font-heading text-2xl font-bold text-white sm:text-3xl">{s.value}</p>
                  <p className="text-xs text-gray-300 sm:text-sm">{s.label}</p>
                </div>
              ))}
            </div>
          </FadeIn>
        </div>

        {/* Search widget */}
        <FadeIn delay={0.5} className="mt-10">
          <form
            onSubmit={handleSearch}
            className="glass-strong rounded-3xl p-4 shadow-float sm:p-6 dark:bg-slate-900/85"
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
              {/* Pickup location */}
              <div className="xl:col-span-1">
                <label className="mb-1.5 block text-xs font-semibold text-primary-700 dark:text-slate-300">
                  {t('search.pickupLocation')}
                </label>
                <div className="relative">
                  <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder={t('search.locationPlaceholder')}
                    className="input-field pl-9"
                  />
                </div>
              </div>

              {/* Pickup date */}
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-primary-700 dark:text-slate-300">
                  {t('search.pickupDate')}
                </label>
                <div className="relative">
                  <Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  <input
                    type="date"
                    value={pickupDate}
                    onChange={(e) => setPickupDate(e.target.value)}
                    className="input-field pl-9"
                  />
                </div>
              </div>

              {/* Pickup time */}
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-primary-700 dark:text-slate-300">
                  {t('search.pickupTime')}
                </label>
                <div className="relative">
                  <Clock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  <input
                    type="time"
                    value={pickupTime}
                    onChange={(e) => setPickupTime(e.target.value)}
                    className="input-field pl-9"
                  />
                </div>
              </div>

              {/* Return date */}
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-primary-700 dark:text-slate-300">
                  {t('search.returnDate')}
                </label>
                <div className="relative">
                  <Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  <input
                    type="date"
                    value={returnDate}
                    onChange={(e) => setReturnDate(e.target.value)}
                    className="input-field pl-9"
                  />
                </div>
              </div>

              {/* Return time */}
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-primary-700 dark:text-slate-300">
                  {t('search.returnTime')}
                </label>
                <div className="relative">
                  <Clock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  <input
                    type="time"
                    value={returnTime}
                    onChange={(e) => setReturnTime(e.target.value)}
                    className="input-field pl-9"
                  />
                </div>
              </div>

              {/* Category */}
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-primary-700 dark:text-slate-300">
                  {t('search.category')}
                </label>
                <div className="relative">
                  <CarIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="input-field appearance-none pl-9 pr-8"
                  >
                    <option value="">{t('search.allCategories')}</option>
                    {CATEGORY_LIST.map((cat) => (
                      <option key={cat} value={cat}>
                        {t(`categories.${cat}`)}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                </div>
              </div>
            </div>

            {/* Search button */}
            <div className="mt-4">
              <Button type="submit" size="lg" fullWidth className="!bg-secondary-600 hover:!bg-secondary-700">
                <Search className="h-5 w-5" />
                {t('search.search')}
              </Button>
            </div>
          </form>
        </FadeIn>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Section: Trust Badges
// ---------------------------------------------------------------------------

function TrustBadges() {
  const { t } = useTranslation();

  const badges = [
    { icon: BadgeCheck, titleKey: 'trust.verifiedOwners', descKey: 'trust.verifiedOwners.desc' },
    { icon: ShieldCheck, titleKey: 'trust.insurance', descKey: 'trust.insurance.desc' },
    { icon: Headphones, titleKey: 'trust.support', descKey: 'trust.support.desc' },
    { icon: Lock, titleKey: 'trust.securePayments', descKey: 'trust.securePayments.desc' },
  ];

  return (
    <section className="border-b border-gray-100 bg-white py-12 dark:border-slate-800 dark:bg-slate-900">
      <Stagger className="mx-auto grid max-w-7xl grid-cols-2 gap-6 px-4 sm:px-6 lg:grid-cols-4 lg:px-8">
        {badges.map((badge) => {
          const Icon = badge.icon;
          return (
            <StaggerItem key={badge.titleKey}>
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-secondary-50 text-secondary-600 dark:bg-secondary-900/20 dark:text-secondary-400">
                  <Icon className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="font-heading text-sm font-bold text-ink dark:text-white">
                    {t(badge.titleKey)}
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-slate-400">{t(badge.descKey)}</p>
                </div>
              </div>
            </StaggerItem>
          );
        })}
      </Stagger>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Section: Featured Cars
// ---------------------------------------------------------------------------

function FeaturedCars() {
  const { t } = useTranslation();
  const [cars, setCars] = useState<CarRow[]>(FALLBACK_CARS);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const { data, error } = await supabase
          .from('cars')
          .select(
            'id, make, model, year, daily_rate, images, category, transmission, fuel_type, seats, city, status'
          )
          .eq('status', 'active')
          .eq('is_featured', true)
          .limit(6);

        if (!cancelled && !error && data && data.length > 0) {
          setCars(data as CarRow[]);
        }
      } catch {
        // keep fallback cars on error
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <section className="bg-background py-20 dark:bg-slate-950">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <FadeIn>
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <h2 className="font-heading text-3xl font-bold text-ink dark:text-white sm:text-4xl">
                {t('featured.title')}
              </h2>
              <p className="mt-2 text-gray-500 dark:text-slate-400">{t('featured.subtitle')}</p>
            </div>
            <Button to="/search" variant="outline" size="md">
              {t('featured.viewAll')}
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </FadeIn>

        <Stagger className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {loading
            ? Array.from({ length: 6 }).map((_, i) => (
                <StaggerItem key={`skeleton-${i}`}>
                  <div className="card h-[400px] animate-pulse overflow-hidden">
                    <div className="skeleton h-52 w-full" />
                    <div className="space-y-4 p-5">
                      <div className="skeleton h-5 w-2/3 rounded" />
                      <div className="skeleton h-4 w-1/3 rounded" />
                      <div className="skeleton h-4 w-1/2 rounded" />
                      <div className="skeleton h-10 w-full rounded-xl" />
                    </div>
                  </div>
                </StaggerItem>
              ))
            : cars.map((car) => (
                <StaggerItem key={car.id}>
                  <CarCard car={car} />
                </StaggerItem>
              ))}
        </Stagger>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Section: Categories
// ---------------------------------------------------------------------------

function Categories() {
  const { t } = useTranslation();

  return (
    <section className="bg-white py-20 dark:bg-slate-900">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <FadeIn>
          <div className="text-center">
            <h2 className="font-heading text-3xl font-bold text-ink dark:text-white sm:text-4xl">
              {t('categories.title')}
            </h2>
            <p className="mt-2 text-gray-500 dark:text-slate-400">{t('categories.subtitle')}</p>
          </div>
        </FadeIn>

        <Stagger className="mt-12 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-7">
          {CATEGORY_LIST.map((cat) => {
            const Icon = CATEGORY_ICONS[cat] || Car;
            return (
              <StaggerItem key={cat}>
                <Link
                  to={`/search-results?category=${cat}`}
                  className="group flex flex-col items-center gap-4 rounded-3xl border border-gray-100 bg-background p-6 text-center transition-all hover:-translate-y-1 hover:border-secondary-200 hover:shadow-float dark:border-slate-800 dark:bg-slate-800 dark:hover:border-secondary-700"
                >
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-900 text-white transition-colors group-hover:bg-secondary-600 dark:bg-white dark:text-primary-900 dark:group-hover:bg-secondary-600 dark:group-hover:text-white">
                    <Icon className="h-8 w-8" />
                  </div>
                  <span className="font-heading text-sm font-bold text-ink dark:text-white">
                    {t(`categories.${cat}`)}
                  </span>
                </Link>
              </StaggerItem>
            );
          })}
        </Stagger>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Section: How It Works
// ---------------------------------------------------------------------------

function HowItWorks() {
  const { t } = useTranslation();

  const steps = [
    { icon: Search, titleKey: 'howItWorks.step1.title', descKey: 'howItWorks.step1.desc' },
    { icon: CalendarCheck, titleKey: 'howItWorks.step2.title', descKey: 'howItWorks.step2.desc' },
    { icon: Car, titleKey: 'howItWorks.step3.title', descKey: 'howItWorks.step3.desc' },
  ];

  return (
    <section className="bg-background py-20 dark:bg-slate-950">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <FadeIn>
          <div className="text-center">
            <h2 className="font-heading text-3xl font-bold text-ink dark:text-white sm:text-4xl">
              {t('howItWorks.title')}
            </h2>
            <p className="mt-2 text-gray-500 dark:text-slate-400">{t('howItWorks.subtitle')}</p>
          </div>
        </FadeIn>

        <Stagger className="mt-14 grid grid-cols-1 gap-8 md:grid-cols-3">
          {steps.map((step, idx) => {
            const Icon = step.icon;
            return (
              <StaggerItem key={step.titleKey}>
                <div className="relative flex flex-col items-center text-center">
                  {/* Connector line */}
                  {idx < steps.length - 1 && (
                    <div className="absolute left-1/2 top-10 hidden h-px w-full bg-gradient-to-r from-secondary-300 to-transparent md:block" />
                  )}
                  <div className="relative z-10 flex h-20 w-20 items-center justify-center rounded-3xl bg-secondary-600 text-white shadow-float">
                    <Icon className="h-9 w-9" />
                    <span className="absolute -right-2 -top-2 flex h-7 w-7 items-center justify-center rounded-full bg-primary-900 text-xs font-bold text-white dark:bg-white dark:text-primary-900">
                      {idx + 1}
                    </span>
                  </div>
                  <h3 className="mt-6 font-heading text-lg font-bold text-ink dark:text-white">
                    {t(step.titleKey)}
                  </h3>
                  <p className="mt-2 max-w-xs text-sm text-gray-500 dark:text-slate-400">
                    {t(step.descKey)}
                  </p>
                </div>
              </StaggerItem>
            );
          })}
        </Stagger>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Section: Statistics (animated counters)
// ---------------------------------------------------------------------------

function Statistics() {
  const { t } = useTranslation();
  const [inView, setInView] = useState(false);
  const sectionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.3 }
    );
    if (sectionRef.current) observer.observe(sectionRef.current);
    return () => observer.disconnect();
  }, []);

  const stats = [
    { icon: Car, valueKey: 'stats.cars.number', labelKey: 'stats.cars' },
    { icon: CalendarCheck, valueKey: 'stats.bookings.number', labelKey: 'stats.bookings' },
    { icon: Users, valueKey: 'stats.customers.number', labelKey: 'stats.customers' },
    { icon: MapPin, valueKey: 'stats.cities.number', labelKey: 'stats.cities' },
  ];

  return (
    <section ref={sectionRef} className="bg-primary-900 py-20 dark:bg-slate-900">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <FadeIn>
          <h2 className="text-center font-heading text-3xl font-bold text-white sm:text-4xl">
            {t('stats.title')}
          </h2>
        </FadeIn>

        <Stagger className="mt-12 grid grid-cols-2 gap-8 lg:grid-cols-4">
          {stats.map((stat) => {
            const Icon = stat.icon;
            const target = parseInt(t(stat.valueKey), 10) || 0;
            return (
              <StaggerItem key={stat.labelKey}>
                <StatCard
                  icon={<Icon className="h-7 w-7" />}
                  target={target}
                  label={t(stat.labelKey)}
                  start={inView}
                />
              </StaggerItem>
            );
          })}
        </Stagger>
      </div>
    </section>
  );
}

function StatCard({
  icon,
  target,
  label,
  start,
}: {
  icon: React.ReactNode;
  target: number;
  label: string;
  start: boolean;
}) {
  const count = useCountUp(target, 2000, start);

  return (
    <div className="flex flex-col items-center text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10 text-accent-400 backdrop-blur-sm">
        {icon}
      </div>
      <p className="mt-4 font-heading text-4xl font-extrabold text-white sm:text-5xl">
        {count.toLocaleString()}+
      </p>
      <p className="mt-1 text-sm text-gray-300">{label}</p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Section: Testimonials
// ---------------------------------------------------------------------------

function Testimonials() {
  const { t } = useTranslation();

  const items = [1, 2, 3];

  return (
    <section className="bg-white py-20 dark:bg-slate-900">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <FadeIn>
          <div className="text-center">
            <h2 className="font-heading text-3xl font-bold text-ink dark:text-white sm:text-4xl">
              {t('testimonials.title')}
            </h2>
            <p className="mt-2 text-gray-500 dark:text-slate-400">{t('testimonials.subtitle')}</p>
          </div>
        </FadeIn>

        <Stagger className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
          {items.map((id) => (
            <StaggerItem key={id}>
              <div className="card h-full p-8">
                <Quote className="h-10 w-10 text-secondary-200 dark:text-secondary-800" />
                <div className="mt-4 flex gap-1">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} className="h-4 w-4 fill-accent-500 text-accent-500" />
                  ))}
                </div>
                <p className="mt-4 text-sm leading-relaxed text-gray-600 dark:text-slate-300">
                  {t(`testimonials.${id}.text`)}
                </p>
                <div className="mt-6 flex items-center gap-3 border-t border-gray-100 pt-6 dark:border-slate-700">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-secondary-100 font-heading text-lg font-bold text-secondary-700 dark:bg-secondary-900/30 dark:text-secondary-400">
                    {t(`testimonials.${id}.name`).charAt(0)}
                  </div>
                  <div>
                    <p className="font-heading text-sm font-bold text-ink dark:text-white">
                      {t(`testimonials.${id}.name`)}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-slate-400">
                      {t(`testimonials.${id}.role`)}
                    </p>
                  </div>
                </div>
              </div>
            </StaggerItem>
          ))}
        </Stagger>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Section: Mobile App Promotion
// ---------------------------------------------------------------------------

function AppPromo() {
  const { t } = useTranslation();

  const features = [
    { key: 'appPromo.feature1', icon: Check },
    { key: 'appPromo.feature2', icon: Check },
    { key: 'appPromo.feature3', icon: Check },
  ];

  return (
    <section className="bg-background py-20 dark:bg-slate-950">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-4xl bg-gradient-to-br from-primary-900 via-primary-800 to-secondary-900 px-6 py-12 sm:px-12 sm:py-16">
          {/* Decorative glow */}
          <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-secondary-500/20 blur-3xl" />
          <div className="absolute -bottom-20 -left-20 h-64 w-64 rounded-full bg-accent-500/10 blur-3xl" />

          <div className="relative grid grid-cols-1 items-center gap-10 lg:grid-cols-2">
            {/* Text */}
            <FadeIn>
              <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-1.5 text-xs font-medium text-white backdrop-blur-md">
                <Smartphone className="h-4 w-4 text-accent-400" />
                OMZE App
              </span>
              <h2 className="mt-5 font-heading text-3xl font-bold text-white sm:text-4xl">
                {t('appPromo.title')}
              </h2>
              <p className="mt-3 max-w-md text-gray-300">{t('appPromo.subtitle')}</p>

              <ul className="mt-6 space-y-3">
                {features.map((f) => {
                  const Icon = f.icon;
                  return (
                    <li key={f.key} className="flex items-center gap-3 text-sm text-gray-200">
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-accent-500 text-white">
                        <Icon className="h-3.5 w-3.5" />
                      </span>
                      {t(f.key)}
                    </li>
                  );
                })}
              </ul>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <a
                  href="#"
                  className="inline-flex items-center justify-center gap-3 rounded-2xl bg-white px-5 py-3 text-sm font-semibold text-primary-900 transition-all hover:bg-gray-100 active:scale-[0.98]"
                >
                  <Apple className="h-6 w-6" />
                  <span className="flex flex-col items-start leading-tight">
                    <span className="text-[10px] font-normal">Download on the</span>
                    <span>{t('appPromo.appStore')}</span>
                  </span>
                </a>
                <a
                  href="#"
                  className="inline-flex items-center justify-center gap-3 rounded-2xl bg-white/10 px-5 py-3 text-sm font-semibold text-white backdrop-blur-md transition-all hover:bg-white/20 active:scale-[0.98]"
                >
                  <Play className="h-6 w-6" />
                  <span className="flex flex-col items-start leading-tight">
                    <span className="text-[10px] font-normal">Get it on</span>
                    <span>{t('appPromo.googlePlay')}</span>
                  </span>
                </a>
              </div>
            </FadeIn>

            {/* Phone mockup */}
            <FadeIn delay={0.2} className="hidden lg:block">
              <div className="relative mx-auto w-72">
                <div className="absolute inset-0 rounded-[2.5rem] bg-white/10 blur-2xl" />
                <div className="relative rounded-[2.5rem] border-4 border-white/20 bg-slate-900 p-3 shadow-2xl">
                  <div className="overflow-hidden rounded-[2rem]">
                    <img
                      src={HERO_IMAGE}
                      alt="OMZE App"
                      className="h-[480px] w-full object-cover"
                    />
                  </div>
                </div>
              </div>
            </FadeIn>
          </div>
        </div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Section: FAQ
// ---------------------------------------------------------------------------

function FAQ() {
  const { t } = useTranslation();
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const faqs = [1, 2, 3, 4, 5];

  return (
    <section className="bg-white py-20 dark:bg-slate-900">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <FadeIn>
          <div className="text-center">
            <h2 className="font-heading text-3xl font-bold text-ink dark:text-white sm:text-4xl">
              {t('faq.title')}
            </h2>
            <p className="mt-2 text-gray-500 dark:text-slate-400">{t('faq.subtitle')}</p>
          </div>
        </FadeIn>

        <Stagger className="mt-10 space-y-3">
          {faqs.map((id, idx) => {
            const isOpen = openIndex === idx;
            return (
              <StaggerItem key={id}>
                <div className="overflow-hidden rounded-2xl border border-gray-100 bg-background transition-all dark:border-slate-800 dark:bg-slate-800">
                  <button
                    onClick={() => setOpenIndex(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
                    aria-expanded={isOpen}
                  >
                    <span className="font-heading text-sm font-bold text-ink dark:text-white sm:text-base">
                      {t(`faq.${id}.q`)}
                    </span>
                    <motion.span
                      animate={{ rotate: isOpen ? 180 : 0 }}
                      transition={{ duration: 0.2 }}
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-secondary-50 text-secondary-600 dark:bg-secondary-900/20 dark:text-secondary-400"
                    >
                      <ChevronDown className="h-4 w-4" />
                    </motion.span>
                  </button>
                  <motion.div
                    initial={false}
                    animate={{
                      height: isOpen ? 'auto' : 0,
                      opacity: isOpen ? 1 : 0,
                    }}
                    transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                    className="overflow-hidden"
                  >
                    <p className="px-5 pb-4 text-sm leading-relaxed text-gray-600 dark:text-slate-300">
                      {t(`faq.${id}.a`)}
                    </p>
                  </motion.div>
                </div>
              </StaggerItem>
            );
          })}
        </Stagger>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Section: Final CTA
// ---------------------------------------------------------------------------

function FinalCTA() {
  const { t } = useTranslation();

  return (
    <section className="bg-background py-20 dark:bg-slate-950">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <FadeIn>
          <div className="relative overflow-hidden rounded-4xl bg-gradient-to-br from-secondary-600 to-secondary-800 px-6 py-16 text-center sm:px-12 sm:py-20">
            <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-white/10 blur-3xl" />
            <div className="absolute -bottom-16 -left-16 h-56 w-56 rounded-full bg-accent-500/20 blur-3xl" />

            <div className="relative">
              <h2 className="font-heading text-3xl font-bold text-white sm:text-4xl lg:text-5xl">
                {t('cta.title')}
              </h2>
              <p className="mx-auto mt-4 max-w-xl text-base text-secondary-100">
                {t('cta.subtitle')}
              </p>
              <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <Button to="/register" size="lg" className="!bg-white !text-secondary-700 hover:!bg-gray-100">
                  {t('cta.button')}
                  <ArrowRight className="h-5 w-5" />
                </Button>
                <Button to="/become-host" size="lg" className="!bg-white/10 !text-white backdrop-blur-md hover:!bg-white/20">
                  {t('nav.becomeHost')}
                </Button>
              </div>
            </div>
          </div>
        </FadeIn>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Page: Home
// ---------------------------------------------------------------------------

export default function Home() {
  return (
    <>
      <HeroSection />
      <TrustBadges />
      <FeaturedCars />
      <Categories />
      <HowItWorks />
      <Statistics />
      <Testimonials />
      <AppPromo />
      <FAQ />
      <FinalCTA />
    </>
  );
}
