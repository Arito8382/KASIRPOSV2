import { useEffect, useState, useCallback } from 'react';
import { Activity, Search, Loader2, Clock, User, ShieldAlert, CheckCircle2, Info, ArrowRight } from 'lucide-react';
import { motion } from 'framer-motion';

export default function ActivityLogs() {
  const [logs, setLogs] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  const fetchLogs = useCallback(() => {
    setIsLoading(true);
    fetch(`/api/activity-logs?search=${searchQuery}`)
      .then(res => res.json())
      .then(data => {
        if (data.status === 200) {
          setLogs(data.data || []);
        }
        setIsLoading(false);
      })
      .catch(err => {
        console.error("Gagal memuat log", err);
        setIsLoading(false);
      });
  }, [searchQuery]);

  useEffect(() => {
    const delayDebounceFn = setTimeout(() => fetchLogs(), 400);
    return () => clearTimeout(delayDebounceFn);
  }, [fetchLogs]);

  // Bikin warna icon dinamis berdasarkan kata kunci aksi
  const getActionStyle = (action) => {
    const act = action.toLowerCase();
    if (act.includes('delete') || act.includes('hapus') || act.includes('fail')) return { color: 'text-red-500', bg: 'bg-red-100', icon: <ShieldAlert size={18} /> };
    if (act.includes('create') || act.includes('tambah') || act.includes('login') || act.includes('sukses')) return { color: 'text-emerald-500', bg: 'bg-emerald-100', icon: <CheckCircle2 size={18} /> };
    if (act.includes('system') || act.includes('sistem')) return { color: 'text-indigo-500', bg: 'bg-indigo-100', icon: <Activity size={18} /> };
    return { color: 'text-blue-500', bg: 'bg-blue-100', icon: <Info size={18} /> }; // Default Edit/Update
  };

  const formatDateTime = (dateString) => {
    const date = new Date(dateString);
    return {
      day: date.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }),
      time: date.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    };
  };

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} className="max-w-5xl mx-auto space-y-6 md:space-y-8 relative z-0 pb-10">
      
      {/* Header Halaman */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 bg-white p-6 md:p-8 rounded-3xl border border-slate-200 shadow-sm relative overflow-hidden">
        <div className="z-10 relative">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2.5 bg-indigo-100 text-indigo-600 rounded-xl shadow-inner"><Activity size={24} strokeWidth={2.5} /></div>
            <h1 className="text-3xl md:text-4xl font-display font-extrabold text-slate-800 tracking-tight">Log Aktivitas</h1>
          </div>
          <p className="text-slate-500 font-medium ml-1">Pantau semua jejak aktivitas dan perubahan sistem secara real-time.</p>
        </div>
        
        <div className="z-10 relative w-full md:w-auto">
          <div className="relative w-full sm:w-80">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input 
              type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari aktivitas, admin, atau aksi..." 
              className="bg-slate-50 border border-slate-200 text-slate-700 text-sm font-semibold rounded-2xl focus:bg-white focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 block w-full pl-11 p-3.5 transition-all outline-none shadow-sm"
            />
          </div>
        </div>
        <div className="absolute right-0 top-0 w-96 h-96 bg-gradient-to-br from-indigo-50 to-purple-50 rounded-full blur-3xl -mr-32 -mt-32 opacity-70 pointer-events-none"></div>
      </div>

      {/* Area Timeline Log */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden p-6 md:p-8 min-h-[500px] relative">
        {isLoading ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-white/50 backdrop-blur-sm z-10">
            <Loader2 size={40} className="text-indigo-500 animate-spin mb-4" />
            <p className="text-slate-500 font-bold tracking-wide animate-pulse">Menarik data dari CCTV Sistem...</p>
          </div>
        ) : logs.length > 0 ? (
          <div className="relative pl-4 md:pl-8 space-y-8 before:absolute before:inset-0 before:ml-[31px] md:before:ml-[47px] before:-translate-x-px md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-indigo-100 before:via-slate-200 before:to-transparent">
            {logs.map((log, index) => {
              const style = getActionStyle(log.action);
              const date = formatDateTime(log.created_at);
              
              return (
                <motion.div 
                  initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: index * 0.03 }}
                  key={log.id} className="relative flex items-start gap-6 group"
                >
                  {/* Ikon Timeline */}
                  <div className={`relative z-10 w-10 h-10 rounded-full flex items-center justify-center shrink-0 border-4 border-white shadow-sm ${style.bg} ${style.color} group-hover:scale-110 transition-transform`}>
                    {style.icon}
                  </div>

                  {/* Konten Kartu */}
                  <div className="flex-1 bg-slate-50 border border-slate-100 hover:border-slate-300 rounded-2xl p-5 transition-colors">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-2">
                      <div className="flex items-center gap-2">
                        <span className={`px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-widest ${style.bg} ${style.color}`}>
                          {log.action}
                        </span>
                        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-500">
                          <User size={12} /> {log.user_name || 'Sistem Robot'}
                          {log.role && <span className="bg-slate-200 text-slate-600 px-1.5 rounded text-[9px] ml-1 uppercase">{log.role}</span>}
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-3 text-xs font-bold text-slate-400">
                        {/* Tampilan IP Address */}
                        {log.ip_address && (
                          <span className="bg-slate-200/70 text-slate-500 px-2 py-0.5 rounded-md font-mono tracking-wider">
                            IP: {log.ip_address}
                          </span>
                        )}
                        <div className="flex items-center gap-1.5">
                          <Clock size={12} />
                          <span>{date.day} <span className="mx-1">•</span> {date.time}</span>
                        </div>
                      </div>
                    </div>
                    
                    <p className="text-sm font-medium text-slate-700 mt-2 flex items-start gap-2">
                      <ArrowRight size={16} className="text-slate-300 shrink-0 mt-0.5" />
                      {log.description}
                    </p>
                  </div>
                </motion.div>
              );
            })}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center h-full py-20">
            <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4 border border-slate-100 shadow-inner">
              <Activity size={32} className="text-slate-300" />
            </div>
            <h3 className="text-xl font-display font-bold text-slate-700 mb-1">Log Kosong</h3>
            <p className="text-slate-500 font-medium text-sm">Belum ada aktivitas yang terekam atau tidak sesuai pencarian.</p>
          </div>
        )}
      </div>

    </motion.div>
  );
}
