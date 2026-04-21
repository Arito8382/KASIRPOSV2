import { useEffect, useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Topbar from '../components/Topbar';

export default function MainLayout() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(window.innerWidth > 768);

  useEffect(() => {
    const handleResize = () => setIsSidebarOpen(window.innerWidth > 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return (
    <div className="relative flex min-h-screen overflow-hidden bg-[#f2f6f5] font-sans text-slate-900">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,_rgba(255,255,255,0.95),_transparent_35%),linear-gradient(180deg,_rgba(255,255,255,0.45),_transparent_32%)]" />
        <div className="absolute left-0 top-0 h-72 w-72 rounded-full bg-teal-100/70 blur-3xl" />
        <div className="absolute right-0 top-24 h-80 w-80 rounded-full bg-sky-100/60 blur-3xl" />
        <div className="absolute bottom-0 right-0 h-80 w-80 rounded-full bg-slate-200/70 blur-3xl" />
      </div>

      <Sidebar isOpen={isSidebarOpen} setIsOpen={setIsSidebarOpen} />

      <div className="relative z-10 flex min-w-0 flex-1 flex-col overflow-hidden">
        <Topbar setSidebarOpen={setIsSidebarOpen} />

        <main className="flex-1 overflow-auto px-4 pb-6 pt-4 lg:px-8 lg:pb-8 lg:pt-5">
          <div className="mx-auto max-w-[1600px]">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
