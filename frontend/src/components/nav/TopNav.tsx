import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '@/lib/auth';

interface Props {
  variant?: 'app' | 'minimal';
}

export function TopNav({ variant = 'app' }: Props) {
  const { user } = useAuth();

  return (
    <header className="sticky top-0 z-20 bg-chalk/95 backdrop-blur border-b border-pebble">
      <div className="max-w-5xl mx-auto px-5 py-3 flex items-center justify-between gap-3 safe-top">
        <Link to="/" className="font-display font-extrabold text-xl">
          <span className="text-plum">Crafty</span>
          <span className="text-coral">AI</span>
        </Link>
        {variant === 'app' && user && (
          <nav className="hidden md:flex items-center gap-6 text-sm font-semibold">
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                isActive ? 'text-plum border-b-2 border-coral pb-0.5' : 'text-ink hover:text-plum'
              }
            >
              Home
            </NavLink>
            <NavLink
              to="/projects"
              className={({ isActive }) =>
                isActive ? 'text-plum border-b-2 border-coral pb-0.5' : 'text-ink hover:text-plum'
              }
            >
              My Projects
            </NavLink>
            <NavLink
              to="/profile"
              className={({ isActive }) =>
                isActive ? 'text-plum border-b-2 border-coral pb-0.5' : 'text-ink hover:text-plum'
              }
            >
              Profile
            </NavLink>
          </nav>
        )}
        {user ? (
          <Link
            to="/profile"
            className="w-9 h-9 rounded-full bg-coral text-white grid place-items-center font-bold"
            aria-label="Profile"
          >
            {user.displayName.slice(0, 1).toUpperCase()}
          </Link>
        ) : (
          <Link to="/auth/login" className="text-sm font-semibold text-coral">
            Log in
          </Link>
        )}
      </div>
    </header>
  );
}
