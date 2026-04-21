import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bell,
  CalendarDays,
  CheckCheck,
  ChevronRight,
  LogOut,
  Menu,
  ReceiptText,
  Settings2,
  User,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  attachReadState,
  fetchNotifications,
  markNotificationRead,
  markNotificationsRead,
  NOTIFICATION_EVENT,
  readNotificationState,
} from '../lib/notifications';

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

function safeParseUser() {
  try {
    const stored = localStorage.getItem('ambajoss_user');
    return stored
      ? JSON.parse(stored)
      : { name: 'Admin', role: 'admin', username: 'admin', avatar: null };
  } catch {
    return { name: 'Admin', role: 'admin', username: 'admin', avatar: null };
  }
}

function formatRelativeTime(value) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return '-';
  }

  const diffMinutes = Math.round((Date.now() - date.getTime()) / 60000);

  if (diffMinutes < 1) return 'baru saja';
  if (diffMinutes < 60) return `${diffMinutes} menit lalu`;

  const diffHours = Math.round(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours} jam lalu`;

  const diffDays = Math.round(diffHours / 24);
  if (diffDays < 7) return `${diffDays} hari lalu`;

  return date.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
  });
}

function getToneClasses(tone) {
  switch (tone) {
    case 'critical':
      return 'bg-rose-50 text-rose-700';
    case 'warning':
      return 'bg-amber-50 text-amber-700';
    case 'success':
      return 'bg-emerald-50 text-emerald-700';
    default:
      return 'bg-slate-100 text-slate-700';
  }
}

export default function Topbar({ setSidebarOpen }) {
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);
  const [isNotificationLoading, setIsNotificationLoading] = useState(true);
  const [rawNotifications, setRawNotifications] = useState([]);
  const [readIds, setReadIds] = useState(() => readNotificationState());
  const navigate = useNavigate();
  const location = useLocation();

  const profileRef = useRef(null);
  const notificationRef = useRef(null);

  const user = safeParseUser();
  const avatarUrl = user.avatar ? `http://localhost:8080/${user.avatar}` : null;
  const pageMeta = getPageMeta(location.pathname);
  const settingsTarget = user.role === 'admin' ? '/payment-system' : '/profile';
  const todayLabel = new Intl.DateTimeFormat('id-ID', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date());

  const { notifications, unreadCount } = useMemo(
    () => attachReadState(rawNotifications, readIds),
    [rawNotifications, readIds],
  );

  const syncNotifications = useCallback(async ({ silent = false } = {}) => {
    if (!silent) {
      setIsNotificationLoading(true);
    }

    try {
      const items = await fetchNotifications();
      setRawNotifications(items);
    } catch (error) {
      console.error('Gagal sinkronisasi notifikasi', error);
    } finally {
      if (!silent) {
        setIsNotificationLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    syncNotifications();

    const intervalId = window.setInterval(() => {
      syncNotifications({ silent: true });
    }, 60000);

    return () => window.clearInterval(intervalId);
  }, [syncNotifications]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setIsProfileOpen(false);
      }

      if (notificationRef.current && !notificationRef.current.contains(event.target)) {
        setIsNotificationOpen(false);
      }
    };

    const handleNotificationState = () => {
      setReadIds(readNotificationState());
    };

    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener(NOTIFICATION_EVENT, handleNotificationState);
    window.addEventListener('storage', handleNotificationState);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener(NOTIFICATION_EVENT, handleNotificationState);
      window.removeEventListener('storage', handleNotificationState);
    };
  }, []);

  useEffect(() => {
    setIsProfileOpen(false);
    setIsNotificationOpen(false);
  }, [location.pathname]);

  const handleLogout = () => {
    localStorage.removeItem('ambajoss_user');
    navigate('/login');
  };

  const handleNotificationClick = (item) => {
    markNotificationRead(item.id);
    setIsNotificationOpen(false);
    navigate(item.href);
  };

  const handleMarkAllRead = () => {
    markNotificationsRead(notifications.map((item) => item.id));
  };

  return (
    <header className="sticky top-0 z-30 px-4 pt-4 lg:px-8">
      <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-4 rounded-[1.75rem] border border-white/70 bg-white/82 px-4 py-3 shadow-[0_18px_50px_-34px_rgba(15,23,42,0.25)] backdrop-blur lg:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <button
            onClick={() => setSidebarOpen(true)}
            className="rounded-2xl border border-slate-200 bg-white p-2.5 text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 lg:hidden"
          >
            <Menu size={19} />
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">
              <span className="truncate">{pageMeta.section}</span>
              <ChevronRight size={12} />
              <span className="truncate text-slate-600">Panel</span>
            </div>
            <h1 className="mt-1 truncate text-base font-semibold text-slate-900 md:text-lg">
              {pageMeta.title}
            </h1>
            <p className="hidden truncate text-sm text-slate-500 xl:block">{pageMeta.description}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 md:gap-3">
          <div className="hidden items-center gap-2 rounded-2xl bg-slate-50 px-3 py-2 text-sm text-slate-500 lg:flex">
            <CalendarDays size={15} className="text-slate-400" />
            <span>{todayLabel}</span>
          </div>

          <div className="relative" ref={notificationRef}>
            <button
              onClick={() => {
                const nextState = !isNotificationOpen;
                setIsNotificationOpen(nextState);
                setIsProfileOpen(false);
                if (nextState) {
                  syncNotifications({ silent: true });
                }
              }}
              className="relative flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-600 transition hover:border-slate-300 hover:bg-slate-50"
            >
              <Bell size={18} />
              {unreadCount > 0 && (
                <span className="absolute right-2 top-2 flex h-2.5 w-2.5 rounded-full bg-rose-500" />
              )}
            </button>

            <AnimatePresence>
              {isNotificationOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 10, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 10, scale: 0.98 }}
                  className="absolute right-0 mt-3 w-[min(94vw,24rem)] overflow-hidden rounded-[1.5rem] border border-slate-200 bg-white shadow-[0_24px_60px_-30px_rgba(15,23,42,0.32)]"
                >
                  <div className="flex items-center justify-between border-b border-slate-100 px-4 py-4">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">Notifikasi</p>
                      <p className="text-xs text-slate-500">{unreadCount} belum dibaca</p>
                    </div>
                    <button
                      onClick={handleMarkAllRead}
                      className="flex items-center gap-1 rounded-full bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-100"
                    >
                      <CheckCheck size={14} />
                      Tandai semua
                    </button>
                  </div>

                  <div className="custom-scrollbar max-h-[24rem] overflow-y-auto p-2">
                    {isNotificationLoading ? (
                      <div className="px-3 py-10 text-center text-sm text-slate-500">Memuat notifikasi...</div>
                    ) : notifications.length > 0 ? (
                      notifications.map((item) => (
                        <button
                          key={item.id}
                          onClick={() => handleNotificationClick(item)}
                          className={`flex w-full items-start gap-3 rounded-2xl px-3 py-3 text-left transition hover:bg-slate-50 ${
                            item.isRead ? 'opacity-70' : 'bg-slate-50/70'
                          }`}
                        >
                          <div className={`mt-0.5 rounded-full px-2 py-1 text-[10px] font-bold uppercase ${getToneClasses(item.tone)}`}>
                            {item.source}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-start justify-between gap-3">
                              <p className="truncate text-sm font-semibold text-slate-900">{item.title}</p>
                              {!item.isRead && <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-rose-500" />}
                            </div>
                            <p className="mt-1 line-clamp-2 text-sm leading-5 text-slate-500">{item.message}</p>
                            <div className="mt-2 flex items-center justify-between gap-2 text-xs text-slate-400">
                              <span className="truncate">{item.userName}</span>
                              <span>{formatRelativeTime(item.createdAt)}</span>
                            </div>
                          </div>
                        </button>
                      ))
                    ) : (
                      <div className="px-3 py-10 text-center">
                        <p className="text-sm font-semibold text-slate-900">Tidak ada notifikasi</p>
                        <p className="mt-1 text-sm text-slate-500">Aktivitas baru akan muncul di sini.</p>
                      </div>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="relative" ref={profileRef}>
            <button
              onClick={() => {
                setIsProfileOpen((open) => !open);
                setIsNotificationOpen(false);
              }}
              className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-2.5 py-2 transition hover:border-slate-300 hover:bg-slate-50"
            >
              <div className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-xl bg-slate-900 text-sm font-bold text-white">
                {avatarUrl ? (
                  <img src={avatarUrl} alt="Avatar" className="h-full w-full object-cover" />
                ) : (
                  user.name.charAt(0).toUpperCase()
                )}
              </div>
              <div className="hidden text-left md:block">
                <p className="max-w-32 truncate text-sm font-semibold text-slate-900">{user.name}</p>
                <p className="text-xs uppercase tracking-[0.16em] text-slate-400">{user.role}</p>
              </div>
            </button>

            <AnimatePresence>
              {isProfileOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 10, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 10, scale: 0.98 }}
                  className="absolute right-0 mt-3 w-[min(92vw,18rem)] overflow-hidden rounded-[1.5rem] border border-slate-200 bg-white shadow-[0_24px_60px_-30px_rgba(15,23,42,0.3)]"
                >
                  <div className="border-b border-slate-100 px-4 py-4">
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
