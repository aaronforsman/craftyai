import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { PinInput } from '@/components/ui/PinInput';
import { useAuth } from '@/lib/auth';
import { ApiError } from '@/lib/api';

export function LoginScreen() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [pin, setPin] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (overridePin?: string) => {
    setError(null);
    if (!username) {
      setError('Tell me your username so I know who you are!');
      return;
    }
    const final = overridePin ?? pin;
    if (final.length !== 4) {
      setError('Your PIN should be 4 digits.');
      return;
    }
    try {
      setBusy(true);
      await login(username, final);
      navigate('/');
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("Hmm, something didn't work. Try again?");
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-64px)] flex items-center justify-center px-5 py-10">
      <div className="w-full max-w-sm">
        <h1 className="text-h1 text-plum mb-1">Welcome back</h1>
        <p className="text-pencil mb-8">Sign in to keep making.</p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
          className="space-y-6"
        >
          <Input
            label="Username"
            placeholder="e.g. elaina"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            value={username}
            onChange={(e) => setUsername(e.target.value.trim())}
            disabled={busy}
          />
          <div>
            <span className="block text-caption text-pencil mb-2 font-semibold">Your 4-digit PIN</span>
            <PinInput value={pin} onChange={setPin} onComplete={(v) => void submit(v)} disabled={busy} />
          </div>
          {error && <p className="text-amber font-semibold text-sm">{error}</p>}
          <Button type="submit" fullWidth size="lg" disabled={busy}>
            {busy ? 'One sec…' : 'Log in'}
          </Button>
        </form>

        <p className="mt-6 text-center text-pencil">
          New here?{' '}
          <Link to="/auth/signup" className="text-coral font-bold">
            Make an account
          </Link>
        </p>
      </div>
    </div>
  );
}
