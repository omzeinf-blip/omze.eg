import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import { Mail, Lock, Eye, EyeOff, AlertCircle, ArrowRight } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../lib/supabase';
import { Logo } from '../../components/ui/Logo';
import { Button } from '../../components/ui/Button';

const CAR_IMAGE =
  'https://images.pexels.com/photos/3802510/pexels-photo-3802510.jpeg?auto=compress&cs=tinysrgb&w=800';

export default function Login() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});

  // If a session already exists, bounce to the dashboard.
  if (user) {
    navigate('/dashboard', { replace: true });
  }

  const validate = (): boolean => {
    const errors: { email?: string; password?: string } = {};
    if (!email.trim()) {
      errors.email = t('auth.email') + ' is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors.email = t('auth.email') + ' is invalid';
    }
    if (!password) {
      errors.password = t('auth.password') + ' is required';
    } else if (password.length < 6) {
      errors.password = t('auth.password') + ' must be at least 6 characters';
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!validate()) return;

    setLoading(true);
    try {
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (signInError) {
        // Map common Supabase auth errors to friendly messages.
        if (
          signInError.message.toLowerCase().includes('invalid login credentials') ||
          signInError.message.toLowerCase().includes('invalid credentials')
        ) {
          setError(t('auth.login.subtitle') + ' — ' + 'Invalid email or password');
        } else if (signInError.message.toLowerCase().includes('email not confirmed')) {
          setError('Please confirm your email address before signing in');
        } else {
          setError(signInError.message);
        }
        return;
      }

      // Success — onAuthStateChange will populate the session; navigate explicitly.
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : t('common.error'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen w-full bg-background">
      {/* Left branding panel — hidden on mobile */}
      <div className="relative hidden w-1/2 overflow-hidden lg:block">
        <div
          className="absolute inset-0 bg-gradient-to-br from-primary-900 to-secondary-800"
          aria-hidden="true"
        />
        <div
          className="absolute inset-0 bg-cover bg-center opacity-30 mix-blend-overlay"
          style={{ backgroundImage: `url(${CAR_IMAGE})` }}
          aria-hidden="true"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-primary-900/80 via-primary-900/20 to-transparent" aria-hidden="true" />

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: 'easeOut' }}
          className="relative flex h-full flex-col justify-between p-12"
        >
          <Logo light />

          <div className="max-w-md">
            <h2 className="font-heading text-4xl font-extrabold leading-tight text-white xl:text-5xl">
              {t('hero.title')}
            </h2>
            <p className="mt-4 text-lg leading-relaxed text-white/70">
              {t('hero.subtitle')}
            </p>

            <div className="mt-10 flex items-center gap-6">
              <div>
                <div className="font-heading text-3xl font-extrabold text-white">500+</div>
                <div className="text-sm text-white/60">{t('hero.stats.cars')}</div>
              </div>
              <div className="h-10 w-px bg-white/20" />
              <div>
                <div className="font-heading text-3xl font-extrabold text-white">12</div>
                <div className="text-sm text-white/60">{t('hero.stats.cities')}</div>
              </div>
              <div className="h-10 w-px bg-white/20" />
              <div>
                <div className="font-heading text-3xl font-extrabold text-white">4.9</div>
                <div className="text-sm text-white/60">{t('hero.stats.rating')}</div>
              </div>
            </div>
          </div>

          <p className="text-sm text-white/40">© OMZE — {t('footer.rights')}</p>
        </motion.div>
      </div>

      {/* Right form panel */}
      <div className="flex w-full flex-col lg:w-1/2">
        {/* Mobile header */}
        <div className="flex items-center justify-between p-6 lg:hidden">
          <Logo />
        </div>

        <div className="flex flex-1 items-center justify-center px-6 py-12 sm:px-12">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: 'easeOut' }}
            className="w-full max-w-md"
          >
            <div className="mb-8">
              <h1 className="font-heading text-3xl font-extrabold text-primary-900 dark:text-white">
                {t('auth.login.title')}
              </h1>
              <p className="mt-2 text-sm text-gray-500 dark:text-slate-400">
                {t('auth.login.subtitle')}
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5" noValidate>
              {/* Global error banner */}
              <AnimatePresence>
                {error && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="flex items-start gap-2 rounded-2xl border border-error-200 bg-error-50 px-4 py-3"
                  >
                    <AlertCircle className="mt-0.5 h-5 w-5 flex-shrink-0 text-error-600" />
                    <p className="text-sm font-medium text-error-700">{error}</p>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Email */}
              <div>
                <label htmlFor="email" className="mb-1.5 block text-sm font-semibold text-primary-800 dark:text-slate-200">
                  {t('auth.email')}
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 text-gray-400" />
                  <input
                    id="email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: undefined }));
                    }}
                    placeholder="you@example.com"
                    className={`input-field pl-12 ${fieldErrors.email ? 'border-error-400 focus:border-error-500 focus:ring-error-500/10' : ''}`}
                    disabled={loading}
                    aria-invalid={!!fieldErrors.email}
                  />
                </div>
                {fieldErrors.email && (
                  <p className="mt-1.5 text-xs font-medium text-error-600">{fieldErrors.email}</p>
                )}
              </div>

              {/* Password */}
              <div>
                <label htmlFor="password" className="mb-1.5 block text-sm font-semibold text-primary-800 dark:text-slate-200">
                  {t('auth.password')}
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 text-gray-400" />
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: undefined }));
                    }}
                    placeholder="••••••••"
                    className={`input-field px-12 ${fieldErrors.password ? 'border-error-400 focus:border-error-500 focus:ring-error-500/10' : ''}`}
                    disabled={loading}
                    aria-invalid={!!fieldErrors.password}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    className="absolute top-1/2 right-4 -translate-y-1/2 text-gray-400 transition-colors hover:text-gray-600 dark:hover:text-slate-300"
                    tabIndex={-1}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                  </button>
                </div>
                {fieldErrors.password && (
                  <p className="mt-1.5 text-xs font-medium text-error-600">{fieldErrors.password}</p>
                )}
              </div>

              {/* Forgot password */}
              <div className="flex justify-end">
                <Link
                  to="/forgot-password"
                  className="text-sm font-semibold text-secondary-600 transition-colors hover:text-secondary-700 dark:text-secondary-400"
                >
                  {t('auth.forgotLink')}
                </Link>
              </div>

              {/* Submit */}
              <Button type="submit" variant="primary" size="lg" fullWidth loading={loading}>
                {loading ? t('common.loading') : t('auth.loginButton')}
              </Button>
            </form>

            {/* Register link */}
            <p className="mt-8 text-center text-sm text-gray-500 dark:text-slate-400">
              {t('auth.noAccount')}{' '}
              <Link
                to="/register"
                className="inline-flex items-center gap-1 font-semibold text-secondary-600 transition-colors hover:text-secondary-700 dark:text-secondary-400"
              >
                {t('auth.signUp')}
                <ArrowRight className="h-4 w-4 rtl:rotate-180" />
              </Link>
            </p>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
