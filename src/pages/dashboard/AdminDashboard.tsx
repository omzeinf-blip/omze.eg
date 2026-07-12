import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import {
  LayoutDashboard, Car, Users, CalendarCheck, ScrollText,
  DollarSign, TrendingUp, CheckCircle2, XCircle, AlertCircle, ShieldCheck, Ban, Activity,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../lib/supabase';
import { EmptyState } from '../../components/ui/States';
import { Skeleton } from '../../components/ui/Skeleton';

/* ------------------------------------------------------------------ */
/* Types                                                              */
/* ------------------------------------------------------------------ */

interface CarRow {
  id: string;
  owner_id: string;
  make: string;
  model: string;
  year: number;
  daily_rate: number;
  city: string | null;
  images: string[];
  status: 'pending' | 'active' | 'suspended' | 'rejected';
  created_at: string;
}

interface ProfileRow {
  id: string;
  full_name: string | null;
  email?: string;
  avatar_url: string | null;
  role: 'customer' | 'owner' | 'admin';
  is_verified: boolean;
  created_at: string;
}

interface BookingRow {
  id: string;
  car_id: string;
  renter_id: string;
  start_date: string;
  end_date: string;
  total_price: number;
  status: 'pending' | 'confirmed' | 'active' | 'completed' | 'cancelled' | 'rejected';
  created_at: string;
  car: { id: string; make: string; model: string } | null;
  renter: { id: string; full_name: string | null } | null;
}

interface ActivityLogRow {
  id: string;
  user_id: string | null;
  action: string;
  entity_type: string | null;
  entity_id: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
}

type TabId = 'overview' | 'cars' | 'users' | 'bookings' | 'logs';

/* ------------------------------------------------------------------ */
/* Helpers                                                            */
/* ------------------------------------------------------------------ */

const STATUS_STYLES: Record<string, string> = {
  pending: 'bg-warning-100 text-warning-700 dark:bg-warning-900/30 dark:text-warning-400',
  active: 'bg-accent-100 text-accent-700 dark:bg-accent-900/30 dark:text-accent-400',
  suspended: 'bg-error-100 text-error-700 dark:bg-error-900/30 dark:text-error-400',
  rejected: 'bg-error-100 text-error-700 dark:bg-error-900/30 dark:text-error-400',
  confirmed: 'bg-secondary-100 text-secondary-700 dark:bg-secondary-900/30 dark:text-secondary-400',
  completed: 'bg-gray-100 text-gray-700 dark:bg-slate-700 dark:text-slate-300',
  cancelled: 'bg-error-100 text-error-700 dark:bg-error-900/30 dark:text-error-400',
};

const ROLE_STYLES: Record<string, string> = {
  admin: 'bg-error-100 text-error-700 dark:bg-error-900/30 dark:text-error-400',
  owner: 'bg-secondary-100 text-secondary-700 dark:bg-secondary-900/30 dark:text-secondary-400',
  customer: 'bg-gray-100 text-gray-700 dark:bg-slate-700 dark:text-slate-300',
};

function formatDate(iso: string): string {
  try { return new Date(iso).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }); }
  catch { return iso; }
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
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="card p-5">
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
/* Main Admin Dashboard                                               */
/* ------------------------------------------------------------------ */

