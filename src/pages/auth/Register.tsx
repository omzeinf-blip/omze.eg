import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import { Mail, Lock, User, Phone, Eye, EyeOff, AlertCircle, ArrowRight, Check } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../lib/supabase';
import { Logo } from '../../components/ui/Logo';
import { Button } from '../../components/ui/Button';

const CAR_IMAGE =
  'https://images.pexels.com/photos/3802510/pexels-photo-3802510.jpeg?auto=compress&cs=tinysrgb&w=800';

interface FieldErrors {
  fullName?: string;
  email?: string;
  phone?: string;
  password?: string;
  confirmPassword?: string;
}

export default function Register() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  // If a session already exists, bounce to the dashboard.
  if (user) {
    navigate('/dashboard', { replace: true });
  }

  const validate = (): boolean => {
    const errors: FieldErrors = {};

    if (!fullName.trim()) {
      errors.fullName = t('auth.fullName') + ' is required';
    } else if (fullName.trim().length < 2) {
      errors.fullName = t('auth.fullName') + ' must be at least 2 characters';
    }

    if (!email.trim()) {
      errors.email = t('auth.email') + ' is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors.email = t('auth.email') + ' is invalid';
    }

    if (!phone.trim()) {
      errors.phone = t('auth.phone') + ' is required';
    } else if (!/^[+\d][\d\s-]{6,}$/.test(phone.trim())) {
      errors.phone = t('auth.phone') + ' is invalid';
    }

    if (!password) {
      errors.password = t('auth.password') + ' is required';
    } else if (password.length < 6) {
      errors.password = t('auth.password') + ' must be at least 6 characters';
    }

    if (!confirmPassword) {
      errors.confirmPassword = t('auth.confirmPassword') + ' is required';
    } else if (confirmPassword !== password) {
      errors.confirmPassword = t('auth.confirmPassword') + ' does not match';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!validate()) return;
    if (!agreeTerms) {
      setError(t('auth.agreeToTerms'));
      return;
    }

    setLoading(true);
    try {
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            full_name: fullName.trim(),
            phone: phone.trim(),
          },
        },
      });

      if (signUpError) {
        if (signUpError.message.toLowerCase().includes('already registered') || signUpError.message.toLowerCase().includes('already been registered')) {
          setError('An account with this email already exists');
        } else if (signUpError.message.toLowerCase().includes('password')) {
          setError(signUpError.message);
          setFieldErrors((p) => ({ ...p, password: signUpError.message }));
        } else {
          setError(signUpError.message);
        }
        return;
      }

      // If email confirmation is disabled (default for Bolt), a session is
      // returned immediately. If a session exists, navigate to dashboard.
      if (data.session) {
        navigate('/dashboard', { replace: true });
      } else {
        // No session yet — treat as success and still go to dashboard; the
        // AuthProvider will pick up the session from onAuthStateChange.
        navigate('/dashboard', { replace: true });
      }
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

            <ul className="mt-10 space-y-4">
              {[
                t('howItWorks.step1.title') + ' — ' + t('howItWorks.step1.desc'),
                t('howItWorks.step2.title') + ' — ' + t('howItWorks.step2.desc'),
                t('howItWorks.step3.title') + ' — ' + t('howItWorks.step3.desc'),
              ].map((item, i) => (
                <li key={i} className="flex items-start gap-3 text-white/80">
                  <span className="mt-0.5 flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-white/15">
                    <Check className="h-3.5 w-3.5 text-white" />
                  </span>
                  <span className="text-sm leading-relaxed">{item}</span>
                </li>
              ))}
            </ul>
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
                {t('auth.register.title')}
              </h1>
              <p className="mt-2 text-sm text-gray-500 dark:text-slate-400">
                {t('auth.register.subtitle')}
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

              {/* Full name */}
              <div>
                <label htmlFor="fullName" className="mb-1.5 block text-sm font-semibold text-primary-800 dark:text-slate-200">
                  {t('auth.fullName')}
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 text-gray-400" />
                  <input
                    id="fullName"
                    type="text"
                    autoComplete="name"
                    value={fullName}
                    onChange={(e) => {
                      setFullName(e.target.value);
                      if (fieldErrors.fullName) setFieldErrors((p) => ({ ...p, fullName: undefined }));
                    }}
                    placeholder={t('auth.fullName')}
                    className={`input-field pl-12 ${fieldErrors.fullName ? 'border-error-400 focus:border-error-500 focus:ring-error-500/10' : ''}`}
                    disabled={loading}
                    aria-invalid={!!fieldErrors.fullName}
                  />
                </div>
                {fieldErrors.fullName && (
                  <p className="mt-1.5 text-xs font-medium text-error-600">{fieldErrors.fullName}</p>
                )}
              </div>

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

              {/* Phone */}
              <div>
                <label htmlFor="phone" className="mb-1.5 block text-sm font-semibold text-primary-800 dark:text-slate-200">
                  {t('auth.phone')}
                </label>
                <div className="relative">
                  <Phone className="pointer-events-none absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 text-gray-400" />
                  <input
                    id="phone"
                    type="tel"
                    autoComplete="tel"
                    value={phone}
                    onChange={(e) => {
                      setPhone(e.target.value);
                      if (fieldErrors.phone) setFieldErrors((p) => ({ ...p, phone: undefined }));
                    }}
                    placeholder="+20 100 000 0000"
                    className={`input-field pl-12 ${fieldErrors.phone ? 'border-error-400 focus:border-error-500 focus:ring-error-500/10' : ''}`}
                    disabled={loading}
                    aria-invalid={!!fieldErrors.phone}
                  />
                </div>
                {fieldErrors.phone && (
                  <p className="mt-1.5 text-xs font-medium text-error-600">{fieldErrors.phone}</p>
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
                    autoComplete="new-password"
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

              {/* Confirm password */}
              <div>
                <label htmlFor="confirmPassword" className="mb-1.5 block text-sm font-semibold text-primary-800 dark:text-slate-200">
                  {t('auth.confirmPassword')}
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 text-gray-400" />
                  <input
                    id="confirmPassword"
                    type={showConfirm ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value);
                      if (fieldErrors.confirmPassword) setFieldErrors((p) => ({ ...p, confirmPassword: undefined }));
                    }}
                    placeholder="••••••••"
                    className={`input-field px-12 ${fieldErrors.confirmPassword ? 'border-error-400 focus:border-error-500 focus:ring-error-500/10' : ''}`}
                    disabled={loading}
                    aria-invalid={!!fieldErrors.confirmPassword}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm((s) => !s)}
                    className="absolute top-1/2 right-4 -translate-y-1/2 text-gray-400 transition-colors hover:text-gray-600 dark:hover:text-slate-300"
                    tabIndex={-1}
                    aria-label={showConfirm ? 'Hide password' : 'Show password'}
                  >
                    {showConfirm ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                  </button>
                </div>
                {fieldErrors.confirmPassword && (
                  <p className="mt-1.5 text-xs font-medium text-error-600">{fieldErrors.confirmPassword}</p>
                )}
              </div>

              {/* Terms agreement */}
              <label className="flex cursor-pointer items-start gap-3">
                <input
                  type="checkbox"
                  checked={agreeTerms}
                  onChange={(e) => setAgreeTerms(e.target.checked)}
                  className="mt-0.5 h-5 w-5 rounded-md border-gray-300 text-secondary-600 focus:ring-secondary-500/30"
                  disabled={loading}
                />
                <span className="text-sm text-gray-600 dark:text-slate-400">
                  {t('auth.agreeToTerms')}
                </span>
              </label>

              {/* Submit */}
              <Button type="submit" variant="primary" size="lg" fullWidth loading={loading} disabled={!agreeTerms}>
                {loading ? t('common.loading') : t('auth.registerButton')}
              </Button>
            </form>

            {/* Login link */}
            <p className="mt-8 text-center text-sm text-gray-500 dark:text-slate-400">
              {t('auth.haveAccount')}{' '}
              <Link
                to="/login"
                className="inline-flex items-center gap-1 font-semibold text-secondary-600 transition-colors hover:text-secondary-700 dark:text-secondary-400"
              >
                {t('auth.signIn')}
                <ArrowRight className="h-4 w-4 rtl:rotate-180" />
              </Link>
            </p>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
