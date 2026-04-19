import { useEffect, useState, useCallback } from 'react';
import { ShieldAlert, UserCog, Search, Plus, Edit, Trash2, X, Loader2, Save, CheckCircle2, AlertCircle, AlertTriangle, User, KeySquare, BadgeCheck } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function Users() {
  const [usersList, setUsersList] = useState([]);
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

  const initialForm = { id: '', name: '', username: '', password: '', role: 'kasir' };
  const [formData, setFormData] = useState(initialForm);

  const myUserStr = localStorage.getItem('ambajoss_user');
  const myUser = myUserStr ? JSON.parse(myUserStr) : { id: 1 };

  // 1. READ: Ambil Data Karyawan
  const fetchUsers = useCallback(() => {
    setIsLoading(true);
    fetch('/api/users')
      .then(res => res.json())
      .then(data => {
        if (data.status === 200) {
          const filtered = data.data.filter(u => 
            u.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            u.username.toLowerCase().includes(searchQuery.toLowerCase())
          );
          setUsersList(filtered);
        }
        setIsLoading(false);
      })
      .catch(err => {
        console.error(err);
        setIsLoading(false);
      });
  }, [searchQuery]);

  useEffect(() => {
    const delayDebounceFn = setTimeout(() => fetchUsers(), 300);
    return () => clearTimeout(delayDebounceFn);
  }, [fetchUsers]);

  const openModal = (mode, user = null) => {
    setModalMode(mode);
    if (mode === 'edit' && user) {
      setFormData({
        id: user.id,
        name: user.name,
        username: user.username,
        password: '', // Kosongkan, hanya diisi kalau mau ganti
        role: user.role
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

    const url = modalMode === 'add' ? '/api/users' : `/api/users/${formData.id}`;
    const method = modalMode === 'add' ? 'POST' : 'PUT';

    try {
      const response = await fetch(url, {
        method: method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      
      const result = await response.json();
      
      if (response.ok) {
        setSuccessData(result.message || "Data karyawan berhasil disimpan!");
        closeModal();
        fetchUsers();
      } else {
        setErrorData(`Gagal: ${result.message}`);
      }
    } catch (error) {
      setErrorData("Terjadi kesalahan jaringan!");
    } finally {
      setIsProcessing(false);
    }
  };

  // 4. DELETE
  const executeDelete = async () => {
    if (!deleteConfirm) return;
    setIsProcessing(true);
    try {
      const response = await fetch(`/api/users/${deleteConfirm.id}`, { method: 'DELETE' });
      const result = await response.json();
      
      if (response.ok) {
        setSuccessData("Akun karyawan berhasil dihapus!");
        fetchUsers();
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
              <div className="p-2.5 bg-indigo-100 text-indigo-600 rounded-xl shadow-inner"><UserCog size={24} strokeWidth={2.5} /></div>
              <h1 className="text-3xl md:text-4xl font-display font-extrabold text-slate-800 tracking-tight">Karyawan & Akses</h1>
            </div>
            <p className="text-slate-500 font-medium ml-1">Kelola akun dan hak akses pengguna sistem AmbaJoss.</p>
          </div>
          
          <div className="flex flex-col sm:flex-row items-center gap-3 z-10 relative w-full md:w-auto">
            <div className="relative w-full sm:w-72">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <input 
                type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama / username..." 
                className="bg-slate-50 border border-slate-200 text-slate-700 text-sm font-semibold rounded-2xl focus:bg-white focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 block w-full pl-11 p-3.5 transition-all outline-none shadow-sm"
              />
            </div>
            <button onClick={() => openModal('add')} className="flex items-center justify-center gap-2 bg-indigo-600 text-white font-bold px-5 py-3.5 rounded-2xl text-sm hover:bg-indigo-700 hover:shadow-lg hover:shadow-indigo-500/30 active:scale-95 transition-all w-full sm:w-auto">
              <Plus size={20} strokeWidth={3} /><span>Tambah Akun</span>
            </button>
          </div>
          <div className="absolute right-0 top-0 w-96 h-96 bg-gradient-to-br from-indigo-50 to-purple-50 rounded-full blur-3xl -mr-32 -mt-32 opacity-70 pointer-events-none"></div>
        </div>

        {/* List Data Karyawan (Cards) */}
        <div className="relative">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-20 bg-white rounded-3xl border border-slate-200 shadow-sm">
              <div className="w-10 h-10 border-4 border-slate-100 border-t-indigo-600 rounded-full animate-spin mb-4 shadow-sm"></div>
              <p className="text-slate-500 font-bold tracking-wide animate-pulse">Memuat data pengguna...</p>
            </div>
          ) : usersList.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {usersList.map((u, index) => {
                const isAdmin = u.role === 'admin';
                const isMe = u.id === myUser.id;
                const isSuperAdmin = u.id === '1'; // Asumsi ID 1 adalah super admin
                
                return (
                  <motion.div 
                    initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: index * 0.05, type: "spring" }}
                    key={u.id} className="bg-white border border-slate-200 rounded-3xl p-6 hover:shadow-xl transition-all duration-300 group relative overflow-hidden flex flex-col"
                  >
                    {isAdmin && <div className="absolute top-0 right-0 w-16 h-16 bg-gradient-to-bl from-amber-200/50 to-transparent -z-10"></div>}
                    
                    <div className="flex flex-col items-center text-center mb-5 mt-2">
                      <div className={`relative w-20 h-20 rounded-full flex items-center justify-center text-3xl font-display font-black shadow-inner border-4 mb-3 ${isAdmin ? 'bg-amber-100 text-amber-600 border-amber-50' : 'bg-slate-100 text-slate-600 border-slate-50'}`}>
                        {u.name.charAt(0).toUpperCase()}
                        {isAdmin && <div className="absolute -bottom-1 -right-1 bg-white rounded-full p-1 shadow-sm"><BadgeCheck size={18} className="text-amber-500" /></div>}
                      </div>
                      <h3 className="text-lg font-display font-bold text-slate-800 leading-tight">{u.name}</h3>
                      <p className={`text-[10px] font-bold uppercase tracking-widest mt-1 px-2.5 py-1 rounded-full border ${isAdmin ? 'bg-amber-50 text-amber-700 border-amber-200' : 'bg-slate-100 text-slate-600 border-slate-200'}`}>
                        {u.role} {isMe && '(Anda)'}
                      </p>
                    </div>
                    
                    <div className="space-y-3 flex-1 bg-slate-50 p-4 rounded-2xl border border-slate-100">
                      <div className="flex items-center gap-3">
                        <User size={16} className="text-slate-400 shrink-0" />
                        <span className="text-sm font-bold text-slate-700 font-mono tracking-wide">{u.username}</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <KeySquare size={16} className="text-slate-400 shrink-0" />
                        <span className="text-xs font-medium text-slate-500 italic">Terakhir diubah: rahasia</span>
                      </div>
                    </div>

                    {/* Aksi */}
                    <div className="flex gap-2 mt-4">
                      <button onClick={() => openModal('edit', u)} className="flex-1 py-2.5 bg-white border-2 border-slate-100 text-slate-600 hover:text-indigo-600 hover:border-indigo-200 font-bold rounded-xl transition-all text-sm flex items-center justify-center gap-2">
                        <Edit size={16} /> Edit
                      </button>
                      <button onClick={() => setDeleteConfirm({ id: u.id, name: u.name })} disabled={isSuperAdmin || isMe} className="w-12 flex items-center justify-center bg-white border-2 border-slate-100 text-slate-400 hover:text-red-600 hover:border-red-200 hover:bg-red-50 disabled:opacity-30 disabled:hover:border-slate-100 disabled:hover:text-slate-400 disabled:hover:bg-white rounded-xl transition-all">
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-24 bg-white rounded-3xl border border-slate-200 border-dashed">
              <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4 border border-slate-100 shadow-inner">
                <UserCog size={32} className="text-slate-300" />
              </div>
              <h3 className="text-xl font-display font-bold text-slate-700 mb-1">Data Kosong</h3>
            </div>
          )}
        </div>
      </motion.div>

      {/* MODAL FORM TAMBAH / EDIT KARYAWAN */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden border border-slate-100 my-auto"
            >
              <div className="px-6 py-5 border-b border-slate-100 bg-slate-50 flex justify-between items-center">
                <h2 className="text-xl font-display font-bold text-slate-800">
                  {modalMode === 'add' ? 'Tambah Akun Baru' : 'Edit Akun Karyawan'}
                </h2>
                <button onClick={closeModal} className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-colors">
                  <X size={20} strokeWidth={2.5} />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Nama Lengkap</label>
                  <input type="text" name="name" value={formData.name} onChange={handleChange} required placeholder="Contoh: Budi Santoso" className="w-full bg-slate-50 focus:bg-white border border-slate-200 text-slate-800 rounded-xl p-3.5 outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 font-bold transition-all" />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Username (Untuk Login)</label>
                  <input type="text" name="username" value={formData.username} onChange={handleChange} required placeholder="Contoh: budi123" className="w-full bg-slate-50 focus:bg-white border border-slate-200 text-slate-800 rounded-xl p-3.5 outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 font-bold font-mono transition-all lowercase" />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Password</label>
                  <input type="password" name="password" value={formData.password} onChange={handleChange} required={modalMode === 'add'} placeholder={modalMode === 'add' ? "Buat password..." : "Kosongkan jika tidak ingin ganti"} className="w-full bg-slate-50 focus:bg-white border border-slate-200 text-slate-800 rounded-xl p-3.5 outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 font-medium transition-all" />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Hak Akses Sistem</label>
                  <div className="grid grid-cols-2 gap-3">
                    <label className={`flex flex-col items-center justify-center p-3 rounded-xl border-2 cursor-pointer transition-all ${formData.role === 'kasir' ? 'border-indigo-600 bg-indigo-50 text-indigo-700' : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50'}`}>
                      <input type="radio" name="role" value="kasir" checked={formData.role === 'kasir'} onChange={handleChange} className="sr-only" />
                      <span className="text-sm font-bold">Kasir</span>
                    </label>
                    <label className={`flex flex-col items-center justify-center p-3 rounded-xl border-2 cursor-pointer transition-all ${formData.role === 'admin' ? 'border-amber-500 bg-amber-50 text-amber-700' : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50'}`}>
                      <input type="radio" name="role" value="admin" checked={formData.role === 'admin'} onChange={handleChange} className="sr-only" />
                      <span className="text-sm font-bold flex items-center gap-1"><ShieldAlert size={14} /> Admin</span>
                    </label>
                  </div>
                  <p className="text-[10px] text-slate-500 mt-2 font-medium leading-relaxed">
                    *Admin dapat mengatur produk, diskon, dan melihat laporan. Kasir hanya memiliki akses ke mesin transaksi dan pelanggan.
                  </p>
                </div>

                <div className="pt-2 flex gap-3 mt-4">
                  <button type="button" onClick={closeModal} className="flex-1 py-4 bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold rounded-2xl transition-all">Batal</button>
                  <button type="submit" disabled={isProcessing} className="flex-1 flex items-center justify-center gap-2 py-4 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-2xl transition-all shadow-md shadow-indigo-500/20 active:scale-95">
                    {isProcessing ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />}
                    <span>{modalMode === 'add' ? 'Simpan Akun' : 'Simpan Edit'}</span>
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
              <h3 className="text-xl font-display font-bold text-slate-800 mb-2">Hapus Karyawan?</h3>
              <p className="text-slate-500 font-medium text-sm mb-6">Yakin ingin menghapus akses sistem untuk <span className="font-bold text-slate-700">{deleteConfirm.name}</span>?</p>
              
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

      {/* MODAL SUKSES & ERROR DISINI */}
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
