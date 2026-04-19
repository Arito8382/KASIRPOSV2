import { useState, useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import { Menu, Bell, Search } from 'lucide-react';
import Sidebar from './Sidebar';
import Topbar from '../Components/Topbar';

export default function MainLayout() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(window.innerWidth >= 768);

  useEffect(() => {
    const handleResize = () => setIsSidebarOpen(window.innerWidth >= 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Ambil data user dari localStorage dengan aman
  const userStr = localStorage.getItem('ambajoss_user');
  const user = userStr ? JSON.parse(userStr) : null;

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden font-sans selection:bg-indigo-200 text-slate-800">
      <Sidebar isOpen={isSidebarOpen} setIsOpen={setIsSidebarOpen} />
      
      <div className="flex-1 flex flex-col h-full overflow-hidden relative">
        {/* Topbar ala Bootstrap 5 (White, shadow-sm) tapi lebih modern */}
        <header className="h-16 bg-white border-b border-slate-200 shadow-sm flex items-center justify-between px-4 md:px-6 z-30 transition-all">
          
          {/* Bagian Kiri: Tombol Menu & Search */}
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setIsSidebarOpen(true)}
              className="md:hidden p-2 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-colors"
            >
              <Menu size={24} />
            </button>
            
            {/* Search Bar (Sembunyi di HP, muncul di PC) */}
            <div className="hidden md:flex items-center bg-slate-50 px-3 py-2.5 rounded-xl border border-transparent focus-within:border-indigo-300 focus-within:bg-white focus-within:ring-4 focus-within:ring-indigo-500/10 transition-all w-72 shadow-inner">
              <Search size={18} className="text-slate-400" />
              <input 
                type="text" 
                placeholder="Cari sesuatu di sistem..." 
                className="bg-transparent border-none outline-none ml-2 w-full text-sm font-medium text-slate-700 placeholder-slate-400"
              />
            </div>
          </div>

          {/* Bagian Kanan: Profil & Notifikasi */}
          <div className="flex items-center gap-4">
            <button className="relative p-2.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-colors">
              <Bell size={20} strokeWidth={2.5} />
              <span className="absolute top-2 right-2 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-white"></span>
            </button>
            
            <div className="h-8 w-px bg-slate-200 hidden md:block"></div>

            <div className="flex items-center gap-3 cursor-pointer hover:bg-slate-50 p-1.5 rounded-xl transition-colors border border-transparent hover:border-slate-100">
              <div className="hidden md:block text-right">
                <p className="text-sm font-bold text-slate-800">
                  {user?.name || 'Kasir'}
                </p>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                  {user?.role || 'Staff'}
                </p>
              </div>
              <div className="w-10 h-10 rounded-full bg-indigo-600 flex items-center justify-center text-sm font-display font-black text-white shadow-md border-2 border-white">
                {user?.name?.charAt(0).toUpperCase() || 'U'}
              </div>
            </div>
          </div>
        </header>

        {/* Area Konten Utama */}
        <main className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8 scroll-smooth relative z-0">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

