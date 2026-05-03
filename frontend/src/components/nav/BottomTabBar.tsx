import { NavLink, useLocation } from 'react-router-dom';

const TABS = [
  { to: '/', label: 'Home', icon: '🏠' },
  { to: '/projects', label: 'Projects', icon: '📁' },
  { to: '/chat', label: 'Create', icon: '✨', primary: true },
  { to: '/profile', label: 'Profile', icon: '👤' },
];

export function BottomTabBar() {
  const location = useLocation();
  // Hide bar on chat / step screens to maximise content (still reachable via back).
  if (
    location.pathname.startsWith('/chat/') ||
    location.pathname.startsWith('/projects/') ||
    location.pathname.startsWith('/auth')
  ) {
    return null;
  }
  return (
    <nav className="fixed bottom-0 inset-x-0 bg-chalk/95 backdrop-blur border-t border-pebble z-30 safe-bottom md:hidden">
      <ul className="grid grid-cols-4">
        {TABS.map((t) => (
          <li key={t.to}>
            <NavLink
              to={t.to}
              end={t.to === '/'}
              className={({ isActive }) =>
                `flex flex-col items-center gap-0.5 py-2.5 text-caption font-semibold transition ${
                  isActive ? 'text-coral' : 'text-pencil'
                }`
              }
            >
              <span aria-hidden className="text-lg leading-none">
                {t.icon}
              </span>
              <span>{t.label}</span>
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
