import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { PinInput } from '@/components/ui/PinInput';
import { useAuth } from '@/lib/auth';
import { ApiError } from '@/lib/api';

export function SignupScreen() {
  const { signup } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [pin, setPin] = useState('');
  const [confirm, setConfirm] = useState('');
  const [step, setStep] = useState<'pin' | 'confirm'>('pin');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handlePinComplete = (value: string) => {
    setPin(value);
    setStep('confirm');
  };

  const handleConfirmComplete = (value: string) => {
    setConfirm(value);
    if (pin !== value) {
      setError("Those PINs don't match — try again.");
      setConfirm('');
      return;
    }
    void doSignup(value);
  };

  const doSignup = async (finalPin: string) => {
    setError(null);
    if (!username || username.length < 3) {
      setError('Pick a username 3-20 characters long.');
      return;
    }
    if (!displayName) {
      setError('What should we call you?');
      return;
    }
    try {
      setBusy(true);
      await signup({ username, displayName, pin: finalPin });
      navigate('/');
    } catch (err) {
      if (err instanceof ApiError) setError(err.message);
      else setError("That didn't work — try again?");
      setStep('pin');
      setPin('');
      setConfirm('');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-64px)] flex items-center justify-center px-5 py-10">
      <div className="w-full max-w-sm">
        <h1 className="text-h1 text-plum mb-1">Make an account</h1>
        <p className="text-pencil mb-8">No email needed. Just a name and a PIN.</p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
          }}
          className="space-y-5"
        >
          <Input
            label="Username (you'll use this to log in)"
            placeholder="e.g. elaina"
            autoCapitalize="none"
            spellCheck={false}
            value={username}
            onChange={(e) => setUsername(e.target.value.trim())}
            disabled={busy}
          />
          <Input
            label="What should I call you?"
            placeholder="e.g. Elaina"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            disabled={busy}
          />
          <div>
            <span className="block text-caption text-pencil mb-2 font-semibold">
              {step === 'pin' ? 'Pick a 4-digit PIN' : 'Confirm your PIN'}
            </span>
            {step === 'pin' ? (
              <PinInput value={pin} onChange={setPin} onComplete={handlePinComplete} disabled={busy} />
            ) : (
              <PinInput
                value={confirm}
                onChange={setConfirm}
                onComplete={handleConfirmComplete}
                disabled={busy}
                autoFocus
              />
            )}
          </div>
          {error && <p className="text-amber font-semibold text-sm">{error}</p>}
          <Button
            type="button"
            fullWidth
            size="lg"
            disabled={busy || pin.length !== 4 || confirm.length !== 4}
            onClick={() => void doSignup(confirm || pin)}
          >
            {busy ? 'Setting up…' : 'Create account'}
          </Button>
        </form>

        <p className="mt-6 text-center text-pencil">
          Already have an account?{' '}
          <Link to="/auth/login" className="text-coral font-bold">
            Log in
          </Link>
        </p>
      </div>
    </div>
  );
}
