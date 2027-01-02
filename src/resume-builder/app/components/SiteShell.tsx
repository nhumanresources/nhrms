import type { ReactNode } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Briefcase, FileText, Inbox, LogIn, LogOut, ArrowLeft } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { R } from '@/routes';
import { cn } from '@/lib/utils';

const TABS = [
  { to: R.home, label: 'Resume', icon: FileText, end: true },
  { to: R.jobs, label: 'Matching jobs', icon: Briefcase, end: false },
  { to: R.applications, label: 'My applications', icon: Inbox, end: false },
];

/**
 * Header, title band and footer for every Resume Builder page. The builder is a
 * separate static app, so links back to the main site are plain <a href>.
 */
export function SiteShell({
  children,
  subtitle = 'Free Resume Builder',
  tagline = 'Write it once, keep it current, apply with it.',
  tabs = true,
}: {
  children: ReactNode;
  subtitle?: string;
  tagline?: string;
  tabs?: boolean;
}) {
  const { user, signOut } = useAuth();
  const { pathname, search } = useLocation();

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="sticky top-0 z-40 border-b bg-card">
        <div className="container mx-auto flex h-16 items-center justify-between gap-4 px-4">
          <a href="/" className="font-heading text-xl font-extrabold tracking-tight" aria-label="nHRMS home">
            nHRMS
          </a>
          <div className="flex items-center gap-1 text-sm">
            <a href="/" className="hidden items-center gap-1 rounded-full px-3 py-2 font-medium hover:bg-accent sm:flex">
              <ArrowLeft className="h-4 w-4" /> nhrms.com
            </a>
            {user ? (
              <button
                type="button"
                onClick={() => signOut()}
                className="flex items-center gap-1 rounded-full px-3 py-2 font-medium hover:bg-accent"
                title={user.email ?? undefined}
              >
                <LogOut className="h-4 w-4" /> Sign out
              </button>
            ) : (
              <Link
                to={R.signIn(pathname + search)}
                className="flex items-center gap-1 rounded-full bg-accent px-4 py-2 font-semibold text-accent-foreground hover:bg-accent/85"
              >
                <LogIn className="h-4 w-4" /> Sign in
              </Link>
            )}
          </div>
        </div>
      </header>

      <div className="border-b bg-[hsl(var(--brand-cream-light))]">
        <div className="container mx-auto px-4 pt-6">
          <h1 className="text-2xl font-extrabold tracking-tight">{subtitle}</h1>
          <p className="text-sm text-muted-foreground">{tagline}</p>
        </div>
        {tabs ? (
          <nav className="container mx-auto mt-3 flex gap-1 overflow-x-auto px-4" aria-label="Resume Builder">
            {TABS.map((t) => (
              <NavLink
                key={t.to}
                to={t.to}
                end={t.end}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-1.5 whitespace-nowrap border-b-[3px] px-3 py-3 text-sm font-semibold transition-colors',
                    isActive
                      ? 'border-[hsl(var(--brand-orange))] text-foreground'
                      : 'border-transparent text-muted-foreground hover:text-foreground',
                  )
                }
              >
                <t.icon className="h-4 w-4" />
                {t.label}
              </NavLink>
            ))}
          </nav>
        ) : (
          <div className="h-5" />
        )}
      </div>

      <main className="flex-1">{children}</main>

      <footer className="bg-[hsl(0_0%_13%)] text-[hsl(0_0%_88%)]">
        <div className="container mx-auto flex flex-col gap-3 px-4 py-8 text-sm sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} nHRMS. The resume builder is free to use.</p>
          <nav className="flex flex-wrap gap-4">
            <a href="/" className="hover:text-white">Home</a>
            <a href="/contact" className="hover:text-white">Contact</a>
            <a href="/privacy" className="hover:text-white">Privacy</a>
            <a href="/terms" className="hover:text-white">Terms</a>
          </nav>
        </div>
      </footer>
    </div>
  );
}
