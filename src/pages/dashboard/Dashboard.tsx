import { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import {
  LayoutDashboard, CalendarCheck, Heart, MessageSquare, CreditCard, Settings as SettingsIcon,
  Car, Calendar, Clock, TrendingUp, X, CheckCircle2, ArrowRight,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../lib/supabase';
import { CarCard } from '../../components/CarCard';
import { EmptyState } from '../../components/ui/States';
import { Skeleton } from '../../components/ui/Skeleton';

/* ------------------------------------------------------------------ */
/* Types                                                              */
/* ------------------------------------------------------------------ */

interface BookingRow {
  id: string;
  car_id: string;
  renter_id: string;
  start_date: string;
  end_date: string;
  total_price: number;
  daily_rate: number;
  status: 'pending' | 'confirmed' | 'active' | 'completed' | 'cancelled' | 'rejected';
  payment_status: 'pending' | 'paid' | 'refunded' | 'failed';
  created_at: string;
  car: {
    id: string;
    make: string;
    model: string;
    year: number;
    images: string[];
    city: string | null;
  } | null;
}

interface PaymentRow {
  id: string;
  booking_id: string;
  user_id: string;
  amount: number;
  currency: string;
  status: 'pending' | 'completed' | 'failed' | 'refunded';
  payment_method: string | null;
  created_at: string;
  booking: BookingRow | null;
}

interface MessageRow {
  id: string;
  sender_id: string;
  receiver_id: string;
  content: string;
  is_read: boolean;
  created_at: string;
}

interface FavoriteCar {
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
}

type TabId = 'overview' | 'bookings' | 'favorites' | 'messages' | 'payments' | 'settings';

/* ------------------------------------------------------------------ */
/* Helpers                                                            */
/* ------------------------------------------------------------------ */

const STATUS_STYLES: Record<BookingRow['status'], string> = {
  pending: 'bg-warning-100 text-warning-700 dark:bg-warning-900/30 dark:text-warning-400',
  confirmed: 'bg-secondary-100 text-secondary-700 dark:bg-secondary-900/30 dark:text-secondary-400',
  active: 'bg-accent-100 text-accent-700 dark:bg-accent-900/30 dark:text-accent-400',
  completed: 'bg-gray-100 text-gray-700 dark:bg-slate-700 dark:text-slate-300',
  cancelled: 'bg-error-100 text-error-700 dark:bg-error-900/30 dark:text-error-400',
  rejected: 'bg-error-100 text-error-700 dark:bg-error-900/30 dark:text-error-400',
};

const PAYMENT_STYLES: Record<PaymentRow['status'], string> = {
  pending: 'bg-warning-100 text-warning-700 dark:bg-warning-900/30 dark:text-warning-400',
  completed: 'bg-accent-100 text-accent-700 dark:bg-accent-900/30 dark:text-accent-400',
  failed: 'bg-error-100 text-error-700 dark:bg-error-900/30 dark:text-error-400',
  refunded: 'bg-secondary-100 text-secondary-700 dark:bg-secondary-900/30 dark:text-secondary-400',
};

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
  } catch {
    return iso;
  }
}

function formatTimeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return formatDate(iso);
}

/* ------------------------------------------------------------------ */
/* Stat Card                                                          */
/* ------------------------------------------------------------------ */

