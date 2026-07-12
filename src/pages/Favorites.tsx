import { useEffect, useState, useCallback } from 'react';
import { Navigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { Heart, Trash2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { CarCard } from '../components/CarCard';
import { Skeleton, CarListSkeleton } from '../components/ui/Skeleton';
import { EmptyState } from '../components/ui/States';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface FavoriteRow {
  id: string;
  user_id: string;
  car_id: string;
  created_at: string;
  cars: {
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
  } | null;
}

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

export default function Favorites() {
  const { t } = useTranslation();
  const { user, loading: authLoading } = useAuth();

  const [favorites, setFavorites] = useState<FavoriteRow[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchFavorites = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    const { data } = await supabase
      .from('favorites')
      .select(
        'id, user_id, car_id, created_at, cars:id!inner(id, make, model, year, daily_rate, images, category, transmission, fuel_type, seats, city, status)'
      )
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });
    setFavorites((data as unknown as FavoriteRow[]) || []);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    fetchFavorites();
  }, [fetchFavorites]);

  // ---- Remove favorite ----
  const handleRemove = async (favId: string, _carId: string) => {
    setFavorites((prev) => prev.filter((f) => f.id !== favId));
    await supabase.from('favorites').delete().eq('id', favId);
  };

  // ---- Guards ----
  if (authLoading) {
    return (
      <div className="min-h-screen bg-background pt-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
          <Skeleton className="h-10 w-48 mb-8" />
          <CarListSkeleton count={6} />
        </div>
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;

  return (
    <div className="min-h-screen bg-background pt-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"
        >
          <div>
            <h1 className="font-heading text-2xl font-bold text-ink dark:text-white sm:text-3xl">
              {t('nav.favorites') || 'Favorites'}
            </h1>
            <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">
              {favorites.length > 0
                ? `${favorites.length} saved ${favorites.length === 1 ? 'car' : 'cars'}`
                : 'Your saved cars will appear here'}
            </p>
          </div>
          {favorites.length > 0 && (
            <Link to="/search" className="btn-ghost !px-4 !py-2.5 text-xs">
              Browse more cars
            </Link>
          )}
        </motion.div>

        {/* Content */}
        {loading ? (
          <CarListSkeleton count={6} />
        ) : favorites.length === 0 ? (
          <div className="card">
            <EmptyState
              icon={<Heart className="h-8 w-8" />}
              title="No favorites yet"
              description="Tap the heart icon on any car to save it here for quick access later."
              action={
                <Link to="/search" className="btn-primary">
                  Browse cars
                </Link>
              }
            />
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {favorites.map((fav, idx) => {
              const car = fav.cars;
              if (!car) return null;
              return (
                <motion.div
                  key={fav.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: Math.min(idx * 0.05, 0.4) }}
                  className="relative"
                >
                  <CarCard car={car} isFavorite onFavoriteToggle={() => handleRemove(fav.id, fav.car_id)} />
                  <button
                    onClick={() => handleRemove(fav.id, fav.car_id)}
                    className="absolute -right-2 -top-2 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-white shadow-card transition-all hover:scale-110 hover:bg-error-50 dark:bg-slate-800 dark:hover:bg-error-900/30"
                    aria-label="Remove from favorites"
                    title="Remove from favorites"
                  >
                    <Trash2 className="h-4 w-4 text-error-500" />
                  </button>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
