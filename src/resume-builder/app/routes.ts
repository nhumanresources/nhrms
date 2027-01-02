// Paths inside the Resume Builder. The router runs with basename "/resume-builder",
// and each folder has its own index.html on the static host, so paths end in "/".
export const BASE = '/resume-builder';

export const R = {
  home: '/',
  jobs: '/jobs/',
  applications: '/applications/',
  recruiter: '/recruiter/',
  apply: (jobId: string) => `/apply/?job=${encodeURIComponent(jobId)}`,
  signIn: (back: string) => `/sign-in/?next=${encodeURIComponent(back)}`,
};

/** Only allow returning to pages inside the builder after sign-in. */
export function safeNext(next: string | null): string {
  if (!next || !next.startsWith('/') || next.startsWith('//')) return R.home;
  return next;
}
