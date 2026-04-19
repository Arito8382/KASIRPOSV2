import { useEffect, useState, useCallback } from 'react';
import { Users, Search, Plus, Edit, Trash2, X, Loader2, Save, CheckCircle2, AlertCircle, AlertTriangle, Phone, Mail, MapPin } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function Customers() {
  const [customers, setCustomers] = useState([]);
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

  const initialForm = { id: '', name: '', phone: '', email: '', address: '' };
  const [formData, setFormData] = useState(initialForm);

  // 1. READ: Ambil Data Pelanggan
  const fetchCustomers = useCallback(() => {
    setIsLoading(true);
    fetch('/api/customers')
      .then(res => res.json())
      .then(data => {
        if (data.status === 200) {
          // Filter lokal pencarian (Bisa cari nama atau nomor HP)
          const filtered = data.data.filter(c => 
            c.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
            (c.phone && c.phone.includes(searchQuery))
          );
          setCustomers(filtered);
        }
        setIsLoading(false);
      })
      .catch(err => {
        console.error(err);
        setIsLoading(false);
      });
  }, [searchQuery]);

  useEffect(() => {
    const delayDebounceFn = setTimeout(() => fetchCustomers(), 300);
    return () => clearTimeout(delayDebounceFn);
  }, [fetchCustomers]);

  const openModal = (mode, customer = null) => {
    setModalMode(mode);
    if (mode === 'edit' && customer) {
      setFormData({
        id: customer.id,
        name: customer.name,
        phone: customer.phone || '',
        email: customer.email || '',
        address: customer.address || ''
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

    const url = modalMode === 'add' ? '/api/customers' : `/api/customers/${formData.id}`;
    const method = modalMode === 'add' ? 'POST' : 'PUT';

    try {
      const response = await fetch(url, {
        method: method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      
      const result = await response.json();
      
      if (response.ok) {
        setSuccessData(result.message || "Data pelanggan berhasil disimpan!");
        closeModal();
        fetchCustomers();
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
      const response = await fetch(`/api/customers/${deleteConfirm.id}`, { method: 'DELETE' });
      const result = await response.json();
      
      if (response.ok) {
        setSuccessData("Data pelanggan berhasil dihapus!");
        fetchCustomers();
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
              <div className="p-2.5 bg-indigo-100 text-indigo-600 rounded-xl shadow-inner"><Users size={24} strokeWidth={2.5} /></div>
              <h1 className="text-3xl md:text-4xl font-display font-extrabold text-slate-800 tracking-tight">Data Pelanggan</h1>
            </div>
            <p className="text-slate-500 font-medium ml-1">Kelola kontak CRM untuk mempermudah pelayanan AmbaJoss.</p>
          </div>
          
          <div className="flex flex-col sm:flex-row items-center gap-3 z-10 relative w-full md:w-auto">
            <div className="relative w-full sm:w-72">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <input 
                type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama atau no. HP..." 
                className="bg-slate-50 border border-slate-200 text-slate-700 text-sm font-semibold rounded-2xl focus:bg-white focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 block w-full pl-11 p-3.5 transition-all outline-none shadow-sm"
              />
            </div>
            <button onClick={() => openModal('add')} className="flex items-center justify-center gap-2 bg-indigo-600 text-white font-bold px-5 py-3.5 rounded-2xl text-sm hover:bg-indigo-700 hover:shadow-lg hover:shadow-indigo-500/30 active:scale-95 transition-all w-full sm:w-auto">
              <Plus size={20} strokeWidth={3} /><span>Tambah Pelanggan</span>
            </button>
          </div>
          <div className="absolute right-0 top-0 w-96 h-96 bg-gradient-to-br from-indigo-50 to-purple-50 rounded-full blur-3xl -mr-32 -mt-32 opacity-70 pointer-events-none"></div>
        </div>

        {/* List Data Pelanggan */}
        <div className="relative">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-20 bg-white rounded-3xl border border-slate-200 shadow-sm">
              <div className="w-10 h-10 border-4 border-slate-100 border-t-indigo-600 rounded-full animate-spin mb-4 shadow-sm"></div>
              <p className="text-slate-500 font-bold tracking-wide animate-pulse">Memuat data pelanggan...</p>
            </div>
          ) : customers.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              {customers.map((c, index) => (
                <motion.div 
                  initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: index * 0.05, type: "spring" }}
                  key={c.id} className="bg-white border border-slate-200 rounded-3xl p-6 hover:border-indigo-300 hover:shadow-xl hover:shadow-indigo-500/5 transition-all duration-300 group relative overflow-hidden flex flex-col"
                >
                  <div className="flex justify-between items-start mb-5">
                    <div className="flex items-center gap-4">
                      <div className="w-14 h-14 rounded-full bg-gradient-to-br from-indigo-50 to-purple-100 text-indigo-600 flex items-center justify-center text-xl font-display font-black shadow-inner border border-indigo-200">
                        {c.name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <h3 className="text-lg font-display font-bold text-slate-800 group-hover:text-indigo-600 transition-colors leading-tight">{c.name}</h3>
                        <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-1">Customer</p>
                      </div>
                    </div>
                    {/* Aksi */}
                    <div className="flex gap-1.5 opacity-100 md:opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={() => openModal('edit', c)} className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-colors" title="Edit">
                        <Edit size={16} strokeWidth={2.5} />
                      </button>
                      <button onClick={() => setDeleteConfirm({ id: c.id, name: c.name })} className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-colors" title="Hapus">
                        <Trash2 size={16} strokeWidth={2.5} />
                      </button>
                    </div>
                  </div>
                  
                  <div className="space-y-3 flex-1">
                    <div className="flex items-start gap-3">
                      <Phone size={16} className="text-slate-400 mt-0.5 shrink-0" />
                      <span className="text-sm font-medium text-slate-600">{c.phone || <span className="italic text-slate-400">Belum ada no. HP</span>}</span>
                    </div>
                    <div className="flex items-start gap-3">
                      <Mail size={16} className="text-slate-400 mt-0.5 shrink-0" />
                      <span className="text-sm font-medium text-slate-600">{c.email || <span className="italic text-slate-400">Belum ada email</span>}</span>
                    </div>
                    <div className="flex items-start gap-3">
                      <MapPin size={16} className="text-slate-400 mt-0.5 shrink-0" />
                      <span className="text-sm font-medium text-slate-600 line-clamp-2">{c.address || <span className="italic text-slate-400">Alamat tidak diisi</span>}</span>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          ) : (
            <div className="text-center py-24 bg-white rounded-3xl border border-slate-200 border-dashed">
              <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4 border border-slate-100 shadow-inner">
                <Users size={32} className="text-slate-300" />
              </div>
              <h3 className="text-xl font-display font-bold text-slate-700 mb-1">Pelanggan Kosong</h3>
              <p className="text-slate-500 font-medium">Belum ada data pelanggan atau pencarian tidak ditemukan.</p>
            </div>
          )}
        </div>
      </motion.div>

      {/* MODAL FORM TAMBAH / EDIT PELANGGAN */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden border border-slate-100 my-auto"
            >
              <div className="px-6 py-5 border-b border-slate-100 bg-slate-50 flex justify-between items-center">
                <h2 className="text-xl font-display font-bold text-slate-800">
                  {modalMode === 'add' ? 'Tambah Pelanggan' : 'Edit Data Pelanggan'}
                </h2>
                <button onClick={closeModal} className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-colors">
                  <X size={20} strokeWidth={2.5} />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Nama Lengkap</label>
                  <input type="text" name="name" value={formData.name} onChange={handleChange} required placeholder="Contoh: Riko Amba" className="w-full bg-slate-50 focus:bg-white border border-slate-200 text-slate-800 rounded-xl p-3.5 outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 font-bold transition-all" />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="col-span-2 sm:col-span-1">
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Nomor HP</label>
                    <input type="text" name="phone" value={formData.phone} onChange={handleChange} placeholder="08123..." className="w-full bg-slate-50 focus:bg-white border border-slate-200 text-slate-800 rounded-xl p-3.5 outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 font-medium transition-all" />
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Email</label>
                    <input type="email" name="email" value={formData.email} onChange={handleChange} placeholder="nama@email.com" className="w-full bg-slate-50 focus:bg-white border border-slate-200 text-slate-800 rounded-xl p-3.5 outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 font-medium transition-all" />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Alamat Lengkap</label>
                  <textarea name="address" value={formData.address} onChange={handleChange} rows="3" placeholder="Jalan raya no..." className="w-full bg-slate-50 focus:bg-white border border-slate-200 text-slate-800 rounded-xl p-3.5 outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 font-medium transition-all resize-none"></textarea>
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
              <h3 className="text-xl font-display font-bold text-slate-800 mb-2">Hapus Pelanggan?</h3>
              <p className="text-slate-500 font-medium text-sm mb-6">Yakin ingin menghapus kontak <span className="font-bold text-slate-700">"{deleteConfirm.name}"</span>? Riwayat transaksi mereka mungkin tidak memiliki nama lagi.</p>
              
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

