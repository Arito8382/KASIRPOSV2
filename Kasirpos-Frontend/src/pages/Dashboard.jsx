import { useEffect, useState } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { DollarSign, TrendingUp, ShoppingBag, AlertTriangle, Package, Loader2 } from 'lucide-react';
import { motion } from 'framer-motion';

// Pindahkan Tooltip ke luar komponen utama agar tidak merusak siklus render React
const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    const value = payload[0].value || 0;
    const formatRupiah = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(value);
    
    return (
      <div className="bg-slate-900/90 backdrop-blur-md text-white p-4 rounded-2xl shadow-xl border border-slate-700">
        <p className="text-slate-400 text-xs font-bold uppercase tracking-widest mb-1">{label}</p>
        <p className="text-xl font-display font-black text-indigo-400">{formatRupiah}</p>
      </div>
    );
  }
  return null;
};

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  // Ambil nama dari localStorage dengan aman
  const userStr = localStorage.getItem('ambajoss_user');
  const user = userStr ? JSON.parse(userStr) : { name: 'Admin' };

  // Sapaan otomatis berdasarkan jam
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Pagi' : hour < 15 ? 'Siang' : hour < 18 ? 'Sore' : 'Malam';

  const formatRupiah = (angka) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(angka || 0);
  };

  useEffect(() => {
    fetch('/api/dashboard')
      .then(res => res.json())
      .then(data => {
        if (data.status === 200) {
          setStats(data.data);
        }
        setIsLoading(false);
      })
      .catch(err => {
        console.error("Gagal load dashboard", err);
        setIsLoading(false);
      });
  }, []);

  if (isLoading) {
    return (
      <div className="h-full flex flex-col items-center justify-center space-y-4 pt-20">
        <Loader2 size={48} className="text-indigo-600 animate-spin" />
        <p className="text-slate-500 font-bold tracking-widest uppercase animate-pulse">Menyiapkan Laporan Anda...</p>
      </div>
    );
  }

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="max-w-7xl mx-auto space-y-6 md:space-y-8 relative z-0">
      
      {/* Header Sapaan */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 mb-2">
        <div>
          <h1 className="text-3xl md:text-4xl font-display font-black text-slate-800 tracking-tight">
            Selamat {greeting}, <span className="text-indigo-600">{user.name}</span>! 👋
          </h1>
          <p className="text-slate-500 font-medium mt-1">Berikut adalah ringkasan performa bisnis AmbaJoss hari ini.</p>
        </div>
        <div className="bg-white px-4 py-2 rounded-xl border border-slate-200 shadow-sm flex items-center gap-2 shrink-0">
          <span className="relative flex h-3 w-3">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
          </span>
          <span className="text-sm font-bold text-slate-600">Data Real-time Aktif</span>
        </div>
      </div>

      {/* Grid 3 Kartu Utama */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Kartu Omzet */}
        <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.1 }} className="bg-white rounded-3xl p-6 md:p-8 border border-slate-200 shadow-sm relative overflow-hidden group hover:border-indigo-300 transition-colors">
          <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-50 rounded-bl-full -mr-10 -mt-10 transition-transform group-hover:scale-110"></div>
          <div className="relative z-10">
            <div className="w-14 h-14 bg-indigo-100 rounded-2xl flex items-center justify-center text-indigo-600 mb-6 shadow-inner">
              <DollarSign size={28} strokeWidth={2.5} />
            </div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Omzet Hari Ini</p>
            <h2 className="text-3xl lg:text-4xl font-display font-black text-slate-800 tracking-tight">
              {formatRupiah(stats?.omzet_hari_ini)}
            </h2>
          </div>
        </motion.div>

        {/* Kartu Profit */}
        <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.2 }} className="bg-white rounded-3xl p-6 md:p-8 border border-slate-200 shadow-sm relative overflow-hidden group hover:border-emerald-300 transition-colors">
          <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-50 rounded-bl-full -mr-10 -mt-10 transition-transform group-hover:scale-110"></div>
          <div className="relative z-10">
            <div className="w-14 h-14 bg-emerald-100 rounded-2xl flex items-center justify-center text-emerald-600 mb-6 shadow-inner">
              <TrendingUp size={28} strokeWidth={2.5} />
            </div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Profit Bersih (Estimasi)</p>
            <h2 className="text-3xl lg:text-4xl font-display font-black text-slate-800 tracking-tight">
              {formatRupiah(stats?.profit_hari_ini)}
            </h2>
          </div>
        </motion.div>

        {/* Kartu Transaksi */}
        <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.3 }} className="bg-white rounded-3xl p-6 md:p-8 border border-slate-200 shadow-sm relative overflow-hidden group hover:border-amber-300 transition-colors">
          <div className="absolute top-0 right-0 w-32 h-32 bg-amber-50 rounded-bl-full -mr-10 -mt-10 transition-transform group-hover:scale-110"></div>
          <div className="relative z-10">
            <div className="w-14 h-14 bg-amber-100 rounded-2xl flex items-center justify-center text-amber-600 mb-6 shadow-inner">
              <ShoppingBag size={28} strokeWidth={2.5} />
            </div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Total Transaksi</p>
            <h2 className="text-3xl lg:text-4xl font-display font-black text-slate-800 tracking-tight">
              {stats?.total_transaksi || 0} <span className="text-lg text-slate-400 font-bold">Struk</span>
            </h2>
          </div>
        </motion.div>

      </div>

      {/* Area Bawah: Grafik & Stok Kritis */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Grafik Penjualan 7 Hari */}
        <div className="lg:col-span-2 bg-white rounded-3xl border border-slate-200 shadow-sm p-6 md:p-8">
          <div className="flex justify-between items-center mb-8">
            <div>
              <h3 className="text-xl font-display font-bold text-slate-800">Grafik Penjualan</h3>
              <p className="text-sm font-medium text-slate-500">Pergerakan omzet 7 hari terakhir</p>
            </div>
          </div>
          
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              {/* Berikan fallback array kosong [] jika grafik belum loading sempurna */}
              <AreaChart data={stats?.grafik || []} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorOmzet" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#4f46e5" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12, fontWeight: 600 }} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12, fontWeight: 600 }} tickFormatter={(value) => `Rp ${value/1000}k`} dx={-10} width={80} />
                <Tooltip content={<CustomTooltip />} cursor={{ stroke: '#cbd5e1', strokeWidth: 2, strokeDasharray: '5 5' }} />
                <Area type="monotone" dataKey="omzet" stroke="#4f46e5" strokeWidth={4} fillOpacity={1} fill="url(#colorOmzet)" activeDot={{ r: 8, strokeWidth: 0, fill: '#4f46e5' }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Widget Peringatan Stok Kritis */}
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 md:p-8 flex flex-col">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 bg-red-100 text-red-600 rounded-xl">
              <AlertTriangle size={20} strokeWidth={2.5} />
            </div>
            <div>
              <h3 className="text-lg font-display font-bold text-slate-800 leading-tight">Stok Kritis</h3>
              <p className="text-xs font-medium text-slate-500">Produk yang hampir habis</p>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar">
            {stats?.stok_kritis && stats.stok_kritis.length > 0 ? (
              <div className="space-y-3">
                {stats.stok_kritis.map((item, i) => (
                  <div key={i} className="flex justify-between items-center p-3 rounded-2xl border border-slate-100 bg-slate-50 hover:bg-white hover:border-red-200 transition-colors group">
                    <div className="flex items-center gap-3 overflow-hidden">
                      <div className="w-10 h-10 bg-white rounded-xl shadow-sm border border-slate-200 flex items-center justify-center shrink-0 group-hover:border-red-200">
                        <Package size={18} className="text-slate-400 group-hover:text-red-500" />
                      </div>
                      <p className="text-sm font-bold text-slate-700 truncate">{item.product_name}</p>
                    </div>
                    <div className="shrink-0 ml-3">
                      <span className={`px-2.5 py-1 rounded-lg text-xs font-black shadow-sm border ${item.stock <= 0 ? 'bg-red-50 text-red-600 border-red-100' : 'bg-orange-50 text-orange-600 border-orange-100'}`}>
                        {item.stock <= 0 ? 'HABIS' : `Sisa ${item.stock}`}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center opacity-70 py-10">
                <div className="w-16 h-16 bg-emerald-50 rounded-full flex items-center justify-center mb-3 text-emerald-500">
                  <Package size={32} />
                </div>
                <p className="font-bold text-slate-700">Stok Aman!</p>
                <p className="text-sm text-slate-500">Belum ada produk yang kritis.</p>
              </div>
            )}
          </div>
        </div>

      </div>
    </motion.div>
  );
}

