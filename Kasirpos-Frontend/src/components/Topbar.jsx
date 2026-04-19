import { useEffect, useRef, useState } from 'react';
import { CalendarDays, ChevronRight, LogOut, Menu, ReceiptText, Settings2, User } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLocation, useNavigate } from 'react-router-dom';

const pageMetaMap = {
  '/': {
    section: 'Overview',
    title: 'Dashboard Bisnis',
    description: 'Pantau performa outlet, omzet, dan insight operasional secara real-time.',
  },
  '/transactions': {
    section: 'Operasional',
    title: 'Kasir & Transaksi',
    description: 'Buka transaksi baru, pantau aktivitas kasir, dan jaga alur checkout tetap cepat.',
  },
  '/products': {
    section: 'Katalog',
    title: 'Data Produk',
    description: 'Kelola produk aktif, harga jual, dan struktur item yang siap dijual.',
  },
  '/categories': {
    section: 'Katalog',
    title: 'Kategori Produk',
    description: 'Rapikan klasifikasi produk agar pencarian dan laporan lebih presisi.',
  },
  '/customers': {
    section: 'Relasi',
    title: 'Pelanggan',
    description: 'Lihat data pelanggan, histori interaksi, dan basis pelanggan aktif.',
  },
  '/daily-cash': {
    section: 'Keuangan',
    title: 'Kas Harian',
    description: 'Monitor setoran, saldo kas, dan aktivitas harian tiap shift.',
  },
  '/cash-mutations': {
    section: 'Keuangan',
    title: 'Mutasi Kas',
    description: 'Telusuri perubahan saldo dan arus kas keluar masuk dengan cepat.',
  },
  '/monthly-cash': {
    section: 'Keuangan',
    title: 'Kas Bulanan',
    description: 'Lihat pola arus kas bulanan untuk kontrol operasional yang lebih rapi.',
  },
  '/outlet-stocks': {
    section: 'Persediaan',
    title: 'Stok Outlet',
    description: 'Kontrol ketersediaan stok per outlet tanpa kehilangan visibilitas.',
  },
  '/stock-mutations': {
    section: 'Persediaan',
    title: 'Mutasi Stok',
    description: 'Pantau pergerakan stok antar lokasi dan histori perpindahan barang.',
  },
  '/reports': {
    section: 'Analitik',
    title: 'Laporan Penjualan',
    description: 'Buka performa penjualan dan breakdown transaksi untuk keputusan yang lebih cepat.',
  },
  '/print-history': {
    section: 'Operasional',
    title: 'Riwayat Cetak',
    description: 'Lihat histori cetak struk dan aktivitas printer terakhir.',
  },
  '/users': {
    section: 'Admin',
    title: 'Manajemen User',
    description: 'Atur akses tim, role operasional, dan struktur pengguna sistem.',
  },
  '/vouchers': {
    section: 'Promosi',
    title: 'Voucher Promo',
    description: 'Kelola promo aktif untuk menaikkan repeat order dan traffic transaksi.',
  },
  '/discounts': {
    section: 'Promosi',
    title: 'Diskon Otomatis',
    description: 'Atur trigger diskon yang berjalan konsisten tanpa input manual.',
  },
  '/payment-system': {
    section: 'Sistem',
    title: 'Payment & Sistem',
    description: 'Konfigurasikan pembayaran, sinkronisasi, dan kontrol inti aplikasi.',
  },
  '/printer-settings': {
    section: 'Sistem',
    title: 'Printer Struk',
    description: 'Atur perangkat cetak agar alur kasir tetap responsif dan stabil.',
  },
  '/backup': {
    section: 'Sistem',
    title: 'Backup Database',
    description: 'Amankan data penting dengan backup terjadwal dan histori yang jelas.',
  },
  '/activity-logs': {
    section: 'Audit',
    title: 'Log Aktivitas',
    description: 'Telusuri jejak tindakan user dan aktivitas penting di sistem.',
  },
  '/archive-dashboard': {
    section: 'Arsip',
    title: 'Dashboard Arsip',
    description: 'Pantau arsip data dan status penyimpanan historis dengan cepat.',
  },
  '/archive-transactions': {
    section: 'Arsip',
    title: 'Arsip Transaksi',
    description: 'Cari transaksi lama dan buka histori tanpa membebani operasional aktif.',
  },
  '/archive-logs': {
    section: 'Arsip',
    title: 'Log Arsip',
    description: 'Lihat pergerakan data yang sudah dipindahkan ke pusat arsip.',
  },
  '/outlets': {
    section: 'Jaringan',
    title: 'Cabang Outlet',
    description: 'Pantau cabang aktif dan struktur outlet yang sedang beroperasi.',
  },
};

