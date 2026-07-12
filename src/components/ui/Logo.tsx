import { Link } from 'react-router-dom';

interface LogoProps {
  className?: string;
  variant?: 'full' | 'mark';
  light?: boolean;
}

export function Logo({ className = '', variant = 'full', light = false }: LogoProps) {
  const textColor = light ? 'text-white' : 'text-primary-900 dark:text-white';
  const subColor = light ? 'text-white/60' : 'text-secondary-600 dark:text-secondary-400';

  return (
    <Link to="/" className={`inline-flex items-center gap-2.5 ${className}`} aria-label="OMZE Home">
      <div className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-primary-900 to-secondary-600 shadow-md">
        <span className="font-heading text-lg font-extrabold text-white">O</span>
        <div className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-accent-500 ring-2 ring-white dark:ring-slate-900" />
      </div>
      {variant === 'full' && (
        <div className="flex flex-col leading-none">
          <span className={`font-heading text-xl font-extrabold tracking-tight ${textColor}`}>
            OMZE
          </span>
          <span className={`text-[10px] font-medium tracking-wide ${subColor}`}>
            DRIVE EGYPT
          </span>
        </div>
      )}
    </Link>
  );
}
