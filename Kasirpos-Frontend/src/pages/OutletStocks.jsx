import { useEffect, useState, useCallback } from 'react';
import { Store, Search, Plus, Minus, History, X, Loader2, Save, CheckCircle2, AlertCircle, Package, PlusCircle, MinusCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function OutletStocks() {
  const [activeTab, setActiveTab] = useState('products'); 
  const [products, setProducts] = useState([]);
  const [history, setHistory] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  // State Modal Adjust Stok
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalType, setModalType] = useState('in'); 
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);
  
  const [qty, setQty] = useState('');
  const [description, setDescription] = useState('');

  const [successData, setSuccessData] = useState(null);
  const [errorData, setErrorData] = useState(null);

  const userStr = localStorage.getItem('ambajoss_user');
  const user = userStr ? JSON.parse(userStr) : { id: 1, name: 'Admin' };

  const formatDate = (dateString) => {
    if (!dateString) return '-';
    const options = { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' };
    return new Date(dateString).toLocaleDateString('id-ID', options);
  };

  const fetchData = useCallback(() => {
    setIsLoading(true);
    const apiToCall = activeTab === 'products' ? '/api/products' : '/api/outlet-stocks/history';
    
    fetch(apiToCall)
      .then(res => res.json())
      .then(data => {
        if (data.status === 200) {
          const safeData = data.data || [];
          if (activeTab === 'products') {
            const filtered = safeData.filter(p => p.product_name?.toLowerCase().includes(searchQuery.toLowerCase()));
            setProducts(filtered);
          } else {
            const filtered = safeData.filter(h => h.product_name?.toLowerCase().includes(searchQuery.toLowerCase()) || h.description?.toLowerCase().includes(searchQuery.toLowerCase()));
            setHistory(filtered);
          }
        }
        setIsLoading(false);
      })
      .catch(err => {
        console.error(err);
        setIsLoading(false);
      });
  }, [activeTab, searchQuery]);

  useEffect(() => {
    const delayDebounceFn = setTimeout(() => fetchData(), 300);
    return () => clearTimeout(delayDebounceFn);
  }, [fetchData]);

  const openAdjustModal = (product, type) => {
    setSelectedProduct(product);
    setModalType(type);
    setQty('');
    setDescription(type === 'in' ? 'Barang masuk ke outlet' : 'Barang rusak / expired');
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setSelectedProduct(null);
    setQty('');
    setDescription('');
  };

  const handleAdjustStock = async (e) => {
    e.preventDefault();
    if (!selectedProduct) return;
    
    setIsProcessing(true);

    const payload = {
      product_id: selectedProduct.id,
      user_id: user.id,
      type: modalType,
      qty: parseInt(qty) || 0,
      description: description
    };

    try {
      const response = await fetch('/api/outlet-stocks/adjust', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const result = await response.json();
      
      if (response.ok) {
        setSuccessData(`Berhasil! Sisa stok ${selectedProduct.product_name} sekarang adalah ${result.new_stock}`);
        closeModal();
        fetchData(); 
      } else {
        setErrorData(`Gagal: ${result.message}`);
      }
    } catch (error) {
      setErrorData("Terjadi kesalahan jaringan!");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} className="max-w-7xl mx-auto space-y-6 md:space-y-8 relative z-0">
        
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 bg-white p-6 md:p-8 rounded-3xl border border-slate-200 shadow-sm relative overflow-hidden">
          <div className="z-10 relative">
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2.5 bg-indigo-100 text-indigo-600 rounded-xl shadow-inner"><Store size={24} strokeWidth={2.5} /></div>
              <h1 className="text-3xl md:text-4xl font-display font-extrabold text-slate-800 tracking-tight">Stok Outlet</h1>
            </div>
            <p className="text-slate-500 font-medium ml-1">Kelola persediaan barang dan riwayat log pada outlet ini.</p>
          </div>
          
          <div className="flex flex-col sm:flex-row items-center gap-3 z-10 relative w-full md:w-auto">
            <div className="relative w-full sm:w-72">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Cari produk / keterangan..." className="bg-slate-50 border border-slate-200 text-slate-700 text-sm font-semibold rounded-2xl focus:bg-white focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 block w-full pl-11 p-3.5 transition-all outline-none shadow-sm" />
            </div>
          </div>
          <div className="absolute right-0 top-0 w-96 h-96 bg-gradient-to-br from-indigo-50 to-purple-50 rounded-full blur-3xl -mr-32 -mt-32 opacity-70 pointer-events-none"></div>
        </div>

        <div className="flex bg-white p-1.5 rounded-2xl border border-slate-200 shadow-sm w-fit">
          <button onClick={() => setActiveTab('products')} className={`flex items-center gap-2 px-6 py-2.5 rounded-xl font-bold text-sm transition-all ${activeTab === 'products' ? 'bg-indigo-50 text-indigo-700 shadow-sm border border-indigo-100' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-700'}`}>
            <Package size={18} /> Daftar Produk
          </button>
          <button onClick={() => setActiveTab('history')} className={`flex items-center gap-2 px-6 py-2.5 rounded-xl font-bold text-sm transition-all ${activeTab === 'history' ? 'bg-indigo-50 text-indigo-700 shadow-sm border border-indigo-100' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-700'}`}>
            <History size={18} /> Riwayat Outlet
          </button>
        </div>

        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden min-h-[400px]">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-24">
              <Loader2 size={40} className="text-indigo-500 animate-spin mb-4" />
              <p className="text-slate-500 font-bold tracking-wide animate-pulse">Memuat data stok outlet...</p>
            </div>
          ) : activeTab === 'products' ? (
            products.length > 0 ? (
              <div className="overflow-x-auto custom-scrollbar">
                <table className="w-full text-left border-collapse min-w-[800px]">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-100">
                      <th className="p-5 font-bold text-xs uppercase tracking-widest text-slate-400">Kode & Produk</th>
                      <th className="p-5 font-bold text-xs uppercase tracking-widest text-slate-400">Kategori</th>
                      <th className="p-5 font-bold text-xs uppercase tracking-widest text-slate-400 text-center">Sisa Stok</th>
                      <th className="p-5 font-bold text-xs uppercase tracking-widest text-slate-400 text-center">Penyesuaian (Aksi)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {products.map((p, index) => (
                      <motion.tr initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.03 }} key={p.id} className="border-b border-slate-100 hover:bg-indigo-50/30 transition-colors group">
                        <td className="p-5">
                          <div className="flex items-center gap-4">
                            <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center shrink-0 overflow-hidden border border-slate-200">
                              {p.image ? <img src={p.image} className="w-full h-full object-cover" /> : <Package className="text-slate-400" size={20} />}
                            </div>
                            <div>
                              <p className="font-display font-bold text-slate-800">{p.product_name}</p>
                              <p className="text-xs font-mono font-bold text-slate-400 mt-0.5 tracking-widest">{p.barcode || `PRD-${p.id}`}</p>
                            </div>
                          </div>
                        </td>
                        <td className="p-5 font-medium text-slate-600 text-sm">{p.category_name}</td>
                        <td className="p-5 text-center">
                          <span className={`inline-flex items-center justify-center px-4 py-1.5 rounded-xl font-black text-lg border ${p.stock <= 10 ? 'bg-red-50 text-red-600 border-red-200' : 'bg-emerald-50 text-emerald-600 border-emerald-200'}`}>
                            {p.stock}
                          </span>
                        </td>
                        <td className="p-5 text-center">
                          <div className="flex items-center justify-center gap-2">
                            <button onClick={() => openAdjustModal(p, 'in')} className="flex items-center gap-1.5 px-3 py-2 bg-emerald-50 hover:bg-emerald-500 text-emerald-700 hover:text-white font-bold text-xs rounded-xl transition-all border border-emerald-200 hover:border-emerald-500">
                              <Plus size={14} strokeWidth={3} /> Masuk
                            </button>
                            <button onClick={() => openAdjustModal(p, 'out')} className="flex items-center gap-1.5 px-3 py-2 bg-red-50 hover:bg-red-500 text-red-700 hover:text-white font-bold text-xs rounded-xl transition-all border border-red-200 hover:border-red-500">
                              <Minus size={14} strokeWidth={3} /> Keluar
                            </button>
                          </div>
                        </td>
                      </motion.tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="text-center py-24 border-dashed border-slate-200"><h3 className="text-xl font-display font-bold text-slate-700">Produk Tidak Ditemukan</h3></div>
            )
          ) : (
            history.length > 0 ? (
              <div className="overflow-x-auto custom-scrollbar">
                <table className="w-full text-left border-collapse min-w-[800px]">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-100">
                      <th className="p-5 font-bold text-xs uppercase tracking-widest text-slate-400">Waktu Catat</th>
                      <th className="p-5 font-bold text-xs uppercase tracking-widest text-slate-400">Nama Produk</th>
                      <th className="p-5 font-bold text-xs uppercase tracking-widest text-slate-400">Tipe & Qty</th>
                      <th className="p-5 font-bold text-xs uppercase tracking-widest text-slate-400">Keterangan</th>
                      <th className="p-5 font-bold text-xs uppercase tracking-widest text-slate-400">Pencatat</th>
                    </tr>
                  </thead>
                  <tbody>
                    {history.map((h, index) => (
                      <motion.tr initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.03 }} key={h.id} className="border-b border-slate-100 hover:bg-slate-50 transition-colors">
                        <td className="p-5 font-medium text-slate-600 text-sm">{formatDate(h.created_at)}</td>
                        <td className="p-5 font-bold text-slate-800">{h.product_name}</td>
                        <td className="p-5">
                          {h.type === 'in' ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-50 text-emerald-700 rounded-lg text-xs font-bold border border-emerald-200">
                              <PlusCircle size={14} /> +{h.qty}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-red-50 text-red-700 rounded-lg text-xs font-bold border border-red-200">
                              <MinusCircle size={14} /> -{h.qty}
                            </span>
                          )}
                        </td>
                        <td className="p-5 text-sm text-slate-600 italic">{h.description}</td>
                        <td className="p-5 font-bold text-slate-700 text-sm">{h.user_name || 'Sistem'}</td>
                      </motion.tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="text-center py-24 border-dashed border-slate-200"><h3 className="text-xl font-display font-bold text-slate-700">Belum Ada Riwayat Pergerakan</h3></div>
            )
          )}
        </div>
      </motion.div>

      {/* MODAL ADJUST STOK (VERSI ANTI CRASH) */}
      <AnimatePresence>
        {isModalOpen && selectedProduct && (
          <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto">
            <motion.div initial={{ opacity: 0, scale: 0.9, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.9, y: 20 }} className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden border border-slate-100 my-auto">
              <div className={`px-6 py-5 border-b border-slate-100 flex justify-between items-center ${modalType === 'in' ? 'bg-emerald-50' : 'bg-red-50'}`}>
                <div className="flex items-center gap-3">
                  {modalType === 'in' ? <Plus className="text-emerald-600" /> : <Minus className="text-red-600" />}
                  <h2 className={`text-xl font-display font-bold ${modalType === 'in' ? 'text-emerald-800' : 'text-red-800'}`}>
                    {modalType === 'in' ? 'Tambah Stok Masuk' : 'Catat Stok Keluar'}
                  </h2>
                </div>
                <button onClick={closeModal} className={`p-2 rounded-xl transition-colors ${modalType === 'in' ? 'text-emerald-600 hover:bg-emerald-100' : 'text-red-600 hover:bg-red-100'}`}><X size={20} strokeWidth={2.5} /></button>
              </div>

              <form onSubmit={handleAdjustStock} className="p-6 space-y-5">
                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 flex justify-between items-center">
                  <div>
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Produk Terpilih</p>
                    <p className="font-bold text-slate-800 leading-tight mt-1">{selectedProduct?.product_name || 'Memuat...'}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Stok Saat Ini</p>
                    <p className="text-2xl font-display font-black text-indigo-600 leading-none mt-1">{selectedProduct?.stock || 0}</p>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                    Jumlah {modalType === 'in' ? 'Ditambah' : 'Dikurangi'} (Qty)
                  </label>
                  {/* Penanganan input max yang aman untuk react */}
                  <input 
                    type="number" 
                    value={qty} 
                    onChange={(e) => setQty(e.target.value)} 
                    required 
                    min="1" 
                    max={modalType === 'out' ? (selectedProduct?.stock || "") : ""} 
                    placeholder="0" 
                    className={`w-full bg-slate-50 focus:bg-white border text-slate-800 rounded-xl p-3.5 outline-none focus:ring-4 font-bold text-2xl transition-all text-center ${modalType === 'in' ? 'border-emerald-200 focus:border-emerald-500 focus:ring-emerald-500/10' : 'border-red-200 focus:border-red-500 focus:ring-red-500/10'}`} 
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Keterangan Catatan</label>
                  <input type="text" value={description} onChange={(e) => setDescription(e.target.value)} required placeholder="Alasan penyesuaian..." className="w-full bg-slate-50 focus:bg-white border border-slate-200 text-slate-800 rounded-xl p-3.5 outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 font-medium transition-all" />
                </div>

                <div className="pt-2 flex gap-3 mt-4">
                  <button type="button" onClick={closeModal} className="flex-1 py-4 bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold rounded-2xl transition-all">Batal</button>
                  <button type="submit" disabled={isProcessing || !qty} className={`flex-1 flex items-center justify-center gap-2 py-4 text-white font-bold rounded-2xl transition-all shadow-md active:scale-95 disabled:opacity-50 disabled:active:scale-100 ${modalType === 'in' ? 'bg-emerald-500 hover:bg-emerald-600 shadow-emerald-500/30' : 'bg-red-500 hover:bg-red-600 shadow-red-500/30'}`}>
                    {isProcessing ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />}
                    <span>Simpan Data</span>
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <style>{`.custom-scrollbar::-webkit-scrollbar { height: 6px; width: 6px; } .custom-scrollbar::-webkit-scrollbar-track { background: transparent; } .custom-scrollbar::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 10px; } .custom-scrollbar:hover::-webkit-scrollbar-thumb { background: #94a3b8; }`}</style>

      {/* MODAL SUKSES & ERROR */}
      <AnimatePresence>
        {successData && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
            <motion.div initial={{ opacity: 0, scale: 0.8, y: 30 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.8, y: 30 }} className="bg-white rounded-3xl shadow-2xl p-6 md:p-8 max-w-sm w-full text-center border border-slate-100 relative overflow-hidden">
              <div className="absolute top-0 left-0 w-full h-32 bg-gradient-to-b from-emerald-50 to-white pointer-events-none"></div>
              <div className="relative z-10">
                <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-5 shadow-inner border border-emerald-200"><CheckCircle2 size={40} className="text-emerald-500" strokeWidth={2.5} /></div>
                <h3 className="text-2xl font-display font-black text-slate-800 tracking-tight mb-2">Sukses!</h3>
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
              <h3 className="text-xl font-display font-bold text-slate-800 mb-2">Gagal!</h3>
              <p className="text-slate-500 font-medium text-sm mb-6">{errorData}</p>
              <button onClick={() => setErrorData(null)} className="w-full py-3.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-2xl transition-all active:scale-95 text-sm">Mengerti</button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
