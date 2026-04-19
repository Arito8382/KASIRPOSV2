import { useEffect, useState, useCallback } from 'react';
import { Ticket, Search, Plus, Edit, Trash2, X, Loader2, Save, CheckCircle2, AlertCircle, AlertTriangle, CalendarDays, Tag } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function Vouchers() {
  const [vouchers, setVouchers] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  // State Modal Form
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState('add');
  const [isProcessing, setIsProcessing] = useState(false);
  
  // State Custom Alert
  const [successData, setSuccessData] = useState(null);
  const [errorData, setErrorData] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  const initialForm = { id: '', code: '', discount_type: 'nominal', discount_value: '', min_purchase: '0', valid_until: '', status: 'active' };
  const [formData, setFormData] = useState(initialForm);

  const formatRupiah = (angka) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(angka || 0);
  
  const formatDate = (dateString) => {
    const options = { day: 'numeric', month: 'short', year: 'numeric' };
    return new Date(dateString).toLocaleDateString('id-ID', options);
  };

  // 1. READ: Ambil Data Voucher
  const fetchVouchers = useCallback(() => {
    setIsLoading(true);
    fetch('/api/vouchers')
      .then(res => res.json())
      .then(data => {
        if (data.status === 200) {
          const filtered = data.data.filter(v => 
            v.code.toLowerCase().includes(searchQuery.toLowerCase())
          );
          setVouchers(filtered);
        }
        setIsLoading(false);
      })
      .catch(err => {
        console.error(err);
        setIsLoading(false);
      });
  }, [searchQuery]);

  useEffect(() => {
    const delayDebounceFn = setTimeout(() => fetchVouchers(), 300);
    return () => clearTimeout(delayDebounceFn);
  }, [fetchVouchers]);

  const openModal = (mode, voucher = null) => {
    setModalMode(mode);
    if (mode === 'edit' && voucher) {
      setFormData({
        id: voucher.id,
        code: voucher.code,
        discount_type: voucher.discount_type,
        discount_value: voucher.discount_value,
        min_purchase: voucher.min_purchase,
        valid_until: voucher.valid_until,
        status: voucher.status
      });
    } else {
      setFormData(initialForm);
    }
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setFormData(initialForm);
  };

  // 2 & 3. CREATE & UPDATE
  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsProcessing(true);

    const url = modalMode === 'add' ? '/api/vouchers' : `/api/vouchers/${formData.id}`;
    const method = modalMode === 'add' ? 'POST' : 'PUT';

    try {
      const response = await fetch(url, {
        method: method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      
      const result = await response.json();
      
      if (response.ok) {
        setSuccessData(result.message || "Voucher berhasil disimpan!");
        closeModal();
        fetchVouchers();
      } else {
        setErrorData(`Gagal: ${result.message || 'Cek kembali isianmu.'}`);
      }
    } catch (error) {
      setErrorData("Terjadi kesalahan jaringan! Pastikan server CI4 menyala.");
    } finally {
      setIsProcessing(false);
    }
  };

  // 4. DELETE
  const executeDelete = async () => {
    if (!deleteConfirm) return;
    setIsProcessing(true);
    try {
      const response = await fetch(`/api/vouchers/${deleteConfirm.id}`, { method: 'DELETE' });
      const result = await response.json();
      
      if (response.ok) {
        setSuccessData("Voucher berhasil dihapus!");
        fetchVouchers();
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

  return (
    <>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} className="max-w-7xl mx-auto space-y-6 md:space-y-8 relative z-0">
        
        {/* Header Halaman */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 bg-white p-6 md:p-8 rounded-3xl border border-slate-200 shadow-sm relative overflow-hidden">
          <div className="z-10 relative">
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2.5 bg-indigo-100 text-indigo-600 rounded-xl shadow-inner"><Ticket size={24} strokeWidth={2.5} /></div>
              <h1 className="text-3xl md:text-4xl font-display font-extrabold text-slate-800 tracking-tight">Kupon Promo</h1>
            </div>
            <p className="text-slate-500 font-medium ml-1">Kelola kode diskon dan voucher untuk pelanggan AmbaJoss.</p>
          </div>
          
          <div className="flex flex-col sm:flex-row items-center gap-3 z-10 relative w-full md:w-auto">
            <div className="relative w-full sm:w-72">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <input 
                type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari kode promo..." 
                className="bg-slate-50 border border-slate-200 text-slate-700 text-sm font-semibold rounded-2xl focus:bg-white focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 block w-full pl-11 p-3.5 transition-all outline-none shadow-sm uppercase"
              />
            </div>
            <button onClick={() => openModal('add')} className="flex items-center justify-center gap-2 bg-indigo-600 text-white font-bold px-5 py-3.5 rounded-2xl text-sm hover:bg-indigo-700 hover:shadow-lg hover:shadow-indigo-500/30 active:scale-95 transition-all w-full sm:w-auto">
              <Plus size={20} strokeWidth={3} /><span>Buat Kupon</span>
            </button>
          </div>
          <div className="absolute right-0 top-0 w-96 h-96 bg-gradient-to-br from-indigo-50 to-purple-50 rounded-full blur-3xl -mr-32 -mt-32 opacity-70 pointer-events-none"></div>
        </div>

        {/* List Data Voucher */}
        <div className="relative">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-20 bg-white rounded-3xl border border-slate-200 shadow-sm">
              <div className="w-10 h-10 border-4 border-slate-100 border-t-indigo-600 rounded-full animate-spin mb-4 shadow-sm"></div>
              <p className="text-slate-500 font-bold tracking-wide animate-pulse">Memuat data kupon...</p>
            </div>
          ) : vouchers.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              {vouchers.map((v, index) => {
                const isExpired = new Date(v.valid_until) < new Date();
                const isActive = v.status === 'active' && !isExpired;
                
                return (
                  <motion.div 
                    initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: index * 0.05, type: "spring" }}
                    key={v.id} className={`bg-white border rounded-3xl hover:shadow-xl transition-all duration-300 group flex relative overflow-hidden ${isActive ? 'border-indigo-200 hover:border-indigo-400 hover:shadow-indigo-500/10' : 'border-slate-200 opacity-75 grayscale-[30%]'}`}
                  >
                    {/* Sisi Kiri: Nilai Diskon */}
                    <div className={`w-32 flex flex-col items-center justify-center p-4 border-r-2 border-dashed ${isActive ? 'bg-indigo-600 text-white border-indigo-200' : 'bg-slate-400 text-white border-slate-300'}`}>
                      <Ticket size={28} className="mb-2 opacity-80" />
                      <h3 className="text-2xl font-display font-black tracking-tighter text-center">
                        {v.discount_type === 'percent' ? `${v.discount_value}%` : formatRupiah(v.discount_value).replace('Rp', '')}
                      </h3>
                      <p className="text-[10px] font-bold uppercase tracking-widest mt-1 opacity-80">DISKON</p>
                    </div>

                    {/* Sisi Kanan: Detail & Aksi */}
                    <div className="flex-1 p-5 flex flex-col justify-between">
                      <div>
                        <div className="flex justify-between items-start mb-2">
                          <span className="bg-slate-100 text-slate-800 text-sm font-black px-3 py-1 rounded-lg border border-slate-200 tracking-widest font-mono">
                            {v.code}
                          </span>
                          <div className="flex gap-1 opacity-100 lg:opacity-0 group-hover:opacity-100 transition-opacity">
                            <button onClick={() => openModal('edit', v)} className="p-1.5 text-slate-400 hover:text-indigo-600 rounded-lg" title="Edit"><Edit size={16} strokeWidth={2.5} /></button>
                            <button onClick={() => setDeleteConfirm({ id: v.id, code: v.code })} className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg" title="Hapus"><Trash2 size={16} strokeWidth={2.5} /></button>
                          </div>
                        </div>
                        
                        <div className="space-y-1.5 mt-3">
                          <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                            <Tag size={14} className="text-slate-400" />
                            <span>Min. Belanja: <strong className="text-slate-700">{formatRupiah(v.min_purchase)}</strong></span>
                          </div>
                          <div className={`flex items-center gap-2 text-xs font-medium ${isExpired ? 'text-red-500' : 'text-slate-500'}`}>
                            <CalendarDays size={14} className={isExpired ? 'text-red-400' : 'text-slate-400'} />
                            <span>Berlaku s/d: <strong className={isExpired ? 'text-red-600' : 'text-slate-700'}>{formatDate(v.valid_until)}</strong></span>
                          </div>
                        </div>
                      </div>

                      <div className="mt-4">
                        <span className={`inline-flex px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${isActive ? 'bg-emerald-50 text-emerald-600 border border-emerald-200' : isExpired ? 'bg-red-50 text-red-600 border border-red-200' : 'bg-slate-100 text-slate-500 border border-slate-200'}`}>
                          {isExpired ? 'KADALUARSA' : v.status === 'active' ? 'AKTIF' : 'TIDAK AKTIF'}
                        </span>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-24 bg-white rounded-3xl border border-slate-200 border-dashed">
              <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4 border border-slate-100 shadow-inner">
                <Ticket size={32} className="text-slate-300" />
              </div>
              <h3 className="text-xl font-display font-bold text-slate-700 mb-1">Kupon Kosong</h3>
              <p className="text-slate-500 font-medium">Belum ada kode promo yang dibuat.</p>
            </div>
          )}
        </div>
      </motion.div>

      {/* MODAL FORM TAMBAH / EDIT VOUCHER */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden border border-slate-100 my-auto"
            >
              <div className="px-6 py-5 border-b border-slate-100 bg-slate-50 flex justify-between items-center">
                <h2 className="text-xl font-display font-bold text-slate-800">
                  {modalMode === 'add' ? 'Buat Kupon Promo' : 'Edit Kupon'}
                </h2>
                <button onClick={closeModal} className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-colors">
                  <X size={20} strokeWidth={2.5} />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Kode Kupon</label>
                  <input type="text" name="code" value={formData.code} onChange={(e) => setFormData({...formData, code: e.target.value.toUpperCase()})} required placeholder="Contoh: AMBA10" className="w-full bg-slate-50 focus:bg-white border border-slate-200 text-slate-800 rounded-xl p-3.5 outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 font-bold font-mono tracking-widest transition-all uppercase" />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="col-span-2 sm:col-span-1">
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Tipe Diskon</label>
                    <select name="discount_type" value={formData.discount_type} onChange={handleChange} className="w-full bg-slate-50 border border-slate-200 text-slate-800 rounded-xl p-3.5 outline-none focus:ring-2 focus:ring-indigo-500 font-medium">
                      <option value="nominal">Nominal (Rp)</option>
                      <option value="percent">Persentase (%)</option>
                    </select>
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Besaran Diskon</label>
                    <input type="number" name="discount_value" value={formData.discount_value} onChange={handleChange} required min="1" className="w-full bg-slate-50 focus:bg-white border border-slate-200 text-slate-800 rounded-xl p-3.5 outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 font-bold transition-all" />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Minimal Belanja (Opsional, Rp)</label>
                  <input type="number" name="min_purchase" value={formData.min_purchase} onChange={handleChange} min="0" placeholder="0" className="w-full bg-slate-50 focus:bg-white border border-slate-200 text-slate-800 rounded-xl p-3.5 outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 font-medium transition-all" />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="col-span-2 sm:col-span-1">
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Berlaku Sampai</label>
                    <input type="date" name="valid_until" value={formData.valid_until} onChange={handleChange} required className="w-full bg-slate-50 focus:bg-white border border-slate-200 text-slate-800 rounded-xl p-3.5 outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 font-medium transition-all" />
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Status</label>
                    <select name="status" value={formData.status} onChange={handleChange} className="w-full bg-slate-50 border border-slate-200 text-slate-800 rounded-xl p-3.5 outline-none focus:ring-2 focus:ring-indigo-500 font-medium">
                      <option value="active">Aktif</option>
                      <option value="inactive">Tidak Aktif</option>
                    </select>
                  </div>
                </div>

                <div className="pt-2 flex gap-3 mt-4">
                  <button type="button" onClick={closeModal} className="flex-1 py-4 bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold rounded-2xl transition-all">Batal</button>
                  <button type="submit" disabled={isProcessing} className="flex-1 flex items-center justify-center gap-2 py-4 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-2xl transition-all shadow-md shadow-indigo-500/20 active:scale-95">
                    {isProcessing ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />}
                    <span>{modalMode === 'add' ? 'Simpan' : 'Simpan Edit'}</span>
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
              <h3 className="text-xl font-display font-bold text-slate-800 mb-2">Hapus Kupon?</h3>
              <p className="text-slate-500 font-medium text-sm mb-6">Yakin ingin menghapus kupon <span className="font-bold font-mono text-slate-700">{deleteConfirm.code}</span>?</p>
              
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

{/* MODAL SUKSES & ERROR DISINI (Sama seperti halaman lain) */}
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
