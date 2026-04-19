import { useEffect, useState, useCallback } from 'react';
import { ArchiveRestore, Search, Calendar, Filter, Loader2, Info, Eye, X, Receipt, Package, User, CheckCircle2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function ArchiveTransactions() {
  const [transactions, setTransactions] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  
  // State Modal Detail
  const [selectedTrx, setSelectedTrx] = useState(null);

  // Default Filter Date
  const today = new Date();
  const firstDay = new Date(today.getFullYear(), today.getMonth(), 1);
  const formatDateForInput = (date) => date.toISOString().split('T')[0];
  
  const [startDate, setStartDate] = useState(formatDateForInput(firstDay));
  const [endDate, setEndDate] = useState(formatDateForInput(today));

  const formatRupiah = (angka) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(angka || 0);

  const formatDateTime = (dateString) => {
    const options = { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' };
    return new Date(dateString).toLocaleDateString('id-ID', options);
  };

  const fetchTransactions = useCallback(() => {
    setIsLoading(true);
    fetch(`/api/archive-transactions?start_date=${startDate}&end_date=${endDate}&search=${searchQuery}`)
      .then(res => res.json())
      .then(data => {
        if (data.status === 200) {
          setTransactions(data.data || []);
        }
        setIsLoading(false);
      })
      .catch(err => {
        console.error("Gagal memuat arsip transaksi", err);
        setIsLoading(false);
      });
  }, [startDate, endDate, searchQuery]);

  useEffect(() => {
    const delayDebounceFn = setTimeout(() => fetchTransactions(), 500);
    return () => clearTimeout(delayDebounceFn);
  }, [fetchTransactions]);

  const handleOpenDetail = (trx) => {
    setSelectedTrx(trx);
  };

  const handleCloseDetail = () => {
    setSelectedTrx(null);
  };

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} className="max-w-7xl mx-auto space-y-6 md:space-y-8 relative z-0 pb-10">
      
      {/* Header Halaman */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 bg-white p-6 md:p-8 rounded-3xl border border-slate-200 shadow-sm relative overflow-hidden">
        <div className="z-10 relative">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2.5 bg-indigo-100 text-indigo-600 rounded-xl shadow-inner"><ArchiveRestore size={24} strokeWidth={2.5} /></div>
            <h1 className="text-3xl md:text-4xl font-display font-extrabold text-slate-800 tracking-tight">Arsip Transaksi</h1>
          </div>
          <p className="text-slate-500 font-medium ml-1">Jelajahi dan bedah detail seluruh nota transaksi masa lalu.</p>
        </div>
        <div className="absolute right-0 top-0 w-96 h-96 bg-gradient-to-br from-indigo-50 to-purple-50 rounded-full blur-3xl -mr-32 -mt-32 opacity-70 pointer-events-none"></div>
      </div>

      {/* Area Filter & Search */}
      <div className="bg-white p-4 md:p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col xl:flex-row justify-between items-center gap-4">
        <div className="flex flex-col sm:flex-row items-center gap-3 w-full xl:w-auto">
          <div className="flex items-center gap-2 w-full sm:w-auto bg-slate-50 p-2 rounded-2xl border border-slate-200">
            <Calendar className="text-slate-400 ml-2" size={18} />
            <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="bg-transparent border-none outline-none text-sm font-bold text-slate-700 cursor-pointer p-1" />
            <span className="text-slate-400 font-medium px-1">s/d</span>
            <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="bg-transparent border-none outline-none text-sm font-bold text-slate-700 cursor-pointer p-1" />
          </div>
          <button onClick={fetchTransactions} className="w-full sm:w-auto px-5 py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-2xl transition-all shadow-md shadow-indigo-500/20 active:scale-95 flex items-center justify-center gap-2 text-sm">
            <Filter size={16} /> Filter Data
          </button>
        </div>

        <div className="relative w-full xl:w-80">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input 
            type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} 
            placeholder="Cari nota, kasir, pelanggan..." 
            className="bg-slate-50 border border-slate-200 text-slate-700 text-sm font-semibold rounded-2xl focus:bg-white focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 block w-full pl-11 p-3.5 transition-all outline-none" 
          />
        </div>
      </div>

      {/* Tabel Data Transaksi */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden relative min-h-[400px]">
        {isLoading ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-white/60 backdrop-blur-sm z-10">
            <Loader2 size={40} className="text-indigo-500 animate-spin mb-4" />
            <p className="text-slate-500 font-bold tracking-wide animate-pulse">Memuat arsip nota...</p>
          </div>
        ) : transactions.length > 0 ? (
          <div className="overflow-x-auto custom-scrollbar">
            <table className="w-full text-left border-collapse min-w-[900px]">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100">
                  <th className="p-5 font-bold text-xs uppercase tracking-widest text-slate-400">Nota & Tanggal</th>
                  <th className="p-5 font-bold text-xs uppercase tracking-widest text-slate-400">Kasir / Pelanggan</th>
                  <th className="p-5 font-bold text-xs uppercase tracking-widest text-slate-400">Metode</th>
                  <th className="p-5 font-bold text-xs uppercase tracking-widest text-slate-400 text-right">Total Transaksi</th>
                  <th className="p-5 font-bold text-xs uppercase tracking-widest text-slate-400 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((t, index) => (
                  <motion.tr 
                    initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.02 }}
                    key={t.id} className="border-b border-slate-100 hover:bg-slate-50/50 transition-colors group"
                  >
                    <td className="p-5">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0 border border-indigo-100">
                          <Receipt size={20} />
                        </div>
                        <div>
                          <p className="font-display font-black text-slate-800 text-base leading-tight">{t.receipt_no}</p>
                          <p className="text-xs font-bold text-slate-400 mt-1">{formatDateTime(t.created_at)}</p>
                        </div>
                      </div>
                    </td>
                    <td className="p-5">
                      <div className="space-y-1">
                        <p className="text-sm font-bold text-slate-700 flex items-center gap-2"><User size={14} className="text-slate-400" /> {t.cashier_name || 'Admin'}</p>
                        <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">{t.customer_name || 'Pelanggan Umum'}</p>
                      </div>
                    </td>
                    <td className="p-5">
                      <span className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${t.payment_method === 'Cash' ? 'bg-slate-100 text-slate-600 border-slate-200' : 'bg-emerald-50 text-emerald-600 border-emerald-200'}`}>
                        {t.payment_method}
                      </span>
                    </td>
                    <td className="p-5 text-right">
                      <p className="font-display font-black text-slate-800 text-lg">{formatRupiah(t.grand_total)}</p>
                    </td>
                    <td className="p-5 text-center">
                      <button onClick={() => handleOpenDetail(t)} className="flex items-center justify-center gap-2 px-4 py-2.5 bg-white border border-slate-200 hover:border-indigo-300 text-indigo-600 hover:bg-indigo-50 font-bold text-xs rounded-xl transition-all shadow-sm active:scale-95 mx-auto">
                        <Eye size={16} /> Lihat Detail
                      </button>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center py-24 border-dashed border-slate-200">
            <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4 border border-slate-100 shadow-inner">
              <Info size={32} className="text-slate-300" />
            </div>
            <h3 className="text-xl font-display font-bold text-slate-700 mb-1">Nota Tidak Ditemukan</h3>
            <p className="text-slate-500 font-medium">Belum ada transaksi pada periode ini.</p>
          </div>
        )}
      </div>

      <style>{`.custom-scrollbar::-webkit-scrollbar { height: 6px; width: 6px; } .custom-scrollbar::-webkit-scrollbar-track { background: transparent; } .custom-scrollbar::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 10px; } .custom-scrollbar:hover::-webkit-scrollbar-thumb { background: #94a3b8; }`}</style>

      {/* MODAL DETAIL TRANSAKSI */}
      <AnimatePresence>
        {selectedTrx && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto">
            <motion.div initial={{ opacity: 0, scale: 0.9, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.9, y: 20 }} className="bg-white rounded-3xl shadow-2xl w-full max-w-xl overflow-hidden border border-slate-100 my-auto">
              
              <div className="px-6 py-5 border-b border-slate-100 bg-slate-50 flex justify-between items-center">
                <div className="flex items-center gap-3">
                  <Receipt className="text-indigo-600" size={24} />
                  <div>
                    <h2 className="text-xl font-display font-bold text-slate-800 leading-tight">Detail Nota</h2>
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">{selectedTrx.receipt_no}</p>
                  </div>
                </div>
                <button onClick={handleCloseDetail} className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-colors"><X size={20} strokeWidth={2.5} /></button>
              </div>

              <div className="p-6">
                <div className="grid grid-cols-2 gap-4 mb-6">
                  <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-100">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Kasir Bertugas</p>
                    <p className="font-bold text-slate-800">{selectedTrx.cashier_name || 'Admin'}</p>
                  </div>
                  <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-100">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Tanggal Transaksi</p>
                    <p className="font-bold text-slate-800">{formatDateTime(selectedTrx.created_at).split(' ')[0]}</p>
                  </div>
                </div>

                <h3 className="text-sm font-bold text-slate-800 border-b border-slate-100 pb-2 mb-3 flex items-center gap-2">
                  <Package size={16} className="text-indigo-500" /> Rincian Pembelian
                </h3>

                <div className="max-h-60 overflow-y-auto custom-scrollbar pr-2 mb-6">
                  {selectedTrx.cart && selectedTrx.cart.length > 0 ? (
                    <div className="space-y-3">
                      {selectedTrx.cart.map((item, idx) => {
                        const name = item.product_name || item.name || 'Produk Dihapus';
                        const price = parseFloat(item.price) || 0;
                        const qty = parseInt(item.qty) || 1;
                        return (
                          <div key={idx} className="flex justify-between items-center p-3 border border-slate-100 rounded-xl bg-white hover:border-indigo-100 transition-colors">
                            <div>
                              <p className="font-bold text-slate-800 text-sm">{name}</p>
                              <p className="text-xs font-bold text-slate-400 mt-0.5">{formatRupiah(price)} x {qty}</p>
                            </div>
                            <p className="font-display font-black text-slate-700">{formatRupiah(price * qty)}</p>
                          </div>
                        )
                      })}
                    </div>
                  ) : (
                    <p className="text-center text-slate-400 font-medium py-4 text-sm italic">Detail item tidak tersedia (Tabel rincian kosong).</p>
                  )}
                </div>

                <div className="bg-indigo-50 border border-indigo-100 rounded-2xl p-5">
                  <div className="space-y-2.5 mb-3 text-sm font-medium text-slate-600 border-b border-indigo-100 border-dashed pb-3">
                    <div className="flex justify-between"><p>Subtotal</p><p className="font-bold text-slate-800">{formatRupiah(selectedTrx.subtotal)}</p></div>
                    {parseFloat(selectedTrx.discount) > 0 && (
                      <div className="flex justify-between items-center text-emerald-600"><p>Diskon Promo</p><p className="font-bold">- {formatRupiah(selectedTrx.discount)}</p></div>
                    )}
                  </div>
                  <div className="flex justify-between items-center">
                    <div>
                      <p className="text-xs font-bold text-indigo-400 uppercase tracking-widest mb-0.5">Total Akhir</p>
                      <span className="bg-indigo-200/50 text-indigo-700 px-2 py-0.5 rounded text-[10px] font-bold uppercase border border-indigo-200">{selectedTrx.payment_method}</span>
                    </div>
                    <p className="text-2xl font-display font-black text-indigo-700 leading-none">{formatRupiah(selectedTrx.grand_total)}</p>
                  </div>
                </div>

              </div>

              <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex justify-end gap-3">
                <button onClick={handleCloseDetail} className="px-6 py-3 bg-white border border-slate-200 hover:bg-slate-100 text-slate-600 font-bold rounded-xl transition-all active:scale-95 text-sm">
                  Tutup Jendela
                </button>
              </div>

            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </motion.div>
  );
}
