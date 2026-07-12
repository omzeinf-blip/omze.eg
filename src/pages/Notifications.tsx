import { useEffect, useState, useCallback } from 'react';
import { Navigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import {
  Bell, BellOff, CheckCheck, Check, Info, AlertTriangle,
  MessageSquare, Calendar, CreditCard, Award, Trash2,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { Skeleton } from '../components/ui/Skeleton';
import { EmptyState } from '../components/ui/States';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface NotificationRow {
  id: string;
  user_id: string;
  type: string;
  title: string;
  body: string | null;
  data: Record<string, unknown>;
  is_read: boolean;
  created_at: string;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const sec = Math.floor(diff / 1000);
  const min = Math.floor(sec / 60);
  const hr = Math.floor(min / 60);
  const day = Math.floor(hr / 24);
  if (day > 7) return new Date(iso).toLocaleDateString([], { month: 'short', day: 'numeric' });
  if (day > 0) return `${day}d ago`;
  if (hr > 0) return `${hr}h ago`;
  if (min > 0) return `${min}m ago`;
  return 'Just now';
}

const NOTIF_ICONS: Record<string, typeof Bell> = {
  booking: Calendar,
  message: MessageSquare,
  payment: CreditCard,
  system: Info,
  alert: AlertTriangle,
  achievement: Award,
};

const NOTIF_COLORS: Record<string, string> = {
  booking: 'bg-secondary-100 text-secondary-600 dark:bg-secondary-900/30 dark:text-secondary-400',
  message: 'bg-primary-100 text-primary-700 dark:bg-primary-900/30 dark:text-primary-300',
  payment: 'bg-accent-100 text-accent-600 dark:bg-accent-900/30 dark:text-accent-400',
  system: 'bg-gray-100 text-gray-600 dark:bg-slate-700 dark:text-slate-300',
  alert: 'bg-error-100 text-error-600 dark:bg-error-900/30 dark:text-error-400',
  achievement: 'bg-yellow-100 text-yellow-600 dark:bg-yellow-900/30 dark:text-yellow-400',
};

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

export default function Notifications() {
  const { t } = useTranslation();
  const { user, loading: authLoading } = useAuth();

  const [notifications, setNotifications] = useState<NotificationRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'unread'>('all');

  const fetchNotifications = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    const { data } = await supabase
      .from('notifications')
      .select('id, user_id, type, title, body, data, is_read, created_at')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });
    setNotifications((data as NotificationRow[]) || []);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  // ---- Realtime ----
  useEffect(() => {
    if (!user) return;
    const channel = supabase
      .channel('notifications-realtime')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'notifications', filter: `user_id=eq.${user.id}` },
        (payload) => {
          setNotifications((prev) => [payload.new as NotificationRow, ...prev]);
        }
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);

  // ---- Actions ----
  const markAsRead = async (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
    );
    await supabase.from('notifications').update({ is_read: true }).eq('id', id);
  };

  const markAllAsRead = async () => {
    if (!user) return;
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('user_id', user.id)
      .eq('is_read', false);
  };

  const deleteNotification = async (id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
    await supabase.from('notifications').delete().eq('id', id);
  };

  // ---- Derived ----
  const unreadCount = notifications.filter((n) => !n.is_read).length;
  const displayed =
    filter === 'unread'
      ? notifications.filter((n) => !n.is_read)
      : notifications;

  // ---- Guards ----
  if (authLoading) {
    return (
      <div className="min-h-screen bg-background pt-24">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 py-8">
          <Skeleton className="h-10 w-48 mb-6" />
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-20 w-full" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;

  return (
    <div className="min-h-screen bg-background pt-24">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <div>
            <h1 className="font-heading text-2xl font-bold text-ink dark:text-white sm:text-3xl">
              {t('nav.notifications') || 'Notifications'}
            </h1>
            <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">
              {unreadCount > 0
                ? `You have ${unreadCount} unread ${unreadCount === 1 ? 'notification' : 'notifications'}`
                : 'You are all caught up'}
            </p>
          </div>
          {unreadCount > 0 && (
            <button
              onClick={markAllAsRead}
              className="btn-ghost !px-4 !py-2.5 text-xs"
            >
              <CheckCheck className="h-4 w-4" />
              Mark all as read
            </button>
          )}
        </motion.div>

        {/* Filter tabs */}
        <div className="mb-6 flex gap-2">
          <button
            onClick={() => setFilter('all')}
            className={`rounded-2xl px-4 py-2 text-sm font-semibold transition-colors ${
              filter === 'all'
                ? 'bg-primary-900 text-white dark:bg-white dark:text-primary-900'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
            }`}
          >
            All ({notifications.length})
          </button>
          <button
            onClick={() => setFilter('unread')}
            className={`rounded-2xl px-4 py-2 text-sm font-semibold transition-colors ${
              filter === 'unread'
                ? 'bg-primary-900 text-white dark:bg-white dark:text-primary-900'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
            }`}
          >
            Unread ({unreadCount})
          </button>
        </div>

        {/* List */}
        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-20 w-full" />
            ))}
          </div>
        ) : displayed.length === 0 ? (
          <div className="card">
            <EmptyState
              icon={filter === 'unread' ? <BellOff className="h-8 w-8" /> : <Bell className="h-8 w-8" />}
              title={filter === 'unread' ? 'No unread notifications' : 'No notifications yet'}
              description={
                filter === 'unread'
                  ? 'You have read all your notifications.'
                  : 'When you receive notifications, they will appear here.'
              }
              action={
                <Link to="/search" className="btn-primary">
                  Browse cars
                </Link>
              }
            />
          </div>
        ) : (
          <div className="space-y-3">
            {displayed.map((notif, idx) => {
              const Icon = NOTIF_ICONS[notif.type] || Bell;
              const colorClass = NOTIF_COLORS[notif.type] || NOTIF_COLORS.system;
              return (
                <motion.div
                  key={notif.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: Math.min(idx * 0.03, 0.3) }}
                  className={`card p-4 transition-all ${
                    !notif.is_read
                      ? 'ring-2 ring-secondary-500/20 dark:ring-secondary-500/30'
                      : ''
                  }`}
                >
                  <div className="flex items-start gap-4">
                    <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${colorClass}`}>
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-heading text-sm font-bold text-ink dark:text-white">
                            {notif.title}
                          </p>
                          {notif.body && (
                            <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">
                              {notif.body}
                            </p>
                          )}
                          <p className="mt-1.5 text-xs text-gray-400 dark:text-slate-500">
                            {timeAgo(notif.created_at)}
                          </p>
                        </div>
                        {!notif.is_read && (
                          <span className="mt-1.5 flex h-2.5 w-2.5 shrink-0 rounded-full bg-secondary-500" />
                        )}
                      </div>
                      <div className="mt-3 flex items-center gap-2">
                        {!notif.is_read && (
                          <button
                            onClick={() => markAsRead(notif.id)}
                            className="inline-flex items-center gap-1 rounded-lg bg-gray-100 px-3 py-1.5 text-xs font-semibold text-gray-600 transition-colors hover:bg-gray-200 dark:bg-slate-700 dark:text-slate-300 dark:hover:bg-slate-600"
                          >
                            <Check className="h-3.5 w-3.5" />
                            Mark as read
                          </button>
                        )}
                        <button
                          onClick={() => deleteNotification(notif.id)}
                          className="inline-flex items-center gap-1 rounded-lg bg-gray-100 px-3 py-1.5 text-xs font-semibold text-gray-500 transition-colors hover:bg-error-50 hover:text-error-600 dark:bg-slate-700 dark:text-slate-400 dark:hover:bg-error-900/20 dark:hover:text-error-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
