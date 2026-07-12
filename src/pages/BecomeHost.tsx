import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Wallet, Clock, ShieldCheck, Headphones, Check, ArrowRight,
  Camera, MessageSquare, Banknote, Car,
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { FadeIn, Stagger, StaggerItem } from '../components/ui/Animation';

const BENEFITS = [
  { key: 'earn', icon: Wallet, color: 'text-secondary-600 bg-secondary-50 dark:bg-secondary-600/10' },
  { key: 'flexible', icon: Clock, color: 'text-accent-500 bg-accent-50 dark:bg-accent-500/10' },
  { key: 'secure', icon: ShieldCheck, color: 'text-green-600 bg-green-50 dark:bg-green-600/10' },
  { key: 'support', icon: Headphones, color: 'text-primary-700 bg-primary-50 dark:bg-primary-700/10' },
];

const STEPS = [
  { key: 'step1', icon: Camera },
  { key: 'step2', icon: MessageSquare },
  { key: 'step3', icon: Banknote },
];

const REQUIREMENTS = ['1', '2', '3', '4', '5'];

export default function BecomeHost() {
  const { t } = useTranslation();
  const [dailyRate, setDailyRate] = useState(1500);
  const [daysPerMonth, setDaysPerMonth] = useState(15);

  const monthlyEarnings = dailyRate * daysPerMonth;
  const currency = t('common.egp');

  return (
    <div className="min-h-screen bg-background pt-24">
      {/* Hero */}
      <section className="relative overflow-hidden bg-surface dark:bg-slate-900/50">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <div className="grid items-center gap-12 lg:grid-cols-2">
            <FadeIn>
              <span className="inline-flex items-center gap-2 rounded-full bg-secondary-50 px-4 py-1.5 text-sm font-semibold text-secondary-700 dark:bg-secondary-600/10 dark:text-secondary-400">
                <Car className="h-4 w-4" />
                OMZE Host
              </span>
              <h1 className="mt-6 text-4xl font-extrabold leading-tight text-primary-900 dark:text-white sm:text-5xl">
                {t('host.hero.title')}
              </h1>
              <p className="mt-6 text-lg text-gray-600 dark:text-slate-300">
                {t('host.hero.subtitle')}
              </p>
              <div className="mt-8 flex flex-col gap-4 sm:flex-row">
                <Button to="/register" size="lg">
                  {t('host.hero.cta')}
                  <ArrowRight className="h-5 w-5" />
                </Button>
                <Button to="/how-it-works" variant="outline" size="lg">
                  {t('host.hero.ctaSecondary')}
                </Button>
              </div>
            </FadeIn>

            <FadeIn delay={0.15}>
              <div className="relative">
                <div className="overflow-hidden rounded-3xl shadow-float">
                  <img
                    src="https://images.pexels.com/photos/376361/pexels-photo-376361.jpeg?auto=compress&cs=tinysrgb&w=1200"
                    alt="Host your car"
                    className="h-[400px] w-full object-cover sm:h-[440px]"
                    loading="lazy"
                  />
                </div>
                <div className="absolute -bottom-6 -right-6 hidden rounded-3xl bg-white p-6 shadow-float dark:bg-slate-800 sm:block">
                  <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-green-600 text-white">
                      <Banknote className="h-6 w-6" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-primary-900 dark:text-white">22,500+</p>
                      <p className="text-sm text-gray-500 dark:text-slate-400">{t('common.egp')} {t('common.perMonth')}</p>
                    </div>
                  </div>
                </div>
              </div>
            </FadeIn>
          </div>
        </div>
      </section>

      {/* Benefits */}
      <section className="py-16 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <FadeIn>
            <div className="text-center">
              <h2 className="text-3xl font-bold text-primary-900 dark:text-white sm:text-4xl">
                {t('host.benefits.title')}
              </h2>
              <p className="mt-4 text-lg text-gray-600 dark:text-slate-300">
                {t('host.benefits.subtitle')}
              </p>
            </div>
          </FadeIn>

          <Stagger className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {BENEFITS.map((b) => (
              <StaggerItem key={b.key}>
                <div className="card h-full p-8 text-center transition-transform hover:-translate-y-1">
                  <div className={`mx-auto flex h-16 w-16 items-center justify-center rounded-2xl ${b.color}`}>
                    <b.icon className="h-8 w-8" />
                  </div>
                  <h3 className="mt-6 text-lg font-bold text-primary-900 dark:text-white">
                    {t(`host.benefit.${b.key}.title`)}
                  </h3>
                  <p className="mt-3 text-sm text-gray-500 dark:text-slate-400">
                    {t(`host.benefit.${b.key}.desc`)}
                  </p>
                </div>
              </StaggerItem>
            ))}
          </Stagger>
        </div>
      </section>

      {/* How it works */}
      <section className="bg-surface py-16 dark:bg-slate-900/50 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <FadeIn>
            <div className="text-center">
              <h2 className="text-3xl font-bold text-primary-900 dark:text-white sm:text-4xl">
                {t('host.how.title')}
              </h2>
              <p className="mt-4 text-lg text-gray-600 dark:text-slate-300">
                {t('host.how.subtitle')}
              </p>
            </div>
          </FadeIn>

          <Stagger className="mt-12 grid gap-8 sm:grid-cols-3">
            {STEPS.map((step, i) => (
              <StaggerItem key={step.key}>
                <div className="relative text-center">
                  <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-secondary-600 text-white shadow-float">
                    <step.icon className="h-8 w-8" />
                  </div>
                  <div className="mx-auto mt-4 flex h-8 w-8 items-center justify-center rounded-full bg-primary-900 text-sm font-bold text-white dark:bg-white dark:text-primary-900">
                    {i + 1}
                  </div>
                  <h3 className="mt-4 text-lg font-bold text-primary-900 dark:text-white">
                    {t(`host.how.${step.key}.title`)}
                  </h3>
                  <p className="mt-2 text-sm text-gray-500 dark:text-slate-400">
                    {t(`host.how.${step.key}.desc`)}
                  </p>
                </div>
              </StaggerItem>
            ))}
          </Stagger>
        </div>
      </section>

      {/* Earnings calculator */}
      <section className="py-16 lg:py-24">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <FadeIn>
            <div className="card overflow-hidden p-8 sm:p-12">
              <div className="text-center">
                <h2 className="text-3xl font-bold text-primary-900 dark:text-white sm:text-4xl">
                  {t('host.calculator.title')}
                </h2>
                <p className="mt-4 text-lg text-gray-600 dark:text-slate-300">
                  {t('host.calculator.subtitle')}
                </p>
              </div>

              <div className="mt-10 space-y-8">
                {/* Daily rate slider */}
                <div>
                  <div className="flex items-center justify-between">
                    <label className="text-sm font-medium text-primary-900 dark:text-white">
                      {t('host.calculator.dailyRate')}
                    </label>
                    <span className="text-lg font-bold text-secondary-600">
                      {currency} {dailyRate.toLocaleString()}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={500}
                    max={5000}
                    step={100}
                    value={dailyRate}
                    onChange={(e) => setDailyRate(Number(e.target.value))}
                    className="mt-3 w-full accent-secondary-600"
                  />
                </div>

                {/* Days per month slider */}
                <div>
                  <div className="flex items-center justify-between">
                    <label className="text-sm font-medium text-primary-900 dark:text-white">
                      {t('host.calculator.daysMonth')}
                    </label>
                    <span className="text-lg font-bold text-secondary-600">{daysPerMonth}</span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={30}
                    step={1}
                    value={daysPerMonth}
                    onChange={(e) => setDaysPerMonth(Number(e.target.value))}
                    className="mt-3 w-full accent-secondary-600"
                  />
                </div>

                {/* Result */}
                <div className="rounded-2xl bg-gradient-to-br from-primary-900 to-secondary-600 p-8 text-center">
                  <p className="text-sm text-primary-100">
                    {t('host.calculator.monthlyEarnings')}
                  </p>
                  <p className="mt-2 text-4xl font-extrabold text-white sm:text-5xl">
                    {currency} {monthlyEarnings.toLocaleString()}
                  </p>
                  <p className="mt-1 text-sm text-primary-200">{t('common.perMonth')}</p>
                </div>

                <p className="text-center text-xs text-gray-400 dark:text-slate-500">
                  {t('host.calculator.note')}
                </p>
              </div>
            </div>
          </FadeIn>
        </div>
      </section>

      {/* Requirements */}
      <section className="bg-surface py-16 dark:bg-slate-900/50 lg:py-24">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <FadeIn>
            <div className="text-center">
              <h2 className="text-3xl font-bold text-primary-900 dark:text-white sm:text-4xl">
                {t('host.requirements.title')}
              </h2>
              <p className="mt-4 text-lg text-gray-600 dark:text-slate-300">
                {t('host.requirements.subtitle')}
              </p>
            </div>
          </FadeIn>

          <Stagger className="mt-10 space-y-4">
            {REQUIREMENTS.map((req) => (
              <StaggerItem key={req}>
                <div className="card flex items-center gap-4 p-5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400">
                    <Check className="h-5 w-5" />
                  </div>
                  <p className="text-sm text-primary-900 dark:text-white">
                    {t(`host.req.${req}`)}
                  </p>
                </div>
              </StaggerItem>
            ))}
          </Stagger>
        </div>
      </section>

      {/* CTA */}
      <section className="py-16 lg:py-24">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <FadeIn>
            <div className="card overflow-hidden bg-gradient-to-br from-primary-900 to-secondary-600 p-10 text-center sm:p-16">
              <h2 className="text-3xl font-bold text-white sm:text-4xl">
                {t('host.cta.title')}
              </h2>
              <p className="mx-auto mt-4 max-w-2xl text-lg text-primary-100">
                {t('host.cta.subtitle')}
              </p>
              <div className="mt-8">
                <Button to="/register" variant="secondary" size="lg">
                  {t('host.cta.button')}
                  <ArrowRight className="h-5 w-5" />
                </Button>
              </div>
            </div>
          </FadeIn>
        </div>
      </section>
    </div>
  );
}
