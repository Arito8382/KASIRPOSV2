import { useEffect, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Archive,
  Boxes,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  Database,
  FileText,
  LayoutDashboard,
  LogOut,
  Package,
  ShieldCheck,
  ShoppingCart,
  Store,
  Ticket,
  UserCog,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { APP_SETTINGS_EVENT, fetchAppSettings, readAppSettings } from '../lib/appSettings';

const validPaths = new Set([
  '/',
  '/transactions',
  '/products',
  '/categories',
  '/customers',
  '/daily-cash',
  '/cash-mutations',
  '/monthly-cash',
  '/outlet-stocks',
  '/stock-mutations',
  '/print-history',
  '/users',
  '/vouchers',
  '/printer-settings',
  '/reports',
  '/outlets',
  '/backup',
  '/activity-logs',
  '/archive-dashboard',
  '/archive-transactions',
  '/archive-logs',
  '/discounts',
  '/payment-system',
]);

export default function Sidebar({ isOpen, setIsOpen }) {
  const [openSubmenu, setOpenSubmenu] = useState('');
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [storeProfile, setStoreProfile] = useState(readAppSettings());
  const location = useLocation();
  const navigate = useNavigate();

  const userStr = localStorage.getItem('ambajoss_user');
  const user = userStr ? JSON.parse(userStr) : { role: 'kasir', name: 'Kasir' };

  useEffect(() => {
    if (window.innerWidth < 768) {
      setIsOpen(false);
    }
  }, [location.pathname, setIsOpen]);

  useEffect(() => {
    fetchAppSettings()
      .then((settings) => setStoreProfile(settings))
      .catch(() => setStoreProfile(readAppSettings()));

    const handleSettingsUpdate = (event) => {
      setStoreProfile(event.detail || readAppSettings());
    };

    window.addEventListener(APP_SETTINGS_EVENT, handleSettingsUpdate);
    return () => window.removeEventListener(APP_SETTINGS_EVENT, handleSettingsUpdate);
  }, []);

  const getMenuItems = () => {
    const menus = [
      { divider: true, title: 'Ringkasan', allowed: ['admin', 'kasir'] },
      { name: 'Dashboard', icon: LayoutDashboard, path: '/', allowed: ['admin'] },
      { name: 'Kasir & Transaksi', icon: ShoppingCart, path: '/transactions', allowed: ['admin', 'kasir'] },
      {
        name: 'Katalog Produk',
        icon: Package,
        allowed: ['admin', 'kasir'],
        submenus: [
          { name: 'Data Produk', path: '/products' },
          { name: 'Kategori Produk', path: '/categories' },
        ],
      },
      { name: 'Pelanggan', icon: Users, path: '/customers', allowed: ['admin', 'kasir'] },
      {
        name: 'Keuangan & Kas',
        icon: Wallet,
        allowed: ['admin', 'kasir'],
        submenus: [
          { name: 'Kas Harian', path: '/daily-cash', allowed: ['admin', 'kasir'] },
          { name: 'Mutasi Kas', path: '/cash-mutations', allowed: ['admin'] },
          { name: 'Kas Bulanan', path: '/monthly-cash', allowed: ['admin'] },
        ],
      },
      {
        name: 'Manajemen Stok',
        icon: Boxes,
        allowed: ['admin'],
        submenus: [
          { name: 'Stok Outlet', path: '/outlet-stocks' },
          { name: 'Mutasi Stok', path: '/stock-mutations' },
        ],
      },
      {
        name: 'Laporan & Riwayat',
        icon: FileText,
        allowed: ['admin'],
        submenus: [
          { name: 'Laporan Penjualan', path: '/reports' },
          { name: 'Riwayat Cetak', path: '/print-history' },
        ],
      },
      { name: 'Cabang Outlet', icon: Store, path: '/outlets', allowed: ['admin'] },
      { divider: true, title: 'Kontrol Sistem', allowed: ['admin'] },
      { name: 'Log Aktivitas', icon: ClipboardList, path: '/activity-logs', allowed: ['admin'] },
      {
        name: 'Pusat Arsip',
        icon: Archive,
        allowed: ['admin'],
        submenus: [
          { name: 'Dashboard Arsip', path: '/archive-dashboard' },
          { name: 'Arsip Transaksi', path: '/archive-transactions' },
          { name: 'Log Arsip', path: '/archive-logs' },
        ],
      },
      { name: 'Backup Database', icon: Database, path: '/backup', allowed: ['admin'] },
      { divider: true, title: 'Pengaturan', allowed: ['admin'] },
      { name: 'Manajemen User', icon: UserCog, path: '/users', allowed: ['admin'] },
      {
        name: 'Promo & Diskon',
        icon: Ticket,
        allowed: ['admin'],
        submenus: [
          { name: 'Voucher Promo', path: '/vouchers' },
          { name: 'Diskon Otomatis', path: '/discounts' },
        ],
      },
      {
        name: 'Sistem & Hardware',
        icon: ShieldCheck,
        allowed: ['admin'],
        submenus: [
          { name: 'Payment & Sistem', path: '/payment-system' },
          { name: 'Printer Struk', path: '/printer-settings' },
        ],
      },
    ];

    return menus
      .map((menu) => ({
        ...menu,
        submenus: menu.submenus ? [...menu.submenus] : undefined,
      }))
      .filter((menu) => {
        if (!menu.allowed.includes(user.role)) {
          return false;
        }

        if (menu.path && !validPaths.has(menu.path)) {
          return false;
        }

        if (menu.submenus) {
          const filteredSubmenus = menu.submenus.filter(
            (submenu) =>
              validPaths.has(submenu.path) &&
              (!submenu.allowed || submenu.allowed.includes(user.role)),
          );

          if (filteredSubmenus.length === 0) {
            return false;
          }

          menu.submenus = filteredSubmenus;
        }

        return true;
      });
  };

  const menuItems = getMenuItems();

  const executeLogout = () => {
    localStorage.removeItem('ambajoss_user');
    navigate('/login');
  };

  return (
    <>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsOpen(false)}
            className="fixed inset-0 z-40 bg-slate-950/55 backdrop-blur-sm md:hidden"
          />
        )}
      </AnimatePresence>

      <motion.aside
        initial={{ x: '-100%' }}
        animate={{ x: isOpen ? 0 : '-100%' }}
        transition={{ type: 'spring', stiffness: 240, damping: 28 }}
        className="fixed left-0 top-0 z-50 flex h-screen w-[280px] max-w-[86vw] flex-col overflow-hidden border-r border-slate-200 bg-white text-slate-800 shadow-[0_24px_60px_-36px_rgba(15,23,42,0.35)] md:relative md:translate-x-0"
      >
        <div className="border-b border-slate-200 px-5 py-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3.5">
              <div className="flex h-13 w-13 items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-sm">
                {storeProfile.shop_logo ? (
                  <img
                    src={storeProfile.shop_logo}
                    alt={storeProfile.shop_name || 'Logo toko'}
                    className="h-full w-full object-contain p-1.5"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-slate-900 text-white">
                    <Store size={24} strokeWidth={2.2} />
                  </div>
                )}
              </div>
              <div>
                <p className="font-display text-xl font-black tracking-tight text-slate-900">
                  {storeProfile.shop_name || 'AmbaJoss'}
                </p>
                <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">
                  {storeProfile.shop_phone || 'POS System'}
                </p>
              </div>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="rounded-2xl border border-slate-200 bg-white p-2 text-slate-500 transition hover:bg-slate-50 md:hidden"
            >
              <X size={20} />
            </button>
          </div>

          <div className="mt-4 flex items-center gap-2">
            <span className="rounded-full bg-slate-900 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.2em] text-white">
              {user.role}
            </span>
            <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-semibold text-emerald-700">
              Online
            </span>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-4 py-5 custom-scrollbar">
          {menuItems.map((item, index) => {
            if (item.divider) {
              return (
                <div key={`divider-${index}`} className="px-3 pb-2 pt-4 first:pt-0">
                  <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-slate-400">
                    {item.title}
                  </p>
                </div>
              );
            }

            if (item.submenus) {
              const isSubmenuActive = item.submenus.some((submenu) => location.pathname === submenu.path);
              const isExpanded = openSubmenu === item.name || isSubmenuActive;

              return (
                <div key={item.name} className="mb-2">
                  <button
                    onClick={() => setOpenSubmenu(openSubmenu === item.name ? '' : item.name)}
                    className={`group flex w-full items-center justify-between rounded-2xl px-3.5 py-3 text-left transition ${
                      isSubmenuActive
                        ? 'bg-slate-900 text-white shadow-sm'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`flex h-11 w-11 items-center justify-center rounded-2xl transition ${
                          isSubmenuActive
                            ? 'bg-white/10 text-white'
                            : 'bg-slate-100 text-slate-500 group-hover:bg-white group-hover:text-slate-900'
                        }`}
                      >
                        <item.icon size={19} strokeWidth={2.3} />
                      </div>
                      <div>
                        <p className="text-sm font-semibold">{item.name}</p>
                        <p className={`text-xs ${isSubmenuActive ? 'text-slate-300' : 'text-slate-400'}`}>
                          {item.submenus.length} submenu
                        </p>
                      </div>
                    </div>
                    <div className={isSubmenuActive ? 'text-slate-300' : 'text-slate-400'}>
                      {isExpanded ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
                    </div>
                  </button>

                  <AnimatePresence initial={false}>
                    {isExpanded && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="overflow-hidden"
                      >
                        <div className="ml-6 mt-2 space-y-1 border-l border-slate-200 pl-5">
                          {item.submenus.map((submenu) => (
                            <NavLink
                              key={submenu.name}
                              to={submenu.path}
                              className={({ isActive }) =>
                                `flex items-center gap-2 rounded-2xl px-3 py-2.5 text-sm font-medium transition ${
                                  isActive
                                    ? 'bg-slate-100 text-slate-900'
                                    : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'
                                }`
                              }
                            >
                              <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />
                              <span>{submenu.name}</span>
                            </NavLink>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            }

            return (
              <NavLink
                key={item.name}
                to={item.path}
                className={({ isActive }) =>
                  `group mb-2 flex items-center gap-3 rounded-2xl px-3.5 py-3 transition ${
                    isActive
                      ? 'bg-slate-900 text-white shadow-sm'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <div
                      className={`flex h-11 w-11 items-center justify-center rounded-2xl transition ${
                        isActive
                          ? 'bg-white/10 text-white'
                          : 'bg-slate-100 text-slate-500 group-hover:bg-white group-hover:text-slate-900'
                      }`}
                    >
                      <item.icon size={19} strokeWidth={2.3} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">{item.name}</p>
                      <p className={`truncate text-xs ${isActive ? 'text-slate-300' : 'text-slate-400'}`}>
                        {isActive ? 'Sedang dibuka sekarang' : 'Akses cepat'}
                      </p>
                    </div>
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-slate-200 px-4 pb-4 pt-4">
          <div className="mb-3 rounded-3xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-900 font-black text-white">
                {user.name?.charAt(0)?.toUpperCase() || 'A'}
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-slate-900">{user.name || 'Admin'}</p>
                <p className="text-xs uppercase tracking-[0.24em] text-slate-500">
                  {user.role}
                </p>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-3 py-2.5">
              <div>
                <p className="text-[11px] uppercase tracking-[0.24em] text-slate-500">
                  Shift
                </p>
                <p className="text-sm font-semibold text-slate-800">Aktif & tersinkron</p>
              </div>
              <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
                Stabil
              </span>
            </div>
          </div>

          <button
            onClick={() => setShowLogoutModal(true)}
            className="flex w-full items-center justify-center gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3.5 text-sm font-bold text-red-600 transition hover:bg-red-100"
          >
            <LogOut size={18} strokeWidth={2.3} />
            <span>Keluar dari Sistem</span>
          </button>
        </div>
      </motion.aside>

      <AnimatePresence>
        {showLogoutModal && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 20 }}
              className="w-full max-w-md overflow-hidden rounded-[28px] border border-slate-200 bg-white text-slate-900 shadow-2xl"
            >
              <div className="border-b border-slate-200 bg-red-50 px-6 py-6">
                <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-3xl bg-red-100 text-red-500">
                  <LogOut size={28} strokeWidth={2.4} />
                </div>
                <h3 className="font-display text-2xl font-black tracking-tight">
                  Akhiri sesi sekarang?
                </h3>
                <p className="mt-2 text-sm text-slate-500">
                  Anda akan keluar dari dashboard dan perlu login lagi untuk kembali
                  bekerja.
                </p>
              </div>

              <div className="flex gap-3 px-6 py-5">
                <button
                  onClick={() => setShowLogoutModal(false)}
                  className="flex-1 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  onClick={executeLogout}
                  className="flex-1 rounded-2xl bg-red-500 px-4 py-3 text-sm font-bold text-white transition hover:bg-red-600"
                >
                  Ya, keluar
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
