import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import MobileNav from './MobileNav';

export default function Layout() {
  const location = useLocation();
  const isReader = location.pathname.startsWith('/read/');

  return (
    <div className="min-h-screen bg-limiar-bg">
      <Sidebar />
      <MobileNav />
      <main className={`min-h-screen ${isReader ? '' : 'lg:ml-64 pt-14 lg:pt-0'}`}>
        <div className={`${isReader ? '' : 'p-4 md:p-6 lg:p-8 max-w-7xl mx-auto'}`}>
          <Outlet />
        </div>
      </main>
    </div>
  );
}
