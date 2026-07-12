import { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import {
  LayoutDashboard, Car, CalendarCheck, DollarSign, BarChart3, Settings as SettingsIcon,
  Plus, Pencil, Trash2, X, Check, ArrowRight, Eye, TrendingUp, Clock, CheckCircle2,
  AlertTriangle,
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
  category: string;
  transmission: string;
  fuel_type: string;
  seats: number;
  doors: number;
  color: string | null;
  daily_rate: number;
  city: string | null;
  description: string | null;
  features: string[];
  images: string[];
  status: 'pending' | 'active' | 'suspended' | 'rejected';
  created_at: string;
}

interface BookingRow {
  id: string;
  car_id: string;
  renter_id: string;
  start_date: string;
  end_date: string;
  total_price: number;
  daily_rate: number;
  status: 'pending' | 'confirmed' | 'active' | 'completed' | 'cancelled' | 'rejected';
  created_at: string;
  car: { id: string; make: string; model: string; year: number; images: string[] } | null;
  renter: { id: string; full_name: string | null; avatar_url: string | null } | null;
}

type TabId = 'overview' | 'cars' | 'bookings' | 'earnings' | 'analytics' | 'settings';

interface CarFormState {
  make: string;
  model: string;
  year: string;
  category: string;
  transmission: string;
  fuel_type: string;
  seats: string;
  doors: string;
  color: string;
  daily_rate: string;
  city: string;
  description: string;
  features: string;
  images: string;
}

const EMPTY_FORM: CarFormState = {
  make: '', model: '', year: '', category: 'sedan', transmission: 'automatic',
  fuel_type: 'petrol', seats: '5', doors: '4', color: '', daily_rate: '',
  city: '', description: '', features: '', images: '',
};

const CATEGORIES = ['sedan', 'suv', 'sports', 'luxury', 'electric', 'van', 'pickup'];
const TRANSMISSIONS = ['automatic', 'manual'];
const FUEL_TYPES = ['petrol', 'diesel', 'electric', 'hybrid'];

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

function formatDate(iso: string): string {
  try { return new Date(iso).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }); }
  catch { return iso; }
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
/* Car Modal                                                          */
/* ------------------------------------------------------------------ */

