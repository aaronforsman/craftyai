import { Suspense } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { TopNav } from '@/components/nav/TopNav';
import { BottomTabBar } from '@/components/nav/BottomTabBar';

export default function App() {
  const location = useLocation();
  const isAuth = location.pathname.startsWith('/auth');
  const isChat = location.pathname.startsWith('/chat/');

  return (
    <div className="min-h-full flex flex-col bg-chalk">
      {!isChat && <TopNav variant={isAuth ? 'minimal' : 'app'} />}
      <main className="flex-1 pb-20 md:pb-0">
        <Suspense fallback={<div className="p-8 text-pencil">Loading…</div>}>
          <Outlet />
        </Suspense>
      </main>
      <BottomTabBar />
    </div>
  );
}
