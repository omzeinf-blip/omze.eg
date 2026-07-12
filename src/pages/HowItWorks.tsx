import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Search, CalendarCheck, Car, Camera, MessageSquare, Banknote,
  ChevronDown, ArrowRight, User, Home,
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { FadeIn, Stagger, StaggerItem } from '../components/ui/Animation';

const RENTER_STEPS = [
  { key: 'step1', icon: Search },
  { key: 'step2', icon: CalendarCheck },
  { key: 'step3', icon: Car },
];

const OWNER_STEPS = [
  { key: 'step1', icon: Camera },
  { key: 'step2', icon: MessageSquare },
  { key: 'step3', icon: Banknote },
];

const FAQ_KEYS = ['1', '2', '3', '4', '5'];

export default function HowItWorks() {
  const { t } = useTranslation();
  const [openFaq, setOpenFaq] = useState<string | null>('1');

  const toggleFaq = (key: string) => {
    setOpenFaq((prev) => (prev === key ? null : key));
  };

  return (
    <div className="min-h-screen bg-background pt-24">
      {/* Hero */}
      <section className="bg-surface py-16 dark:bg-slate-900/50 lg:py-20">
        <div className="mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
          <FadeIn>
            <h1 className="text-4xl font-extrabold text-primary-900 dark:text-white sm:text-5xl">
              {t('howItWorks.page.title')}
            </h1>
            <p className="mt-4 text-lg text-gray-600 dark:text-slate-300">
              {t('howItWorks.page.subtitle')}
            </p>
          </FadeIn>
        </div>
      </section>

      {/* For renters */}
      <section className="py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <FadeIn>
            <div className="flex items-center justify-center gap-3 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-secondary-600 text-white">
                <User className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-3xl font-bold text-primary-900 dark:text-white">
                  {t('howItWorks.renters.title')}
                </h2>
                <p className="mt-1 text-gray-600 dark:text-slate-300">
                  {t('howItWorks.renters.subtitle')}
                </p>
              </div>
            </div>
          </FadeIn>

          <Stagger className="mt-12 grid gap-8 sm:grid-cols-3">
            {RENTER_STEPS.map((step, i) => (
              <StaggerItem key={step.key}>
                <div className="relative text-center">
                  <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-secondary-600 text-white shadow-float">
                    <step.icon className="h-8 w-8" />
                  </div>
                  <div className="mx-auto mt-4 flex h-8 w-8 items-center justify-center rounded-full bg-primary-900 text-sm font-bold text-white dark:bg-white dark:text-primary-900">
                    {i + 1}
                  </div>
                  <h3 className="mt-4 text-lg font-bold text-primary-900 dark:text-white">
                    {t(`howItWorks.renters.${step.key}.title`)}
                  </h3>
                  <p className="mt-2 text-sm text-gray-500 dark:text-slate-400">
                    {t(`howItWorks.renters.${step.key}.desc`)}
                  </p>
                </div>
              </StaggerItem>
            ))}
          </Stagger>

          <FadeIn delay={0.1}>
            <div className="mt-10 text-center">
              <Button to="/search" size="lg">
                {t('howItWorks.cta.rent')}
                <ArrowRight className="h-5 w-5" />
              </Button>
            </div>
          </FadeIn>
        </div>
      </section>

      {/* For owners */}
      <section className="bg-surface py-16 dark:bg-slate-900/50 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <FadeIn>
            <div className="flex items-center justify-center gap-3 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-accent-500 text-white">
                <Home className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-3xl font-bold text-primary-900 dark:text-white">
                  {t('howItWorks.owners.title')}
                </h2>
                <p className="mt-1 text-gray-600 dark:text-slate-300">
                  {t('howItWorks.owners.subtitle')}
                </p>
              </div>
            </div>
          </FadeIn>

          <Stagger className="mt-12 grid gap-8 sm:grid-cols-3">
            {OWNER_STEPS.map((step, i) => (
              <StaggerItem key={step.key}>
                <div className="relative text-center">
                  <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-accent-500 text-white shadow-float">
                    <step.icon className="h-8 w-8" />
                  </div>
                  <div className="mx-auto mt-4 flex h-8 w-8 items-center justify-center rounded-full bg-primary-900 text-sm font-bold text-white dark:bg-white dark:text-primary-900">
                    {i + 1}
                  </div>
                  <h3 className="mt-4 text-lg font-bold text-primary-900 dark:text-white">
                    {t(`howItWorks.owners.${step.key}.title`)}
                  </h3>
                  <p className="mt-2 text-sm text-gray-500 dark:text-slate-400">
                    {t(`howItWorks.owners.${step.key}.desc`)}
                  </p>
                </div>
              </StaggerItem>
            ))}
          </Stagger>

          <FadeIn delay={0.1}>
            <div className="mt-10 text-center">
              <Button to="/become-host" variant="secondary" size="lg">
                {t('howItWorks.cta.host')}
                <ArrowRight className="h-5 w-5" />
              </Button>
            </div>
          </FadeIn>
        </div>
      </section>

      {/* FAQ */}
      <section className="py-16 lg:py-20">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <FadeIn>
            <div className="text-center">
              <h2 className="text-3xl font-bold text-primary-900 dark:text-white sm:text-4xl">
                {t('howItWorks.faq.title')}
              </h2>
              <p className="mt-4 text-lg text-gray-600 dark:text-slate-300">
                {t('howItWorks.faq.subtitle')}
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
      <section className="pb-16 lg:pb-24">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <FadeIn>
            <div className="card overflow-hidden bg-gradient-to-br from-primary-900 to-secondary-600 p-10 text-center sm:p-16">
              <h2 className="text-3xl font-bold text-white sm:text-4xl">
                {t('howItWorks.cta.title')}
              </h2>
              <p className="mx-auto mt-4 max-w-2xl text-lg text-primary-100">
                {t('howItWorks.cta.subtitle')}
              </p>
              <div className="mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row">
                <Button to="/search" variant="secondary" size="lg">
                  {t('howItWorks.cta.rent')}
                  <ArrowRight className="h-5 w-5" />
                </Button>
                <Button to="/become-host" variant="outline" size="lg" className="border-white text-white hover:bg-white hover:text-primary-900">
                  {t('howItWorks.cta.host')}
                </Button>
              </div>
            </div>
          </FadeIn>
        </div>
      </section>
    </div>
  );
}