function getPageMeta(pathname) {
  return (
    pageMetaMap[pathname] || {
      section: 'Workspace',
      title: 'Panel Operasional',
      description: 'Kelola aktivitas harian dan buka modul yang Anda butuhkan.',
    }
  );
}

export default function Topbar({ setSidebarOpen }) {
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const profileRef = useRef(null);

  const userStr = localStorage.getItem('ambajoss_user');
  const user = userStr
    ? JSON.parse(userStr)
    : { name: 'Admin', role: 'admin', username: 'admin', avatar: null };

  const avatarUrl = user.avatar ? `http://localhost:8080/${user.avatar}` : null;
  const pageMeta = getPageMeta(location.pathname);
  const settingsTarget = user.role === 'admin' ? '/payment-system' : '/profile';
  const todayLabel = new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date());

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setIsProfileOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    setIsProfileOpen(false);
  }, [location.pathname]);

  const handleLogout = () => {
    localStorage.removeItem('ambajoss_user');
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
      <div className="flex min-h-16 items-center justify-between gap-4 px-4 py-3 lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <button
            onClick={() => setSidebarOpen(true)}
            className="rounded-xl border border-slate-200 bg-white p-2.5 text-slate-700 shadow-sm transition hover:border-slate-300 hover:bg-slate-50 lg:hidden"
          >
            <Menu size={20} />
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">
              <span className="truncate">{pageMeta.section}</span>
              <ChevronRight size={12} />
              <span className="truncate text-slate-700">Dashboard</span>
            </div>
            <h1 className="mt-1 truncate text-lg font-semibold text-slate-900 lg:text-xl">
              {pageMeta.title}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-600 lg:flex">
            <CalendarDays size={15} className="text-slate-500" />
            <span>{todayLabel}</span>
          </div>

          <div className="relative" ref={profileRef}>
            <button
              onClick={() => setIsProfileOpen((open) => !open)}
              className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-2.5 py-2 shadow-sm transition hover:border-slate-300 hover:bg-slate-50"
            >
              <div className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-lg bg-slate-900 text-sm font-bold text-white">
                {avatarUrl ? (
                  <img src={avatarUrl} alt="Avatar" className="h-full w-full object-cover" />
                ) : (
                  user.name.charAt(0).toUpperCase()
                )}
              </div>
              <div className="hidden text-left md:block">
                <p className="max-w-32 truncate text-sm font-semibold text-slate-900">
                  {user.name}
                </p>
                <p className="text-xs text-slate-500">{user.role}</p>
              </div>
            </button>

            <AnimatePresence>
              {isProfileOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 10, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 10, scale: 0.97 }}
                  className="absolute right-0 mt-3 w-[min(92vw,18rem)] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_20px_40px_-24px_rgba(15,23,42,0.3)]"
                >
                  <div className="border-b border-slate-100 bg-slate-50 px-4 py-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-xl bg-slate-900 text-base font-bold text-white">
                        {avatarUrl ? (
                          <img src={avatarUrl} alt="Avatar" className="h-full w-full object-cover" />
                        ) : (
                          user.name.charAt(0).toUpperCase()
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-900">{user.name}</p>
                        <p className="truncate text-xs text-slate-500">@{user.username}</p>
                      </div>
                    </div>
                  </div>

                  <div className="p-2">
                    <button
                      onClick={() => {
                        navigate('/profile');
                        setIsProfileOpen(false);
                      }}
                      className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50 hover:text-slate-950"
                    >
                      <User size={18} />
                      <span>Profil saya</span>
                    </button>
                    <button
                      onClick={() => {
                        navigate(settingsTarget);
                        setIsProfileOpen(false);
                      }}
                      className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50 hover:text-slate-950"
                    >
                      <Settings2 size={18} />
                      <span>Pengaturan</span>
                    </button>
                    <button
                      onClick={() => {
                        navigate('/transactions');
                        setIsProfileOpen(false);
                      }}
                      className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50 hover:text-slate-950"
                    >
                      <ReceiptText size={18} />
                      <span>Buka transaksi</span>
                    </button>
                  </div>

                  <div className="border-t border-slate-100 p-2">
                    <button
                      onClick={handleLogout}
                      className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-red-600 transition hover:bg-red-50"
                    >
                      <LogOut size={18} />
                      <span>Keluar sekarang</span>
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </header>
  );
}