function StatCard({ icon: Icon, label, value, color }: { icon: typeof Car; label: string; value: string | number; color: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="card p-5"
    >
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-medium text-gray-500 dark:text-slate-400">{label}</p>
          <p className="mt-2 font-heading text-2xl font-bold text-ink dark:text-white">{value}</p>
        </div>
        <div className={`flex h-12 w-12 items-center justify-center rounded-2xl ${color}`}>
          <Icon className="h-6 w-6" />
        </div>
      </div>
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/* Booking Card                                                       */
/* ------------------------------------------------------------------ */

function BookingCard({ booking, onCancel }: { booking: BookingRow; onCancel: (id: string) => void }) {
  const { t } = useTranslation();
  const [cancelling, setCancelling] = useState(false);
  const car = booking.car;
  const image = car?.images?.[0] || 'https://images.pexels.com/photos/3802510/pexels-photo-3802510.jpeg?auto=compress&cs=tinysrgb&w=800';

  const handleCancel = async () => {
    setCancelling(true);
    await onCancel(booking.id);
    setCancelling(false);
  };

  return (
    <motion.div layout className="card overflow-hidden">
      <div className="flex flex-col sm:flex-row">
        <div className="h-40 w-full shrink-0 overflow-hidden bg-gray-100 dark:bg-slate-800 sm:h-auto sm:w-44">
          <img src={image} alt={car ? `${car.make} ${car.model}` : 'Car'} className="h-full w-full object-cover" />
        </div>
        <div className="flex flex-1 flex-col p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="font-heading text-base font-bold text-ink dark:text-white">
                {car ? `${car.make} ${car.model}` : t('common.loading')}
              </h3>
              <p className="text-xs text-gray-500 dark:text-slate-400">{car?.year}</p>
            </div>
            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${STATUS_STYLES[booking.status]}`}>
              {t(`booking.status.${booking.status}`)}
            </span>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-gray-500 dark:text-slate-400">
            <span className="flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5" /> {formatDate(booking.start_date)}
            </span>
            <span className="flex items-center gap-1.5">
              <ArrowRight className="h-3.5 w-3.5" /> {formatDate(booking.end_date)}
            </span>
          </div>

          <div className="mt-auto flex items-center justify-between pt-4">
            <div>
              <span className="text-xs text-gray-400 dark:text-slate-500">{t('booking.totalPrice')}</span>
              <p className="font-heading text-lg font-bold text-primary-900 dark:text-white">
                {booking.total_price.toLocaleString()} <span className="text-xs font-normal text-gray-500">{t('common.currency')}</span>
              </p>
            </div>
            {booking.status === 'pending' && (
              <button
                onClick={handleCancel}
                disabled={cancelling}
                className="inline-flex items-center gap-1.5 rounded-xl border border-error-200 px-3 py-2 text-xs font-semibold text-error-600 transition-colors hover:bg-error-50 disabled:opacity-50 dark:border-error-900/50 dark:text-error-400 dark:hover:bg-error-900/20"
              >
                {cancelling ? <span className="h-3 w-3 animate-spin rounded-full border-2 border-current border-t-transparent" /> : <X className="h-3.5 w-3.5" />}
                {t('booking.cancel')}
              </button>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/* Main Dashboard                                                     */
/* ------------------------------------------------------------------ */

export default function Dashboard() {
  const { t } = useTranslation();
  const { user, profile, loading: authLoading } = useAuth();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<TabId>('overview');
  const [bookings, setBookings] = useState<BookingRow[]>([]);
  const [favorites, setFavorites] = useState<FavoriteCar[]>([]);
  const [messages, setMessages] = useState<MessageRow[]>([]);
  const [payments, setPayments] = useState<PaymentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [, setActionLoading] = useState(false);

  const TABS: { id: TabId; label: string; icon: typeof Car }[] = [
    { id: 'overview', label: t('dashboard.overview'), icon: LayoutDashboard },
    { id: 'bookings', label: t('nav.myBookings'), icon: CalendarCheck },
    { id: 'favorites', label: t('nav.favorites'), icon: Heart },
    { id: 'messages', label: t('nav.messages'), icon: MessageSquare },
    { id: 'payments', label: t('nav.payments'), icon: CreditCard },
    { id: 'settings', label: t('dashboard.settings'), icon: SettingsIcon },
  ];

  /* ---- Auth guard ---- */
  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/login', { replace: true });
    }
  }, [authLoading, user, navigate]);

  /* ---- Fetch all dashboard data ---- */
  const fetchData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [bookingsRes, favoritesRes, messagesRes, paymentsRes] = await Promise.all([
        supabase
          .from('bookings')
          .select('id, car_id, renter_id, start_date, end_date, total_price, daily_rate, status, payment_status, created_at, car:car_id(id, make, model, year, images, city)')
          .eq('renter_id', user.id)
          .order('created_at', { ascending: false }),
        supabase
          .from('favorites')
          .select('car:car_id(id, make, model, year, daily_rate, images, category, transmission, fuel_type, seats, city, status)')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false }),
        supabase
          .from('messages')
          .select('id, sender_id, receiver_id, content, is_read, created_at')
          .or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`)
          .order('created_at', { ascending: false })
          .limit(20),
        supabase
          .from('payments')
          .select('id, booking_id, user_id, amount, currency, status, payment_method, created_at, booking:booking_id(id, start_date, end_date, total_price, status)')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false }),
      ]);

      if (bookingsRes.data) setBookings(bookingsRes.data as unknown as BookingRow[]);
      if (favoritesRes.data) setFavorites((favoritesRes.data as unknown as { car: FavoriteCar }[]).map((r) => r.car).filter(Boolean));
      if (messagesRes.data) setMessages(messagesRes.data as MessageRow[]);
      if (paymentsRes.data) setPayments(paymentsRes.data as unknown as PaymentRow[]);
    } catch (err) {
      console.error('Dashboard fetch error:', err);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  /* ---- Cancel booking ---- */
  const handleCancelBooking = async (bookingId: string) => {
    setActionLoading(true);
    try {
      const { error } = await supabase
        .from('bookings')
        .update({ status: 'cancelled' })
        .eq('id', bookingId)
        .eq('renter_id', user!.id);
      if (!error) {
        setBookings((prev) => prev.map((b) => (b.id === bookingId ? { ...b, status: 'cancelled' } : b)));
      }
    } catch (err) {
      console.error('Cancel booking error:', err);
    } finally {
      setActionLoading(false);
    }
  };

  /* ---- Derived stats ---- */
  const totalBookings = bookings.length;
  const activeBookings = bookings.filter((b) => b.status === 'active' || b.status === 'confirmed' || b.status === 'pending').length;
  const completedTrips = bookings.filter((b) => b.status === 'completed').length;
  const totalSpent = bookings.filter((b) => b.payment_status === 'paid' || b.status === 'completed').reduce((sum, b) => sum + b.total_price, 0);

  if (authLoading) {
    return (
      <div className="min-h-screen bg-background pt-24 dark:bg-slate-950">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
          <Skeleton className="h-10 w-64 mb-8" />
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-28" />)}
          </div>
        </div>
      </div>
    );
  }

  if (!user) return null;

  return (
    <div className="min-h-screen bg-background pt-24 dark:bg-slate-950">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
          <h1 className="font-heading text-3xl font-bold text-ink dark:text-white">
            {t('dashboard.welcome')}, {profile?.full_name || user.email?.split('@')[0] || 'Guest'} 👋
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">{t('dashboard.title')}</p>
        </motion.div>

        <div className="flex flex-col gap-6 lg:flex-row">
          {/* Sidebar (desktop) */}
          <aside className="hidden lg:block lg:w-64 shrink-0">
            <nav className="card sticky top-24 p-3">
              {TABS.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium transition-all ${
                      active
                        ? 'bg-primary-900 text-white dark:bg-white dark:text-primary-900'
                        : 'text-gray-600 hover:bg-gray-50 dark:text-slate-300 dark:hover:bg-slate-700'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {tab.label}
                  </button>
                );
              })}
            </nav>
          </aside>

          {/* Mobile tabs */}
          <div className="lg:hidden -mx-4 px-4 overflow-x-auto scrollbar-hide">
            <div className="flex gap-2 pb-2 min-w-max">
              {TABS.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold whitespace-nowrap transition-all ${
                      active
                        ? 'bg-primary-900 text-white dark:bg-white dark:text-primary-900'
                        : 'bg-white text-gray-600 border border-gray-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Main content */}
          <div className="flex-1 min-w-0">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
              >
                {/* ---------- Overview ---------- */}
                {activeTab === 'overview' && (
                  <div className="space-y-6">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                      <StatCard icon={CalendarCheck} label={t('dashboard.totalBookings')} value={totalBookings} color="bg-secondary-100 text-secondary-600 dark:bg-secondary-900/30 dark:text-secondary-400" />
                      <StatCard icon={Clock} label={t('dashboard.activeBookings')} value={activeBookings} color="bg-accent-100 text-accent-600 dark:bg-accent-900/30 dark:text-accent-400" />
                      <StatCard icon={CheckCircle2} label={t('booking.status.completed')} value={completedTrips} color="bg-primary-100 text-primary-700 dark:bg-slate-700 dark:text-slate-200" />
                      <StatCard icon={TrendingUp} label={t('dashboard.totalEarnings')} value={`${totalSpent.toLocaleString()} ${t('common.currency')}`} color="bg-warning-100 text-warning-700 dark:bg-warning-900/30 dark:text-warning-400" />
                    </div>

                    {/* Recent activity */}
                    <div className="card p-6">
                      <h2 className="font-heading text-lg font-bold text-ink dark:text-white mb-4">{t('dashboard.recentActivity')}</h2>
                      {loading ? (
                        <div className="space-y-3">
                          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-16" />)}
                        </div>
                      ) : bookings.length === 0 ? (
                        <EmptyState icon={<CalendarCheck className="h-8 w-8" />} title={t('common.noResults')} description="You have no bookings yet." action={<Link to="/search" className="btn-primary">{t('search.search')}</Link>} />
                      ) : (
                        <div className="space-y-3">
                          {bookings.slice(0, 5).map((b) => (
                            <div key={b.id} className="flex items-center gap-4 rounded-2xl border border-gray-100 p-3 dark:border-slate-700">
                              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-secondary-50 text-secondary-600 dark:bg-secondary-900/20 dark:text-secondary-400">
                                <Car className="h-5 w-5" />
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="truncate text-sm font-semibold text-ink dark:text-white">
                                  {b.car ? `${b.car.make} ${b.car.model}` : 'Booking'}
                                </p>
                                <p className="text-xs text-gray-500 dark:text-slate-400">{formatDate(b.start_date)} · {formatTimeAgo(b.created_at)}</p>
                              </div>
                              <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_STYLES[b.status]}`}>
                                {t(`booking.status.${b.status}`)}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* ---------- My Bookings ---------- */}
                {activeTab === 'bookings' && (
                  <div>
                    <h2 className="font-heading text-xl font-bold text-ink dark:text-white mb-4">{t('nav.myBookings')}</h2>
                    {loading ? (
                      <div className="space-y-4">
                        {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-40" />)}
                      </div>
                    ) : bookings.length === 0 ? (
                      <EmptyState icon={<CalendarCheck className="h-8 w-8" />} title={t('common.noResults')} description="You haven't made any bookings yet." action={<Link to="/search" className="btn-primary">{t('search.search')}</Link>} />
                    ) : (
                      <div className="space-y-4">
                        {bookings.map((b) => <BookingCard key={b.id} booking={b} onCancel={handleCancelBooking} />)}
                      </div>
                    )}
                  </div>
                )}

                {/* ---------- Favorites ---------- */}
                {activeTab === 'favorites' && (
                  <div>
                    <h2 className="font-heading text-xl font-bold text-ink dark:text-white mb-4">{t('nav.favorites')}</h2>
                    {loading ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                        {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-80" />)}
                      </div>
                    ) : favorites.length === 0 ? (
                      <EmptyState icon={<Heart className="h-8 w-8" />} title={t('common.noResults')} description="You have no favorite cars yet." action={<Link to="/search" className="btn-primary">{t('search.search')}</Link>} />
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                        {favorites.map((car) => <CarCard key={car.id} car={car} isFavorite onFavoriteToggle={fetchData} />)}
                      </div>
                    )}
                  </div>
                )}

                {/* ---------- Messages ---------- */}
                {activeTab === 'messages' && (
                  <div>
                    <h2 className="font-heading text-xl font-bold text-ink dark:text-white mb-4">{t('nav.messages')}</h2>
                    {loading ? (
                      <div className="space-y-3">
                        {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-16" />)}
                      </div>
                    ) : messages.length === 0 ? (
                      <EmptyState icon={<MessageSquare className="h-8 w-8" />} title={t('common.noResults')} description="You have no messages yet." />
                    ) : (
                      <div className="card divide-y divide-gray-100 dark:divide-slate-700">
                        {messages.map((m) => (
                          <div key={m.id} className="flex items-start gap-3 p-4">
                            <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${m.is_read ? 'bg-gray-100 text-gray-500 dark:bg-slate-700 dark:text-slate-400' : 'bg-secondary-100 text-secondary-600 dark:bg-secondary-900/30 dark:text-secondary-400'}`}>
                              <MessageSquare className="h-5 w-5" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm text-ink dark:text-white">{m.content}</p>
                              <p className="mt-1 text-xs text-gray-400 dark:text-slate-500">{formatTimeAgo(m.created_at)} · {m.sender_id === user.id ? 'You' : 'Received'}</p>
                            </div>
                            {!m.is_read && m.receiver_id === user.id && <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-secondary-500" />}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* ---------- Payments ---------- */}
                {activeTab === 'payments' && (
                  <div>
                    <h2 className="font-heading text-xl font-bold text-ink dark:text-white mb-4">{t('nav.payments')}</h2>
                    {loading ? (
                      <div className="space-y-3">
                        {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-16" />)}
                      </div>
                    ) : payments.length === 0 ? (
                      <EmptyState icon={<CreditCard className="h-8 w-8" />} title={t('common.noResults')} description="You have no payments yet." />
                    ) : (
                      <div className="card overflow-hidden">
                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-sm">
                            <thead className="bg-gray-50 dark:bg-slate-700/50">
                              <tr>
                                <th className="px-4 py-3 font-semibold text-gray-600 dark:text-slate-300">Date</th>
                                <th className="px-4 py-3 font-semibold text-gray-600 dark:text-slate-300">Amount</th>
                                <th className="px-4 py-3 font-semibold text-gray-600 dark:text-slate-300">Method</th>
                                <th className="px-4 py-3 font-semibold text-gray-600 dark:text-slate-300">Status</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100 dark:divide-slate-700">
                              {payments.map((p) => (
                                <tr key={p.id} className="hover:bg-gray-50 dark:hover:bg-slate-700/30">
                                  <td className="px-4 py-3 text-gray-600 dark:text-slate-300">{formatDate(p.created_at)}</td>
                                  <td className="px-4 py-3 font-semibold text-ink dark:text-white">{p.amount.toLocaleString()} {p.currency || t('common.currency')}</td>
                                  <td className="px-4 py-3 text-gray-600 dark:text-slate-300">{p.payment_method || '—'}</td>
                                  <td className="px-4 py-3">
                                    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${PAYMENT_STYLES[p.status]}`}>{p.status}</span>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* ---------- Settings ---------- */}
                {activeTab === 'settings' && (
                  <div>
                    <h2 className="font-heading text-xl font-bold text-ink dark:text-white mb-4">{t('dashboard.settings')}</h2>
                    <div className="card p-6">
                      <div className="flex flex-col items-start gap-4">
                        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-secondary-100 text-secondary-600 dark:bg-secondary-900/30 dark:text-secondary-400">
                          <SettingsIcon className="h-8 w-8" />
                        </div>
                        <div>
                          <h3 className="font-heading text-base font-bold text-ink dark:text-white">{t('dashboard.settings')}</h3>
                          <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">Manage your account settings, preferences, and more.</p>
                        </div>
                        <Link to="/settings" className="btn-primary">
                          {t('dashboard.settings')}
                          <ArrowRight className="h-4 w-4" />
                        </Link>
                      </div>
                    </div>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
}