function CarModal({ open, onClose, onSave, editing }: { open: boolean; onClose: () => void; onSave: (data: CarFormState) => Promise<void>; editing: CarRow | null }) {
  const { t } = useTranslation();
  const [form, setForm] = useState<CarFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (editing) {
      setForm({
        make: editing.make,
        model: editing.model,
        year: String(editing.year),
        category: editing.category,
        transmission: editing.transmission,
        fuel_type: editing.fuel_type,
        seats: String(editing.seats),
        doors: String(editing.doors),
        color: editing.color || '',
        daily_rate: String(editing.daily_rate),
        city: editing.city || '',
        description: editing.description || '',
        features: editing.features.join(', '),
        images: editing.images.join(', '),
      });
    } else {
      setForm(EMPTY_FORM);
    }
    setError(null);
  }, [editing, open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await onSave(form);
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Failed to save car');
    } finally {
      setSaving(false);
    }
  };

  if (!open) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }}
          className="card max-h-[90vh] w-full max-w-2xl overflow-y-auto p-6"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="mb-6 flex items-center justify-between">
            <h2 className="font-heading text-xl font-bold text-ink dark:text-white">
              {editing ? t('common.edit') : t('dashboard.addCar')}
            </h2>
            <button onClick={onClose} className="rounded-full p-2 text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-700">
              <X className="h-5 w-5" />
            </button>
          </div>

          {error && (
            <div className="mb-4 flex items-center gap-2 rounded-xl bg-error-50 px-4 py-3 text-sm text-error-700 dark:bg-error-900/20 dark:text-error-400">
              <AlertTriangle className="h-4 w-4" /> {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-gray-600 dark:text-slate-300">Make</label>
                <input required value={form.make} onChange={(e) => setForm({ ...form, make: e.target.value })} className="input-field" placeholder="Toyota" />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-gray-600 dark:text-slate-300">Model</label>
                <input required value={form.model} onChange={(e) => setForm({ ...form, model: e.target.value })} className="input-field" placeholder="Corolla" />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-gray-600 dark:text-slate-300">Year</label>
                <input required type="number" value={form.year} onChange={(e) => setForm({ ...form, year: e.target.value })} className="input-field" placeholder="2023" />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-gray-600 dark:text-slate-300">Category</label>
                <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="input-field">
                  {CATEGORIES.map((c) => <option key={c} value={c}>{t(`categories.${c}`)}</option>)}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-gray-600 dark:text-slate-300">Transmission</label>
                <select value={form.transmission} onChange={(e) => setForm({ ...form, transmission: e.target.value })} className="input-field">
                  {TRANSMISSIONS.map((tr) => <option key={tr} value={tr}>{t(`car.${tr}`)}</option>)}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-gray-600 dark:text-slate-300">Fuel Type</label>
                <select value={form.fuel_type} onChange={(e) => setForm({ ...form, fuel_type: e.target.value })} className="input-field">
                  {FUEL_TYPES.map((f) => <option key={f} value={f}>{t(`car.${f}`)}</option>)}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-gray-600 dark:text-slate-300">Seats</label>
                <input type="number" value={form.seats} onChange={(e) => setForm({ ...form, seats: e.target.value })} className="input-field" placeholder="5" />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-gray-600 dark:text-slate-300">Doors</label>
                <input type="number" value={form.doors} onChange={(e) => setForm({ ...form, doors: e.target.value })} className="input-field" placeholder="4" />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-gray-600 dark:text-slate-300">Color</label>
                <input value={form.color} onChange={(e) => setForm({ ...form, color: e.target.value })} className="input-field" placeholder="White" />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-gray-600 dark:text-slate-300">Daily Rate ({t('common.currency')})</label>
                <input required type="number" value={form.daily_rate} onChange={(e) => setForm({ ...form, daily_rate: e.target.value })} className="input-field" placeholder="1500" />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-gray-600 dark:text-slate-300">City</label>
                <input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="input-field" placeholder="Cairo" />
              </div>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-gray-600 dark:text-slate-300">Description</label>
              <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={3} className="input-field" placeholder="Describe your car..." />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-gray-600 dark:text-slate-300">Features (comma-separated)</label>
              <input value={form.features} onChange={(e) => setForm({ ...form, features: e.target.value })} className="input-field" placeholder="AC, GPS, Bluetooth" />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-gray-600 dark:text-slate-300">Images (comma-separated URLs)</label>
              <input value={form.images} onChange={(e) => setForm({ ...form, images: e.target.value })} className="input-field" placeholder="https://..., https://..." />
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={onClose} className="btn-ghost">{t('common.cancel')}</button>
              <button type="submit" disabled={saving} className="btn-primary">
                {saving ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" /> : <Plus className="h-4 w-4" />}
                {editing ? t('common.save') : t('dashboard.addCar')}
              </button>
            </div>
          </form>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

/* ------------------------------------------------------------------ */
/* Main Host Dashboard                                                */
/* ------------------------------------------------------------------ */

export default function HostDashboard() {
  const { t } = useTranslation();
  const { user, profile, loading: authLoading } = useAuth();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<TabId>('overview');
  const [cars, setCars] = useState<CarRow[]>([]);
  const [bookings, setBookings] = useState<BookingRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCar, setEditingCar] = useState<CarRow | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  const TABS: { id: TabId; label: string; icon: typeof Car }[] = [
    { id: 'overview', label: t('dashboard.overview'), icon: LayoutDashboard },
    { id: 'cars', label: t('nav.myCars'), icon: Car },
    { id: 'bookings', label: t('dashboard.manageBookings'), icon: CalendarCheck },
    { id: 'earnings', label: t('dashboard.totalEarnings'), icon: DollarSign },
    { id: 'analytics', label: t('dashboard.analytics'), icon: BarChart3 },
    { id: 'settings', label: t('dashboard.settings'), icon: SettingsIcon },
  ];

  useEffect(() => {
    if (!authLoading && !user) navigate('/login', { replace: true });
  }, [authLoading, user, navigate]);

  const fetchData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [carsRes, bookingsRes] = await Promise.all([
        supabase.from('cars').select('*').eq('owner_id', user.id).order('created_at', { ascending: false }),
        supabase
          .from('bookings')
          .select('id, car_id, renter_id, start_date, end_date, total_price, daily_rate, status, created_at, car:car_id(id, make, model, year, images), renter:renter_id(id, full_name, avatar_url)')
          .in('car_id', (await supabase.from('cars').select('id').eq('owner_id', user.id)).data?.map((c) => c.id) || [])
          .order('created_at', { ascending: false }),
      ]);
      if (carsRes.data) setCars(carsRes.data as CarRow[]);
      if (bookingsRes.data) setBookings(bookingsRes.data as unknown as BookingRow[]);
    } catch (err) {
      console.error('Host dashboard fetch error:', err);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => { fetchData(); }, [fetchData]);

  /* ---- Save car (create or update) ---- */
  const handleSaveCar = async (formData: CarFormState) => {
    if (!user) return;
    const payload = {
      owner_id: user.id,
      make: formData.make,
      model: formData.model,
      year: parseInt(formData.year, 10) || new Date().getFullYear(),
      category: formData.category as CarRow['category'],
      transmission: formData.transmission as CarRow['transmission'],
      fuel_type: formData.fuel_type as CarRow['fuel_type'],
      seats: parseInt(formData.seats, 10) || 5,
      doors: parseInt(formData.doors, 10) || 4,
      color: formData.color || null,
      daily_rate: parseFloat(formData.daily_rate) || 0,
      city: formData.city || null,
      description: formData.description || null,
      features: formData.features.split(',').map((s) => s.trim()).filter(Boolean),
      images: formData.images.split(',').map((s) => s.trim()).filter(Boolean),
      status: 'pending' as const,
    };

    if (editingCar) {
      const { error } = await supabase.from('cars').update(payload).eq('id', editingCar.id).eq('owner_id', user.id);
      if (error) throw error;
    } else {
      const { error } = await supabase.from('cars').insert(payload);
      if (error) throw error;
    }
    await fetchData();
  };

  /* ---- Delete car ---- */
  const handleDeleteCar = async (carId: string) => {
    setActionLoading(true);
    try {
      const { error } = await supabase.from('cars').delete().eq('id', carId).eq('owner_id', user!.id);
      if (!error) {
        setCars((prev) => prev.filter((c) => c.id !== carId));
        setDeleteConfirm(null);
      }
    } catch (err) { console.error('Delete car error:', err); }
    finally { setActionLoading(false); }
  };

  /* ---- Update booking status ---- */
  const handleBookingAction = async (bookingId: string, status: 'confirmed' | 'rejected') => {
    setActionLoading(true);
    try {
      const { error } = await supabase.from('bookings').update({ status }).eq('id', bookingId);
      if (!error) setBookings((prev) => prev.map((b) => (b.id === bookingId ? { ...b, status } : b)));
    } catch (err) { console.error('Booking action error:', err); }
    finally { setActionLoading(false); }
  };

  /* ---- Derived stats ---- */
  const totalCars = cars.length;
  const activeListings = cars.filter((c) => c.status === 'active').length;
  const totalBookings = bookings.length;
  const totalEarnings = bookings.filter((b) => b.status === 'completed').reduce((sum, b) => sum + b.total_price, 0);

  /* ---- Earnings by month ---- */
  const monthlyEarnings = bookings
    .filter((b) => b.status === 'completed' || b.status === 'active')
    .reduce<Record<string, number>>((acc, b) => {
      const month = new Date(b.start_date).toLocaleDateString(undefined, { month: 'short' });
      acc[month] = (acc[month] || 0) + b.total_price;
      return acc;
    }, {});
  const maxEarning = Math.max(...Object.values(monthlyEarnings), 1);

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
        <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-heading text-3xl font-bold text-ink dark:text-white">
              {t('dashboard.welcome')}, {profile?.full_name || 'Host'} 👋
            </h1>
            <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">Owner Dashboard</p>
          </div>
          <button onClick={() => { setEditingCar(null); setModalOpen(true); }} className="btn-primary">
            <Plus className="h-4 w-4" /> {t('dashboard.addCar')}
          </button>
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
                      <StatCard icon={Car} label={t('dashboard.totalCars')} value={totalCars} color="bg-secondary-100 text-secondary-600 dark:bg-secondary-900/30 dark:text-secondary-400" />
                      <StatCard icon={CheckCircle2} label="Active Listings" value={activeListings} color="bg-accent-100 text-accent-600 dark:bg-accent-900/30 dark:text-accent-400" />
                      <StatCard icon={CalendarCheck} label={t('dashboard.totalBookings')} value={totalBookings} color="bg-primary-100 text-primary-700 dark:bg-slate-700 dark:text-slate-200" />
                      <StatCard icon={DollarSign} label={t('dashboard.totalEarnings')} value={`${totalEarnings.toLocaleString()} ${t('common.currency')}`} color="bg-warning-100 text-warning-700 dark:bg-warning-900/30 dark:text-warning-400" />
                    </div>

                    {/* Recent bookings */}
                    <div className="card p-6">
                      <h2 className="font-heading text-lg font-bold text-ink dark:text-white mb-4">Recent Bookings</h2>
                      {loading ? (
                        <div className="space-y-3">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-16" />)}</div>
                      ) : bookings.length === 0 ? (
                        <EmptyState icon={<CalendarCheck className="h-8 w-8" />} title={t('common.noResults')} description="No bookings yet." />
                      ) : (
                        <div className="space-y-3">
                          {bookings.slice(0, 5).map((b) => (
                            <div key={b.id} className="flex items-center gap-4 rounded-2xl border border-gray-100 p-3 dark:border-slate-700">
                              <img src={b.car?.images?.[0] || 'https://images.pexels.com/photos/3802510/pexels-photo-3802510.jpeg?auto=compress&cs=tinysrgb&w=200'} alt="" className="h-10 w-10 rounded-xl object-cover" />
                              <div className="flex-1 min-w-0">
                                <p className="truncate text-sm font-semibold text-ink dark:text-white">{b.car ? `${b.car.make} ${b.car.model}` : 'Car'}</p>
                                <p className="text-xs text-gray-500 dark:text-slate-400">{formatDate(b.start_date)} · {b.renter?.full_name || 'Renter'}</p>
                              </div>
                              <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_STYLES[b.status]}`}>{t(`booking.status.${b.status}`)}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* ---------- My Cars ---------- */}
                {activeTab === 'cars' && (
                  <div>
                    <div className="mb-4 flex items-center justify-between">
                      <h2 className="font-heading text-xl font-bold text-ink dark:text-white">{t('dashboard.manageCars')}</h2>
                      <button onClick={() => { setEditingCar(null); setModalOpen(true); }} className="btn-primary !px-4 !py-2.5 text-xs">
                        <Plus className="h-4 w-4" /> {t('dashboard.addCar')}
                      </button>
                    </div>
                    {loading ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                        {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-64" />)}
                      </div>
                    ) : cars.length === 0 ? (
                      <EmptyState icon={<Car className="h-8 w-8" />} title={t('common.noResults')} description="You haven't added any cars yet." action={<button onClick={() => { setEditingCar(null); setModalOpen(true); }} className="btn-primary">{t('dashboard.addCar')}</button>} />
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                        {cars.map((car) => (
                          <motion.div key={car.id} layout className="card overflow-hidden">
                            <div className="relative h-40 overflow-hidden bg-gray-100 dark:bg-slate-800">
                              <img src={car.images?.[0] || 'https://images.pexels.com/photos/3802510/pexels-photo-3802510.jpeg?auto=compress&cs=tinysrgb&w=600'} alt={`${car.make} ${car.model}`} className="h-full w-full object-cover" />
                              <span className={`absolute top-3 left-3 rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_STYLES[car.status]}`}>{car.status}</span>
                            </div>
                            <div className="p-4">
                              <h3 className="font-heading text-sm font-bold text-ink dark:text-white">{car.make} {car.model}</h3>
                              <p className="text-xs text-gray-500 dark:text-slate-400">{car.year} · {car.city || '—'}</p>
                              <p className="mt-2 font-heading text-lg font-bold text-primary-900 dark:text-white">{car.daily_rate.toLocaleString()} <span className="text-xs font-normal text-gray-500">{t('common.currency')}</span></p>
                              <div className="mt-4 flex gap-2">
                                <button onClick={() => { setEditingCar(car); setModalOpen(true); }} className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-gray-200 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-700">
                                  <Pencil className="h-3.5 w-3.5" /> {t('common.edit')}
                                </button>
                                <button onClick={() => setDeleteConfirm(car.id)} className="flex items-center justify-center rounded-xl border border-error-200 px-3 py-2 text-xs font-semibold text-error-600 hover:bg-error-50 dark:border-error-900/50 dark:text-error-400 dark:hover:bg-error-900/20">
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>
                          </motion.div>
                        ))}
                      </div>
                    )}

                    {/* Delete confirmation */}
                    <AnimatePresence>
                      {deleteConfirm && (
                        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setDeleteConfirm(null)}>
                          <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} className="card max-w-sm p-6" onClick={(e) => e.stopPropagation()}>
                            <div className="flex justify-center mb-4"><div className="flex h-14 w-14 items-center justify-center rounded-full bg-error-100 text-error-600 dark:bg-error-900/30"><AlertTriangle className="h-7 w-7" /></div></div>
                            <h3 className="text-center font-heading text-lg font-bold text-ink dark:text-white">Delete this car?</h3>
                            <p className="mt-2 text-center text-sm text-gray-500 dark:text-slate-400">This action cannot be undone.</p>
                            <div className="mt-6 flex gap-3">
                              <button onClick={() => setDeleteConfirm(null)} className="btn-ghost flex-1">{t('common.cancel')}</button>
                              <button onClick={() => handleDeleteCar(deleteConfirm)} disabled={actionLoading} className="flex-1 inline-flex items-center justify-center gap-2 rounded-2xl bg-error-600 px-6 py-3.5 text-sm font-semibold text-white hover:bg-error-700 disabled:opacity-50">
                                {actionLoading ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" /> : <Trash2 className="h-4 w-4" />} {t('common.delete')}
                              </button>
                            </div>
                          </motion.div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                )}

                {/* ---------- Bookings ---------- */}
                {activeTab === 'bookings' && (
                  <div>
                    <h2 className="font-heading text-xl font-bold text-ink dark:text-white mb-4">{t('dashboard.manageBookings')}</h2>
                    {loading ? (
                      <div className="space-y-4">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-32" />)}</div>
                    ) : bookings.length === 0 ? (
                      <EmptyState icon={<CalendarCheck className="h-8 w-8" />} title={t('common.noResults')} description="No booking requests yet." />
                    ) : (
                      <div className="space-y-4">
                        {bookings.map((b) => (
                          <motion.div key={b.id} layout className="card p-5">
                            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                              <img src={b.car?.images?.[0] || 'https://images.pexels.com/photos/3802510/pexels-photo-3802510.jpeg?auto=compress&cs=tinysrgb&w=200'} alt="" className="h-16 w-16 rounded-xl object-cover" />
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2">
                                  <h3 className="font-heading text-sm font-bold text-ink dark:text-white">{b.car ? `${b.car.make} ${b.car.model}` : 'Car'}</h3>
                                  <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${STATUS_STYLES[b.status]}`}>{t(`booking.status.${b.status}`)}</span>
                                </div>
                                <p className="mt-1 text-xs text-gray-500 dark:text-slate-400">{b.renter?.full_name || 'Renter'} · {formatDate(b.start_date)} → {formatDate(b.end_date)}</p>
                                <p className="mt-1 text-sm font-semibold text-primary-900 dark:text-white">{b.total_price.toLocaleString()} {t('common.currency')}</p>
                              </div>
                              {b.status === 'pending' && (
                                <div className="flex gap-2">
                                  <button onClick={() => handleBookingAction(b.id, 'confirmed')} disabled={actionLoading}
                                    className="inline-flex items-center gap-1.5 rounded-xl bg-accent-600 px-4 py-2 text-xs font-semibold text-white hover:bg-accent-700 disabled:opacity-50">
                                    <Check className="h-3.5 w-3.5" /> Accept
                                  </button>
                                  <button onClick={() => handleBookingAction(b.id, 'rejected')} disabled={actionLoading}
                                    className="inline-flex items-center gap-1.5 rounded-xl bg-error-600 px-4 py-2 text-xs font-semibold text-white hover:bg-error-700 disabled:opacity-50">
                                    <X className="h-3.5 w-3.5" /> Reject
                                  </button>
                                </div>
                              )}
                            </div>
                          </motion.div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* ---------- Earnings ---------- */}
                {activeTab === 'earnings' && (
                  <div className="space-y-6">
                    <h2 className="font-heading text-xl font-bold text-ink dark:text-white">{t('dashboard.totalEarnings')}</h2>
                    <div className="card p-6">
                      <div className="mb-6 flex items-center justify-between">
                        <div>
                          <p className="text-xs font-medium text-gray-500 dark:text-slate-400">Total Earnings</p>
                          <p className="mt-1 font-heading text-3xl font-bold text-ink dark:text-white">{totalEarnings.toLocaleString()} <span className="text-base font-normal text-gray-500">{t('common.currency')}</span></p>
                        </div>
                        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-accent-100 text-accent-600 dark:bg-accent-900/30 dark:text-accent-400"><DollarSign className="h-6 w-6" /></div>
                      </div>
                      {/* Bar chart */}
                      {Object.keys(monthlyEarnings).length === 0 ? (
                        <EmptyState icon={<DollarSign className="h-8 w-8" />} title={t('common.noResults')} description="No earnings data yet." />
                      ) : (
                        <div className="flex items-end gap-3 h-48">
                          {Object.entries(monthlyEarnings).map(([month, amount]) => (
                            <div key={month} className="flex flex-1 flex-col items-center gap-2">
                              <div className="w-full rounded-t-lg bg-gradient-to-t from-secondary-600 to-secondary-400 transition-all" style={{ height: `${(amount / maxEarning) * 100}%` }} />
                              <span className="text-xs font-medium text-gray-500 dark:text-slate-400">{month}</span>
                              <span className="text-xs font-bold text-ink dark:text-white">{(amount / 1000).toFixed(0)}k</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* ---------- Analytics ---------- */}
                {activeTab === 'analytics' && (
                  <div className="space-y-6">
                    <h2 className="font-heading text-xl font-bold text-ink dark:text-white">{t('dashboard.analytics')}</h2>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                      <StatCard icon={Eye} label="Total Car Views" value="—" color="bg-secondary-100 text-secondary-600 dark:bg-secondary-900/30 dark:text-secondary-400" />
                      <StatCard icon={TrendingUp} label="Booking Rate" value={`${totalCars > 0 ? Math.round((totalBookings / totalCars) * 100) : 0}%`} color="bg-accent-100 text-accent-600 dark:bg-accent-900/30 dark:text-accent-400" />
                      <StatCard icon={Clock} label="Avg. Response Time" value="—" color="bg-warning-100 text-warning-700 dark:bg-warning-900/30 dark:text-warning-400" />
                    </div>
                    <div className="card p-6">
                      <h3 className="font-heading text-base font-bold text-ink dark:text-white mb-4">Cars Performance</h3>
                      {loading ? (
                        <div className="space-y-3">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-12" />)}</div>
                      ) : cars.length === 0 ? (
                        <EmptyState icon={<BarChart3 className="h-8 w-8" />} title={t('common.noResults')} description="Add cars to see analytics." />
                      ) : (
                        <div className="space-y-3">
                          {cars.map((car) => {
                            const carBookings = bookings.filter((b) => b.car_id === car.id).length;
                            const carEarnings = bookings.filter((b) => b.car_id === car.id && (b.status === 'completed' || b.status === 'active')).reduce((s, b) => s + b.total_price, 0);
                            return (
                              <div key={car.id} className="flex items-center gap-4 rounded-2xl border border-gray-100 p-3 dark:border-slate-700">
                                <img src={car.images?.[0] || 'https://images.pexels.com/photos/3802510/pexels-photo-3802510.jpeg?auto=compress&cs=tinysrgb&w=100'} alt="" className="h-10 w-10 rounded-lg object-cover" />
                                <div className="flex-1 min-w-0">
                                  <p className="truncate text-sm font-semibold text-ink dark:text-white">{car.make} {car.model}</p>
                                  <p className="text-xs text-gray-500 dark:text-slate-400">{carBookings} bookings · {carEarnings.toLocaleString()} {t('common.currency')}</p>
                                </div>
                                <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_STYLES[car.status]}`}>{car.status}</span>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* ---------- Settings ---------- */}
                {activeTab === 'settings' && (
                  <div>
                    <h2 className="font-heading text-xl font-bold text-ink dark:text-white mb-4">{t('dashboard.settings')}</h2>
                    <div className="card p-6">
                      <div className="flex flex-col items-start gap-4">
                        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-secondary-100 text-secondary-600 dark:bg-secondary-900/30 dark:text-secondary-400"><SettingsIcon className="h-8 w-8" /></div>
                        <div>
                          <h3 className="font-heading text-base font-bold text-ink dark:text-white">{t('dashboard.settings')}</h3>
                          <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">Manage your account settings.</p>
                        </div>
                        <Link to="/settings" className="btn-primary">{t('dashboard.settings')} <ArrowRight className="h-4 w-4" /></Link>
                      </div>
                    </div>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>

      <CarModal open={modalOpen} onClose={() => setModalOpen(false)} onSave={handleSaveCar} editing={editingCar} />
    </div>
  );
}
