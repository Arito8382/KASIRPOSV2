import { useEffect, useState, useCallback } from 'react';
import { Wallet, LockOpen, Lock, DollarSign, Calculator, ArrowRight, Loader2, CheckCircle2, AlertCircle, AlertTriangle, Clock } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function DailyCash() {
  const [session, setSession] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);
  
  // Ambil data kasir yang lagi login
  const userStr = localStorage.getItem('ambajoss_user');
  const user = userStr ? JSON.parse(userStr) : { id: 1, name: 'Kasir', role: 'kasir' };

  // Form State
  const [startingCash, setStartingCash] = useState('');
  const [actualCash, setActualCash] = useState('');
  
  // Custom Alert State
  const [successData, setSuccessData] = useState(null);
  const [errorData, setErrorData] = useState(null);
  const [closeConfirm, setCloseConfirm] = useState(false);

  const formatRupiah = (angka) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(angka || 0);
  };

  // Cek apakah ada sesi kasir yang lagi buka
  const fetchCurrentSession = useCallback(() => {
    setIsLoading(true);
    fetch(`/api/daily-cash/current?user_id=${user.id}`)
      .then(res => res.json())
      .then(data => {
        if (data.status === 200) {
          setSession(data.data);
        } else {
          setSession(null);
        }
        setIsLoading(false);
      })
      .catch(err => {
        console.error(err);
        setIsLoading(false);
      });
  }, [user.id]);

  useEffect(() => {
    fetchCurrentSession();
  }, [fetchCurrentSession]);

  // AKSI: BUKA KASIR
  const handleOpenCash = async (e) => {
    e.preventDefault();
    if (!startingCash || startingCash < 0) return setErrorData("Modal awal tidak valid!");
    
    setIsProcessing(true);
    try {
      const response = await fetch('/api/daily-cash/open', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: user.id, starting_cash: startingCash })
      });
      const result = await response.json();
      
      if (response.ok) {
        setSuccessData(result.message);
        setStartingCash('');
        fetchCurrentSession(); // Refresh halaman jadi mode Aktif
      } else {
        setErrorData(`Gagal: ${result.message}`);
      }
    } catch (error) {
      setErrorData("Terjadi kesalahan jaringan!");
    } finally {
      setIsProcessing(false);
    }
  };

  // AKSI: TUTUP KASIR
  const executeCloseCash = async () => {
    setIsProcessing(true);

    try {
      const response = await fetch('/api/daily-cash/close', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          id: session.id, 
          actual_ending_cash: actualCash 
        })
      });
      const result = await response.json();
      
      if (response.ok) {
        setSuccessData(result.message);
        setActualCash('');
        setCloseConfirm(false);
        fetchCurrentSession(); // Refresh halaman jadi mode Buka Kasir lagi
      } else {
        setErrorData(`Gagal: ${result.message}`);
      }
    } catch (error) {
      setErrorData("Terjadi kesalahan jaringan!");
    } finally {
      setIsProcessing(false);
    }
  };

  // Kalkulasi Selisih (Realtime UI)
  const expected = session ? parseFloat(session.expected_ending_cash || 0) : 0;
  const actual = actualCash ? parseFloat(actualCash) : 0;
  const difference = actual - expected;
  const cashSales = session ? parseFloat(session.cash_sales || 0) : 0;
  const cashIn = session ? parseFloat(session.cash_in || 0) : 0;
  const cashOut = session ? parseFloat(session.cash_out || 0) : 0;

  return (
    <>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} className="max-w-4xl mx-auto space-y-6 md:space-y-8 relative z-0">
        
        {/* Header Halaman */}
        <div className="bg-white p-6 md:p-8 rounded-3xl border border-slate-200 shadow-sm relative overflow-hidden flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="z-10 relative w-full text-center md:text-left">
            <div className="flex items-center justify-center md:justify-start gap-3 mb-2">
              <div className="p-2.5 bg-indigo-100 text-indigo-600 rounded-xl shadow-inner"><Wallet size={24} strokeWidth={2.5} /></div>
              <h1 className="text-3xl md:text-4xl font-display font-extrabold text-slate-800 tracking-tight">Kas Harian</h1>
            </div>
            <p className="text-slate-500 font-medium ml-1">Kelola modal awal dan setoran akhir shift Anda.</p>
          </div>
          
          {/* Status Badge */}
          <div className="z-10 relative shrink-0">
            {isLoading ? (
               <div className="animate-pulse bg-slate-100 h-10 w-32 rounded-full"></div>
            ) : session ? (
              <span className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-50 text-emerald-600 border border-emerald-200 rounded-full font-bold text-sm tracking-wide shadow-sm">
                <LockOpen size={16} strokeWidth={3} /> KASIR AKTIF
              </span>
            ) : (
              <span className="inline-flex items-center gap-2 px-4 py-2 bg-slate-100 text-slate-500 border border-slate-200 rounded-full font-bold text-sm tracking-wide shadow-sm">
                <Lock size={16} strokeWidth={3} /> KASIR DITUTUP
              </span>
            )}
          </div>
          <div className="absolute right-0 top-0 w-96 h-96 bg-gradient-to-br from-indigo-50 to-purple-50 rounded-full blur-3xl -mr-32 -mt-32 opacity-70 pointer-events-none"></div>
        </div>

        {/* KONTEN UTAMA */}
        <div className="relative">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-20 bg-white rounded-3xl border border-slate-200 shadow-sm">
              <div className="w-10 h-10 border-4 border-slate-100 border-t-indigo-600 rounded-full animate-spin mb-4 shadow-sm"></div>
              <p className="text-slate-500 font-bold tracking-wide animate-pulse">Memeriksa status brankas...</p>
            </div>
          ) : !session ? (
            
            /* TAMPILAN 1: BUKA KASIR (BELUM ADA SESI) */
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="bg-white rounded-3xl shadow-xl shadow-indigo-500/5 border border-slate-200 overflow-hidden">
              <div className="bg-slate-50 border-b border-slate-100 p-6 md:p-8 text-center">
                <div className="w-20 h-20 bg-indigo-100 rounded-full flex items-center justify-center mx-auto mb-4 shadow-inner border border-indigo-200">
                  <DollarSign size={36} className="text-indigo-600" strokeWidth={2.5} />
                </div>
                <h2 className="text-2xl font-display font-black text-slate-800">Mulai Shift Baru</h2>
                <p className="text-slate-500 font-medium mt-2">Halo <b>{user.name}</b>, silakan masukkan modal uang kembalian yang ada di laci kasir saat ini untuk membuka sistem.</p>
              </div>
              
              <form onSubmit={handleOpenCash} className="p-6 md:p-8 max-w-lg mx-auto">
                <div className="mb-8">
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-3 text-center">Modal Awal Kasir (Rp)</label>
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-xl font-black text-slate-400">Rp</span>
                    <input 
                      type="number" 
                      value={startingCash} 
                      onChange={(e) => setStartingCash(e.target.value)} 
                      required min="0" 
                      className="w-full pl-12 pr-4 py-5 bg-slate-50 border-2 border-slate-200 text-slate-800 rounded-2xl text-3xl font-display font-black focus:bg-white focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 outline-none transition-all text-center" 
                      placeholder="0" 
                    />
                  </div>
                </div>
                <button type="submit" disabled={isProcessing} className="w-full flex items-center justify-center gap-3 py-4 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-2xl transition-all shadow-lg shadow-indigo-500/30 active:scale-95 text-lg">
                  {isProcessing ? <Loader2 size={24} className="animate-spin" /> : <><LockOpen size={24} /> Buka Mesin Kasir</>}
                </button>
              </form>
            </motion.div>

          ) : (

            /* TAMPILAN 2: KASIR AKTIF (TUTUP KASIR) */
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              
              {/* Kiri: Info Kas Berjalan */}
              <div className="bg-white rounded-3xl shadow-sm border border-slate-200 p-6 md:p-8 flex flex-col justify-center">
                <div className="flex items-center gap-3 mb-6">
                  <Clock className="text-indigo-500" size={24} />
                  <h3 className="text-xl font-display font-bold text-slate-800">Sesi Berjalan</h3>
                </div>
                
                <div className="space-y-6">
                  <div className="p-5 bg-slate-50 rounded-2xl border border-slate-100">
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Kasir Bertugas</p>
                    <p className="text-lg font-bold text-slate-800">{user.name}</p>
                  </div>
                  <div className="p-5 bg-indigo-50 rounded-2xl border border-indigo-100">
                    <p className="text-xs font-bold text-indigo-400 uppercase tracking-widest mb-1">Modal Awal</p>
                    <p className="text-3xl font-display font-black text-indigo-700">{formatRupiah(session.starting_cash)}</p>
                  </div>
                  <div className="p-5 bg-emerald-50 rounded-2xl border border-emerald-100 relative overflow-hidden">
                    <div className="relative z-10">
                      <p className="text-xs font-bold text-emerald-500 uppercase tracking-widest mb-1">Estimasi Uang di Laci</p>
                      <p className="text-4xl font-display font-black text-emerald-600">{formatRupiah(expected)}</p>
                      <p className="text-[10px] text-emerald-600/70 font-bold mt-2">Modal awal + transaksi tunai + mutasi masuk - mutasi keluar</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
                      <p className="text-[11px] font-bold uppercase tracking-widest text-slate-400">Transaksi Tunai</p>
                      <p className="mt-1 text-lg font-display font-black text-slate-800">{formatRupiah(cashSales)}</p>
                    </div>
                    <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-4">
                      <p className="text-[11px] font-bold uppercase tracking-widest text-emerald-500">Mutasi Masuk</p>
                      <p className="mt-1 text-lg font-display font-black text-emerald-600">{formatRupiah(cashIn)}</p>
                    </div>
                    <div className="rounded-2xl border border-red-100 bg-red-50 p-4">
                      <p className="text-[11px] font-bold uppercase tracking-widest text-red-500">Mutasi Keluar</p>
                      <p className="mt-1 text-lg font-display font-black text-red-600">{formatRupiah(cashOut)}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Kanan: Form Tutup Kasir */}
              <div className="bg-slate-800 rounded-3xl shadow-xl shadow-slate-900/20 border border-slate-700 p-6 md:p-8 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none"></div>
                
                <div className="relative z-10 h-full flex flex-col">
                  <div className="flex items-center gap-3 mb-8">
                    <Calculator className="text-white" size={24} />
                    <h3 className="text-xl font-display font-bold text-white">Hitung & Tutup Kasir</h3>
                  </div>

                  <div className="mb-6">
                    <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 text-center">Uang Fisik Sebenarnya (Rp)</label>
                    <input 
                      type="number" 
                      value={actualCash} 
                      onChange={(e) => setActualCash(e.target.value)} 
                      min="0" 
                      className="w-full p-5 bg-slate-900/50 border-2 border-slate-600 text-white rounded-2xl text-3xl font-display font-black focus:bg-slate-900 focus:border-indigo-400 outline-none transition-all text-center placeholder-slate-600" 
                      placeholder="Hitung uang di laci..." 
                    />
                  </div>

                  {/* Indikator Selisih */}
                  <AnimatePresence>
                    {actualCash !== '' && (
                      <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="mb-8">
                        <div className={`p-4 rounded-2xl border-2 text-center ${difference === 0 ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' : difference > 0 ? 'bg-blue-500/10 border-blue-500/30 text-blue-400' : 'bg-red-500/10 border-red-500/30 text-red-400'}`}>
                          <p className="text-[10px] font-bold uppercase tracking-widest mb-1">Selisih Uang</p>
                          <p className="text-2xl font-display font-black">
                            {difference > 0 ? '+' : ''}{formatRupiah(difference)}
                          </p>
                          <p className="text-xs font-medium mt-1">
                            {difference === 0 ? 'Mantap! Uang pas sempurna.' : difference > 0 ? 'Ada kelebihan uang (Tips/Lebih bayar).' : 'Awas! Uang kasir kurang (Nombok).'}
                          </p>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <div className="mt-auto">
                    <button 
                      onClick={() => setCloseConfirm(true)} 
                      disabled={!actualCash || actualCash < 0}
                      className="w-full flex items-center justify-center gap-3 py-4 bg-red-500 hover:bg-red-600 disabled:bg-slate-700 disabled:text-slate-500 text-white font-bold rounded-2xl transition-all shadow-lg shadow-red-500/20 active:scale-95 text-lg"
                    >
                      <Lock size={20} /> Akhiri Shift & Simpan
                    </button>
                  </div>
                </div>
              </div>

            </motion.div>
          )}
        </div>
      </motion.div>

      {/* MODAL KONFIRMASI TUTUP */}
      <AnimatePresence>
        {closeConfirm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-md">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }}
              className="bg-white rounded-3xl shadow-2xl p-6 md:p-8 max-w-sm w-full text-center border border-slate-100"
            >
              <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-5 shadow-inner border border-red-200">
                <AlertTriangle size={36} className="text-red-500" strokeWidth={2.5} />
              </div>
              <h3 className="text-xl font-display font-bold text-slate-800 mb-2">Tutup Sesi Ini?</h3>
              <p className="text-slate-500 font-medium text-sm mb-6">Pastikan hitungan uang Anda sudah benar. Data tidak dapat diubah setelah disimpan.</p>
              
              <div className="flex gap-3">
                <button onClick={() => setCloseConfirm(false)} className="flex-1 py-3.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl transition-all active:scale-95 text-sm">Cek Lagi</button>
                <button onClick={executeCloseCash} disabled={isProcessing} className="flex-1 py-3.5 bg-red-500 hover:bg-red-600 text-white font-bold rounded-xl transition-all shadow-md shadow-red-500/30 active:scale-95 text-sm flex items-center justify-center">
                  {isProcessing ? <Loader2 size={16} className="animate-spin" /> : "Ya, Tutup"}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL SUKSES */}
      <AnimatePresence>
        {successData && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.8, y: 30 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.8, y: 30 }}
              className="bg-white rounded-3xl shadow-2xl p-6 md:p-8 max-w-sm w-full text-center border border-slate-100 relative overflow-hidden"
            >
              <div className="absolute top-0 left-0 w-full h-32 bg-gradient-to-b from-emerald-50 to-white pointer-events-none"></div>
              <div className="relative z-10">
                <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-5 shadow-inner border border-emerald-200">
                  <CheckCircle2 size={40} className="text-emerald-500" strokeWidth={2.5} />
                </div>
                <h3 className="text-2xl font-display font-black text-slate-800 tracking-tight mb-2">Berhasil!</h3>
                <p className="text-slate-500 font-medium text-sm mb-6">{successData}</p>
                <button onClick={() => setSuccessData(null)} className="w-full py-3.5 bg-emerald-500 hover:bg-emerald-600 text-white font-bold rounded-2xl transition-all shadow-lg shadow-emerald-500/30 active:scale-95 text-sm uppercase tracking-wide">Tutup</button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL ERROR */}
      <AnimatePresence>
        {errorData && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }}
              className="bg-white rounded-3xl shadow-2xl p-6 md:p-8 max-w-sm w-full text-center border border-slate-100"
            >
              <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <AlertCircle size={32} className="text-red-500" strokeWidth={2.5} />
              </div>
              <h3 className="text-xl font-display font-bold text-slate-800 mb-2">Terjadi Kesalahan!</h3>
              <p className="text-slate-500 font-medium text-sm mb-6">{errorData}</p>
              <button onClick={() => setErrorData(null)} className="w-full py-3.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-2xl transition-all active:scale-95 text-sm">Mengerti</button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