export default function AdminDashboard() {
  const { t } = useTranslation();
  const { user, profile, loading: authLoading } = useAuth();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<TabId>('overview');
  const [cars, setCars] = useState<CarRow[]>([]);
  const [profiles, setProfiles] = useState<ProfileRow[]>([]);
  const [bookings, setBookings] = useState<BookingRow[]>([]);
  const [logs, setLogs] = useState<ActivityLogRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  const TABS: { id: TabId; label: string; icon: typeof Car }[] = [
    { id: 'overview', label: t('dashboard.overview'), icon: LayoutDashboard },
    { id: 'cars', label: t('nav.myCars'), icon: Car },
    { id: 'users', label: 'Users', icon: Users },
    { id: 'bookings', label: t('dashboard.manageBookings'), icon: CalendarCheck },
    { id: 'logs', label: 'Activity Logs', icon: ScrollText },
  ];

  useEffect(() => {
    if (!authLoading && !user) navigate('/login', { replace: true });
  }, [authLoading, user, navigate]);

  const fetchData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [carsRes, profilesRes, bookingsRes, logsRes] = await Promise.allSettled([
        supabase.from('cars').select('id, owner_id, make, model, year, daily_rate, city, images, status, created_at').order('created_at', { ascending: false }),
        supabase.from('profiles').select('id, full_name, avatar_url, role, is_verified, created_at').order('created_at', { ascending: false }),
        supabase.from('bookings').select('id, car_id, renter_id, start_date, end_date, total_price, status, created_at, car:car_id(id, make, model), renter:renter_id(id, full_name)').order('created_at', { ascending: false }),
        supabase.from('activity_logs').select('id, user_id, action, entity_type, entity_id, metadata, created_at').order('created_at', { ascending: false }).limit(50),
      ]);

      if (carsRes.status === 'fulfilled' && carsRes.value.data) setCars(carsRes.value.data as CarRow[]);
      if (profilesRes.status === 'fulfilled' && profilesRes.value.data) setProfiles(profilesRes.value.data as ProfileRow[]);
      if (bookingsRes.status === 'fulfilled' && bookingsRes.value.data) setBookings(bookingsRes.value.data as unknown as BookingRow[]);
      if (logsRes.status === 'fulfilled' && logsRes.value.data) setLogs(logsRes.value.data as ActivityLogRow[]);
    } catch (err) {
      console.error('Admin dashboard fetch error:', err);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => { fetchData(); }, [fetchData]);

  /* ---- Update car status ---- */
  const handleCarStatus = async (carId: string, status: 'active' | 'suspended' | 'rejected') => {
    setActionLoading(true);
    try {
      const { error } = await supabase.from('cars').update({ status }).eq('id', carId);
      if (!error) setCars((prev) => prev.map((c) => (c.id === carId ? { ...c, status } : c)));
    } catch (err) { console.error('Car status update error:', err); }
    finally { setActionLoading(false); }
  };

  /* ---- Derived stats ---- */
  const totalUsers = profiles.length;
  const totalCars = cars.length;
  const totalBookings = bookings.length;
  const totalRevenue = bookings.filter((b) => b.status === 'completed' || b.status === 'active').reduce((sum, b) => sum + b.total_price, 0);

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
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-error-100 text-error-600 dark:bg-error-900/30 dark:text-error-400">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-heading text-3xl font-bold text-ink dark:text-white">Admin Dashboard</h1>
              <p className="mt-0.5 text-sm text-gray-500 dark:text-slate-400">{profile?.full_name || 'Administrator'} · Platform Overview</p>
            </div>
          </div>
        </motion.div>

        <div className="flex flex-col gap-6 lg:flex-row">
          {/* Sidebar */}
          <aside className="hidden lg:block lg:w-64 shrink-0">
            <nav className="card sticky top-24 p-3">
              {TABS.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button key={tab.id} onClick={() => setActiveTab(tab.id)}
                    className={`flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium transition-all ${
                      active ? 'bg-primary-900 text-white dark:bg-white dark:text-primary-900' : 'text-gray-600 hover:bg-gray-50 dark:text-slate-300 dark:hover:bg-slate-700'
                    }`}>
                    <Icon className="h-4 w-4" /> {tab.label}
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
                  <button key={tab.id} onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold whitespace-nowrap transition-all ${
                      active ? 'bg-primary-900 text-white dark:bg-white dark:text-primary-900' : 'bg-white text-gray-600 border border-gray-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'
                    }`}>
                    <Icon className="h-3.5 w-3.5" /> {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Content */}
          <div className="flex-1 min-w-0">
            <AnimatePresence mode="wait">
              <motion.div key={activeTab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.2 }}>
                {/* ---------- Overview ---------- */}
                {activeTab === 'overview' && (
                  <div className="space-y-6">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                      <StatCard icon={Users} label="Total Users" value={totalUsers} color="bg-secondary-100 text-secondary-600 dark:bg-secondary-900/30 dark:text-secondary-400" />
                      <StatCard icon={Car} label="Total Cars" value={totalCars} color="bg-primary-100 text-primary-700 dark:bg-slate-700 dark:text-slate-200" />
                      <StatCard icon={CalendarCheck} label="Total Bookings" value={totalBookings} color="bg-accent-100 text-accent-600 dark:bg-accent-900/30 dark:text-accent-400" />
                      <StatCard icon={DollarSign} label="Total Revenue" value={`${totalRevenue.toLocaleString()} ${t('common.currency')}`} color="bg-warning-100 text-warning-700 dark:bg-warning-900/30 dark:text-warning-400" />
                    </div>

                    {/* Quick stats */}
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                      <div className="card p-5">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-warning-100 text-warning-700 dark:bg-warning-900/30 dark:text-warning-400"><AlertCircle className="h-5 w-5" /></div>
                          <div><p className="text-xs text-gray-500 dark:text-slate-400">Pending Cars</p><p className="font-heading text-lg font-bold text-ink dark:text-white">{cars.filter((c) => c.status === 'pending').length}</p></div>
                        </div>
                      </div>
                      <div className="card p-5">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-100 text-accent-700 dark:bg-accent-900/30 dark:text-accent-400"><CheckCircle2 className="h-5 w-5" /></div>
                          <div><p className="text-xs text-gray-500 dark:text-slate-400">Active Cars</p><p className="font-heading text-lg font-bold text-ink dark:text-white">{cars.filter((c) => c.status === 'active').length}</p></div>
                        </div>
                      </div>
                      <div className="card p-5">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-secondary-100 text-secondary-700 dark:bg-secondary-900/30 dark:text-secondary-400"><TrendingUp className="h-5 w-5" /></div>
                          <div><p className="text-xs text-gray-500 dark:text-slate-400">Owners</p><p className="font-heading text-lg font-bold text-ink dark:text-white">{profiles.filter((p) => p.role === 'owner').length}</p></div>
                        </div>
                      </div>
                    </div>

                    {/* Recent activity */}
                    <div className="card p-6">
                      <h2 className="font-heading text-lg font-bold text-ink dark:text-white mb-4">Recent Activity</h2>
                      {loading ? (
                        <div className="space-y-3">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-14" />)}</div>
                      ) : logs.length === 0 ? (
                        <EmptyState icon={<Activity className="h-8 w-8" />} title={t('common.noResults')} description="No activity logs yet." />
                      ) : (
                        <div className="space-y-2">
                          {logs.slice(0, 8).map((log) => (
                            <div key={log.id} className="flex items-center gap-3 rounded-xl border border-gray-100 p-3 dark:border-slate-700">
                              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-secondary-50 text-secondary-600 dark:bg-secondary-900/20 dark:text-secondary-400"><Activity className="h-4 w-4" /></div>
                              <div className="flex-1 min-w-0">
                                <p className="truncate text-sm font-medium text-ink dark:text-white">{log.action}</p>
                                <p className="text-xs text-gray-400 dark:text-slate-500">{log.entity_type || 'system'} · {formatTimeAgo(log.created_at)}</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* ---------- Cars ---------- */}
                {activeTab === 'cars' && (
                  <div>
                    <h2 className="font-heading text-xl font-bold text-ink dark:text-white mb-4">All Cars</h2>
                    {loading ? (
                      <div className="space-y-3">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-16" />)}</div>
                    ) : cars.length === 0 ? (
                      <EmptyState icon={<Car className="h-8 w-8" />} title={t('common.noResults')} description="No cars on the platform yet." />
                    ) : (
                      <div className="card overflow-hidden">
                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-sm">
                            <thead className="bg-gray-50 dark:bg-slate-700/50">
                              <tr>
                                <th className="px-4 py-3 font-semibold text-gray-600 dark:text-slate-300">Car</th>
                                <th className="px-4 py-3 font-semibold text-gray-600 dark:text-slate-300">City</th>
                                <th className="px-4 py-3 font-semibold text-gray-600 dark:text-slate-300">Rate</th>
                                <th className="px-4 py-3 font-semibold text-gray-600 dark:text-slate-300">Status</th>
                                <th className="px-4 py-3 font-semibold text-gray-600 dark:text-slate-300">Actions</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100 dark:divide-slate-700">
                              {cars.map((car) => (
                                <tr key={car.id} className="hover:bg-gray-50 dark:hover:bg-slate-700/30">
                                  <td className="px-4 py-3">
                                    <div className="flex items-center gap-3">
                                      <img src={car.images?.[0] || 'https://images.pexels.com/photos/3802510/pexels-photo-3802510.jpeg?auto=compress&cs=tinysrgb&w=100'} alt="" className="h-10 w-10 rounded-lg object-cover" />
                                      <div><p className="font-semibold text-ink dark:text-white">{car.make} {car.model}</p><p className="text-xs text-gray-400">{car.year}</p></div>
                                    </div>
                                  </td>
                                  <td className="px-4 py-3 text-gray-600 dark:text-slate-300">{car.city || '—'}</td>
                                  <td className="px-4 py-3 font-semibold text-ink dark:text-white">{car.daily_rate.toLocaleString()} {t('common.currency')}</td>
                                  <td className="px-4 py-3"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_STYLES[car.status]}`}>{car.status}</span></td>
                                  <td className="px-4 py-3">
                                    <div className="flex gap-2">
                                      {car.status !== 'active' && (
                                        <button onClick={() => handleCarStatus(car.id, 'active')} disabled={actionLoading} title="Approve"
                                          className="inline-flex items-center justify-center rounded-lg bg-accent-100 p-1.5 text-accent-700 hover:bg-accent-200 disabled:opacity-50 dark:bg-accent-900/30 dark:text-accent-400">
                                          <CheckCircle2 className="h-4 w-4" />
                                        </button>
                                      )}
                                      {car.status !== 'suspended' && (
                                        <button onClick={() => handleCarStatus(car.id, 'suspended')} disabled={actionLoading} title="Suspend"
                                          className="inline-flex items-center justify-center rounded-lg bg-error-100 p-1.5 text-error-700 hover:bg-error-200 disabled:opacity-50 dark:bg-error-900/30 dark:text-error-400">
                                          <Ban className="h-4 w-4" />
                                        </button>
                                      )}
                                    </div>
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

                {/* ---------- Users ---------- */}
                {activeTab === 'users' && (
                  <div>
                    <h2 className="font-heading text-xl font-bold text-ink dark:text-white mb-4">All Users</h2>
                    {loading ? (
                      <div className="space-y-3">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-16" />)}</div>
                    ) : profiles.length === 0 ? (
                      <EmptyState icon={<Users className="h-8 w-8" />} title={t('common.noResults')} description="No users found." />
                    ) : (
                      <div className="card overflow-hidden">
                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-sm">
                            <thead className="bg-gray-50 dark:bg-slate-700/50">
                              <tr>
                                <th className="px-4 py-3 font-semibold text-gray-600 dark:text-slate-300">User</th>
                                <th className="px-4 py-3 font-semibold text-gray-600 dark:text-slate-300">Role</th>
                                <th className="px-4 py-3 font-semibold text-gray-600 dark:text-slate-300">Verified</th>
                                <th className="px-4 py-3 font-semibold text-gray-600 dark:text-slate-300">Joined</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100 dark:divide-slate-700">
                              {profiles.map((p) => (
                                <tr key={p.id} className="hover:bg-gray-50 dark:hover:bg-slate-700/30">
                                  <td className="px-4 py-3">
                                    <div className="flex items-center gap-3">
                                      {p.avatar_url ? <img src={p.avatar_url} alt="" className="h-9 w-9 rounded-full object-cover" /> : <div className="flex h-9 w-9 items-center justify-center rounded-full bg-secondary-100 font-heading text-sm font-bold text-secondary-700 dark:bg-secondary-900/30 dark:text-secondary-400">{(p.full_name || '?').charAt(0)}</div>}
                                      <span className="font-semibold text-ink dark:text-white">{p.full_name || 'Unknown'}</span>
                                    </div>
                                  </td>
                                  <td className="px-4 py-3"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${ROLE_STYLES[p.role] || ROLE_STYLES.customer}`}>{p.role}</span></td>
                                  <td className="px-4 py-3">{p.is_verified ? <CheckCircle2 className="h-4 w-4 text-accent-500" /> : <XCircle className="h-4 w-4 text-gray-300 dark:text-slate-600" />}</td>
                                  <td className="px-4 py-3 text-gray-500 dark:text-slate-400">{formatDate(p.created_at)}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* ---------- Bookings ---------- */}
                {activeTab === 'bookings' && (
                  <div>
                    <h2 className="font-heading text-xl font-bold text-ink dark:text-white mb-4">All Bookings</h2>
                    {loading ? (
                      <div className="space-y-3">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-16" />)}</div>
                    ) : bookings.length === 0 ? (
                      <EmptyState icon={<CalendarCheck className="h-8 w-8" />} title={t('common.noResults')} description="No bookings on the platform yet." />
                    ) : (
                      <div className="card overflow-hidden">
                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-sm">
                            <thead className="bg-gray-50 dark:bg-slate-700/50">
                              <tr>
                                <th className="px-4 py-3 font-semibold text-gray-600 dark:text-slate-300">Car</th>
                                <th className="px-4 py-3 font-semibold text-gray-600 dark:text-slate-300">Renter</th>
                                <th className="px-4 py-3 font-semibold text-gray-600 dark:text-slate-300">Dates</th>
                                <th className="px-4 py-3 font-semibold text-gray-600 dark:text-slate-300">Amount</th>
                                <th className="px-4 py-3 font-semibold text-gray-600 dark:text-slate-300">Status</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100 dark:divide-slate-700">
                              {bookings.map((b) => (
                                <tr key={b.id} className="hover:bg-gray-50 dark:hover:bg-slate-700/30">
                                  <td className="px-4 py-3 font-semibold text-ink dark:text-white">{b.car ? `${b.car.make} ${b.car.model}` : '—'}</td>
                                  <td className="px-4 py-3 text-gray-600 dark:text-slate-300">{b.renter?.full_name || 'Unknown'}</td>
                                  <td className="px-4 py-3 text-gray-500 dark:text-slate-400">{formatDate(b.start_date)} → {formatDate(b.end_date)}</td>
                                  <td className="px-4 py-3 font-semibold text-ink dark:text-white">{b.total_price.toLocaleString()} {t('common.currency')}</td>
                                  <td className="px-4 py-3"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_STYLES[b.status]}`}>{t(`booking.status.${b.status}`)}</span></td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* ---------- Activity Logs ---------- */}
                {activeTab === 'logs' && (
                  <div>
                    <h2 className="font-heading text-xl font-bold text-ink dark:text-white mb-4">Activity Logs</h2>
                    {loading ? (
                      <div className="space-y-3">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-14" />)}</div>
                    ) : logs.length === 0 ? (
                      <EmptyState icon={<ScrollText className="h-8 w-8" />} title={t('common.noResults')} description="No activity logs recorded." />
                    ) : (
                      <div className="card divide-y divide-gray-100 dark:divide-slate-700">
                        {logs.map((log) => (
                          <div key={log.id} className="flex items-start gap-3 p-4">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-secondary-50 text-secondary-600 dark:bg-secondary-900/20 dark:text-secondary-400"><Activity className="h-4 w-4" /></div>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium text-ink dark:text-white">{log.action}</p>
                              <p className="mt-0.5 text-xs text-gray-400 dark:text-slate-500">
                                {log.entity_type && <span className="font-medium">{log.entity_type}</span>}
                                {log.entity_id && ` · ${log.entity_id.slice(0, 8)}...`}
                                {' · '}{formatTimeAgo(log.created_at)}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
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
