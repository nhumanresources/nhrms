import { Outlet } from 'react-router-dom';
import { ResumeStoreProvider } from '@/components/resume/ResumeStore';
import { SiteShell } from '@/components/SiteShell';

/** Shared shell for the candidate pages: one resume store, one sub-nav. */
export default function ResumeLayout() {
  return (
    <ResumeStoreProvider>
      <SiteShell>
        <Outlet />
      </SiteShell>
    </ResumeStoreProvider>
  );
}
