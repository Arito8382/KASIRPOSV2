import { useEffect, useState, useCallback } from 'react';
import { Package, Search, Plus, Edit, Trash2, Tag, Image as ImageIcon, X, Loader2, Save, CheckCircle2, AlertCircle, AlertTriangle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function Products() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]); // <-- State Baru untuk nyimpen Kategori Asli
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  // State untuk Modal Form (Tambah/Edit)
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState('add');
  const [isProcessing, setIsProcessing] = useState(false);
  
  // State Custom Alert
  const [successData, setSuccessData] = useState(null);
  const [errorData, setErrorData] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  // Default category_id dikosongkan biar user wajib milih
  const initialForm = { id: '', category_id: '', sku: '', product_name: '', price_buy: '', price_sell: '', stock: '' };
  const [formData, setFormData] = useState(initialForm);

  const formatRupiah = (angka) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(angka);
  };

  const getDummyImage = (categoryName) => {
    const cat = categoryName?.toLowerCase() || '';
    if (cat.includes('dingin')) return 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=600&h=400&fit=crop&q=80';
    if (cat.includes('hangat')) return 'https://images.unsplash.com/photo-1544148103-0773bf10d330?w=600&h=400&fit=crop&q=80';
    return 'https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?w=600&h=400&fit=crop&q=80';
  };

  // 1. Fungsi Narik Data Kategori dari API
  const fetchCategories = useCallback(() => {
    fetch('/api/categories')
      .then(res => res.json())
      .then(data => {
        if (data.status === 200) setCategories(data.data);
      })
      .catch(err => console.error("Gagal load kategori:", err));
  }, []);

  // 2. Fungsi Narik Data Produk dari API
  const fetchProducts = useCallback(() => {
    setIsLoading(true);
    fetch(`/api/products${searchQuery ? `?search=${searchQuery}` : ''}`)
      .then(res => res.json())
      .then(data => {
        if (data.status === 200) setProducts(data.data);
        setIsLoading(false);
      })
      .catch(err => {
        console.error("Gagal load produk:", err);
        setIsLoading(false);
      });
  }, [searchQuery]);

  // Eksekusi tarikan data saat halaman pertama kali dibuka
  useEffect(() => {
    fetchCategories(); // Panggil kategori
  }, [fetchCategories]);

  useEffect(() => {
    const delayDebounceFn = setTimeout(() => fetchProducts(), 500);
    return () => clearTimeout(delayDebounceFn);
  }, [fetchProducts]);

  const openModal = (mode, product = null) => {
    setModalMode(mode);
    if (mode === 'edit' && product) {
      setFormData({
        id: product.id,
        category_id: product.category_id,
        sku: product.sku,
        product_name: product.product_name,
        price_buy: product.price_buy,
        price_sell: product.price_sell,
        stock: product.stock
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsProcessing(true);

    const url = modalMode === 'add' ? '/api/products' : `/api/products/${formData.id}`;
    const method = modalMode === 'add' ? 'POST' : 'PUT';

    try {
      const response = await fetch(url, {
        method: method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      
      const result = await response.json();
      
      if (response.ok) {
        setSuccessData(result.message || "Data berhasil disimpan!");
        closeModal();
        fetchProducts();
      } else {
        setErrorData(`Gagal: Cek kembali isianmu. Pastikan SKU unik!`);
      }
    } catch (error) {
      setErrorData("Terjadi kesalahan jaringan! Pastikan server CI4 menyala.");
    } finally {
      setIsProcessing(false);
    }
  };

  const executeDelete = async () => {
    if (!deleteConfirm) return;
    setIsProcessing(true);
    try {
      const response = await fetch(`/api/products/${deleteConfirm.id}`, { method: 'DELETE' });
      const result = await response.json();
      
      if (response.ok) {
        setSuccessData("Menu berhasil dihapus dari sistem!");
        fetchProducts();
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

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  return (
    <>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} className="max-w-7xl mx-auto space-y-6 md:space-y-8 relative z-0">
        
        {/* Header Halaman */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 bg-white p-6 md:p-8 rounded-3xl border border-slate-200 shadow-sm relative overflow-hidden">
          <div className="z-10 relative">
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2.5 bg-indigo-100 text-indigo-600 rounded-xl shadow-inner"><Package size={24} strokeWidth={2.5} /></div>
              <h1 className="text-3xl md:text-4xl font-display font-extrabold text-slate-800 tracking-tight">Katalog Produk</h1>
            </div>
            <p className="text-slate-500 font-medium ml-1">Kelola daftar menu AmbaJoss, sesuaikan harga dan stok.</p>
          </div>
          
          <div className="flex flex-col sm:flex-row items-center gap-3 z-10 relative w-full md:w-auto">
            <div className="relative w-full sm:w-72">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <input 
                type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari menu atau SKU..." 
                className="bg-slate-50 border border-slate-200 text-slate-700 text-sm font-semibold rounded-2xl focus:bg-white focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 block w-full pl-11 p-3.5 transition-all outline-none shadow-sm"
              />
            </div>
            <button onClick={() => openModal('add')} className="flex items-center justify-center gap-2 bg-indigo-600 text-white font-bold px-5 py-3.5 rounded-2xl text-sm hover:bg-indigo-700 hover:shadow-lg hover:shadow-indigo-500/30 active:scale-95 transition-all w-full sm:w-auto">
              <Plus size={20} strokeWidth={3} /><span>Tambah Menu</span>
            </button>
          </div>
          <div className="absolute right-0 top-0 w-96 h-96 bg-gradient-to-br from-indigo-50 to-purple-50 rounded-full blur-3xl -mr-32 -mt-32 opacity-70 pointer-events-none"></div>
        </div>

        {/* Grid Data Produk */}
        <div className="relative">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-20 bg-white rounded-3xl border border-slate-200 shadow-sm">
              <div className="w-10 h-10 border-4 border-slate-100 border-t-indigo-600 rounded-full animate-spin mb-4 shadow-sm"></div>
              <p className="text-slate-500 font-bold tracking-wide animate-pulse">Menyiapkan katalog lezat...</p>
            </div>
          ) : products.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {products.map((product, index) => (
                <motion.div 
                  initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: index * 0.05, type: "spring" }}
                  key={product.id} className="bg-white border border-slate-200 rounded-3xl overflow-hidden hover:border-indigo-300 hover:shadow-xl hover:shadow-indigo-500/10 transition-all duration-300 group flex flex-col relative"
                >
                  <div className="relative h-48 bg-slate-100 overflow-hidden">
                    <img src={product.image || getDummyImage(product.category_name)} alt={product.product_name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700 ease-out" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                    
                    <div className="absolute top-3 left-3">
                      <span className="bg-white/90 backdrop-blur-md text-slate-800 text-[10px] font-extrabold px-3 py-1.5 rounded-full uppercase tracking-wider shadow-sm border border-white/50">{product.category_name}</span>
                    </div>

                    <div className="absolute top-3 right-3 flex gap-1.5 opacity-100 md:opacity-0 group-hover:opacity-100 transition-all duration-300 translate-y-0 md:-translate-y-2 group-hover:translate-y-0">
                      <button onClick={() => openModal('edit', product)} className="p-2 bg-white/90 backdrop-blur-md text-slate-600 hover:text-indigo-600 hover:bg-white rounded-xl shadow-sm border border-white/50 transition-colors" title="Edit">
                        <Edit size={16} strokeWidth={2.5} />
                      </button>
                      <button onClick={() => setDeleteConfirm({ id: product.id, name: product.product_name })} className="p-2 bg-white/90 backdrop-blur-md text-slate-600 hover:text-red-600 hover:bg-white rounded-xl shadow-sm border border-white/50 transition-colors" title="Hapus">
                        <Trash2 size={16} strokeWidth={2.5} />
                      </button>
                    </div>
                  </div>
                  
                  <div className="p-5 flex-1 flex flex-col">
                    <div className="flex items-center gap-2 mb-2">
                      <Tag size={12} className="text-slate-400" />
                      <span className="text-[11px] font-display font-bold text-slate-400 uppercase tracking-widest">{product.sku}</span>
                    </div>
                    <h3 className="text-xl font-display font-bold text-slate-800 leading-tight mb-4 group-hover:text-indigo-600 transition-colors">{product.product_name}</h3>
                    
                    <div className="flex justify-between items-end mt-auto pt-4 border-t border-slate-100">
                      <div>
                        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mb-1">Harga Jual</p>
                        <p className="text-2xl font-display font-black text-indigo-600 tracking-tight">{formatRupiah(product.price_sell)}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mb-1">Stok</p>
                        <p className={`text-lg font-display font-black tracking-tight ${product.stock > 10 ? 'text-slate-700' : 'text-red-500'}`}>{product.stock}</p>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          ) : (
            <div className="text-center py-24 bg-white rounded-3xl border border-slate-200 border-dashed">
              <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4 border border-slate-100 shadow-inner">
                <ImageIcon size={32} className="text-slate-300" />
              </div>
              <h3 className="text-xl font-display font-bold text-slate-700 mb-1">Katalog Kosong</h3>
              <p className="text-slate-500 font-medium">Belum ada produk atau kata kunci tidak ditemukan.</p>
            </div>
          )}
        </div>
      </motion.div>

      {/* MODAL FORM TAMBAH / EDIT PRODUK */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden border border-slate-100 my-auto"
            >
              <div className="px-6 py-4 border-b border-slate-100 bg-slate-50 flex justify-between items-center">
                <h2 className="text-xl font-display font-bold text-slate-800">
                  {modalMode === 'add' ? 'Tambah Menu Baru' : 'Edit Data Menu'}
                </h2>
                <button onClick={closeModal} className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-colors">
                  <X size={20} strokeWidth={2.5} />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="p-6 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="col-span-2 sm:col-span-1">
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Kategori</label>
                    <select 
                      name="category_id" 
                      value={formData.category_id} 
                      onChange={handleChange} 
                      required 
                      className="w-full bg-slate-50 border border-slate-200 text-slate-800 rounded-xl p-3 outline-none focus:ring-2 focus:ring-indigo-500 font-medium"
                    >
                      <option value="" disabled>-- Pilih Kategori --</option>
                      {/* Mapping Data Kategori Asli dari Database */}
                      {categories.map(cat => <option key={cat.id} value={cat.id}>{cat.category_name}</option>)}
                    </select>
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">SKU / Barcode</label>
                    <input type="text" name="sku" value={formData.sku} onChange={handleChange} required placeholder="Contoh: AMB-001" className="w-full bg-white border border-slate-200 text-slate-800 rounded-xl p-3 outline-none focus:ring-2 focus:ring-indigo-500 font-bold font-display" />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Nama Menu</label>
                  <input type="text" name="product_name" value={formData.product_name} onChange={handleChange} required placeholder="Contoh: Es Teh Manis Jumbo" className="w-full bg-white border border-slate-200 text-slate-800 rounded-xl p-3 outline-none focus:ring-2 focus:ring-indigo-500 font-medium" />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="col-span-2 sm:col-span-1">
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Harga Modal (Rp)</label>
                    <input type="number" name="price_buy" value={formData.price_buy} onChange={handleChange} required min="0" className="w-full bg-white border border-slate-200 text-slate-800 rounded-xl p-3 outline-none focus:ring-2 focus:ring-indigo-500 font-display font-bold" />
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Harga Jual (Rp)</label>
                    <input type="number" name="price_sell" value={formData.price_sell} onChange={handleChange} required min="0" className="w-full bg-white border border-slate-200 text-indigo-700 rounded-xl p-3 outline-none focus:ring-2 focus:ring-indigo-500 font-display font-black" />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Stok Tersedia</label>
                  <input type="number" name="stock" value={formData.stock} onChange={handleChange} required min="0" className="w-full bg-white border border-slate-200 text-slate-800 rounded-xl p-3 outline-none focus:ring-2 focus:ring-indigo-500 font-display font-bold" />
                </div>

                <div className="pt-4 flex gap-3 mt-6">
                  <button type="button" onClick={closeModal} className="flex-1 py-3.5 bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold rounded-xl transition-all">Batal</button>
                  <button type="submit" disabled={isProcessing} className="flex-1 flex items-center justify-center gap-2 py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl transition-all shadow-md shadow-indigo-500/20 active:scale-95">
                    {isProcessing ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />}
                    <span>{modalMode === 'add' ? 'Simpan Baru' : 'Simpan Edit'}</span>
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
              <h3 className="text-xl font-display font-bold text-slate-800 mb-2">Hapus Menu?</h3>
              <p className="text-slate-500 font-medium text-sm mb-6">Apakah kamu yakin ingin menghapus <span className="font-bold text-slate-700">"{deleteConfirm.name}"</span>? Data tidak bisa dikembalikan.</p>
              
              <div className="flex gap-3">
                <button onClick={() => setDeleteConfirm(null)} className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl transition-all active:scale-95 text-sm">Batal</button>
                <button onClick={executeDelete} disabled={isProcessing} className="flex-1 py-3 bg-red-500 hover:bg-red-600 text-white font-bold rounded-xl transition-all shadow-md shadow-red-500/30 active:scale-95 text-sm flex items-center justify-center">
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
