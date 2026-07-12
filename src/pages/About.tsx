import { useTranslation } from 'react-i18next';
import {
  ShieldCheck, Lightbulb, Users, Award, ArrowRight,
  Car, CalendarCheck, TrendingUp, MapPin,
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { FadeIn, Stagger, StaggerItem } from '../components/ui/Animation';

const HERO_IMAGE =
  'https://images.pexels.com/photos/3802510/pexels-photo-3802510.jpeg?auto=compress&cs=tinysrgb&w=1200';

const VALUES = [
  { key: 'trust', icon: ShieldCheck, color: 'text-secondary-600 bg-secondary-50 dark:bg-secondary-600/10' },
  { key: 'innovation', icon: Lightbulb, color: 'text-accent-500 bg-accent-50 dark:bg-accent-500/10' },
  { key: 'community', icon: Users, color: 'text-primary-700 bg-primary-50 dark:bg-primary-700/10' },
  { key: 'excellence', icon: Award, color: 'text-secondary-600 bg-secondary-50 dark:bg-secondary-600/10' },
];

const MILESTONES = [
  { key: 'milestone1', year: '2023' },
  { key: 'milestone2', year: '2023' },
  { key: 'milestone3', year: '2024' },
  { key: 'milestone4', year: '2025' },
];

const TEAM = [
  { key: 'member1', initials: 'LT' },
  { key: 'member2', initials: 'TM' },
  { key: 'member3', initials: 'OP' },
  { key: 'member4', initials: 'MK' },
];

const STATS = [
  { value: '500+', labelKey: 'stats.cars', icon: Car },
  { value: '10K+', labelKey: 'stats.bookings', icon: CalendarCheck },
  { value: '8K+', labelKey: 'stats.customers', icon: Users },
  { value: '12', labelKey: 'stats.cities', icon: MapPin },
];

export default function About() {
  const { t } = useTranslation();

  return (
    <div className="min-h-screen bg-background pt-24">
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <div className="grid items-center gap-12 lg:grid-cols-2">
            <FadeIn>
              <span className="inline-flex items-center gap-2 rounded-full bg-secondary-50 px-4 py-1.5 text-sm font-semibold text-secondary-700 dark:bg-secondary-600/10 dark:text-secondary-400">
                <TrendingUp className="h-4 w-4" />
                OMZE
              </span>
              <h1 className="mt-6 text-4xl font-extrabold leading-tight text-primary-900 dark:text-white sm:text-5xl">
                {t('about.hero.title')}
              </h1>
              <p className="mt-6 text-lg text-gray-600 dark:text-slate-300">
                {t('about.hero.subtitle')}
              </p>
              <div className="mt-8 flex flex-col gap-4 sm:flex-row">
                <Button to="/search" size="lg">
                  {t('about.hero.cta')}
                  <ArrowRight className="h-5 w-5" />
                </Button>
                <Button to="/become-host" variant="outline" size="lg">
                  {t('about.cta.host')}
                </Button>
              </div>
            </FadeIn>

            <FadeIn delay={0.15}>
              <div className="relative">
                <div className="overflow-hidden rounded-3xl shadow-float">
                  <img
                    src={HERO_IMAGE}
                    alt="OMZE"
                    className="h-[400px] w-full object-cover sm:h-[480px]"
                    loading="lazy"
                  />
                </div>
                <div className="absolute -bottom-6 -left-6 hidden rounded-3xl bg-white p-6 shadow-float dark:bg-slate-800 sm:block">
                  <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-secondary-600 text-white">
                      <Car className="h-6 w-6" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-primary-900 dark:text-white">500+</p>
                      <p className="text-sm text-gray-500 dark:text-slate-400">{t('stats.cars')}</p>
                    </div>
                  </div>
                </div>
              </div>
            </FadeIn>
          </div>
        </div>
      </section>

      {/* Mission */}
      <section className="bg-surface py-16 dark:bg-slate-900/50 lg:py-24">
        <div className="mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
          <FadeIn>
            <h2 className="text-3xl font-bold text-primary-900 dark:text-white sm:text-4xl">
              {t('about.mission.title')}
            </h2>
            <p className="mt-6 text-lg leading-relaxed text-gray-600 dark:text-slate-300">
              {t('about.mission.text')}
            </p>
          </FadeIn>
        </div>
      </section>

      {/* Story / Timeline */}
      <section className="py-16 lg:py-24">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <FadeIn>
            <div className="text-center">
              <h2 className="text-3xl font-bold text-primary-900 dark:text-white sm:text-4xl">
                {t('about.story.title')}
              </h2>
              <p className="mx-auto mt-4 max-w-2xl text-lg text-gray-600 dark:text-slate-300">
                {t('about.story.text')}
              </p>
            </div>
          </FadeIn>

          <Stagger className="mt-16">
            <div className="relative">
              <div className="absolute left-1/2 top-0 h-full w-px -translate-x-1/2 bg-gray-200 dark:bg-slate-700" />
              <div className="space-y-12">
                {MILESTONES.map((m, i) => (
                  <StaggerItem key={m.key}>
                    <div className={`relative flex items-center gap-8 ${i % 2 === 0 ? 'flex-row' : 'flex-row-reverse'}`}>
                      <div className="flex-1" />
                      <div className="z-10 flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-secondary-600 text-sm font-bold text-white shadow-float">
                        {m.year}
                      </div>
                      <div className="flex-1">
                        <div className="card p-6">
                          <h3 className="text-lg font-bold text-primary-900 dark:text-white">
                            {t(`about.story.${m.key}`)}
                          </h3>
                          <p className="mt-2 text-sm text-gray-500 dark:text-slate-400">
                            {t(`about.story.${m.key}.desc`)}
                          </p>
                        </div>
                      </div>
                    </div>
                  </StaggerItem>
                ))}
              </div>
            </div>
          </Stagger>
        </div>
      </section>

      {/* Values */}
      <section className="bg-surface py-16 dark:bg-slate-900/50 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <FadeIn>
            <div className="text-center">
              <h2 className="text-3xl font-bold text-primary-900 dark:text-white sm:text-4xl">
                {t('about.values.title')}
              </h2>
              <p className="mt-4 text-lg text-gray-600 dark:text-slate-300">
                {t('about.values.subtitle')}
              </p>
            </div>
          </FadeIn>

          <Stagger className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {VALUES.map((v) => (
              <StaggerItem key={v.key}>
                <div className="card h-full p-8 text-center transition-transform hover:-translate-y-1">
                  <div className={`mx-auto flex h-16 w-16 items-center justify-center rounded-2xl ${v.color}`}>
                    <v.icon className="h-8 w-8" />
                  </div>
                  <h3 className="mt-6 text-xl font-bold text-primary-900 dark:text-white">
                    {t(`about.values.${v.key}`)}
                  </h3>
                  <p className="mt-3 text-sm text-gray-500 dark:text-slate-400">
                    {t(`about.values.${v.key}.desc`)}
                  </p>
                </div>
              </StaggerItem>
            ))}
          </Stagger>
        </div>
      </section>

      {/* Team */}
      <section className="py-16 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <FadeIn>
            <div className="text-center">
              <h2 className="text-3xl font-bold text-primary-900 dark:text-white sm:text-4xl">
                {t('about.team.title')}
              </h2>
              <p className="mt-4 text-lg text-gray-600 dark:text-slate-300">
                {t('about.team.subtitle')}
              </p>
            </div>
          </FadeIn>

          <Stagger className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {TEAM.map((member) => (
              <StaggerItem key={member.key}>
                <div className="card h-full overflow-hidden text-center">
                  <div className="flex h-40 items-center justify-center bg-gradient-to-br from-primary-900 to-secondary-600">
                    <span className="text-4xl font-bold text-white">{member.initials}</span>
                  </div>
                  <div className="p-6">
                    <h3 className="text-lg font-bold text-primary-900 dark:text-white">
                      {t(`about.team.${member.key}`)}
                    </h3>
                    <p className="mt-1 text-sm text-secondary-600 dark:text-secondary-400">
                      {t(`about.team.${member.key}.role`)}
                    </p>
                  </div>
                </div>
              </StaggerItem>
            ))}
          </Stagger>
        </div>
      </section>

      {/* Stats */}
      <section className="bg-primary-900 py-16 dark:bg-slate-900 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <FadeIn>
            <div className="text-center">
              <h2 className="text-3xl font-bold text-white sm:text-4xl">
                {t('about.stats.title')}
              </h2>
              <p className="mt-4 text-lg text-primary-200 dark:text-slate-400">
                {t('about.stats.subtitle')}
              </p>
            </div>
          </FadeIn>

          <Stagger className="mt-12 grid grid-cols-2 gap-6 lg:grid-cols-4">
            {STATS.map((s) => (
              <StaggerItem key={s.labelKey}>
                <div className="text-center">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10 text-white">
                    <s.icon className="h-7 w-7" />
                  </div>
                  <p className="mt-4 text-4xl font-extrabold text-white">{s.value}</p>
                  <p className="mt-1 text-sm text-primary-200 dark:text-slate-400">{t(s.labelKey)}</p>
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
                {t('about.cta.title')}
              </h2>
              <p className="mx-auto mt-4 max-w-2xl text-lg text-primary-100">
                {t('about.cta.subtitle')}
              </p>
              <div className="mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row">
                <Button to="/search" variant="secondary" size="lg">
                  {t('about.cta.browse')}
                  <ArrowRight className="h-5 w-5" />
                </Button>
                <Button to="/become-host" variant="outline" size="lg" className="border-white text-white hover:bg-white hover:text-primary-900">
                  {t('about.cta.host')}
                </Button>
              </div>
            </div>
          </FadeIn>
        </div>
      </section>
    </div>
  );
}
