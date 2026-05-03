import { Navigate, createBrowserRouter } from 'react-router-dom';
import App from './App';
import { useAuth } from './lib/auth';
import { LoginScreen } from './screens/Login';
import { SignupScreen } from './screens/Signup';
import { HomeScreen } from './screens/Home';
import { ChatScreen } from './screens/Chat';
import { ProjectDetailScreen } from './screens/ProjectDetail';
import { StepByStepScreen } from './screens/StepByStep';
import { MyProjectsScreen } from './screens/MyProjects';
import { ProfileScreen } from './screens/Profile';

function RequireAuth({ children }: { children: JSX.Element }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="p-8 text-pencil">Loading…</div>;
  if (!user) return <Navigate to="/auth/login" replace />;
  return children;
}

function RequireGuest({ children }: { children: JSX.Element }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="p-8 text-pencil">Loading…</div>;
  if (user) return <Navigate to="/" replace />;
  return children;
}

export const router = createBrowserRouter([
  {
    element: <App />,
    children: [
      {
        path: '/',
        element: (
          <RequireAuth>
            <HomeScreen />
          </RequireAuth>
        ),
      },
      {
        path: '/projects',
        element: (
          <RequireAuth>
            <MyProjectsScreen />
          </RequireAuth>
        ),
      },
      {
        path: '/projects/:id',
        element: (
          <RequireAuth>
            <ProjectDetailScreen />
          </RequireAuth>
        ),
      },
      {
        path: '/projects/:id/steps',
        element: (
          <RequireAuth>
            <StepByStepScreen />
          </RequireAuth>
        ),
      },
      {
        path: '/chat',
        element: (
          <RequireAuth>
            <ChatScreen />
          </RequireAuth>
        ),
      },
      {
        path: '/chat/:projectId',
        element: (
          <RequireAuth>
            <ChatScreen />
          </RequireAuth>
        ),
      },
      {
        path: '/profile',
        element: (
          <RequireAuth>
            <ProfileScreen />
          </RequireAuth>
        ),
      },
      {
        path: '/auth/login',
        element: (
          <RequireGuest>
            <LoginScreen />
          </RequireGuest>
        ),
      },
      {
        path: '/auth/signup',
        element: (
          <RequireGuest>
            <SignupScreen />
          </RequireGuest>
        ),
      },
    ],
  },
]);
