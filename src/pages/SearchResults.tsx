import { useState, useEffect, useMemo, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Filter, X, SlidersHorizontal, ChevronDown,
  Search as SearchIcon, RotateCcw, Inbox,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useLanguage } from '../contexts/LanguageContext';
import { supabase } from '../lib/supabase';
import { CarCard } from '../components/CarCard';
import { CarListSkeleton } from '../components/ui/Skeleton';
import { EmptyState, ErrorState } from '../components/ui/States';
import { Button } from '../components/ui/Button';

const CATEGORIES = ['sedan', 'suv', 'sports', 'luxury', 'electric', 'van', 'pickup'] as const;
const TRANSMISSIONS = ['automatic', 'manual'] as const;
const FUEL_TYPES = ['petrol', 'diesel', 'electric', 'hybrid'] as const;
const SEAT_OPTIONS = [2, 4, 5, 7] as const;
const SORT_OPTIONS = [
  { value: 'newest', labelKey: 'searchResults.sort.newest' },
  { value: 'price_asc', labelKey: 'searchResults.sort.priceLow' },
  { value: 'price_desc', labelKey: 'searchResults.sort.priceHigh' },
] as const;

const PAGE_SIZE = 9;

type CarRow = {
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
  created_at: string;
};

export default function SearchResults() {
  const { t } = useTranslation();
  const { isRTL } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();

  // --- Filter state (local, initialized from URL) ---
  const urlCategory = searchParams.get('category') || '';

  const [priceMin, setPriceMin] = useState(0);
  const [priceMax, setPriceMax] = useState(5000);
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 5000]);
  const [selectedCategories, setSelectedCategories] = useState<string[]>(urlCategory ? [urlCategory] : []);
  const [selectedTransmissions, setSelectedTransmissions] = useState<string[]>([]);
  const [selectedFuelTypes, setSelectedFuelTypes] = useState<string[]>([]);
  const [selectedSeats, setSelectedSeats] = useState<number[]>([]);
  const [sortBy, setSortBy] = useState<string>('newest');

  // --- Data state ---
  const [cars, setCars] = useState<CarRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  // Sync category from URL when it changes (e.g. user clicks a category on Search page)
  useEffect(() => {
    const cat = searchParams.get('category') || '';
    if (cat && !selectedCategories.includes(cat)) {
      setSelectedCategories([cat]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  // --- Build the Supabase query with filters ---
  const fetchCars = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      let query = supabase.from('cars').select('*').eq('status', 'active');

      // Category filter (URL + sidebar)
      if (selectedCategories.length > 0) {
        query = query.in('category', selectedCategories);
      }

      // City / location filter (case-insensitive)
      const loc = searchParams.get('location') || '';
      if (loc.trim()) {
        query = query.ilike('city', `%${loc.trim()}%`);
      }

      // Price range
      query = query.gte('daily_rate', priceRange[0]).lte('daily_rate', priceRange[1]);

      // Transmission
      if (selectedTransmissions.length > 0) {
        query = query.in('transmission', selectedTransmissions);
      }

      // Fuel type
      if (selectedFuelTypes.length > 0) {
        query = query.in('fuel_type', selectedFuelTypes);
      }

      // Seats
      if (selectedSeats.length > 0) {
        query = query.in('seats', selectedSeats);
      }

      // Sorting
      if (sortBy === 'price_asc') {
        query = query.order('daily_rate', { ascending: true });
      } else if (sortBy === 'price_desc') {
        query = query.order('daily_rate', { ascending: false });
      } else {
        query = query.order('created_at', { ascending: false });
      }

      const { data, error: dbError } = await query;

      if (dbError) throw dbError;

      const rows = (data || []) as CarRow[];

      // Compute dynamic price bounds from the result set so the slider reflects reality
      if (rows.length > 0) {
        const rates = rows.map((r) => r.daily_rate);
        const computedMin = Math.floor(Math.min(...rates));
        const computedMax = Math.ceil(Math.max(...rates));
        // Only widen bounds, never narrow unexpectedly
        setPriceMin((prev) => (prev === 0 ? computedMin : Math.min(prev, computedMin)));
        setPriceMax((prev) => Math.max(prev, computedMax));
      }

      setCars(rows);
      setVisibleCount(PAGE_SIZE);
    } catch (err) {
      console.error('Error fetching cars:', err);
      setError(err instanceof Error ? err.message : 'Failed to load cars');
      setCars([]);
    } finally {
      setLoading(false);
    }
  }, [searchParams, selectedCategories, selectedTransmissions, selectedFuelTypes, selectedSeats, priceRange, sortBy]);

  useEffect(() => {
    fetchCars();
  }, [fetchCars]);

  // --- Derived values ---
  const visibleCars = useMemo(() => cars.slice(0, visibleCount), [cars, visibleCount]);
  const hasMore = visibleCount < cars.length;

  // Active filter chips: each can be removed individually
  const activeFilters = useMemo(() => {
    const chips: { key: string; label: string; onRemove: () => void }[] = [];

    const loc = searchParams.get('location') || '';
    if (loc) {
      chips.push({
        key: 'location',
        label: loc,
        onRemove: () => {
          const next = new URLSearchParams(searchParams);
          next.delete('location');
          setSearchParams(next);
        },
      });
    }

    selectedCategories.forEach((cat) =>
      chips.push({
        key: `cat-${cat}`,
        label: t(`categories.${cat}`),
        onRemove: () => {
          setSelectedCategories((prev) => prev.filter((c) => c !== cat));
          // If this was the URL category, clear it from URL too
          if (searchParams.get('category') === cat) {
            const next = new URLSearchParams(searchParams);
            next.delete('category');
            setSearchParams(next);
          }
        },
      }),
    );

    selectedTransmissions.forEach((tr) =>
      chips.push({
        key: `tr-${tr}`,
        label: t(`car.${tr}`),
        onRemove: () => setSelectedTransmissions((prev) => prev.filter((x) => x !== tr)),
      }),
    );

    selectedFuelTypes.forEach((ft) =>
      chips.push({
        key: `ft-${ft}`,
        label: t(`car.${ft}`),
        onRemove: () => setSelectedFuelTypes((prev) => prev.filter((x) => x !== ft)),
      }),
    );

    selectedSeats.forEach((s) =>
      chips.push({
        key: `seats-${s}`,
        label: `${s} ${t('car.seats')}`,
        onRemove: () => setSelectedSeats((prev) => prev.filter((x) => x !== s)),
      }),
    );

    if (priceRange[0] > priceMin || priceRange[1] < priceMax) {
      chips.push({
        key: 'price',
        label: `${priceRange[0]} - ${priceRange[1]} ${t('common.currency')}`,
        onRemove: () => setPriceRange([priceMin, priceMax]),
      });
    }

    return chips;
  }, [searchParams, selectedCategories, selectedTransmissions, selectedFuelTypes, selectedSeats, priceRange, priceMin, priceMax, t, setSearchParams]);

  const clearAllFilters = () => {
    setSelectedCategories([]);
    setSelectedTransmissions([]);
    setSelectedFuelTypes([]);
    setSelectedSeats([]);
    setPriceRange([priceMin, priceMax]);
    setSortBy('newest');
    const next = new URLSearchParams(searchParams);
    next.delete('category');
    next.delete('location');
    setSearchParams(next);
  };

  const hasActiveFilters = activeFilters.length > 0;

  // --- Toggle helpers ---
  const toggleArray = <T,>(value: T, list: T[], setter: (v: T[]) => void) => {
    setter(list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);
  };

  // --- Search summary from URL params ---
  const searchSummary = useMemo(() => {
    const parts: string[] = [];
    const loc = searchParams.get('location');
    const pDate = searchParams.get('pickupDate');
    const rDate = searchParams.get('returnDate');
    if (loc) parts.push(loc);
    if (pDate && rDate) parts.push(`${pDate} → ${rDate}`);
    return parts.join(' · ');
  }, [searchParams]);

  // =================== Filter sidebar content (shared desktop + mobile) ===================
  const FilterContent = () => (
    <div className="space-y-6">
      {/* Price range */}
      <div>
        <h4 className="mb-3 text-sm font-bold text-ink dark:text-white">
          {t('searchResults.priceRange')}
        </h4>
        <div className="flex items-center justify-between text-xs text-gray-500 dark:text-slate-400 mb-2">
          <span>{priceRange[0]} {t('common.currency')}</span>
          <span>{priceRange[1]} {t('common.currency')}</span>
        </div>
        <div className="space-y-3">
          <div>
            <label className="mb-1 block text-[11px] font-medium text-gray-400 dark:text-slate-500">
              {t('searchResults.minPrice')}
            </label>
            <input
              type="range"
              min={priceMin}
              max={priceMax}
              step={50}
              value={priceRange[0]}
              onChange={(e) => {
                const v = Number(e.target.value);
                setPriceRange([Math.min(v, priceRange[1]), priceRange[1]]);
              }}
              className="w-full accent-secondary-600"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-medium text-gray-400 dark:text-slate-500">
              {t('searchResults.maxPrice')}
            </label>
            <input
              type="range"
              min={priceMin}
              max={priceMax}
              step={50}
              value={priceRange[1]}
              onChange={(e) => {
                const v = Number(e.target.value);
                setPriceRange([priceRange[0], Math.max(v, priceRange[0])]);
              }}
              className="w-full accent-secondary-600"
            />
          </div>
        </div>
      </div>

      <div className="h-px bg-gray-100 dark:bg-slate-700" />

      {/* Category */}
      <div>
        <h4 className="mb-3 text-sm font-bold text-ink dark:text-white">
          {t('search.category')}
        </h4>
        <div className="space-y-2">
          {CATEGORIES.map((cat) => (
            <label key={cat} className="flex cursor-pointer items-center gap-2.5 text-sm text-gray-600 dark:text-slate-300 hover:text-ink dark:hover:text-white transition-colors">
              <input
                type="checkbox"
                checked={selectedCategories.includes(cat)}
                onChange={() => toggleArray(cat, selectedCategories, setSelectedCategories)}
                className="h-4 w-4 rounded border-gray-300 text-secondary-600 focus:ring-secondary-500"
              />
              {t(`categories.${cat}`)}
            </label>
          ))}
        </div>
      </div>

      <div className="h-px bg-gray-100 dark:bg-slate-700" />

      {/* Transmission */}
      <div>
        <h4 className="mb-3 text-sm font-bold text-ink dark:text-white">
          {t('car.transmission')}
        </h4>
        <div className="space-y-2">
          {TRANSMISSIONS.map((tr) => (
            <label key={tr} className="flex cursor-pointer items-center gap-2.5 text-sm text-gray-600 dark:text-slate-300 hover:text-ink dark:hover:text-white transition-colors">
              <input
                type="checkbox"
                checked={selectedTransmissions.includes(tr)}
                onChange={() => toggleArray(tr, selectedTransmissions, setSelectedTransmissions)}
                className="h-4 w-4 rounded border-gray-300 text-secondary-600 focus:ring-secondary-500"
              />
              {t(`car.${tr}`)}
            </label>
          ))}
        </div>
      </div>

      <div className="h-px bg-gray-100 dark:bg-slate-700" />

      {/* Fuel type */}
      <div>
        <h4 className="mb-3 text-sm font-bold text-ink dark:text-white">
          {t('car.fuel')}
        </h4>
        <div className="space-y-2">
          {FUEL_TYPES.map((ft) => (
            <label key={ft} className="flex cursor-pointer items-center gap-2.5 text-sm text-gray-600 dark:text-slate-300 hover:text-ink dark:hover:text-white transition-colors">
              <input
                type="checkbox"
                checked={selectedFuelTypes.includes(ft)}
                onChange={() => toggleArray(ft, selectedFuelTypes, setSelectedFuelTypes)}
                className="h-4 w-4 rounded border-gray-300 text-secondary-600 focus:ring-secondary-500"
              />
              {t(`car.${ft}`)}
            </label>
          ))}
        </div>
      </div>

      <div className="h-px bg-gray-100 dark:bg-slate-700" />

      {/* Seats */}
      <div>
        <h4 className="mb-3 text-sm font-bold text-ink dark:text-white">
          {t('car.seats')}
        </h4>
        <div className="flex flex-wrap gap-2">
          {SEAT_OPTIONS.map((s) => {
            const active = selectedSeats.includes(s);
            return (
              <button
                key={s}
                onClick={() => toggleArray(s, selectedSeats, setSelectedSeats)}
                className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition-all ${
                  active
                    ? 'border-secondary-500 bg-secondary-50 text-secondary-700 dark:bg-secondary-900/30 dark:text-secondary-300'
                    : 'border-gray-200 bg-white text-gray-600 hover:border-gray-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {s}
              </button>
            );
          })}
        </div>
      </div>

      {/* Clear all */}
      {hasActiveFilters && (
        <button
          onClick={clearAllFilters}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white py-2.5 text-xs font-semibold text-gray-600 transition-all hover:border-error-300 hover:text-error-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          {t('searchResults.clearAll')}
        </button>
      )}
    </div>
  );

  // =================== Render ===================
  return (
    <div className="min-h-screen bg-background pt-20">
      {/* Top bar: search summary + sort */}
      <div className="border-b border-gray-100 dark:border-slate-800 bg-surface/50 backdrop-blur-sm sticky top-16 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-slate-400 min-w-0">
              <SearchIcon className="h-4 w-4 shrink-0 text-secondary-500" />
              <span className="truncate">
                {searchSummary || (isRTL ? 'كل السيارات' : 'All cars')}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {/* Sort dropdown */}
              <div className="relative">
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="input-field !py-2 !pr-9 !text-xs appearance-none cursor-pointer w-auto"
                  style={{
                    backgroundImage:
                      "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='14' height='14' viewBox='0 0 24 24' fill='none' stroke='%236B7280' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'%3E%3C/polyline%3E%3C/svg%3E\")",
                    backgroundRepeat: 'no-repeat',
                    backgroundPosition: isRTL ? 'left 0.6rem center' : 'right 0.6rem center',
                  }}
                >
                  {SORT_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {t(opt.labelKey)}
                    </option>
                  ))}
                </select>
              </div>

              {/* Mobile filter button */}
              <button
                onClick={() => setMobileFiltersOpen(true)}
                className="lg:hidden inline-flex items-center gap-2 rounded-2xl border border-gray-200 bg-white px-4 py-2 text-xs font-semibold text-primary-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <SlidersHorizontal className="h-4 w-4" />
                {t('common.filter')}
                {hasActiveFilters && (
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-secondary-600 text-[10px] font-bold text-white">
                    {activeFilters.length}
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Active filter chips */}
        {hasActiveFilters && (
          <div className="mb-5 flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-gray-400 dark:text-slate-500">
              {t('searchResults.activeFilters')}:
            </span>
            <AnimatePresence>
              {activeFilters.map((chip) => (
                <motion.button
                  key={chip.key}
                  layout
                  initial={{ opacity: 0, scale: 0.85 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.85 }}
                  onClick={chip.onRemove}
                  className="inline-flex items-center gap-1.5 rounded-full bg-secondary-50 px-3 py-1.5 text-xs font-semibold text-secondary-700 transition-colors hover:bg-secondary-100 dark:bg-secondary-900/20 dark:text-secondary-300"
                >
                  {chip.label}
                  <X className="h-3 w-3" />
                </motion.button>
              ))}
            </AnimatePresence>
            <button
              onClick={clearAllFilters}
              className="text-xs font-semibold text-gray-400 underline hover:text-error-500 dark:text-slate-500"
            >
              {t('searchResults.clearAll')}
            </button>
          </div>
        )}

        <div className="flex gap-6">
          {/* Desktop filter sidebar */}
          <aside className={`hidden lg:block w-64 shrink-0 ${isRTL ? 'order-2' : 'order-1'}`}>
            <div className="sticky top-32 card p-5">
              <div className="mb-5 flex items-center gap-2">
                <Filter className="h-4 w-4 text-secondary-500" />
                <h3 className="font-heading text-base font-bold text-ink dark:text-white">
                  {t('common.filter')}
                </h3>
              </div>
              <FilterContent />
            </div>
          </aside>

          {/* Results */}
          <main className={`flex-1 min-w-0 ${isRTL ? 'order-1' : 'order-2'}`}>
            {/* Results count */}
            <div className="mb-5 flex items-center justify-between">
              <p className="text-sm text-gray-500 dark:text-slate-400">
                {loading ? (
                  <span className="inline-flex items-center gap-2">
                    <span className="h-4 w-24 rounded skeleton" />
                  </span>
                ) : (
                  <>
                    <span className="font-bold text-ink dark:text-white">{cars.length}</span>{' '}
                    {t('common.results')}
                  </>
                )}
              </p>
            </div>

            {/* Content states */}
            {loading ? (
              <CarListSkeleton count={6} />
            ) : error ? (
              <ErrorState
                title={t('common.error')}
                description={error}
                onRetry={fetchCars}
              />
            ) : cars.length === 0 ? (
              <EmptyState
                icon={<Inbox className="h-8 w-8" />}
                title={t('common.noResults')}
                description={t('searchResults.noResultsDesc')}
                action={
                  hasActiveFilters ? (
                    <Button onClick={clearAllFilters} variant="outline">
                      <RotateCcw className="h-4 w-4" />
                      {t('searchResults.clearAll')}
                    </Button>
                  ) : undefined
                }
              />
            ) : (
              <>
                <motion.div
                  layout
                  className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5"
                >
                  <AnimatePresence mode="popLayout">
                    {visibleCars.map((car, i) => (
                      <motion.div
                        key={car.id}
                        layout
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        transition={{ duration: 0.3, delay: Math.min(i * 0.03, 0.3) }}
                      >
                        <CarCard car={car} />
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </motion.div>

                {/* Load more */}
                {hasMore && (
                  <div className="mt-8 flex justify-center">
                    <Button
                      onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
                      variant="outline"
                      size="lg"
                    >
                      {t('common.viewMore')}
                      <ChevronDown className="h-4 w-4" />
                    </Button>
                  </div>
                )}
              </>
            )}
          </main>
        </div>
      </div>

      {/* Mobile filter drawer */}
      <AnimatePresence>
        {mobileFiltersOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileFiltersOpen(false)}
              className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm lg:hidden"
            />
            <motion.div
              initial={{ x: isRTL ? '100%' : '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: isRTL ? '100%' : '-100%' }}
              transition={{ type: 'tween', duration: 0.3 }}
              className={`fixed top-0 bottom-0 z-50 w-[85%] max-w-sm bg-surface shadow-float lg:hidden flex flex-col ${
                isRTL ? 'right-0' : 'left-0'
              }`}
            >
              {/* Drawer header */}
              <div className="flex items-center justify-between border-b border-gray-100 dark:border-slate-700 p-4">
                <div className="flex items-center gap-2">
                  <SlidersHorizontal className="h-4 w-4 text-secondary-500" />
                  <h3 className="font-heading text-base font-bold text-ink dark:text-white">
                    {t('common.filter')}
                  </h3>
                </div>
                <button
                  onClick={() => setMobileFiltersOpen(false)}
                  className="flex h-9 w-9 items-center justify-center rounded-xl text-gray-500 hover:bg-gray-100 dark:text-slate-400 dark:hover:bg-slate-800"
                  aria-label={t('common.close')}
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Drawer content */}
              <div className="flex-1 overflow-y-auto p-4">
                <FilterContent />
              </div>

              {/* Drawer footer */}
              <div className="border-t border-gray-100 dark:border-slate-700 p-4 flex gap-3">
                <Button
                  onClick={clearAllFilters}
                  variant="ghost"
                  fullWidth
                  disabled={!hasActiveFilters}
                >
                  <RotateCcw className="h-4 w-4" />
                  {t('searchResults.clearAll')}
                </Button>
                <Button onClick={() => setMobileFiltersOpen(false)} fullWidth>
                  {t('searchResults.showResults', { count: cars.length })}
                </Button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
