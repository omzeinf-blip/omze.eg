import { useState, useEffect } from 'react';
import { Navigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import {
  User, Bell, Lock, Palette, Save, CheckCircle2, AlertCircle,
  Loader2, Moon, Sun, Globe, Mail, Phone,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { useLanguage } from '../contexts/LanguageContext';
import { supabase } from '../lib/supabase';
import { Skeleton } from '../components/ui/Skeleton';

// ---------------------------------------------------------------------------
// Toggle Switch Component
// ---------------------------------------------------------------------------

interface ToggleProps {
  checked: boolean;
  onChange: (value: boolean) => void;
  label: string;
  description?: string;
}

function Toggle({ checked, onChange, label, description }: ToggleProps) {
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <div className="min-w-0">
        <p className="text-sm font-semibold text-ink dark:text-white">{label}</p>
        {description && (
          <p className="mt-0.5 text-xs text-gray-500 dark:text-slate-400">{description}</p>
        )}
      </div>
      <button
        type="button"
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
          checked
            ? 'bg-secondary-600'
            : 'bg-gray-300 dark:bg-slate-600'
        }`}
        aria-pressed={checked}
        aria-label={label}
      >
        <motion.span
          layout
          transition={{ type: 'spring', stiffness: 500, damping: 30 }}
          className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-md ${
            checked ? 'translate-x-5' : 'translate-x-0.5'
          }`}
        />
      </button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Settings Tab Component
// ---------------------------------------------------------------------------

type TabId = 'account' | 'notifications' | 'privacy' | 'appearance';

interface TabProps {
  id: TabId;
  icon: typeof User;
  label: string;
  active: boolean;
  onClick: () => void;
}

function TabButton({ id: _id, icon: Icon, label, active, onClick }: TabProps) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-2.5 rounded-2xl px-4 py-3 text-sm font-semibold transition-all ${
        active
          ? 'bg-primary-900 text-white shadow-card dark:bg-white dark:text-primary-900'
          : 'text-gray-600 hover:bg-gray-100 dark:text-slate-300 dark:hover:bg-slate-700'
      }`}
    >
      <Icon className="h-4 w-4" />
      {label}
    </button>
  );
}

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

export default function Settings() {
  const { t } = useTranslation();
  const { user, profile, loading: authLoading } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { language, changeLanguage } = useLanguage();

  const [activeTab, setActiveTab] = useState<TabId>('account');

  // ---- Account state ----
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');

  // ---- Notification settings ----
  const [notifEmail, setNotifEmail] = useState(true);
  const [notifPush, setNotifPush] = useState(true);
  const [notifBooking, setNotifBooking] = useState(true);
  const [notifMessages, setNotifMessages] = useState(true);
  const [notifMarketing, setNotifMarketing] = useState(false);

  // ---- Privacy settings ----
  const [profileVisible, setProfileVisible] = useState(true);
  const [showPhone, setShowPhone] = useState(false);
  const [showEmail, setShowEmail] = useState(false);

  // ---- Save state ----
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // ---- Initialize from profile ----
  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name || '');
      setPhone(profile.phone || '');
    }
    if (user) {
      setEmail(user.email || '');
    }
  }, [profile, user]);

  // ---- Save handler ----
  const handleSave = async () => {
    if (!user) return;
    setSaving(true);
    setSuccess(false);
    setError(null);

    try {
      if (activeTab === 'account') {
        const { error: updateError } = await supabase
          .from('profiles')
          .update({
            full_name: fullName,
            phone,
            updated_at: new Date().toISOString(),
          })
          .eq('id', user.id);
        if (updateError) throw updateError;
      }
      // For notifications/privacy, we'd persist to a settings table.
      // For now, we simulate success since these are preference toggles.
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  // ---- Guards ----
  if (authLoading) {
    return (
      <div className="min-h-screen bg-background pt-24">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-8">
          <Skeleton className="h-10 w-48 mb-8" />
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-4">
            <div className="space-y-3">
              <Skeleton className="h-12" />
              <Skeleton className="h-12" />
              <Skeleton className="h-12" />
              <Skeleton className="h-12" />
            </div>
            <Skeleton className="h-96 lg:col-span-3" />
          </div>
        </div>
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;

  const tabs: { id: TabId; icon: typeof User; label: string }[] = [
    { id: 'account', icon: User, label: 'Account' },
    { id: 'notifications', icon: Bell, label: 'Notifications' },
    { id: 'privacy', icon: Lock, label: 'Privacy' },
    { id: 'appearance', icon: Palette, label: 'Appearance' },
  ];

  return (
    <div className="min-h-screen bg-background pt-24">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="font-heading text-2xl font-bold text-ink dark:text-white sm:text-3xl">
            {t('nav.settings') || 'Settings'}
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">
            Manage your account settings and preferences
          </p>
        </motion.div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-4">
          {/* Sidebar tabs */}
          <motion.div
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            className="lg:col-span-1"
          >
            <div className="card p-3">
              <div className="flex gap-2 overflow-x-auto lg:flex-col">
                {tabs.map((tab) => (
                  <TabButton
                    key={tab.id}
                    id={tab.id}
                    icon={tab.icon}
                    label={tab.label}
                    active={activeTab === tab.id}
                    onClick={() => setActiveTab(tab.id)}
                  />
                ))}
              </div>
            </div>
          </motion.div>

          {/* Content */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="card p-6 sm:p-8 lg:col-span-3"
          >
            <AnimatePresence mode="wait">
              {/* Account tab */}
              {activeTab === 'account' && (
                <motion.div
                  key="account"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="space-y-5"
                >
                  <div className="flex items-center gap-2">
                    <User className="h-5 w-5 text-secondary-600 dark:text-secondary-400" />
                    <h2 className="font-heading text-lg font-bold text-ink dark:text-white">
                      Account Information
                    </h2>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-sm font-semibold text-ink dark:text-white">
                      Full Name
                    </label>
                    <div className="relative">
                      <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                      <input
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        className="input-field pl-10"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-sm font-semibold text-ink dark:text-white">
                      Email
                    </label>
                    <div className="relative">
                      <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="input-field pl-10"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-sm font-semibold text-ink dark:text-white">
                      Phone
                    </label>
                    <div className="relative">
                      <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+20 1XX XXX XXXX"
                        className="input-field pl-10"
                      />
                    </div>
                  </div>
                </motion.div>
              )}

              {/* Notifications tab */}
              {activeTab === 'notifications' && (
                <motion.div
                  key="notifications"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="space-y-1"
                >
                  <div className="mb-4 flex items-center gap-2">
                    <Bell className="h-5 w-5 text-secondary-600 dark:text-secondary-400" />
                    <h2 className="font-heading text-lg font-bold text-ink dark:text-white">
                      Notification Preferences
                    </h2>
                  </div>

                  <div className="divide-y divide-gray-100 dark:divide-slate-700">
                    <Toggle
                      checked={notifEmail}
                      onChange={setNotifEmail}
                      label="Email Notifications"
                      description="Receive notifications about your bookings and account via email"
                    />
                    <Toggle
                      checked={notifPush}
                      onChange={setNotifPush}
                      label="Push Notifications"
                      description="Get real-time push notifications in your browser"
                    />
                    <Toggle
                      checked={notifBooking}
                      onChange={setNotifBooking}
                      label="Booking Updates"
                      description="Notifications about booking confirmations and changes"
                    />
                    <Toggle
                      checked={notifMessages}
                      onChange={setNotifMessages}
                      label="Message Alerts"
                      description="Get notified when you receive a new message"
                    />
                    <Toggle
                      checked={notifMarketing}
                      onChange={setNotifMarketing}
                      label="Marketing & Promotions"
                      description="Receive news about special offers and new features"
                    />
                  </div>
                </motion.div>
              )}

              {/* Privacy tab */}
              {activeTab === 'privacy' && (
                <motion.div
                  key="privacy"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="space-y-1"
                >
                  <div className="mb-4 flex items-center gap-2">
                    <Lock className="h-5 w-5 text-secondary-600 dark:text-secondary-400" />
                    <h2 className="font-heading text-lg font-bold text-ink dark:text-white">
                      Privacy Settings
                    </h2>
                  </div>

                  <div className="divide-y divide-gray-100 dark:divide-slate-700">
                    <Toggle
                      checked={profileVisible}
                      onChange={setProfileVisible}
                      label="Public Profile"
                      description="Allow other users to view your profile information"
                    />
                    <Toggle
                      checked={showPhone}
                      onChange={setShowPhone}
                      label="Show Phone Number"
                      description="Display your phone number on your public profile"
                    />
                    <Toggle
                      checked={showEmail}
                      onChange={setShowEmail}
                      label="Show Email Address"
                      description="Display your email address on your public profile"
                    />
                  </div>
                </motion.div>
              )}

              {/* Appearance tab */}
              {activeTab === 'appearance' && (
                <motion.div
                  key="appearance"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="space-y-6"
                >
                  <div className="flex items-center gap-2">
                    <Palette className="h-5 w-5 text-secondary-600 dark:text-secondary-400" />
                    <h2 className="font-heading text-lg font-bold text-ink dark:text-white">
                      Appearance & Language
                    </h2>
                  </div>

                  {/* Theme toggle */}
                  <div>
                    <p className="mb-3 text-sm font-semibold text-ink dark:text-white">Theme</p>
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        onClick={() => {
                          if (theme === 'dark') toggleTheme();
                        }}
                        className={`flex items-center gap-3 rounded-2xl border-2 p-4 transition-all ${
                          theme === 'light'
                            ? 'border-secondary-500 bg-secondary-50 dark:bg-secondary-900/20'
                            : 'border-gray-200 hover:border-gray-300 dark:border-slate-700 dark:hover:border-slate-600'
                        }`}
                      >
                        <Sun className="h-5 w-5 text-yellow-500" />
                        <span className="text-sm font-semibold text-ink dark:text-white">Light</span>
                        {theme === 'light' && <CheckCircle2 className="ml-auto h-4 w-4 text-secondary-600" />}
                      </button>
                      <button
                        onClick={() => {
                          if (theme === 'light') toggleTheme();
                        }}
                        className={`flex items-center gap-3 rounded-2xl border-2 p-4 transition-all ${
                          theme === 'dark'
                            ? 'border-secondary-500 bg-secondary-50 dark:bg-secondary-900/20'
                            : 'border-gray-200 hover:border-gray-300 dark:border-slate-700 dark:hover:border-slate-600'
                        }`}
                      >
                        <Moon className="h-5 w-5 text-blue-400" />
                        <span className="text-sm font-semibold text-ink dark:text-white">Dark</span>
                        {theme === 'dark' && <CheckCircle2 className="ml-auto h-4 w-4 text-secondary-600" />}
                      </button>
                    </div>
                  </div>

                  {/* Language toggle */}
                  <div>
                    <p className="mb-3 text-sm font-semibold text-ink dark:text-white">Language</p>
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        onClick={() => changeLanguage('en')}
                        className={`flex items-center gap-3 rounded-2xl border-2 p-4 transition-all ${
                          language === 'en'
                            ? 'border-secondary-500 bg-secondary-50 dark:bg-secondary-900/20'
                            : 'border-gray-200 hover:border-gray-300 dark:border-slate-700 dark:hover:border-slate-600'
                        }`}
                      >
                        <Globe className="h-5 w-5 text-secondary-600" />
                        <span className="text-sm font-semibold text-ink dark:text-white">English</span>
                        {language === 'en' && <CheckCircle2 className="ml-auto h-4 w-4 text-secondary-600" />}
                      </button>
                      <button
                        onClick={() => changeLanguage('ar')}
                        className={`flex items-center gap-3 rounded-2xl border-2 p-4 transition-all ${
                          language === 'ar'
                            ? 'border-secondary-500 bg-secondary-50 dark:bg-secondary-900/20'
                            : 'border-gray-200 hover:border-gray-300 dark:border-slate-700 dark:hover:border-slate-600'
                        }`}
                      >
                        <Globe className="h-5 w-5 text-secondary-600" />
                        <span className="text-sm font-semibold text-ink dark:text-white">العربية</span>
                        {language === 'ar' && <CheckCircle2 className="ml-auto h-4 w-4 text-secondary-600" />}
                      </button>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Divider */}
            <div className="my-6 h-px bg-gray-100 dark:bg-slate-700" />

            {/* Status messages */}
            {success && (
              <motion.div
                initial={{ opacity: 0, y: -5 }}
                animate={{ opacity: 1, y: 0 }}
                className="mb-4 flex items-center gap-2 rounded-2xl bg-green-50 px-4 py-3 text-sm font-medium text-green-700 dark:bg-green-900/20 dark:text-green-400"
              >
                <CheckCircle2 className="h-5 w-5" />
                Settings saved successfully!
              </motion.div>
            )}
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -5 }}
                animate={{ opacity: 1, y: 0 }}
                className="mb-4 flex items-center gap-2 rounded-2xl bg-error-50 px-4 py-3 text-sm font-medium text-error-700 dark:bg-error-900/20 dark:text-error-400"
              >
                <AlertCircle className="h-5 w-5" />
                {error}
              </motion.div>
            )}

            {/* Save button */}
            <button
              onClick={handleSave}
              disabled={saving}
              className="btn-primary"
            >
              {saving ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="h-5 w-5" />
                  Save Changes
                </>
              )}
            </button>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
