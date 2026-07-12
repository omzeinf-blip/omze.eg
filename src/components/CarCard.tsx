import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Heart, Users, Fuel, Settings2, MapPin, Star } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { useState } from 'react';

interface CarCardProps {
  car: {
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
  isFavorite?: boolean;
  onFavoriteToggle?: () => void;
}

export function CarCard({ car, isFavorite, onFavoriteToggle }: CarCardProps) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [favorite, setFavorite] = useState(isFavorite || false);
  const [loading, setLoading] = useState(false);

  const toggleFavorite = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) return;

    setLoading(true);
    if (favorite) {
      await supabase.from('favorites').delete().eq('car_id', car.id).eq('user_id', user.id);
      setFavorite(false);
    } else {
      await supabase.from('favorites').insert({ car_id: car.id, user_id: user.id });
      setFavorite(true);
    }
    setLoading(false);
    onFavoriteToggle?.();
  };

  const image = car.images?.[0] || `https://images.pexels.com/photos/3802510/pexels-photo-3802510.jpeg?auto=compress&cs=tinysrgb&w=800`;

  return (
    <motion.div
      whileHover={{ y: -4 }}
      transition={{ duration: 0.2 }}
      className="card overflow-hidden group cursor-pointer"
    >
      <Link to={`/cars/${car.id}`}>
        <div className="relative h-52 overflow-hidden bg-gray-100 dark:bg-slate-800">
          <img
            src={image}
            alt={`${car.make} ${car.model}`}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
          <div className="absolute top-3 left-3 rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-primary-900 backdrop-blur-sm dark:bg-slate-900/90 dark:text-white">
            {t(`categories.${car.category}`)}
          </div>
          {user && (
            <button
              onClick={toggleFavorite}
              disabled={loading}
              className="absolute top-3 right-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 backdrop-blur-sm transition-all hover:scale-110 dark:bg-slate-900/90"
              aria-label="Toggle favorite"
            >
              <Heart
                className={`h-4 w-4 transition-colors ${
                  favorite ? 'fill-error-500 text-error-500' : 'text-primary-700 dark:text-white'
                }`}
              />
            </button>
          )}
        </div>

        <div className="p-5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="font-heading text-base font-bold text-ink dark:text-white">
                {car.make} {car.model}
              </h3>
              <p className="text-sm text-gray-500 dark:text-slate-400">{car.year}</p>
            </div>
            <div className="flex items-center gap-1 rounded-lg bg-accent-50 px-2 py-1 dark:bg-accent-900/20">
              <Star className="h-3 w-3 fill-accent-500 text-accent-500" />
              <span className="text-xs font-semibold text-accent-700 dark:text-accent-400">4.9</span>
            </div>
          </div>

          <div className="mt-4 flex items-center gap-3 text-xs text-gray-500 dark:text-slate-400">
            <span className="flex items-center gap-1">
              <Users className="h-3.5 w-3.5" /> {car.seats} {t('car.seats')}
            </span>
            <span className="flex items-center gap-1">
              <Settings2 className="h-3.5 w-3.5" /> {t(`car.${car.transmission}`)}
            </span>
            <span className="flex items-center gap-1">
              <Fuel className="h-3.5 w-3.5" /> {t(`car.${car.fuel_type}`)}
            </span>
          </div>

          {car.city && (
            <div className="mt-2 flex items-center gap-1 text-xs text-gray-400 dark:text-slate-500">
              <MapPin className="h-3.5 w-3.5" /> {car.city}
            </div>
          )}

          <div className="mt-4 flex items-end justify-between border-t border-gray-100 pt-4 dark:border-slate-700">
            <div>
              <span className="text-xs text-gray-400 dark:text-slate-500">{t('car.from')}</span>
              <p className="font-heading text-lg font-bold text-primary-900 dark:text-white">
                {car.daily_rate.toLocaleString()} <span className="text-xs font-medium text-gray-500 dark:text-slate-400">{t('common.currency')}</span>
                <span className="text-xs font-normal text-gray-400 dark:text-slate-500"> {t('car.perDay')}</span>
              </p>
            </div>
            <span className="rounded-xl bg-primary-900 px-4 py-2 text-xs font-semibold text-white transition-colors group-hover:bg-secondary-600 dark:bg-white dark:text-primary-900">
              {t('car.viewDetails')}
            </span>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}
