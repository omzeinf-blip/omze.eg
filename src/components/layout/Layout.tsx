import { type ReactNode } from 'react';
import { Outlet } from 'react-router-dom';
import { Navbar } from './Navbar';
import { Footer } from './Footer';

interface LayoutProps {
  children?: ReactNode;
  showFooter?: boolean;
  showNavbar?: boolean;
}

export function Layout({ children, showFooter = true, showNavbar = true }: LayoutProps) {
  return (
    <div className="min-h-screen bg-background dark:bg-slate-950 flex flex-col">
      {showNavbar && <Navbar />}
      <main className="flex-1">
        {children || <Outlet />}
      </main>
      {showFooter && <Footer />}
    </div>
  );
}
