import { useTranslation } from 'react-i18next';
import { ArrowRight, Car as CarIcon } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { FadeIn, Stagger, StaggerItem } from '../components/ui/Animation';

interface CategoryItem {
  key: string;
  image: string;
}

const CATEGORIES: CategoryItem[] = [
  {
    key: 'sedan',
    image: 'https://images.pexels.com/photos/170811/pexels-photo-170811.jpeg?auto=compress&cs=tinysrgb&w=800',
  },
  {
    key: 'suv',
    image: 'https://images.pexels.com/photos/120049/pexels-photo-120049.jpeg?auto=compress&cs=tinysrgb&w=800',
  },
  {
    key: 'sports',
    image: 'https://images.pexels.com/photos/1592384/pexels-photo-1592384.jpeg?auto=compress&cs=tinysrgb&w=800',
  },
  {
    key: 'luxury',
    image: 'https://images.pexels.com/photos/372946/pexels-photo-372946.jpeg?auto=compress&cs=tinysrgb&w=800',
  },
  {
    key: 'electric',
    image: 'https://images.pexels.com/photos/3776322/pexels-photo-3776322.jpeg?auto=compress&cs=tinysrgb&w=800',
  },
  {
    key: 'van',
    image: 'https://images.pexels.com/photos/3537363/pexels-photo-3537363.jpeg?auto=compress&cs=tinysrgb&w=800',
  },
  {
    key: 'pickup',
    image: 'https://images.pexels.com/photos/3802510/pexels-photo-3802510.jpeg?auto=compress&cs=tinysrgb&w=800',
  },
];

export default function Categories() {
  const { t } = useTranslation();

  return (
    <div className="min-h-screen bg-background pt-24">
      {/* Hero */}
      <section className="bg-surface py-16 dark:bg-slate-900/50 lg:py-20">
        <div className="mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
          <FadeIn>
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-secondary-600 text-white">
              <CarIcon className="h-8 w-8" />
            </div>
            <h1 className="mt-6 text-4xl font-extrabold text-primary-900 dark:text-white sm:text-5xl">
              {t('categories.page.title')}
            </h1>
            <p className="mt-4 text-lg text-gray-600 dark:text-slate-300">
              {t('categories.page.subtitle')}
            </p>
          </FadeIn>
        </div>
      </section>

      {/* Categories grid */}
      <section className="py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Stagger className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {CATEGORIES.map((cat) => (
              <StaggerItem key={cat.key}>
                <a
                  href={`/search-results?category=${cat.key}`}
                  className="group block h-full overflow-hidden rounded-3xl bg-surface shadow-card transition-all hover:-translate-y-1 hover:shadow-float dark:bg-slate-800"
                >
                  <div className="relative h-56 overflow-hidden">
                    <img
                      src={cat.image}
                      alt={t(`categories.${cat.key}`)}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
                      loading="lazy"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />
                    <div className="absolute bottom-0 left-0 right-0 p-6">
                      <h3 className="text-2xl font-bold text-white">
                        {t(`categories.${cat.key}`)}
                      </h3>
                    </div>
                  </div>
                  <div className="p-6">
                    <p className="text-sm text-gray-500 dark:text-slate-400">
                      {t(`categories.${cat.key}.desc`)}
                    </p>
                    <div className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-secondary-600 transition-colors group-hover:text-secondary-700">
                      {t('categories.page.cta')}
                      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                    </div>
                  </div>
                </a>
              </StaggerItem>
            ))}
          </Stagger>

          {/* CTA */}
          <FadeIn delay={0.1}>
            <div className="mt-12 text-center">
              <Button to="/search" size="lg">
                {t('notFound.browseCars')}
                <ArrowRight className="h-5 w-5" />
              </Button>
            </div>
          </FadeIn>
        </div>
      </section>
    </div>
  );
}
