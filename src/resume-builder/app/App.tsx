import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { AuthProvider } from '@/contexts/AuthContext';
import { BASE } from '@/routes';
import ResumeLayout from '@/pages/resume/ResumeLayout';
import ResumeBuilder from '@/pages/resume/ResumeBuilder';

const ResumeJobs = lazy(() => import('@/pages/resume/ResumeJobs'));
const ResumeApply = lazy(() => import('@/pages/resume/ResumeApply'));
const ResumeApplications = lazy(() => import('@/pages/resume/ResumeApplications'));
const RecruiterInbox = lazy(() => import('@/pages/resume/RecruiterInbox'));
const SignIn = lazy(() => import('@/pages/SignIn'));

const Loading = () => <div className="p-10 text-center text-sm text-muted-foreground">Loading…</div>;

export default function App() {
  return (
    <HelmetProvider>
      <AuthProvider>
        <TooltipProvider>
          <BrowserRouter basename={BASE}>
            <Suspense fallback={<Loading />}>
              <Routes>
                <Route element={<ResumeLayout />}>
                  <Route index element={<ResumeBuilder />} />
                  <Route path="jobs" element={<ResumeJobs />} />
                  <Route path="apply" element={<ResumeApply />} />
                  <Route path="applications" element={<ResumeApplications />} />
                </Route>
                <Route path="recruiter" element={<RecruiterInbox />} />
                <Route path="sign-in" element={<SignIn />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Suspense>
          </BrowserRouter>
          <Toaster richColors position="top-center" />
        </TooltipProvider>
      </AuthProvider>
    </HelmetProvider>
  );
}
