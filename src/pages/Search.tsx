import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  MapPin, Calendar, Clock, Car, Search as SearchIcon, Sparkles, TrendingUp,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useLanguage } from '../contexts/LanguageContext';
import { Button } from '../components/ui/Button';

const CATEGORIES = ['sedan', 'suv', 'sports', 'luxury', 'electric', 'van', 'pickup'] as const;

const POPULAR_LOCATIONS = [
  'Cairo',
  'Giza',
  'Alexandria',
  'Luxor',
  'Aswan',
  'Sharm El Sheikh',
  'Hurghada',
  'Marsa Alam',
];

export default function Search() {
  const { t } = useTranslation();
  const { isRTL } = useLanguage();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [location, setLocation] = useState(searchParams.get('location') || '');
  const [pickupDate, setPickupDate] = useState(searchParams.get('pickupDate') || '');
  const [pickupTime, setPickupTime] = useState(searchParams.get('pickupTime') || '10:00');
  const [returnDate, setReturnDate] = useState(searchParams.get('returnDate') || '');
  const [returnTime, setReturnTime] = useState(searchParams.get('returnTime') || '10:00');
  const [category, setCategory] = useState(searchParams.get('category') || '');

  // Sync from URL when the user navigates back to this page with new params
  useEffect(() => {
    setLocation(searchParams.get('location') || '');
    setPickupDate(searchParams.get('pickupDate') || '');
    setPickupTime(searchParams.get('pickupTime') || '10:00');
    setReturnDate(searchParams.get('returnDate') || '');
    setReturnTime(searchParams.get('returnTime') || '10:00');
    setCategory(searchParams.get('category') || '');
  }, [searchParams]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (location.trim()) params.set('location', location.trim());
    if (pickupDate) params.set('pickupDate', pickupDate);
    if (pickupTime) params.set('pickupTime', pickupTime);
    if (returnDate) params.set('returnDate', returnDate);
    if (returnTime) params.set('returnTime', returnTime);
    if (category) params.set('category', category);
    navigate(`/search-results?${params.toString()}`);
  };

  const handleQuickCategory = (cat: string) => {
    const params = new URLSearchParams();
    params.set('category', cat);
    if (location.trim()) params.set('location', location.trim());
    if (pickupDate) params.set('pickupDate', pickupDate);
    if (pickupTime) params.set('pickupTime', pickupTime);
    if (returnDate) params.set('returnDate', returnDate);
    if (returnTime) params.set('returnTime', returnTime);
    navigate(`/search-results?${params.toString()}`);
  };

  const handlePopularLocation = (loc: string) => {
    setLocation(loc);
    const params = new URLSearchParams();
    params.set('location', loc);
    if (pickupDate) params.set('pickupDate', pickupDate);
    if (pickupTime) params.set('pickupTime', pickupTime);
    if (returnDate) params.set('returnDate', returnDate);
    if (returnTime) params.set('returnTime', returnTime);
    if (category) params.set('category', category);
    navigate(`/search-results?${params.toString()}`);
  };

  const today = new Date().toISOString().split('T')[0];

  return (
    <div className="min-h-screen bg-background pt-20">
      {/* Hero / Search form */}
      <section className="relative overflow-hidden">
        {/* Decorative gradient blobs */}
        <div className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute -top-24 left-1/4 h-72 w-72 rounded-full bg-secondary-500/10 blur-3xl" />
          <div className="absolute top-10 right-1/4 h-64 w-64 rounded-full bg-accent-500/10 blur-3xl" />
        </div>

        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="text-center mb-8"
          >
            <div className="inline-flex items-center gap-2 rounded-full bg-secondary-50 px-4 py-1.5 text-xs font-semibold text-secondary-700 dark:bg-secondary-900/20 dark:text-secondary-300 mb-4">
              <Sparkles className="h-3.5 w-3.5" />
              {t('nav.search')}
            </div>
            <h1 className="font-heading text-3xl sm:text-4xl font-bold text-ink dark:text-white">
              {t('hero.title')}
            </h1>
            <p className="mt-3 text-sm sm:text-base text-gray-500 dark:text-slate-400 max-w-xl mx-auto">
              {t('hero.subtitle')}
            </p>
          </motion.div>

          {/* Premium glass search form */}
          <motion.form
            onSubmit={handleSearch}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="glass-strong rounded-3xl shadow-float border border-white/40 dark:border-slate-700/50 p-5 sm:p-7"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {/* Pickup location */}
              <div className="lg:col-span-1">
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-gray-600 dark:text-slate-300">
                  <MapPin className="h-3.5 w-3.5 text-secondary-500" />
                  {t('search.pickupLocation')}
                </label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder={t('search.locationPlaceholder')}
                  className="input-field"
                  list="popular-locations"
                />
                <datalist id="popular-locations">
                  {POPULAR_LOCATIONS.map((loc) => (
                    <option key={loc} value={loc} />
                  ))}
                </datalist>
              </div>

              {/* Pickup date */}
              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-gray-600 dark:text-slate-300">
                  <Calendar className="h-3.5 w-3.5 text-secondary-500" />
                  {t('search.pickupDate')}
                </label>
                <input
                  type="date"
                  value={pickupDate}
                  min={today}
                  onChange={(e) => setPickupDate(e.target.value)}
                  className="input-field"
                />
              </div>

              {/* Pickup time */}
              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-gray-600 dark:text-slate-300">
                  <Clock className="h-3.5 w-3.5 text-secondary-500" />
                  {t('search.pickupTime')}
                </label>
                <input
                  type="time"
                  value={pickupTime}
                  onChange={(e) => setPickupTime(e.target.value)}
                  className="input-field"
                />
              </div>

              {/* Return date */}
              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-gray-600 dark:text-slate-300">
                  <Calendar className="h-3.5 w-3.5 text-secondary-500" />
                  {t('search.returnDate')}
                </label>
                <input
                  type="date"
                  value={returnDate}
                  min={pickupDate || today}
                  onChange={(e) => setReturnDate(e.target.value)}
                  className="input-field"
                />
              </div>

              {/* Return time */}
              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-gray-600 dark:text-slate-300">
                  <Clock className="h-3.5 w-3.5 text-secondary-500" />
                  {t('search.returnTime')}
                </label>
                <input
                  type="time"
                  value={returnTime}
                  onChange={(e) => setReturnTime(e.target.value)}
                  className="input-field"
                />
              </div>

              {/* Category */}
              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-gray-600 dark:text-slate-300">
                  <Car className="h-3.5 w-3.5 text-secondary-500" />
                  {t('search.category')}
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="input-field appearance-none bg-no-repeat"
                  style={{
                    backgroundImage:
                      "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%236B7280' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'%3E%3C/polyline%3E%3C/svg%3E\")",
                    backgroundPosition: isRTL ? 'left 0.75rem center' : 'right 0.75rem center',
                    paddingInlineEnd: '2.5rem',
                  }}
                >
                  <option value="">{t('search.allCategories')}</option>
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {t(`categories.${cat}`)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="mt-5 flex justify-center">
              <Button type="submit" size="lg" className="!px-10">
                <SearchIcon className="h-5 w-5" />
                {t('search.search')}
              </Button>
            </div>
          </motion.form>
        </div>
      </section>

      {/* Quick category filters */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pb-8">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
        >
          <h2 className="font-heading text-lg font-bold text-ink dark:text-white mb-4 text-center">
            {t('categories.title')}
          </h2>
          <div className="flex flex-wrap justify-center gap-3">
            {CATEGORIES.map((cat, i) => (
              <motion.button
                key={cat}
                onClick={() => handleQuickCategory(cat)}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.3, delay: 0.25 + i * 0.04 }}
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.96 }}
                className={`group flex items-center gap-2 rounded-2xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-primary-700 shadow-soft transition-all hover:border-secondary-400 hover:shadow-card dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-secondary-500 ${
                  category === cat ? '!border-secondary-500 !bg-secondary-50 dark:!bg-secondary-900/30' : ''
                }`}
              >
                <Car className="h-4 w-4 text-secondary-500 group-hover:scale-110 transition-transform" />
                {t(`categories.${cat}`)}
              </motion.button>
            ))}
          </div>
        </motion.div>
      </section>

      {/* Popular search suggestions */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.3 }}
          className="card p-6 sm:p-8"
        >
          <div className="flex items-center gap-2 mb-5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent-50 text-accent-600 dark:bg-accent-900/20 dark:text-accent-400">
              <TrendingUp className="h-4.5 w-4.5" />
            </div>
            <h2 className="font-heading text-lg font-bold text-ink dark:text-white">
              {isRTL ? 'عمليات بحث شائعة' : 'Popular Searches'}
            </h2>
          </div>

          <div className="flex flex-wrap gap-2.5">
            {POPULAR_LOCATIONS.map((loc, i) => (
              <motion.button
                key={loc}
                onClick={() => handlePopularLocation(loc)}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: 0.35 + i * 0.03 }}
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.97 }}
                className="inline-flex items-center gap-1.5 rounded-full bg-gray-50 px-4 py-2 text-sm font-medium text-gray-600 transition-all hover:bg-secondary-50 hover:text-secondary-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-secondary-900/20 dark:hover:text-secondary-300"
              >
                <MapPin className="h-3.5 w-3.5 text-gray-400" />
                {loc}
              </motion.button>
            ))}
          </div>
        </motion.div>
      </section>
    </div>
  );
}
