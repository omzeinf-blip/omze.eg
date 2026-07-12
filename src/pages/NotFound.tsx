import { useTranslation } from 'react-i18next';
import { Home, Search, CarFront } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { FadeIn } from '../components/ui/Animation';

export default function NotFound() {
  const { t } = useTranslation();

  return (
    <div className="min-h-screen bg-background pt-24">
      <div className="mx-auto flex min-h-[calc(100vh-6rem)] max-w-3xl flex-col items-center justify-center px-4 py-16 text-center sm:px-6 lg:px-8">
        <FadeIn>
          <div className="relative mb-8">
            <CarFront className="mx-auto h-24 w-24 text-primary-900/10 dark:text-white/10" strokeWidth={1} />
            <span className="absolute inset-0 flex items-center justify-center text-7xl font-extrabold text-gradient sm:text-8xl">
              {t('notFound.number')}
            </span>
          </div>
        </FadeIn>

        <FadeIn delay={0.1}>
          <h1 className="text-2xl font-bold text-primary-900 dark:text-white sm:text-3xl">
            {t('notFound.message')}
          </h1>
        </FadeIn>

        <FadeIn delay={0.2}>
          <div className="mt-10 flex flex-col items-center gap-4 sm:flex-row">
            <Button to="/" size="lg">
              <Home className="h-5 w-5" />
              {t('notFound.backHome')}
            </Button>
            <Button to="/search" variant="outline" size="lg">
              <Search className="h-5 w-5" />
              {t('notFound.browseCars')}
            </Button>
          </div>
        </FadeIn>
      </div>
    </div>
  );
}
