import { NavLink, Outlet } from 'react-router-dom';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { ResumeStoreProvider } from '@/components/resume/ResumeStore';
import { cn } from '@/lib/utils';
import { FileText, Briefcase, Inbox } from 'lucide-react';

const tabs = [
  { to: '/resume-builder', label: 'Resume', icon: FileText, end: true },
  { to: '/resume-builder/jobs', label: 'Matching jobs', icon: Briefcase, end: false },
  { to: '/resume-builder/applications', label: 'My applications', icon: Inbox, end: false },
];

/** Shared shell for every Resume Builder page: one resume store, one sub-nav. */
export default function ResumeLayout() {
  return (
    <ResumeStoreProvider>
      <div className="flex min-h-screen flex-col bg-muted/30">
        <Navbar />
        {/* Dark band so the site's transparent navbar stays readable */}
        <div className="bg-primary pt-24 text-primary-foreground">
          <div className="container mx-auto px-4 pb-2">
            <p className="text-lg font-semibold">Free Resume Builder</p>
            <p className="text-sm text-primary-foreground/75">Write it once, keep it current, apply with it.</p>
          </div>
          <nav className="container mx-auto flex gap-1 overflow-x-auto px-4" aria-label="Resume Builder">
            {tabs.map((t) => (
              <NavLink
                key={t.to}
                to={t.to}
                end={t.end}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-1.5 whitespace-nowrap border-b-2 px-3 py-3 text-sm font-medium transition-colors',
                    isActive ? 'border-orange-400 text-white' : 'border-transparent text-primary-foreground/70 hover:text-white',
                  )
                }
              >
                <t.icon className="h-4 w-4" />
                {t.label}
              </NavLink>
            ))}
          </nav>
        </div>
        <main className="flex-1">
          <Outlet />
        </main>
        <Footer />
      </div>
    </ResumeStoreProvider>
  );
}
