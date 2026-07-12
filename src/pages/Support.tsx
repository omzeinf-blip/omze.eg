import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Search, ChevronDown, Calendar, CreditCard, User, Shield, Home,
  ArrowRight, Headphones,
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { FadeIn, Stagger, StaggerItem } from '../components/ui/Animation';

const CATEGORIES = [
  { key: 'booking', icon: Calendar, color: 'text-secondary-600 bg-secondary-50 dark:bg-secondary-600/10' },
  { key: 'payments', icon: CreditCard, color: 'text-accent-500 bg-accent-50 dark:bg-accent-500/10' },
  { key: 'account', icon: User, color: 'text-primary-700 bg-primary-50 dark:bg-primary-700/10' },
  { key: 'safety', icon: Shield, color: 'text-red-600 bg-red-50 dark:bg-red-600/10' },
  { key: 'hosting', icon: Home, color: 'text-green-600 bg-green-50 dark:bg-green-600/10' },
];

const FAQ_KEYS = ['1', '2', '3', '4', '5'];

export default function Support() {
  const { t } = useTranslation();
  const [query, setQuery] = useState('');
  const [openFaq, setOpenFaq] = useState<string | null>('1');

  const toggleFaq = (key: string) => {
    setOpenFaq((prev) => (prev === key ? null : key));
  };

  return (
    <div className="min-h-screen bg-background pt-24">
      {/* Hero with search */}
      <section className="bg-surface py-16 dark:bg-slate-900/50 lg:py-20">
        <div className="mx-auto max-w-3xl px-4 text-center sm:px-6 lg:px-8">
          <FadeIn>
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-secondary-600 text-white">
              <Headphones className="h-8 w-8" />
            </div>
            <h1 className="mt-6 text-4xl font-extrabold text-primary-900 dark:text-white sm:text-5xl">
              {t('support.hero.title')}
            </h1>
            <p className="mt-4 text-lg text-gray-600 dark:text-slate-300">
              {t('support.hero.subtitle')}
            </p>

            <div className="mt-8 flex gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={t('support.search.placeholder')}
                  className="input-field pl-12"
                />
              </div>
              <Button size="md">{t('support.search.button')}</Button>
            </div>
          </FadeIn>
        </div>
      </section>

      {/* Categories */}
      <section className="py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <FadeIn>
            <div className="text-center">
              <h2 className="text-3xl font-bold text-primary-900 dark:text-white sm:text-4xl">
                {t('support.categories.title')}
              </h2>
              <p className="mt-4 text-lg text-gray-600 dark:text-slate-300">
                {t('support.categories.subtitle')}
              </p>
            </div>
          </FadeIn>

          <Stagger className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {CATEGORIES.map((cat) => (
              <StaggerItem key={cat.key}>
                <button
                  onClick={() => (window.location.href = '/contact')}
                  className="card flex w-full items-start gap-4 p-6 text-start transition-transform hover:-translate-y-1"
                >
                  <div className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl ${cat.color}`}>
                    <cat.icon className="h-7 w-7" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-primary-900 dark:text-white">
                      {t(`support.cat.${cat.key}`)}
                    </h3>
                    <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">
                      {t(`support.cat.${cat.key}.desc`)}
                    </p>
                  </div>
                </button>
              </StaggerItem>
            ))}
          </Stagger>
        </div>
      </section>

      {/* FAQ */}
      <section className="bg-surface py-16 dark:bg-slate-900/50 lg:py-20">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <FadeIn>
            <div className="text-center">
              <h2 className="text-3xl font-bold text-primary-900 dark:text-white sm:text-4xl">
                {t('support.faq.title')}
              </h2>
              <p className="mt-4 text-lg text-gray-600 dark:text-slate-300">
                {t('support.faq.subtitle')}
              </p>
            </div>
          </FadeIn>

          <Stagger className="mt-10 space-y-4">
            {FAQ_KEYS.map((key) => {
              const isOpen = openFaq === key;
              return (
                <StaggerItem key={key}>
                  <div className="card overflow-hidden">
                    <button
                      onClick={() => toggleFaq(key)}
                      className="flex w-full items-center justify-between gap-4 p-5 text-start"
                    >
                      <span className="text-base font-semibold text-primary-900 dark:text-white">
                        {t(`faq.${key}.q`)}
                      </span>
                      <ChevronDown
                        className={`h-5 w-5 shrink-0 text-gray-400 transition-transform ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    <div
                      className={`grid transition-all ${
                        isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                      }`}
                    >
                      <div className="overflow-hidden">
                        <p className="px-5 pb-5 text-sm leading-relaxed text-gray-600 dark:text-slate-300">
                          {t(`faq.${key}.a`)}
                        </p>
                      </div>
                    </div>
                  </div>
                </StaggerItem>
              );
            })}
          </Stagger>
        </div>
      </section>

      {/* CTA */}
      <section className="py-16 lg:py-24">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <FadeIn>
            <div className="card overflow-hidden bg-gradient-to-br from-primary-900 to-secondary-600 p-10 text-center sm:p-16">
              <h2 className="text-3xl font-bold text-white sm:text-4xl">
                {t('support.cta.title')}
              </h2>
              <p className="mx-auto mt-4 max-w-2xl text-lg text-primary-100">
                {t('support.cta.subtitle')}
              </p>
              <div className="mt-8">
                <Button to="/contact" variant="secondary" size="lg">
                  {t('support.cta.button')}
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
