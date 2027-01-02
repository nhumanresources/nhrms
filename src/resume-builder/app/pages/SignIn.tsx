import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import SEO from '@/components/SEO';
import { SiteShell } from '@/components/SiteShell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuth } from '@/contexts/AuthContext';
import { safeNext } from '@/routes';

/** Sign in or create an account, then return to the page that asked for it. */
export default function SignIn() {
  const { user, signIn, signUp } = useAuth();
  const [params] = useSearchParams();
  const next = safeNext(params.get('next'));
  const navigate = useNavigate();
  const [mode, setMode] = useState<'in' | 'up'>('in');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  useEffect(() => {
    if (user) navigate(next, { replace: true });
  }, [user, next, navigate]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError('');
    if (mode === 'up' && password.length < 8) {
      setError('Use at least 8 characters for the password.');
      return;
    }
    setBusy(true);
    const { error: err } = mode === 'in' ? await signIn(email.trim(), password) : await signUp(email.trim(), password);
    setBusy(false);
    if (err) {
      setError(
        /invalid login/i.test(err.message)
          ? 'That email and password do not match. Check them, or create an account.'
          : /registered/i.test(err.message)
            ? 'An account with this email already exists. Sign in instead.'
            : err.message,
      );
      return;
    }
    if (mode === 'up') setSent(true);
  }

  return (
    <SiteShell subtitle="Sign in" tagline="Save your resumes to your account and apply to nHRMS roles." tabs={false}>
      <SEO title="Sign in | nHRMS Resume Builder" description="Sign in to save your resumes and apply to jobs." />
      <div className="container mx-auto max-w-md px-4 py-10">
        <div className="rounded-xl border bg-card p-6 shadow-sm">
          {sent ? (
            <div className="space-y-2 text-sm" data-testid="signup-sent">
              <p className="text-base font-semibold">Check your email</p>
              <p>
                We sent a link to <strong>{email}</strong>. Open it to confirm your account, and you will come back to the
                Resume Builder signed in.
              </p>
            </div>
          ) : (
            <form onSubmit={submit} className="space-y-4">
              <Tabs value={mode} onValueChange={(v) => { setMode(v as 'in' | 'up'); setError(''); }}>
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="in">Sign in</TabsTrigger>
                  <TabsTrigger value="up">Create account</TabsTrigger>
                </TabsList>
              </Tabs>
              <div className="space-y-1">
                <Label htmlFor="si-email">Email</Label>
                <Input id="si-email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label htmlFor="si-password">Password</Label>
                <Input
                  id="si-password"
                  type="password"
                  autoComplete={mode === 'in' ? 'current-password' : 'new-password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
              {error && <p className="text-sm text-destructive" role="alert">{error}</p>}
              <Button type="submit" className="w-full bg-accent font-semibold text-accent-foreground hover:bg-accent/85" disabled={busy}>
                {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {mode === 'in' ? 'Sign in' : 'Create account'}
              </Button>
              {mode === 'in' && (
                <p className="text-center text-xs text-muted-foreground">
                  <a href="/forgot-password" className="underline">Forgot your password?</a>
                </p>
              )}
              <p className="text-xs text-muted-foreground">
                You can build and download resumes without an account. Signing in keeps them safe across devices and is
                needed to apply.
              </p>
            </form>
          )}
        </div>
      </div>
    </SiteShell>
  );
}
