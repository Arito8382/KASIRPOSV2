import { useEffect, useState, useCallback } from 'react';
import { FileClock, Search, Calendar, Filter, Loader2, Info, Printer, ShieldCheck, User } from 'lucide-react';
import { motion } from 'framer-motion';

export default function ArchiveLogs() {
  const [logs, setLogs] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  // Default Filter Date (1 Bulan Terakhir)
  const today = new Date();
  const firstDay = new Date(today.getFullYear(), today.getMonth(), 1);
  const formatDateForInput = (date) => date.toISOString().split('T')[0];
  
  const [startDate, setStartDate] = useState(formatDateForInput(firstDay));
  const [endDate, setEndDate] = useState(formatDateForInput(today));

  const formatDateTime = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  const fetchArchiveLogs = useCallback(() => {
    setIsLoading(true);
    fetch(`/api/activity-logs?start_date=${startDate}&end_date=${endDate}&search=${searchQuery}`)
      .then(res => res.json())
      .then(data => {
        if (data.status === 200) {
          setLogs(data.data || []);
        }
        setIsLoading(false);
      })
      .catch(err => {
        console.error("Gagal memuat arsip log", err);
        setIsLoading(false);
      });
  }, [startDate, endDate, searchQuery]);

  useEffect(() => {
    const delayDebounceFn = setTimeout(() => fetchArchiveLogs(), 500);
    return () => clearTimeout(delayDebounceFn);
  }, [fetchArchiveLogs]);

  // Fungsi Cetak (Print)
  const handlePrint = () => {
    window.print();
  };

  // Warna badge aksi
  const getBadgeColor = (action) => {
    const act = action.toLowerCase();
    if (act.includes('delete') || act.includes('hapus') || act.includes('fail')) return 'bg-red-100 text-red-600 border-red-200';
    if (act.includes('create') || act.includes('tambah') || act.includes('login')) return 'bg-emerald-100 text-emerald-600 border-emerald-200';
    if (act.includes('system') || act.includes('sistem')) return 'bg-indigo-100 text-indigo-600 border-indigo-200';
    return 'bg-blue-100 text-blue-600 border-blue-200';
  };

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} className="max-w-7xl mx-auto space-y-6 md:space-y-8 relative z-0 pb-10">
      
      {/* Header Halaman (Sembunyi pas Print) */}
      <div className="print:hidden flex flex-col md:flex-row md:items-end justify-between gap-5 bg-white p-6 md:p-8 rounded-3xl border border-slate-200 shadow-sm relative overflow-hidden">
        <div className="z-10 relative">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2.5 bg-indigo-100 text-indigo-600 rounded-xl shadow-inner"><FileClock size={24} strokeWidth={2.5} /></div>
            <h1 className="text-3xl md:text-4xl font-display font-extrabold text-slate-800 tracking-tight">Arsip Log Aktivitas</h1>
          </div>
          <p className="text-slate-500 font-medium ml-1">Buku besar audit sistem. Filter, cari, dan cetak riwayat aktivitas.</p>
        </div>
        <div className="absolute right-0 top-0 w-96 h-96 bg-gradient-to-br from-indigo-50 to-purple-50 rounded-full blur-3xl -mr-32 -mt-32 opacity-70 pointer-events-none"></div>
      </div>

      {/* Area Filter & Search (Sembunyi pas Print) */}
      <div className="print:hidden bg-white p-4 md:p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col xl:flex-row justify-between items-center gap-4">
        <div className="flex flex-col sm:flex-row items-center gap-3 w-full xl:w-auto">
          <div className="flex items-center gap-2 w-full sm:w-auto bg-slate-50 p-2 rounded-2xl border border-slate-200">
            <Calendar className="text-slate-400 ml-2" size={18} />
            <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="bg-transparent border-none outline-none text-sm font-bold text-slate-700 cursor-pointer p-1" />
            <span className="text-slate-400 font-medium px-1">s/d</span>
            <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="bg-transparent border-none outline-none text-sm font-bold text-slate-700 cursor-pointer p-1" />
          </div>
          <button onClick={fetchArchiveLogs} className="w-full sm:w-auto px-5 py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-2xl transition-all shadow-md shadow-indigo-500/20 active:scale-95 flex items-center justify-center gap-2 text-sm">
            <Filter size={16} /> Filter
          </button>
        </div>

        <div className="flex items-center gap-3 w-full xl:w-auto">
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input 
              type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} 
              placeholder="Cari user, aksi, atau IP..." 
              className="bg-slate-50 border border-slate-200 text-slate-700 text-sm font-semibold rounded-2xl focus:bg-white focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 block w-full pl-11 p-3.5 transition-all outline-none" 
            />
          </div>
          <button onClick={handlePrint} className="px-4 py-3.5 bg-slate-800 hover:bg-slate-900 text-white font-bold rounded-2xl transition-all shadow-md active:scale-95 flex items-center gap-2 text-sm shrink-0">
            <Printer size={16} /> Cetak
          </button>
        </div>
      </div>

      {/* Header Khusus Print (Disembunyikan saat tampil di layar) */}
      <div className="hidden print:block text-center mb-8 border-b-2 border-black pb-4">
        <h1 className="text-2xl font-bold uppercase tracking-wider">Laporan Audit Log Aktivitas</h1>
        <p className="text-sm mt-1">Periode: {formatDateTime(startDate).split(' ')[0]} s/d {formatDateTime(endDate).split(' ')[0]}</p>
        <p className="text-xs mt-1 text-gray-500">Dicetak pada: {new Date().toLocaleString('id-ID')}</p>
      </div>

      {/* Tabel Data Log */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden relative min-h-[400px] print:border-none print:shadow-none print:rounded-none">
        {isLoading ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-white/60 backdrop-blur-sm z-10 print:hidden">
            <Loader2 size={40} className="text-indigo-500 animate-spin mb-4" />
            <p className="text-slate-500 font-bold tracking-wide animate-pulse">Memuat arsip log...</p>
          </div>
        ) : logs.length > 0 ? (
          <div className="overflow-x-auto custom-scrollbar">
            <table className="w-full text-left border-collapse min-w-[900px]">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100 print:bg-transparent print:border-black">
                  <th className="p-4 font-bold text-xs uppercase tracking-widest text-slate-400 print:text-black">Waktu (WIB)</th>
                  <th className="p-4 font-bold text-xs uppercase tracking-widest text-slate-400 print:text-black">Pengguna / Aktor</th>
                  <th className="p-4 font-bold text-xs uppercase tracking-widest text-slate-400 print:text-black">Tipe Aksi</th>
                  <th className="p-4 font-bold text-xs uppercase tracking-widest text-slate-400 print:text-black">Deskripsi Detail</th>
                  <th className="p-4 font-bold text-xs uppercase tracking-widest text-slate-400 text-right print:text-black">IP Address</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((l, index) => (
                  <motion.tr 
                    initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.01 }}
                    key={l.id} className="border-b border-slate-100 hover:bg-slate-50/50 transition-colors print:border-gray-300"
                  >
                    <td className="p-4 whitespace-nowrap">
                      <p className="text-sm font-bold text-slate-700 print:text-black">{formatDateTime(l.created_at)}</p>
                    </td>
                    <td className="p-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        {l.role === 'admin' ? <ShieldCheck size={16} className="text-indigo-500 print:hidden" /> : <User size={16} className="text-slate-400 print:hidden" />}
                        <span className="font-bold text-slate-800 text-sm print:text-black">{l.user_name || 'Sistem Robot'}</span>
                      </div>
                    </td>
                    <td className="p-4 whitespace-nowrap">
                      <span className={`px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-widest border print:border-none print:p-0 print:text-black ${getBadgeColor(l.action)}`}>
                        {l.action}
                      </span>
                    </td>
                    <td className="p-4">
                      <p className="text-sm font-medium text-slate-600 print:text-black leading-relaxed">{l.description}</p>
                    </td>
                    <td className="p-4 text-right whitespace-nowrap">
                      <span className="font-mono text-xs font-bold text-slate-500 bg-slate-100 px-2 py-1 rounded print:bg-transparent print:p-0 print:text-black">
                        {l.ip_address || '127.0.0.1'}
                      </span>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center py-24 border-dashed border-slate-200 print:hidden">
            <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4 border border-slate-100 shadow-inner">
              <Info size={32} className="text-slate-300" />
            </div>
            <h3 className="text-xl font-display font-bold text-slate-700 mb-1">Log Tidak Ditemukan</h3>
            <p className="text-slate-500 font-medium">Belum ada aktivitas pada periode atau pencarian ini.</p>
          </div>
        )}
      </div>

      {/* Global CSS buat nyembunyiin tombol pas nge-print */}
      <style>{`
        @media print {
          body * { visibility: hidden; }
          .max-w-7xl, .max-w-7xl * { visibility: visible; }
          .max-w-7xl { position: absolute; left: 0; top: 0; width: 100%; padding: 0; margin: 0; }
          .print\\:hidden { display: none !important; }
        }
        .custom-scrollbar::-webkit-scrollbar { height: 6px; width: 6px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 10px; }
      `}</style>
    </motion.div>
  );
}
