import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Menu, X, Bell, Heart, User, ChevronDown, LogOut, Settings,
  LayoutDashboard, Moon, Sun, Globe, MessageSquare,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { Logo } from '../ui/Logo';
import { Button } from '../ui/Button';

export function Navbar() {
  const { t } = useTranslation();
  const { user, profile, signOut } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { language, changeLanguage, isRTL } = useLanguage();
  const location = useLocation();
  const navigate = useNavigate();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [langMenuOpen, setLangMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setUserMenuOpen(false);
    setLangMenuOpen(false);
  }, [location.pathname]);

  const isHome = location.pathname === '/';
  const navTransparent = isHome && !scrolled;

  const navLinks = [
    { to: '/search', label: t('nav.search') },
    { to: '/categories', label: t('nav.categories') },
    { to: '/how-it-works', label: t('nav.howItWorks') },
    { to: '/about', label: t('nav.about') },
    { to: '/contact', label: t('nav.contact') },
  ];

  const dashboardLink = profile?.role === 'owner' ? '/host' : profile?.role === 'admin' ? '/admin' : '/dashboard';

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        navTransparent
          ? 'bg-transparent'
          : 'glass-strong shadow-soft border-b border-gray-200/50 dark:border-slate-800/50'
      }`}
    >
      <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-4">
          <div className="flex items-center gap-8">
            <Logo light={navTransparent} />
            <div className="hidden lg:flex items-center gap-6">
              {navLinks.map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  className={`nav-link ${navTransparent ? '!text-white/90 hover:!text-white' : ''}`}
                >
                  {link.label}
                </Link>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setLangMenuOpen(!langMenuOpen)}
              className="relative flex h-10 w-10 items-center justify-center rounded-xl text-primary-700 transition-colors hover:bg-gray-100 dark:text-slate-300 dark:hover:bg-slate-800"
              aria-label="Language"
            >
              <Globe className="h-5 w-5" />
              <AnimatePresence>
                {langMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 8 }}
                    className={`absolute top-full ${isRTL ? 'left-0' : 'right-0'} mt-2 w-36 rounded-2xl border border-gray-200 bg-white p-1.5 shadow-float dark:border-slate-700 dark:bg-slate-800`}
                  >
                    <button
                      onClick={() => { changeLanguage('ar'); setLangMenuOpen(false); }}
                      className={`flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm transition-colors hover:bg-gray-100 dark:hover:bg-slate-700 ${language === 'ar' ? 'text-secondary-600 font-semibold' : 'text-gray-700 dark:text-slate-300'}`}
                    >
                      العربية
                    </button>
                    <button
                      onClick={() => { changeLanguage('en'); setLangMenuOpen(false); }}
                      className={`flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm transition-colors hover:bg-gray-100 dark:hover:bg-slate-700 ${language === 'en' ? 'text-secondary-600 font-semibold' : 'text-gray-700 dark:text-slate-300'}`}
                    >
                      English
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </button>

            <button
              onClick={toggleTheme}
              className="flex h-10 w-10 items-center justify-center rounded-xl text-primary-700 transition-colors hover:bg-gray-100 dark:text-slate-300 dark:hover:bg-slate-800"
              aria-label="Toggle theme"
            >
              {theme === 'light' ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
            </button>

            {user && (
              <Link
                to="/favorites"
                className="hidden sm:flex h-10 w-10 items-center justify-center rounded-xl text-primary-700 transition-colors hover:bg-gray-100 dark:text-slate-300 dark:hover:bg-slate-800"
                aria-label={t('nav.favorites')}
              >
                <Heart className="h-5 w-5" />
              </Link>
            )}

            {user && (
              <Link
                to="/notifications"
                className="relative hidden sm:flex h-10 w-10 items-center justify-center rounded-xl text-primary-700 transition-colors hover:bg-gray-100 dark:text-slate-300 dark:hover:bg-slate-800"
                aria-label={t('nav.notifications')}
              >
                <Bell className="h-5 w-5" />
                <span className="absolute top-2 right-2 h-2 w-2 rounded-full bg-accent-500" />
              </Link>
            )}

            {user ? (
              <div className="relative">
                <button
                  onClick={() => setUserMenuOpen(!userMenuOpen)}
                  className="flex items-center gap-2 rounded-xl p-1 transition-colors hover:bg-gray-100 dark:hover:bg-slate-800"
                >
                  <div className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-secondary-500 to-primary-900 text-sm font-semibold text-white">
                    {profile?.avatar_url ? (
                      <img src={profile.avatar_url} alt="" className="h-full w-full object-cover" />
                    ) : (
                      profile?.full_name?.charAt(0).toUpperCase() || 'U'
                    )}
                  </div>
                  <ChevronDown className="hidden sm:block h-4 w-4 text-primary-600 dark:text-slate-400" />
                </button>
                <AnimatePresence>
                  {userMenuOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 8 }}
                      className={`absolute top-full ${isRTL ? 'left-0' : 'right-0'} mt-2 w-56 rounded-2xl border border-gray-200 bg-white p-1.5 shadow-float dark:border-slate-700 dark:bg-slate-800`}
                    >
                      <div className="px-3 py-2 border-b border-gray-100 dark:border-slate-700 mb-1">
                        <p className="text-sm font-semibold text-ink dark:text-white truncate">
                          {profile?.full_name || 'User'}
                        </p>
                        <p className="text-xs text-gray-500 dark:text-slate-400 truncate">{user.email}</p>
                      </div>
                      <Link to={dashboardLink} className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-gray-700 transition-colors hover:bg-gray-100 dark:text-slate-300 dark:hover:bg-slate-700">
                        <LayoutDashboard className="h-4 w-4" /> {t('nav.dashboard')}
                      </Link>
                      <Link to="/messages" className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-gray-700 transition-colors hover:bg-gray-100 dark:text-slate-300 dark:hover:bg-slate-700">
                        <MessageSquare className="h-4 w-4" /> {t('nav.messages')}
                      </Link>
                      <Link to="/favorites" className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-gray-700 transition-colors hover:bg-gray-100 dark:text-slate-300 dark:hover:bg-slate-700 sm:hidden">
                        <Heart className="h-4 w-4" /> {t('nav.favorites')}
                      </Link>
                      <Link to="/profile" className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-gray-700 transition-colors hover:bg-gray-100 dark:text-slate-300 dark:hover:bg-slate-700">
                        <User className="h-4 w-4" /> {t('nav.profile')}
                      </Link>
                      <Link to="/settings" className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-gray-700 transition-colors hover:bg-gray-100 dark:text-slate-300 dark:hover:bg-slate-700">
                        <Settings className="h-4 w-4" /> {t('nav.settings')}
                      </Link>
                      <div className="my-1 border-t border-gray-100 dark:border-slate-700" />
                      <button
                        onClick={() => { signOut(); navigate('/'); }}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-error-600 transition-colors hover:bg-error-50 dark:hover:bg-error-900/20"
                      >
                        <LogOut className="h-4 w-4" /> {t('nav.logout')}
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <div className="hidden sm:flex items-center gap-2">
                <Button to="/login" variant="ghost" size="sm" className={navTransparent ? '!text-white !border-white/30 hover:!bg-white/10' : ''}>
                  {t('nav.login')}
                </Button>
                <Button to="/register" size="sm" className={navTransparent ? '!bg-white !text-primary-900' : ''}>
                  {t('nav.register')}
                </Button>
              </div>
            )}

            <button
              onClick={() => setMobileOpen(!mobileOpen)}
              className="lg:hidden flex h-10 w-10 items-center justify-center rounded-xl text-primary-700 transition-colors hover:bg-gray-100 dark:text-slate-300 dark:hover:bg-slate-800"
              aria-label="Menu"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </nav>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="lg:hidden overflow-hidden glass-strong border-t border-gray-200/50 dark:border-slate-800/50"
          >
            <div className="px-4 py-4 space-y-1">
              {navLinks.map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  className="block rounded-xl px-4 py-2.5 text-sm font-medium text-primary-700 transition-colors hover:bg-gray-100 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  {link.label}
                </Link>
              ))}
              <Link to="/become-host" className="block rounded-xl px-4 py-2.5 text-sm font-medium text-secondary-600 transition-colors hover:bg-secondary-50 dark:hover:bg-secondary-900/20">
                {t('nav.becomeHost')}
              </Link>
              {!user && (
                <div className="flex flex-col gap-2 pt-2">
                  <Button to="/login" variant="ghost" fullWidth>{t('nav.login')}</Button>
                  <Button to="/register" fullWidth>{t('nav.register')}</Button>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
