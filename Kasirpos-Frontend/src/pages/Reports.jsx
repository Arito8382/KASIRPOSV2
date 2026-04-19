import { useEffect, useState, useCallback } from 'react';
import { FileText, Search, Calendar, Filter, Printer, TrendingUp, Receipt, Tags, Loader2, Info } from 'lucide-react';
import { motion } from 'framer-motion';

export default function Reports() {
  const [reportData, setReportData] = useState({ transactions: [], summary: {}, payment_breakdown: [] });
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  // Set Default Date: Tanggal 1 bulan ini s/d Hari Ini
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

  const isCashMethod = (paymentMethod) => {
    const normalized = String(paymentMethod || '').trim().toLowerCase();
    return normalized.includes('cash') || normalized.includes('tunai');
  };

  const fetchReports = useCallback(() => {
    setIsLoading(true);
    fetch(`/api/reports?start_date=${startDate}&end_date=${endDate}`)
      .then(res => res.json())
      .then(data => {
        if (data.status === 200) {
          setReportData(data.data);
        }
        setIsLoading(false);
      })
      .catch(err => {
        console.error("Gagal memuat laporan", err);
        setIsLoading(false);
      });
  }, [startDate, endDate]);

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  // Filter Search
  const filteredTransactions = reportData.transactions.filter(t => 
    (t.receipt_no && t.receipt_no.toLowerCase().includes(searchQuery.toLowerCase())) ||
    (t.cashier_name && t.cashier_name.toLowerCase().includes(searchQuery.toLowerCase())) ||
    (t.customer_name && t.customer_name.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const handlePrint = () => {
    window.print();
  };

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} className="max-w-7xl mx-auto space-y-6 md:space-y-8 relative z-0 pb-10">
      
      {/* Header Halaman */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 bg-white p-6 md:p-8 rounded-3xl border border-slate-200 shadow-sm relative overflow-hidden print:hidden">
        <div className="z-10 relative">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2.5 bg-indigo-100 text-indigo-600 rounded-xl shadow-inner"><FileText size={24} strokeWidth={2.5} /></div>
            <h1 className="text-3xl md:text-4xl font-display font-extrabold text-slate-800 tracking-tight">Laporan Penjualan</h1>
          </div>
          <p className="text-slate-500 font-medium ml-1">Pantau performa transaksi kasir dan pendapatan tokomu.</p>
        </div>
        <div className="absolute right-0 top-0 w-96 h-96 bg-gradient-to-br from-indigo-50 to-purple-50 rounded-full blur-3xl -mr-32 -mt-32 opacity-70 pointer-events-none"></div>
      </div>

      {/* Area Filter & Search */}
      <div className="bg-white p-4 md:p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col xl:flex-row justify-between items-center gap-4 print:hidden">
        <div className="flex flex-col sm:flex-row items-center gap-3 w-full xl:w-auto">
          <div className="flex items-center gap-2 w-full sm:w-auto bg-slate-50 p-2 rounded-2xl border border-slate-200">
            <Calendar className="text-slate-400 ml-2" size={18} />
            <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="bg-transparent border-none outline-none text-sm font-bold text-slate-700 cursor-pointer p-1" />
            <span className="text-slate-400 font-medium px-1">s/d</span>
            <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="bg-transparent border-none outline-none text-sm font-bold text-slate-700 cursor-pointer p-1" />
          </div>
          <button onClick={fetchReports} className="w-full sm:w-auto px-5 py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-2xl transition-all shadow-md shadow-indigo-500/20 active:scale-95 flex items-center justify-center gap-2 text-sm">
            <Filter size={16} /> Filter Data
          </button>
        </div>

        <div className="flex items-center gap-3 w-full xl:w-auto">
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Cari nota / kasir..." className="bg-slate-50 border border-slate-200 text-slate-700 text-sm font-semibold rounded-2xl focus:bg-white focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 block w-full pl-11 p-3.5 transition-all outline-none" />
          </div>
          <button onClick={handlePrint} className="px-4 py-3.5 bg-slate-800 hover:bg-slate-900 text-white font-bold rounded-2xl transition-all shadow-md active:scale-95 flex items-center gap-2 text-sm shrink-0">
            <Printer size={16} /> Cetak
          </button>
        </div>
      </div>

      {/* Header Khusus Print (Disembunyikan saat tampil di layar) */}
      <div className="hidden print:block text-center mb-8 border-b-2 border-black pb-4">
        <h1 className="text-2xl font-bold">LAPORAN PENJUALAN AMBAJOSS</h1>
        <p className="text-sm">Periode: {formatDateTime(startDate).split(',')[0]} s/d {formatDateTime(endDate).split(',')[0]}</p>
      </div>

      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-24 print:hidden">
          <Loader2 size={48} className="text-indigo-600 animate-spin mb-4" />
          <p className="text-slate-500 font-bold tracking-widest uppercase animate-pulse">Menyiapkan Laporan...</p>
        </div>
      ) : (
        <>
          {/* Kartu Summary */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 md:gap-6">
            <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex items-center gap-5 relative overflow-hidden group print:border-black">
              <div className="absolute -right-4 -bottom-4 opacity-5 group-hover:scale-110 transition-transform"><TrendingUp size={100} /></div>
              <div className="w-14 h-14 bg-emerald-100 text-emerald-600 rounded-2xl flex items-center justify-center shrink-0 z-10"><TrendingUp size={28} /></div>
              <div className="z-10">
                <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Total Pendapatan</p>
                <h3 className="text-2xl font-display font-black text-emerald-600">{formatRupiah(reportData.summary.total_revenue)}</h3>
              </div>
            </div>
            
            <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex items-center gap-5 relative overflow-hidden group print:border-black">
              <div className="absolute -right-4 -bottom-4 opacity-5 group-hover:scale-110 transition-transform"><Receipt size={100} /></div>
              <div className="w-14 h-14 bg-indigo-100 text-indigo-600 rounded-2xl flex items-center justify-center shrink-0 z-10"><Receipt size={28} /></div>
              <div className="z-10">
                <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Penjualan Tunai</p>
                <h3 className="text-2xl font-display font-black text-indigo-600">{formatRupiah(reportData.summary.cash_revenue)}</h3>
              </div>
            </div>

            <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex items-center gap-5 relative overflow-hidden group print:border-black">
              <div className="absolute -right-4 -bottom-4 opacity-5 group-hover:scale-110 transition-transform"><Tags size={100} /></div>
              <div className="w-14 h-14 bg-orange-100 text-orange-600 rounded-2xl flex items-center justify-center shrink-0 z-10"><Tags size={28} /></div>
              <div className="z-10">
                <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Penjualan Non-Tunai</p>
                <h3 className="text-2xl font-display font-black text-orange-600">{formatRupiah(reportData.summary.non_cash_revenue)}</h3>
              </div>
            </div>

            <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex items-center gap-5 relative overflow-hidden group print:border-black">
              <div className="absolute -right-4 -bottom-4 opacity-5 group-hover:scale-110 transition-transform"><Receipt size={100} /></div>
              <div className="w-14 h-14 bg-slate-100 text-slate-700 rounded-2xl flex items-center justify-center shrink-0 z-10"><Receipt size={28} /></div>
              <div className="z-10">
                <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Total Transaksi</p>
                <h3 className="text-2xl font-display font-black text-slate-800">{reportData.summary.total_transactions} <span className="text-sm text-slate-400">Nota</span></h3>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1.3fr_1fr]">
            <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm print:border-black">
              <div className="mb-4 flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-slate-400">Ringkasan Periode</p>
                  <h3 className="mt-1 text-lg font-bold text-slate-800">Komposisi penjualan & diskon</h3>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-[11px] font-bold uppercase tracking-widest text-slate-400">Total Diskon</p>
                  <p className="mt-1 text-lg font-display font-black text-orange-600">{formatRupiah(reportData.summary.total_discount)}</p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-[11px] font-bold uppercase tracking-widest text-slate-400">Rata-rata Nota</p>
                  <p className="mt-1 text-lg font-display font-black text-slate-800">
                    {formatRupiah(
                      reportData.summary.total_transactions
                        ? reportData.summary.total_revenue / reportData.summary.total_transactions
                        : 0,
                    )}
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-[11px] font-bold uppercase tracking-widest text-slate-400">Porsi Tunai</p>
                  <p className="mt-1 text-lg font-display font-black text-slate-800">
                    {reportData.summary.total_revenue
                      ? `${Math.round((reportData.summary.cash_revenue / reportData.summary.total_revenue) * 100)}%`
                      : '0%'}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm print:border-black">
              <p className="text-xs font-bold uppercase tracking-widest text-slate-400">Metode Pembayaran</p>
              <h3 className="mt-1 text-lg font-bold text-slate-800">Breakdown per metode</h3>
              <div className="mt-4 space-y-3">
                {reportData.payment_breakdown?.length ? (
                  reportData.payment_breakdown.map((item) => (
                    <div key={item.method} className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                      <div>
                        <p className="text-sm font-semibold text-slate-800">{item.method}</p>
                        <p className="text-xs text-slate-500">{item.count} transaksi</p>
                      </div>
                      <p className="text-sm font-display font-black text-slate-800">{formatRupiah(item.total)}</p>
                    </div>
                  ))
                ) : (
                  <div className="rounded-2xl border border-dashed border-slate-200 px-4 py-6 text-center text-sm text-slate-500">
                    Belum ada data metode pembayaran.
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Tabel Laporan */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden relative print:border-none print:shadow-none">
            {filteredTransactions.length > 0 ? (
              <div className="overflow-x-auto custom-scrollbar">
                <table className="w-full text-left border-collapse min-w-[980px]">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-100 print:bg-transparent print:border-black">
                      <th className="p-5 font-bold text-xs uppercase tracking-widest text-slate-400 print:text-black">No. Nota & Waktu</th>
                      <th className="p-5 font-bold text-xs uppercase tracking-widest text-slate-400 print:text-black">Kasir</th>
                      <th className="p-5 font-bold text-xs uppercase tracking-widest text-slate-400 print:text-black">Pelanggan</th>
                      <th className="p-5 font-bold text-xs uppercase tracking-widest text-slate-400 print:text-black">Metode</th>
                      <th className="p-5 font-bold text-xs uppercase tracking-widest text-slate-400 print:text-black">Kategori</th>
                      <th className="p-5 font-bold text-xs uppercase tracking-widest text-slate-400 text-right print:text-black">Diskon</th>
                      <th className="p-5 font-bold text-xs uppercase tracking-widest text-slate-400 text-right print:text-black">Total (Rp)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredTransactions.map((t, index) => (
                      <motion.tr 
                        initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.02 }}
                        key={t.id} className="border-b border-slate-100 hover:bg-slate-50/50 transition-colors print:border-gray-300"
                      >
                        <td className="p-5">
                          <p className="font-display font-bold text-indigo-600 print:text-black">{t.receipt_no}</p>
                          <p className="text-xs font-medium text-slate-400 mt-1">{formatDateTime(t.created_at)}</p>
                        </td>
                        <td className="p-5 font-bold text-slate-700 text-sm">{t.cashier_name || 'Admin'}</td>
                        <td className="p-5 text-sm font-medium text-slate-600">{t.customer_name || 'Pelanggan Umum'}</td>
                        <td className="p-5">
                          <span className={`px-3 py-1 rounded-lg text-xs font-bold border ${isCashMethod(t.payment_method) ? 'bg-slate-100 text-slate-600 border-slate-200' : 'bg-indigo-50 text-indigo-600 border-indigo-200'}`}>
                            {t.payment_method}
                          </span>
                        </td>
                        <td className="p-5">
                          <span className={`px-3 py-1 rounded-lg text-xs font-bold border ${isCashMethod(t.payment_method) ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-cyan-50 text-cyan-700 border-cyan-200'}`}>
                            {isCashMethod(t.payment_method) ? 'Tunai' : 'Non-Tunai'}
                          </span>
                        </td>
                        <td className="p-5 text-right font-medium text-orange-500 text-sm">
                          {t.discount > 0 ? `-${formatRupiah(t.discount)}` : '-'}
                        </td>
                        <td className="p-5 text-right">
                          <p className="font-display font-black text-slate-800 text-lg">{formatRupiah(t.grand_total)}</p>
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
                <h3 className="text-xl font-display font-bold text-slate-700 mb-1">Data Tidak Ditemukan</h3>
                <p className="text-slate-500 font-medium">Belum ada transaksi pada periode tanggal ini.</p>
              </div>
            )}
          </div>
        </>
      )}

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
