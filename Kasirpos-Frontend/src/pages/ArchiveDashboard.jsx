import { useEffect, useState } from 'react';
import { Archive, Database, Activity, Printer, ClipboardList, ArrowRight, Loader2, Clock, ShieldCheck, FileText } from 'lucide-react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';

export default function ArchiveDashboard() {
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(true);
  const [stats, setStats] = useState({
    backups: 0,
    logs: 0,
    prints: 0
  });
  const [recentLogs, setRecentLogs] = useState([]);

  useEffect(() => {
    setIsLoading(true);
    // Narik data dari 3 API sekaligus biar cepat
    Promise.all([
      fetch('/api/backups').then(res => res.json()).catch(() => ({ data: [] })),
      fetch('/api/activity-logs').then(res => res.json()).catch(() => ({ data: [] })),
      fetch('/api/print-history').then(res => res.json()).catch(() => ({ data: [] }))
    ])
    .then(([backupData, logData, printData]) => {
      setStats({
        backups: backupData.data?.length || 0,
        logs: logData.data?.length || 0,
        prints: printData.data?.length || 0
      });
      // Ambil 5 log terbaru buat preview
      if (logData.data) {
        setRecentLogs(logData.data.slice(0, 5));
      }
      setIsLoading(false);
    });
  }, []);

  // Menu Pintasan Arsip
  const archiveMenus = [
    {
      title: 'Arsip Database',
      desc: 'Kelola file SQL backup server Anda.',
      icon: <Database size={28} />,
      count: stats.backups,
      countLabel: 'File Tersimpan',
      color: 'indigo',
      path: '/backup'
    },
    {
      title: 'Log Aktivitas',
      desc: 'Pantau CCTV jejak sistem & user.',
      icon: <Activity size={28} />,
      count: stats.logs,
      countLabel: 'Aktivitas Terekam',
      color: 'emerald',
      path: '/activity-logs'
    },
    {
      title: 'Riwayat Cetak',
      desc: 'Cari & cetak ulang struk nota kasir.',
      icon: <Printer size={28} />,
      count: stats.prints,
      countLabel: 'Nota Tersedia',
      color: 'orange',
      path: '/print-history'
    },
    {
      title: 'Mutasi Stok',
      desc: 'Buku besar pergerakan barang gudang.',
      icon: <ClipboardList size={28} />,
      count: 'Cek',
      countLabel: 'Laporan Lengkap',
      color: 'blue',
      path: '/stock-mutations'
    }
  ];

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} className="max-w-7xl mx-auto space-y-6 md:space-y-8 relative z-0 pb-10">
      
      {/* Header Halaman */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 bg-slate-900 p-6 md:p-8 rounded-3xl shadow-xl relative overflow-hidden text-white">
        <div className="absolute -right-20 -top-20 w-64 h-64 bg-indigo-500/30 rounded-full blur-3xl pointer-events-none"></div>
        <div className="z-10 relative">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2.5 bg-slate-800 text-indigo-400 rounded-xl shadow-inner border border-slate-700">
              <Archive size={24} strokeWidth={2.5} />
            </div>
            <h1 className="text-3xl md:text-4xl font-display font-extrabold tracking-tight">Pusat Arsip</h1>
          </div>
          <p className="text-slate-400 font-medium ml-1">Dashboard pemantauan data historis, keamanan, dan cadangan sistem.</p>
        </div>
        <div className="z-10 relative bg-slate-800/50 border border-slate-700 px-4 py-2 rounded-xl flex items-center gap-2 backdrop-blur-sm">
          <ShieldCheck className="text-emerald-400" size={18} />
          <span className="text-sm font-bold text-slate-300 tracking-wider">SISTEM AMAN</span>
        </div>
      </div>

      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-24 bg-white rounded-3xl border border-slate-200 shadow-sm">
          <Loader2 size={48} className="text-indigo-600 animate-spin mb-4" />
          <p className="text-slate-500 font-bold tracking-wide animate-pulse">Menghitung total arsip...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 md:gap-8">
          
          {/* KIRI: Grid Menu Pintasan (2 Kolom) */}
          <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4 md:gap-6">
            {archiveMenus.map((menu, index) => {
              // Set warna dinamis (Tailwind Safelist workaround)
              const colors = {
                indigo: 'bg-indigo-50 text-indigo-600 border-indigo-200 hover:shadow-indigo-500/20 group-hover:bg-indigo-600 group-hover:text-white',
                emerald: 'bg-emerald-50 text-emerald-600 border-emerald-200 hover:shadow-emerald-500/20 group-hover:bg-emerald-600 group-hover:text-white',
                orange: 'bg-orange-50 text-orange-600 border-orange-200 hover:shadow-orange-500/20 group-hover:bg-orange-600 group-hover:text-white',
                blue: 'bg-blue-50 text-blue-600 border-blue-200 hover:shadow-blue-500/20 group-hover:bg-blue-600 group-hover:text-white',
              };
              const colorClass = colors[menu.color];

              return (
                <motion.div 
                  initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: index * 0.1 }}
                  key={menu.title} 
                  onClick={() => navigate(menu.path)}
                  className="bg-white border border-slate-200 rounded-3xl p-6 cursor-pointer hover:shadow-xl transition-all duration-300 group flex flex-col justify-between min-h-[180px]"
                >
                  <div className="flex justify-between items-start mb-4">
                    <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 border transition-colors duration-300 ${colorClass.split('hover:')[0]} ${colorClass.split('group-hover:').join('')}`}>
                      {menu.icon}
                    </div>
                    <ArrowRight className="text-slate-300 group-hover:text-slate-800 transition-colors group-hover:translate-x-1 duration-300" />
                  </div>
                  <div>
                    <h3 className="text-xl font-display font-bold text-slate-800 mb-1">{menu.title}</h3>
                    <p className="text-sm font-medium text-slate-500 mb-4">{menu.desc}</p>
                    <div className="flex items-end gap-2">
                      <span className="text-3xl font-black leading-none text-slate-800">{menu.count}</span>
                      <span className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">{menu.countLabel}</span>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>

          {/* KANAN: Preview Log Aktivitas */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
            <div className="p-5 border-b border-slate-100 bg-slate-50 flex justify-between items-center">
              <div className="flex items-center gap-2">
                <Activity size={18} className="text-indigo-600" />
                <h3 className="font-bold text-slate-800">Aktivitas Terbaru</h3>
              </div>
              <button onClick={() => navigate('/activity-logs')} className="text-xs font-bold text-indigo-600 hover:text-indigo-800">Lihat Semua</button>
            </div>
            
            <div className="p-5 flex-1 overflow-y-auto">
              {recentLogs.length > 0 ? (
                <div className="space-y-4">
                  {recentLogs.map((log) => (
                    <div key={log.id} className="flex gap-3 items-start border-b border-slate-50 pb-3 last:border-0 last:pb-0">
                      <div className="mt-1"><FileText size={16} className="text-slate-400" /></div>
                      <div>
                        <p className="text-sm font-bold text-slate-700 leading-tight">{log.action}</p>
                        <p className="text-xs font-medium text-slate-500 mt-0.5 line-clamp-1">{log.description}</p>
                        <p className="text-[10px] font-bold text-slate-400 mt-1"><Clock size={10} className="inline mr-1 -mt-0.5"/>{new Date(log.created_at).toLocaleTimeString('id-ID')}</p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-slate-400 space-y-2 opacity-60">
                  <Clock size={32} />
                  <p className="font-medium text-sm">Belum ada aktivitas.</p>
                </div>
              )}
            </div>
            <div className="p-4 bg-slate-50 border-t border-slate-100 text-center">
              <p className="text-xs font-bold text-slate-400">Diperbarui secara real-time</p>
            </div>
          </div>

        </div>
      )}
    </motion.div>
  );
}
