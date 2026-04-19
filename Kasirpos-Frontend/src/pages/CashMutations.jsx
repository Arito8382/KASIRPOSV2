import { useEffect, useState, useCallback } from 'react';
import { Wallet, Search, Plus, Trash2, X, Loader2, Save, CheckCircle2, AlertCircle, AlertTriangle, ArrowDownCircle, ArrowUpCircle, Calendar, FileText } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function CashMutations() {
  const [mutations, setMutations] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  // State Modal Form
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  
  // State Custom Alert
  const [successData, setSuccessData] = useState(null);
  const [errorData, setErrorData] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  const initialForm = { type: 'out', amount: '', description: '' };
  const [formData, setFormData] = useState(initialForm);

  const userStr = localStorage.getItem('ambajoss_user');
  const user = userStr ? JSON.parse(userStr) : { id: 1, role: 'kasir' };

  const formatRupiah = (angka) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(angka || 0);
  
  const formatDate = (dateString) => {
    const options = { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' };
    return new Date(dateString).toLocaleDateString('id-ID', options);
  };

  // 1. READ: Ambil Data Mutasi
  const fetchMutations = useCallback(() => {
    setIsLoading(true);
    fetch('/api/cash-mutations')
      .then(res => res.json())
      .then(data => {
        if (data.status === 200) {
          const filtered = data.data.filter(m => 
            m.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
            (m.user_name && m.user_name.toLowerCase().includes(searchQuery.toLowerCase()))
          );
          setMutations(filtered);
        }
        setIsLoading(false);
      })
      .catch(err => {
        console.error(err);
        setIsLoading(false);
      });
  }, [searchQuery]);

  useEffect(() => {
    const delayDebounceFn = setTimeout(() => fetchMutations(), 300);
    return () => clearTimeout(delayDebounceFn);
  }, [fetchMutations]);

  const openModal = () => {
    setFormData(initialForm);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setFormData(initialForm);
  };

  // 2. CREATE
  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsProcessing(true);

    const payload = { ...formData, user_id: user.id };

    try {
      const response = await fetch('/api/cash-mutations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      
      const result = await response.json();
      
      if (response.ok) {
        setSuccessData(result.message);
        closeModal();
        fetchMutations();
      } else {
        setErrorData(`Gagal: ${result.message}`);
      }
    } catch (error) {
      setErrorData("Terjadi kesalahan jaringan!");
    } finally {
      setIsProcessing(false);
    }
  };

  // 3. DELETE (Hanya jika admin atau yang mencatat)
  const executeDelete = async () => {
    if (!deleteConfirm) return;
    setIsProcessing(true);
    try {
      const response = await fetch(`/api/cash-mutations/${deleteConfirm.id}`, { method: 'DELETE' });
      const result = await response.json();
      
      if (response.ok) {
        setSuccessData("Catatan mutasi berhasil dihapus!");
        fetchMutations();
      } else {
        setErrorData(`Gagal menghapus: ${result.message}`);
      }
    } catch (error) {
      setErrorData("Terjadi kesalahan jaringan saat menghapus!");
    } finally {
      setIsProcessing(false);
      setDeleteConfirm(null);
    }
  };

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  // Kalkulasi Summary
  const totalIn = mutations.filter(m => m.type === 'in').reduce((sum, m) => sum + parseFloat(m.amount), 0);
  const totalOut = mutations.filter(m => m.type === 'out').reduce((sum, m) => sum + parseFloat(m.amount), 0);

  return (
    <>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} className="max-w-7xl mx-auto space-y-6 md:space-y-8 relative z-0">
        
        {/* Header Halaman */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 bg-white p-6 md:p-8 rounded-3xl border border-slate-200 shadow-sm relative overflow-hidden">
          <div className="z-10 relative">
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2.5 bg-indigo-100 text-indigo-600 rounded-xl shadow-inner"><Wallet size={24} strokeWidth={2.5} /></div>
              <h1 className="text-3xl md:text-4xl font-display font-extrabold text-slate-800 tracking-tight">Arus Kas</h1>
            </div>
            <p className="text-slate-500 font-medium ml-1">Catat uang masuk/keluar di luar transaksi penjualan.</p>
          </div>
          
          <div className="flex flex-col sm:flex-row items-center gap-3 z-10 relative w-full md:w-auto">
            <div className="relative w-full sm:w-72">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <input 
                type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari keterangan..." 
                className="bg-slate-50 border border-slate-200 text-slate-700 text-sm font-semibold rounded-2xl focus:bg-white focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 block w-full pl-11 p-3.5 transition-all outline-none shadow-sm"
              />
            </div>
            <button onClick={openModal} className="flex items-center justify-center gap-2 bg-indigo-600 text-white font-bold px-5 py-3.5 rounded-2xl text-sm hover:bg-indigo-700 hover:shadow-lg hover:shadow-indigo-500/30 active:scale-95 transition-all w-full sm:w-auto">
              <Plus size={20} strokeWidth={3} /><span>Catat Mutasi</span>
            </button>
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
              <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Total Kas Masuk</p>
              <h3 className="text-2xl font-display font-black text-emerald-600">{formatRupiah(totalIn)}</h3>
            </div>
          </div>
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex items-center gap-4">
            <div className="w-14 h-14 bg-red-100 text-red-600 rounded-2xl flex items-center justify-center shrink-0">
              <ArrowUpCircle size={28} />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Total Kas Keluar</p>
              <h3 className="text-2xl font-display font-black text-red-600">{formatRupiah(totalOut)}</h3>
            </div>
          </div>
        </div>

        {/* Tabel Data */}
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden relative">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-20">
              <Loader2 size={40} className="text-indigo-500 animate-spin mb-4" />
              <p className="text-slate-500 font-bold tracking-wide animate-pulse">Memuat catatan kas...</p>
            </div>
          ) : mutations.length > 0 ? (
            <div className="overflow-x-auto custom-scrollbar">
              <table className="w-full text-left border-collapse min-w-[700px]">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100">
                    <th className="p-5 font-bold text-xs uppercase tracking-widest text-slate-400">Tipe</th>
                    <th className="p-5 font-bold text-xs uppercase tracking-widest text-slate-400">Keterangan</th>
                    <th className="p-5 font-bold text-xs uppercase tracking-widest text-slate-400">Pencatat</th>
                    <th className="p-5 font-bold text-xs uppercase tracking-widest text-slate-400 text-right">Nominal (Rp)</th>
                    <th className="p-5 font-bold text-xs uppercase tracking-widest text-slate-400 text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {mutations.map((m, index) => (
                    <motion.tr 
                      initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.05 }}
                      key={m.id} className="border-b border-slate-100 hover:bg-slate-50/50 transition-colors group"
                    >
                      <td className="p-5">
                        {m.type === 'in' ? (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 text-emerald-700 rounded-lg text-xs font-bold border border-emerald-200">
                            <ArrowDownCircle size={14} /> KAS MASUK
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-red-50 text-red-700 rounded-lg text-xs font-bold border border-red-200">
                            <ArrowUpCircle size={14} /> KAS KELUAR
                          </span>
                        )}
                      </td>
                      <td className="p-5">
                        <p className="font-bold text-slate-800">{m.description}</p>
                        <div className="flex items-center gap-1 text-xs font-medium text-slate-400 mt-1">
                          <Calendar size={12} /> {formatDate(m.created_at)}
                        </div>
                      </td>
                      <td className="p-5 font-medium text-slate-600 text-sm">
                        {m.user_name || 'Sistem'}
                      </td>
                      <td className="p-5 text-right">
                        <p className={`font-display font-black text-lg ${m.type === 'in' ? 'text-emerald-600' : 'text-red-600'}`}>
                          {m.type === 'in' ? '+' : '-'}{formatRupiah(m.amount)}
                        </p>
                      </td>
                      <td className="p-5 text-center">
                        <button 
                          onClick={() => setDeleteConfirm({ id: m.id, desc: m.description })}
                          disabled={user.role !== 'admin' && m.user_id !== user.id}
                          className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-colors disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-slate-400"
                        >
                          <Trash2 size={18} />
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
                <FileText size={32} className="text-slate-300" />
              </div>
              <h3 className="text-xl font-display font-bold text-slate-700 mb-1">Data Kosong</h3>
              <p className="text-slate-500 font-medium">Belum ada catatan mutasi kas.</p>
            </div>
          )}
        </div>
      </motion.div>

      {/* MODAL FORM TAMBAH MUTASI */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden border border-slate-100 my-auto"
            >
              <div className="px-6 py-5 border-b border-slate-100 bg-slate-50 flex justify-between items-center">
                <h2 className="text-xl font-display font-bold text-slate-800">Catat Mutasi Kas</h2>
                <button onClick={closeModal} className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-colors">
                  <X size={20} strokeWidth={2.5} />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="p-6 space-y-5">
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">Jenis Kas</label>
                  <div className="grid grid-cols-2 gap-3">
                    <label className={`flex flex-col items-center justify-center p-3 rounded-xl border-2 cursor-pointer transition-all ${formData.type === 'in' ? 'border-emerald-500 bg-emerald-50 text-emerald-700' : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50'}`}>
                      <input type="radio" name="type" value="in" checked={formData.type === 'in'} onChange={handleChange} className="sr-only" />
                      <span className="text-sm font-bold flex items-center gap-1.5"><ArrowDownCircle size={16} /> Kas Masuk</span>
                    </label>
                    <label className={`flex flex-col items-center justify-center p-3 rounded-xl border-2 cursor-pointer transition-all ${formData.type === 'out' ? 'border-red-500 bg-red-50 text-red-700' : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50'}`}>
                      <input type="radio" name="type" value="out" checked={formData.type === 'out'} onChange={handleChange} className="sr-only" />
                      <span className="text-sm font-bold flex items-center gap-1.5"><ArrowUpCircle size={16} /> Kas Keluar</span>
                    </label>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Nominal (Rp)</label>
                  <input type="number" name="amount" value={formData.amount} onChange={handleChange} required min="1" placeholder="0" className={`w-full bg-slate-50 focus:bg-white border text-slate-800 rounded-xl p-3.5 outline-none focus:ring-4 font-bold text-xl transition-all ${formData.type === 'in' ? 'border-emerald-200 focus:border-emerald-500 focus:ring-emerald-500/10' : 'border-red-200 focus:border-red-500 focus:ring-red-500/10'}`} />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Keterangan / Keperluan</label>
                  <textarea name="description" value={formData.description} onChange={handleChange} required rows="2" placeholder={formData.type === 'out' ? "Contoh: Beli air galon..." : "Contoh: Tambahan modal laci..."} className="w-full bg-slate-50 focus:bg-white border border-slate-200 text-slate-800 rounded-xl p-3.5 outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 font-medium transition-all resize-none"></textarea>
                </div>

                <div className="pt-2 flex gap-3 mt-4">
                  <button type="button" onClick={closeModal} className="flex-1 py-4 bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold rounded-2xl transition-all">Batal</button>
                  <button type="submit" disabled={isProcessing} className="flex-1 flex items-center justify-center gap-2 py-4 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-2xl transition-all shadow-md shadow-indigo-500/20 active:scale-95">
                    {isProcessing ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />}
                    <span>Simpan Catatan</span>
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL KONFIRMASI HAPUS */}
      <AnimatePresence>
        {deleteConfirm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }}
              className="bg-white rounded-3xl shadow-2xl p-6 md:p-8 max-w-sm w-full text-center border border-slate-100"
            >
              <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-5 shadow-inner border border-red-200">
                <AlertTriangle size={36} className="text-red-500" strokeWidth={2.5} />
              </div>
              <h3 className="text-xl font-display font-bold text-slate-800 mb-2">Hapus Catatan?</h3>
              <p className="text-slate-500 font-medium text-sm mb-6">Yakin ingin menghapus catatan "<span className="font-bold text-slate-700">{deleteConfirm.desc}</span>"?</p>
              
              <div className="flex gap-3">
                <button onClick={() => setDeleteConfirm(null)} className="flex-1 py-3.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl transition-all active:scale-95 text-sm">Batal</button>
                <button onClick={executeDelete} disabled={isProcessing} className="flex-1 py-3.5 bg-red-500 hover:bg-red-600 text-white font-bold rounded-xl transition-all shadow-md shadow-red-500/30 active:scale-95 text-sm flex items-center justify-center">
                  {isProcessing ? <Loader2 size={16} className="animate-spin" /> : "Ya, Hapus"}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL SUKSES & ERROR */}
      <AnimatePresence>
        {successData && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
            <motion.div initial={{ opacity: 0, scale: 0.8, y: 30 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.8, y: 30 }} className="bg-white rounded-3xl shadow-2xl p-6 md:p-8 max-w-sm w-full text-center border border-slate-100 relative overflow-hidden">
              <div className="absolute top-0 left-0 w-full h-32 bg-gradient-to-b from-emerald-50 to-white pointer-events-none"></div>
              <div className="relative z-10">
                <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-5 shadow-inner border border-emerald-200"><CheckCircle2 size={40} className="text-emerald-500" strokeWidth={2.5} /></div>
                <h3 className="text-2xl font-display font-black text-slate-800 tracking-tight mb-2">Berhasil!</h3>
                <p className="text-slate-500 font-medium text-sm mb-6">{successData}</p>
                <button onClick={() => setSuccessData(null)} className="w-full py-3.5 bg-emerald-500 hover:bg-emerald-600 text-white font-bold rounded-2xl transition-all shadow-lg shadow-emerald-500/30 active:scale-95 text-sm uppercase tracking-wide">Tutup</button>
              </div>
          </motion.div>
          </div>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {errorData && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
            <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} className="bg-white rounded-3xl shadow-2xl p-6 md:p-8 max-w-sm w-full text-center border border-slate-100">
              <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4"><AlertCircle size={32} className="text-red-500" strokeWidth={2.5} /></div>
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
