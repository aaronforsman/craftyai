import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/lib/auth';

export function ProfileScreen() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="max-w-md mx-auto px-5 py-8">
      <div className="flex items-center gap-4 mb-6">
        <div className="w-16 h-16 rounded-full bg-coral text-white grid place-items-center text-2xl font-extrabold">
          {user?.displayName.slice(0, 1).toUpperCase()}
        </div>
        <div>
          <h1 className="text-h2 text-plum">{user?.displayName}</h1>
          <p className="text-pencil">@{user?.username}</p>
        </div>
      </div>

      <div className="card mb-4">
        <h2 className="text-h3 mb-2">Account</h2>
        <p className="text-pencil text-sm">
          We don't store your email or any personal info — just your craft projects, keyed to this account.
        </p>
      </div>

      <Button
        variant="secondary"
        fullWidth
        onClick={async () => {
          await logout();
          navigate('/auth/login');
        }}
      >
        Sign out
      </Button>
    </div>
  );
}
