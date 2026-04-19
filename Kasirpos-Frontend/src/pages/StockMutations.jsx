import { useEffect, useState, useCallback, useMemo } from 'react';
import { ClipboardList, Search, Loader2, ArrowDownCircle, ArrowUpCircle, Filter, FileText, Calendar, Package } from 'lucide-react';
import { motion } from 'framer-motion';

export default function StockMutations() {
  const [mutations, setMutations] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('all'); // 'all', 'in', 'out'
  const [isLoading, setIsLoading] = useState(true);

  const formatDate = (dateString) => {
    if (!dateString) return '-';
    const options = { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' };
    return new Date(dateString).toLocaleDateString('id-ID', options);
  };

  const fetchMutations = useCallback(() => {
    setIsLoading(true);
    fetch('/api/stock-mutations')
      .then(res => res.json())
      .then(data => {
        if (data.status === 200) {
          setMutations(data.data || []);
        }
        setIsLoading(false);
      })
      .catch(err => {
        console.error("Gagal memuat mutasi stok", err);
        setIsLoading(false);
      });
  }, []);

  useEffect(() => {
    fetchMutations();
  }, [fetchMutations]);

  // Kalkulasi & Filter Data
  const filteredData = useMemo(() => {
    return mutations.filter(m => {
      const matchSearch = (m.product_name || '').toLowerCase().includes(searchQuery.toLowerCase()) || 
                          (m.description || '').toLowerCase().includes(searchQuery.toLowerCase());
      const matchType = filterType === 'all' ? true : m.type === filterType;
      return matchSearch && matchType;
    });
  }, [mutations, searchQuery, filterType]);

  const totalInQty = mutations.filter(m => m.type === 'in').reduce((sum, m) => sum + parseInt(m.qty), 0);
  const totalOutQty = mutations.filter(m => m.type === 'out').reduce((sum, m) => sum + parseInt(m.qty), 0);

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} className="max-w-7xl mx-auto space-y-6 md:space-y-8 relative z-0 pb-10">
      
      {/* Header Halaman */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 bg-white p-6 md:p-8 rounded-3xl border border-slate-200 shadow-sm relative overflow-hidden">
        <div className="z-10 relative">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2.5 bg-indigo-100 text-indigo-600 rounded-xl shadow-inner"><ClipboardList size={24} strokeWidth={2.5} /></div>
            <h1 className="text-3xl md:text-4xl font-display font-extrabold text-slate-800 tracking-tight">Mutasi Stok</h1>
          </div>
          <p className="text-slate-500 font-medium ml-1">Laporan buku besar pergerakan barang masuk dan keluar.</p>
        </div>
        
        <div className="flex flex-col sm:flex-row items-center gap-3 z-10 relative w-full md:w-auto">
          {/* Filter Dropdown */}
          <div className="relative w-full sm:w-40">
            <Filter className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <select 
              value={filterType} 
              onChange={(e) => setFilterType(e.target.value)}
              className="bg-slate-50 border border-slate-200 text-slate-700 text-sm font-bold rounded-xl focus:bg-white focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 block w-full pl-11 p-3.5 outline-none shadow-sm cursor-pointer appearance-none"
            >
              <option value="all">Semua Tipe</option>
              <option value="in">Stok Masuk</option>
              <option value="out">Stok Keluar</option>
            </select>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input 
              type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari produk / keterangan..." 
              className="bg-slate-50 border border-slate-200 text-slate-700 text-sm font-semibold rounded-2xl focus:bg-white focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 block w-full pl-11 p-3.5 transition-all outline-none shadow-sm"
            />
          </div>
        </div>
        <div className="absolute right-0 top-0 w-96 h-96 bg-gradient-to-br from-indigo-50 to-purple-50 rounded-full blur-3xl -mr-32 -mt-32 opacity-70 pointer-events-none"></div>
      </div>

      {/* Kartu Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 md:gap-6">
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="w-14 h-14 bg-emerald-100 text-emerald-600 rounded-2xl flex items-center justify-center shrink-0">
            <ArrowDownCircle size={28} />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Total Barang Masuk</p>
            <h3 className="text-2xl font-display font-black text-emerald-600">{totalInQty} <span className="text-sm font-bold text-emerald-600/60 uppercase tracking-widest">Pcs</span></h3>
          </div>
        </div>
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="w-14 h-14 bg-red-100 text-red-600 rounded-2xl flex items-center justify-center shrink-0">
            <ArrowUpCircle size={28} />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Total Barang Keluar</p>
            <h3 className="text-2xl font-display font-black text-red-600">{totalOutQty} <span className="text-sm font-bold text-red-600/60 uppercase tracking-widest">Pcs</span></h3>
          </div>
        </div>
      </div>

      {/* Tabel Data Mutasi */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden relative">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-20">
            <Loader2 size={40} className="text-indigo-500 animate-spin mb-4" />
            <p className="text-slate-500 font-bold tracking-wide animate-pulse">Memuat buku besar...</p>
          </div>
        ) : filteredData.length > 0 ? (
          <div className="overflow-x-auto custom-scrollbar">
            <table className="w-full text-left border-collapse min-w-[800px]">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100">
                  <th className="p-5 font-bold text-xs uppercase tracking-widest text-slate-400">Tanggal & Jam</th>
                  <th className="p-5 font-bold text-xs uppercase tracking-widest text-slate-400">Info Produk</th>
                  <th className="p-5 font-bold text-xs uppercase tracking-widest text-slate-400">Pergerakan</th>
                  <th className="p-5 font-bold text-xs uppercase tracking-widest text-slate-400">Keterangan</th>
                  <th className="p-5 font-bold text-xs uppercase tracking-widest text-slate-400">Admin/Kasir</th>
                </tr>
              </thead>
              <tbody>
                {filteredData.map((m, index) => (
                  <motion.tr 
                    initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.03 }}
                    key={m.id} className="border-b border-slate-100 hover:bg-slate-50/50 transition-colors group"
                  >
                    <td className="p-5">
                      <div className="flex items-center gap-2 text-sm font-bold text-slate-700">
                        <Calendar size={14} className="text-slate-400" />
                        {formatDate(m.created_at)}
                      </div>
                    </td>
                    <td className="p-5">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-400 shrink-0">
                          <Package size={16} />
                        </div>
                        <div>
                          <p className="font-bold text-slate-800 text-sm leading-tight">{m.product_name || 'Produk Dihapus'}</p>
                          <p className="text-[10px] font-mono font-bold text-slate-400 tracking-widest">{m.barcode || `PRD-${m.product_id}`}</p>
                        </div>
                      </div>
                    </td>
                    <td className="p-5">
                      {m.type === 'in' ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 text-emerald-700 rounded-lg text-sm font-black border border-emerald-200">
                          <ArrowDownCircle size={16} /> +{m.qty}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-red-50 text-red-700 rounded-lg text-sm font-black border border-red-200">
                          <ArrowUpCircle size={16} /> -{m.qty}
                        </span>
                      )}
                    </td>
                    <td className="p-5 text-sm font-medium text-slate-600 italic">
                      {m.description || '-'}
                    </td>
                    <td className="p-5">
                      <span className="bg-slate-100 text-slate-700 text-xs font-bold px-2.5 py-1 rounded-md border border-slate-200">
                        {m.user_name || 'Sistem'}
                      </span>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center py-24 border-dashed border-slate-200">
            <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4 border border-slate-100 shadow-inner">
              <FileText size={32} className="text-slate-300" />
            </div>
            <h3 className="text-xl font-display font-bold text-slate-700 mb-1">Log Kosong</h3>
            <p className="text-slate-500 font-medium">Belum ada pergerakan stok atau data tidak ditemukan.</p>
          </div>
        )}
      </div>
      
      <style>{`.custom-scrollbar::-webkit-scrollbar { height: 6px; width: 6px; } .custom-scrollbar::-webkit-scrollbar-track { background: transparent; } .custom-scrollbar::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 10px; } .custom-scrollbar:hover::-webkit-scrollbar-thumb { background: #94a3b8; }`}</style>
    </motion.div>
  );
}
