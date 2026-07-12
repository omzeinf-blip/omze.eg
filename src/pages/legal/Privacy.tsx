import { useTranslation } from 'react-i18next';
import { ShieldCheck, ArrowLeft } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { FadeIn } from '../../components/ui/Animation';

const SECTIONS = ['s1', 's2', 's3', 's4', 's5', 's6', 's7', 's8', 's9', 's10'];

export default function Privacy() {
  const { t } = useTranslation();

  return (
    <div className="min-h-screen bg-background pt-24">
      {/* Hero */}
      <section className="bg-surface py-16 dark:bg-slate-900/50">
        <div className="mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
          <FadeIn>
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-secondary-600 text-white">
              <ShieldCheck className="h-8 w-8" />
            </div>
            <h1 className="mt-6 text-4xl font-extrabold text-primary-900 dark:text-white sm:text-5xl">
              {t('legal.privacy.title')}
            </h1>
            <p className="mt-4 text-lg text-gray-600 dark:text-slate-300">
              {t('legal.privacy.subtitle')}
            </p>
            <p className="mt-3 text-sm text-gray-400 dark:text-slate-500">
              {t('legal.lastUpdated')}: 1 January 2025
            </p>
          </FadeIn>
        </div>
      </section>

      {/* Content */}
      <section className="py-16 lg:py-20">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <FadeIn>
            <div className="card p-8 sm:p-12">
              <p className="text-base leading-relaxed text-gray-700 dark:text-slate-200">
                {t('legal.privacy.intro')}
              </p>

              <div className="mt-10 space-y-8">
                {SECTIONS.map((s) => (
                  <div key={s}>
                    <h2 className="text-xl font-bold text-primary-900 dark:text-white">
                      {t(`legal.privacy.${s}.title`)}
                    </h2>
                    <p className="mt-3 text-sm leading-relaxed text-gray-600 dark:text-slate-300">
                      {t(`legal.privacy.${s}.body`)}
                    </p>
                  </div>
                ))}
              </div>

              <div className="mt-12 border-t border-gray-100 pt-8 dark:border-slate-700">
                <Button to="/" variant="outline">
                  <ArrowLeft className="h-5 w-5" />
                  {t('common.back')}
                </Button>
              </div>
            </div>
          </FadeIn>
        </div>
      </section>
    </div>
  );
}
