import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import { Mail, AlertCircle, ArrowLeft, CheckCircle2, MailCheck } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { Logo } from '../../components/ui/Logo';
import { Button } from '../../components/ui/Button';

const CAR_IMAGE =
  'https://images.pexels.com/photos/3802510/pexels-photo-3802510.jpeg?auto=compress&cs=tinysrgb&w=800';

export default function ForgotPassword() {
  const { t } = useTranslation();

  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState<string | undefined>(undefined);
  const [success, setSuccess] = useState(false);

  const validate = (): boolean => {
    if (!email.trim()) {
      setFieldError(t('auth.email') + ' is required');
      return false;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setFieldError(t('auth.email') + ' is invalid');
      return false;
    }
    setFieldError(undefined);
    return true;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!validate()) return;

    setLoading(true);
    try {
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/login`,
      });

      if (resetError) {
        if (resetError.message.toLowerCase().includes('rate limit')) {
          setError('Too many requests. Please wait a moment and try again.');
        } else {
          setError(resetError.message);
        }
        return;
      }

      setSuccess(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : t('common.error'));
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setSuccess(false);
    setEmail('');
    setError(null);
    setFieldError(undefined);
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
            <AnimatePresence mode="wait">
              {success ? (
                <motion.div
                  key="success"
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{ duration: 0.4, ease: 'easeOut' }}
                  className="text-center"
                >
                  <motion.div
                    initial={{ scale: 0, rotate: -30 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={{ delay: 0.1, type: 'spring', stiffness: 200, damping: 15 }}
                    className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-accent-50"
                  >
                    <MailCheck className="h-10 w-10 text-accent-600" />
                  </motion.div>

                  <h1 className="font-heading text-3xl font-extrabold text-primary-900 dark:text-white">
                    {t('auth.resetButton')}
                  </h1>
                  <p className="mt-3 text-sm leading-relaxed text-gray-500 dark:text-slate-400">
                    {t('auth.forgotPassword.subtitle')} —{' '}
                    <span className="font-semibold text-primary-800 dark:text-slate-200">{email}</span>
                  </p>

                  <div className="mt-6 flex items-start gap-2 rounded-2xl border border-accent-200 bg-accent-50 px-4 py-3 text-start">
                    <CheckCircle2 className="mt-0.5 h-5 w-5 flex-shrink-0 text-accent-600" />
                    <p className="text-sm font-medium text-accent-700">
                      A password reset link has been sent to your email. Please check your inbox and
                      follow the instructions to reset your password.
                    </p>
                  </div>

                  <div className="mt-8 space-y-3">
                    <Button
                      type="button"
                      variant="outline"
                      size="lg"
                      fullWidth
                      onClick={handleReset}
                    >
                      {t('common.retry')}
                    </Button>
                    <Link
                      to="/login"
                      className="inline-flex w-full items-center justify-center gap-2 text-sm font-semibold text-secondary-600 transition-colors hover:text-secondary-700 dark:text-secondary-400"
                    >
                      <ArrowLeft className="h-4 w-4 rtl:rotate-180" />
                      {t('auth.backToLogin')}
                    </Link>
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="form"
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{ duration: 0.4, ease: 'easeOut' }}
                >
                  <div className="mb-8">
                    <h1 className="font-heading text-3xl font-extrabold text-primary-900 dark:text-white">
                      {t('auth.forgotPassword.title')}
                    </h1>
                    <p className="mt-2 text-sm text-gray-500 dark:text-slate-400">
                      {t('auth.forgotPassword.subtitle')}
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
                      <label
                        htmlFor="email"
                        className="mb-1.5 block text-sm font-semibold text-primary-800 dark:text-slate-200"
                      >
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
                            if (fieldError) setFieldError(undefined);
                          }}
                          placeholder="you@example.com"
                          className={`input-field pl-12 ${fieldError ? 'border-error-400 focus:border-error-500 focus:ring-error-500/10' : ''}`}
                          disabled={loading}
                          aria-invalid={!!fieldError}
                        />
                      </div>
                      {fieldError && (
                        <p className="mt-1.5 text-xs font-medium text-error-600">{fieldError}</p>
                      )}
                    </div>

                    {/* Submit */}
                    <Button type="submit" variant="primary" size="lg" fullWidth loading={loading}>
                      {loading ? t('common.loading') : t('auth.resetButton')}
                    </Button>
                  </form>

                  {/* Back to login */}
                  <p className="mt-8 text-center text-sm text-gray-500 dark:text-slate-400">
                    <Link
                      to="/login"
                      className="inline-flex items-center gap-1 font-semibold text-secondary-600 transition-colors hover:text-secondary-700 dark:text-secondary-400"
                    >
                      <ArrowLeft className="h-4 w-4 rtl:rotate-180" />
                      {t('auth.backToLogin')}
                    </Link>
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
