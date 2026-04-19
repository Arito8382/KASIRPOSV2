import { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { CalendarDays, Wallet, TrendingUp, ArrowDownCircle, ArrowUpCircle, Loader2, BarChart3 } from 'lucide-react';
import { motion } from 'framer-motion';

// Custom Tooltip buat grafik biar nggak bikin layar crash
const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    const formatRupiah = (angka) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(angka || 0);
    return (
      <div className="bg-slate-900/95 backdrop-blur-md text-white p-4 rounded-2xl shadow-xl border border-slate-700 min-w-[200px]">
        <p className="text-slate-400 text-xs font-bold uppercase tracking-widest mb-3 border-b border-slate-700 pb-2">Tanggal {label}</p>
        {payload.map((entry, index) => (
          <div key={index} className="flex justify-between items-center mb-1.5 text-sm font-medium">
            <span style={{ color: entry.color }}>{entry.name}</span>
            <span className="font-bold">{formatRupiah(entry.value)}</span>
          </div>
        ))}
      </div>
    );
  }
  return null;
};

export default function MonthlyCash() {
  const [reportData, setReportData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  // State Filter (Default: Bulan & Tahun Ini)
  const currentMonth = new Date().getMonth() + 1;
  const currentYear = new Date().getFullYear();
  
  const [selectedMonth, setSelectedMonth] = useState(currentMonth.toString().padStart(2, '0'));
  const [selectedYear, setSelectedYear] = useState(currentYear.toString());

  const formatRupiah = (angka) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(angka || 0);

  const fetchReport = () => {
    setIsLoading(true);
    fetch(`/api/monthly-cash?month=${selectedMonth}&year=${selectedYear}`)
      .then(res => res.json())
      .then(data => {
        if (data.status === 200) {
          setReportData(data.data);
        }
        setIsLoading(false);
      })
      .catch(err => {
        console.error("Gagal load data bulanan", err);
        setIsLoading(false);
      });
  };

  useEffect(() => {
    fetchReport();
  }, [selectedMonth, selectedYear]);

  const months = [
    { value: '01', label: 'Januari' }, { value: '02', label: 'Februari' }, { value: '03', label: 'Maret' },
    { value: '04', label: 'April' }, { value: '05', label: 'Mei' }, { value: '06', label: 'Juni' },
    { value: '07', label: 'Juli' }, { value: '08', label: 'Agustus' }, { value: '09', label: 'September' },
    { value: '10', label: 'Oktober' }, { value: '11', label: 'November' }, { value: '12', label: 'Desember' }
  ];

  const years = Array.from(new Array(5), (val, index) => currentYear - index);

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} className="max-w-7xl mx-auto space-y-6 md:space-y-8 relative z-0 pb-10">
      
      {/* Header & Filter */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 bg-white p-6 md:p-8 rounded-3xl border border-slate-200 shadow-sm relative overflow-hidden">
        <div className="z-10 relative">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2.5 bg-indigo-100 text-indigo-600 rounded-xl shadow-inner"><CalendarDays size={24} strokeWidth={2.5} /></div>
            <h1 className="text-3xl md:text-4xl font-display font-extrabold text-slate-800 tracking-tight">Kas Bulanan</h1>
          </div>
          <p className="text-slate-500 font-medium ml-1">Pantau rekapitulasi keuangan dan performa bisnis bulanan.</p>
        </div>
        
        <div className="flex items-center gap-3 z-10 relative">
          <select 
            value={selectedMonth} 
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="bg-slate-50 border border-slate-200 text-slate-700 text-sm font-bold rounded-xl focus:bg-white focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 px-4 py-3 outline-none shadow-sm cursor-pointer"
          >
            {months.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
          </select>
          <select 
            value={selectedYear} 
            onChange={(e) => setSelectedYear(e.target.value)}
            className="bg-slate-50 border border-slate-200 text-slate-700 text-sm font-bold rounded-xl focus:bg-white focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 px-4 py-3 outline-none shadow-sm cursor-pointer"
          >
            {years.map(y => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
        <div className="absolute right-0 top-0 w-96 h-96 bg-gradient-to-br from-indigo-50 to-purple-50 rounded-full blur-3xl -mr-32 -mt-32 opacity-70 pointer-events-none"></div>
      </div>

      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-24">
          <Loader2 size={48} className="text-indigo-600 animate-spin mb-4" />
          <p className="text-slate-500 font-bold tracking-widest uppercase animate-pulse">Mengkalkulasi Laporan...</p>
        </div>
      ) : (
        <>
          {/* ================= KARTU SUMMARY ================= */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 md:gap-6">
            <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm relative overflow-hidden group">
              <div className="flex items-center gap-4 mb-4 relative z-10">
                <div className="w-12 h-12 bg-indigo-100 text-indigo-600 rounded-xl flex items-center justify-center shrink-0"><TrendingUp size={24} /></div>
                <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Total Penjualan</p>
              </div>
              <h3 className="text-2xl font-display font-black text-slate-800 relative z-10">{formatRupiah(reportData?.summary?.sales)}</h3>
            </motion.div>

            <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.1 }} className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm relative overflow-hidden group">
              <div className="flex items-center gap-4 mb-4 relative z-10">
                <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-xl flex items-center justify-center shrink-0"><ArrowDownCircle size={24} /></div>
                <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Kas Masuk ke Laci</p>
              </div>
              <h3 className="text-2xl font-display font-black text-emerald-600 relative z-10">{formatRupiah(reportData?.summary?.cash_received)}</h3>
            </motion.div>

            <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.2 }} className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm relative overflow-hidden group">
              <div className="flex items-center gap-4 mb-4 relative z-10">
                <div className="w-12 h-12 bg-red-100 text-red-600 rounded-xl flex items-center justify-center shrink-0"><ArrowUpCircle size={24} /></div>
                <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Kas Keluar (Biaya)</p>
              </div>
              <h3 className="text-2xl font-display font-black text-red-600 relative z-10">{formatRupiah(reportData?.summary?.cash_out)}</h3>
            </motion.div>

            <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.3 }} className="bg-slate-800 p-6 rounded-3xl border border-slate-700 shadow-xl relative overflow-hidden group">
              <div className="absolute -right-10 -top-10 w-32 h-32 bg-indigo-500/20 rounded-full blur-2xl"></div>
              <div className="flex items-center gap-4 mb-4 relative z-10">
                <div className="w-12 h-12 bg-slate-700 text-white rounded-xl flex items-center justify-center shrink-0"><Wallet size={24} /></div>
                <p className="text-xs font-bold text-slate-300 uppercase tracking-widest">Saldo Bersih Bulanan</p>
              </div>
              <h3 className={`text-2xl font-display font-black relative z-10 ${reportData?.summary?.net_balance >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                {formatRupiah(reportData?.summary?.net_balance)}
              </h3>
            </motion.div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-sm">
              <p className="text-[11px] font-bold uppercase tracking-widest text-slate-400">Penjualan Tunai</p>
              <p className="mt-1 text-lg font-display font-black text-slate-800">{formatRupiah(reportData?.summary?.cash_sales)}</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-sm">
              <p className="text-[11px] font-bold uppercase tracking-widest text-slate-400">Penjualan Non-Tunai</p>
              <p className="mt-1 text-lg font-display font-black text-slate-800">{formatRupiah(reportData?.summary?.non_cash_sales)}</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-sm">
              <p className="text-[11px] font-bold uppercase tracking-widest text-slate-400">Sesi Shift Ditutup</p>
              <p className="mt-1 text-lg font-display font-black text-slate-800">{reportData?.summary?.closed_sessions || 0}</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-sm">
              <p className="text-[11px] font-bold uppercase tracking-widest text-slate-400">Total Selisih Shift</p>
              <p className={`mt-1 text-lg font-display font-black ${(reportData?.summary?.difference_total || 0) >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                {formatRupiah(reportData?.summary?.difference_total)}
              </p>
            </div>
          </div>

          {/* ================= GRAFIK HARIAN ================= */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="bg-white p-6 md:p-8 rounded-3xl border border-slate-200 shadow-sm">
            <div className="flex items-center gap-3 mb-8">
              <BarChart3 className="text-indigo-600" size={24} />
              <div>
                <h3 className="text-xl font-display font-bold text-slate-800">Grafik Arus Kas Harian</h3>
                <p className="text-sm font-medium text-slate-500">Sinkron dengan transaksi tunai, kas harian, dan mutasi kas.</p>
              </div>
            </div>

            <div className="h-96 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={reportData?.daily || []} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12, fontWeight: 600 }} dy={10} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12, fontWeight: 600 }} tickFormatter={(value) => `${value/1000}k`} dx={-10} width={60} />
                  <Tooltip content={<CustomTooltip />} cursor={{ fill: '#f8fafc' }} />
                  <Legend verticalAlign="top" height={36} iconType="circle" wrapperStyle={{ fontSize: '12px', fontWeight: 'bold', color: '#475569' }} />
                  
                  <Bar dataKey="cash_sales" name="Penjualan Tunai" fill="#4f46e5" radius={[4, 4, 0, 0]} maxBarSize={40} />
                  <Bar dataKey="cash_in" name="Kas Masuk" fill="#10b981" radius={[4, 4, 0, 0]} maxBarSize={40} />
                  <Bar dataKey="cash_out" name="Kas Keluar" fill="#ef4444" radius={[4, 4, 0, 0]} maxBarSize={40} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </motion.div>
        </>
      )}
    </motion.div>
  );
}
