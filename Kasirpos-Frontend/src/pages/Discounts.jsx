import { useEffect, useState } from 'react';
import { Tag, PlusCircle, Search, Edit, Trash2, Loader2, CheckCircle2, AlertTriangle, X, Calendar, Percent, DollarSign } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function Discounts() {
  const [discounts, setDiscounts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  
  // State Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [deleteId, setDeleteId] = useState(null);
  
  const [formData, setFormData] = useState({
    id: null,
    name: '',
    type: 'percentage',
    value: '',
    min_purchase: '0',
    start_date: '',
    end_date: '',
    status: 'active'
  });

  const formatRupiah = (angka) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(angka || 0);

  const fetchDiscounts = () => {
    setIsLoading(true);
    fetch('/api/discounts')
      .then(res => res.json())
      .then(data => {
        if (data.status === 200) setDiscounts(data.data || []);
        setIsLoading(false);
      })
      .catch(err => {
        console.error("Gagal memuat data diskon", err);
        setIsLoading(false);
      });
  };

  useEffect(() => {
    fetchDiscounts();
  }, []);

  const handleOpenModal = (discount = null) => {
    if (discount) {
      setFormData({
        id: discount.id,
        name: discount.name,
        type: discount.type,
        value: discount.value,
        min_purchase: discount.min_purchase,
        start_date: discount.start_date || '',
        end_date: discount.end_date || '',
        status: discount.status
      });
    } else {
      setFormData({ id: null, name: '', type: 'percentage', value: '', min_purchase: '0', start_date: '', end_date: '', status: 'active' });
    }
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsProcessing(true);
    
    // Siapkan data, pastikan id kasir terkirim untuk CCTV
    const payload = { ...formData, user_id: 1 }; // Ganti 1 dengan ID User Login asli nanti
    
    const url = formData.id ? `/api/discounts/${formData.id}` : '/api/discounts';
    const method = formData.id ? 'PUT' : 'POST';

    try {
      const res = await fetch(url, {
        method: method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        fetchDiscounts();
        setIsModalOpen(false);
      } else {
        alert("Gagal menyimpan diskon!");
      }
    } catch (error) {
      console.error(error);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    setIsProcessing(true);
    try {
      await fetch(`/api/discounts/${deleteId}`, { 
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: 1 }) 
      });
      fetchDiscounts();
      setDeleteId(null);
    } catch (error) {
      console.error(error);
    } finally {
      setIsProcessing(false);
    }
  };

  const filteredDiscounts = discounts.filter(d => d.name.toLowerCase().includes(searchQuery.toLowerCase()));

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} className="max-w-6xl mx-auto space-y-6 md:space-y-8 relative z-0 pb-10">
      
      {/* Header Halaman */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 bg-white p-6 md:p-8 rounded-3xl border border-slate-200 shadow-sm relative overflow-hidden">
        <div className="z-10 relative">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2.5 bg-rose-100 text-rose-600 rounded-xl shadow-inner"><Tag size={24} strokeWidth={2.5} /></div>
            <h1 className="text-3xl md:text-4xl font-display font-extrabold text-slate-800 tracking-tight">Promo & Diskon</h1>
          </div>
          <p className="text-slate-500 font-medium ml-1">Atur potongan harga otomatis untuk memanjakan pelanggan Anda.</p>
        </div>
        
        <div className="z-10 relative flex flex-col sm:flex-row gap-3 w-full md:w-auto">
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input 
              type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari promo..." 
              className="bg-slate-50 border border-slate-200 text-slate-700 text-sm font-semibold rounded-2xl focus:bg-white focus:ring-4 focus:ring-rose-500/10 focus:border-rose-500 block w-full pl-11 p-3.5 outline-none transition-all"
            />
          </div>
          <button onClick={() => handleOpenModal()} className="w-full sm:w-auto px-6 py-3.5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-2xl transition-all shadow-lg shadow-rose-500/30 active:scale-95 flex items-center justify-center gap-2">
            <PlusCircle size={20} strokeWidth={2.5} /> <span>Buat Promo</span>
          </button>
        </div>
        <div className="absolute right-0 top-0 w-96 h-96 bg-gradient-to-br from-rose-50 to-orange-50 rounded-full blur-3xl -mr-32 -mt-32 opacity-70 pointer-events-none"></div>
      </div>

      {/* Grid Kartu Promo */}
      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-20 bg-white rounded-3xl border border-slate-200"><Loader2 size={40} className="text-rose-500 animate-spin mb-4" /><p className="text-slate-500 font-bold animate-pulse">Memuat data promo...</p></div>
      ) : filteredDiscounts.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredDiscounts.map((d, index) => (
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: index * 0.05 }} key={d.id} className="bg-white rounded-3xl border border-slate-200 shadow-sm hover:shadow-xl transition-all p-6 relative overflow-hidden group">
              {d.status === 'active' ? (
                <div className="absolute top-0 right-0 bg-emerald-100 text-emerald-600 text-[10px] font-black uppercase tracking-widest px-4 py-1.5 rounded-bl-xl border-b border-l border-emerald-200">Aktif</div>
              ) : (
                <div className="absolute top-0 right-0 bg-slate-100 text-slate-500 text-[10px] font-black uppercase tracking-widest px-4 py-1.5 rounded-bl-xl border-b border-l border-slate-200">Nonaktif</div>
              )}
              
              <div className="flex items-start gap-4 mb-5 mt-2">
                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 border ${d.type === 'percentage' ? 'bg-orange-50 border-orange-200 text-orange-500' : 'bg-rose-50 border-rose-200 text-rose-500'}`}>
                  {d.type === 'percentage' ? <Percent size={24} strokeWidth={2.5} /> : <DollarSign size={24} strokeWidth={2.5} />}
                </div>
                <div>
                  <h3 className="font-display font-bold text-lg text-slate-800 leading-tight mb-1 pr-10">{d.name}</h3>
                  <p className="text-2xl font-black text-rose-600">{d.type === 'percentage' ? `${d.value}%` : formatRupiah(d.value)}</p>
                </div>
              </div>

              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 space-y-2 mb-5">
                <div className="flex justify-between items-center text-xs font-bold">
                  <span className="text-slate-400">Min. Belanja</span>
                  <span className="text-slate-700">{formatRupiah(d.min_purchase)}</span>
                </div>
                <div className="flex justify-between items-center text-xs font-bold">
                  <span className="text-slate-400">Periode</span>
                  <span className="text-slate-700 flex items-center gap-1">
                    <Calendar size={12} className="text-slate-400"/> 
                    {d.start_date ? d.start_date.split('-').reverse().join('/') : 'Selamanya'} 
                    {d.end_date ? ` - ${d.end_date.split('-').reverse().join('/')}` : ''}
                  </span>
                </div>
              </div>

              <div className="flex gap-2">
                <button onClick={() => handleOpenModal(d)} className="flex-1 py-2.5 bg-slate-100 hover:bg-indigo-50 text-slate-600 hover:text-indigo-600 font-bold rounded-xl transition-colors flex items-center justify-center gap-2 text-sm"><Edit size={16} /> Edit</button>
                <button onClick={() => setDeleteId(d.id)} className="flex-1 py-2.5 bg-slate-100 hover:bg-red-50 text-slate-600 hover:text-red-600 font-bold rounded-xl transition-colors flex items-center justify-center gap-2 text-sm"><Trash2 size={16} /> Hapus</button>
              </div>
            </motion.div>
          ))}
        </div>
      ) : (
        <div className="text-center py-24 bg-white rounded-3xl border border-dashed border-slate-300">
          <Tag size={48} className="mx-auto text-slate-300 mb-4" />
          <h3 className="text-xl font-display font-bold text-slate-700 mb-1">Belum Ada Promo</h3>
          <p className="text-slate-500 font-medium">Buat promo pertamamu untuk menarik lebih banyak pelanggan.</p>
        </div>
      )}

      {/* MODAL FORM PROMO */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto">
            <motion.div initial={{ opacity: 0, scale: 0.9, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.9, y: 20 }} className="bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden border border-slate-100 my-auto">
              <div className="px-6 py-5 border-b border-slate-100 bg-slate-50 flex justify-between items-center">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-rose-100 text-rose-600 rounded-lg"><Tag size={20} /></div>
                  <h2 className="text-xl font-display font-bold text-slate-800">{formData.id ? 'Edit Promo' : 'Buat Promo Baru'}</h2>
                </div>
                <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-red-500 transition-colors"><X size={24} /></button>
              </div>

              <form onSubmit={handleSubmit} className="p-6 space-y-5">
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Nama Promo</label>
                  <input type="text" required value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full bg-slate-50 border border-slate-200 text-slate-800 font-bold rounded-xl focus:bg-white focus:ring-2 focus:ring-rose-500 outline-none p-3.5" placeholder="Contoh: Diskon Kemerdekaan 17%" />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Tipe Potongan</label>
                    <select value={formData.type} onChange={e => setFormData({...formData, type: e.target.value})} className="w-full bg-slate-50 border border-slate-200 text-slate-800 font-bold rounded-xl focus:bg-white focus:ring-2 focus:ring-rose-500 outline-none p-3.5 appearance-none">
                      <option value="percentage">Persentase (%)</option>
                      <option value="nominal">Nominal (Rp)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Besaran Diskon</label>
                    <input type="number" required min="1" value={formData.value} onChange={e => setFormData({...formData, value: e.target.value})} className="w-full bg-slate-50 border border-slate-200 text-slate-800 font-bold rounded-xl focus:bg-white focus:ring-2 focus:ring-rose-500 outline-none p-3.5" placeholder={formData.type === 'percentage' ? 'Contoh: 15' : 'Contoh: 10000'} />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Minimal Belanja (Rp)</label>
                  <input type="number" min="0" value={formData.min_purchase} onChange={e => setFormData({...formData, min_purchase: e.target.value})} className="w-full bg-slate-50 border border-slate-200 text-slate-800 font-bold rounded-xl focus:bg-white focus:ring-2 focus:ring-rose-500 outline-none p-3.5" placeholder="Isi 0 jika tanpa minimal belanja" />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Mulai Tanggal</label>
                    <input type="date" value={formData.start_date} onChange={e => setFormData({...formData, start_date: e.target.value})} className="w-full bg-slate-50 border border-slate-200 text-slate-800 font-bold rounded-xl focus:bg-white focus:ring-2 focus:ring-rose-500 outline-none p-3.5" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Sampai Tanggal</label>
                    <input type="date" value={formData.end_date} onChange={e => setFormData({...formData, end_date: e.target.value})} className="w-full bg-slate-50 border border-slate-200 text-slate-800 font-bold rounded-xl focus:bg-white focus:ring-2 focus:ring-rose-500 outline-none p-3.5" />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Status Promo</label>
                  <select value={formData.status} onChange={e => setFormData({...formData, status: e.target.value})} className="w-full bg-slate-50 border border-slate-200 text-slate-800 font-bold rounded-xl focus:bg-white focus:ring-2 focus:ring-rose-500 outline-none p-3.5 appearance-none">
                    <option value="active">🟢 Aktif (Berjalan)</option>
                    <option value="inactive">⚪ Nonaktif (Dimatikan)</option>
                  </select>
                </div>

                <div className="pt-4 border-t border-slate-100 flex gap-3">
                  <button type="button" onClick={() => setIsModalOpen(false)} className="flex-1 py-3.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl transition-all">Batal</button>
                  <button type="submit" disabled={isProcessing} className="flex-1 py-3.5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl transition-all shadow-md shadow-rose-500/30 flex items-center justify-center gap-2">
                    {isProcessing ? <Loader2 size={18} className="animate-spin" /> : <CheckCircle2 size={18} />} Simpan Promo
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL HAPUS */}
      <AnimatePresence>
        {deleteId && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
            <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} className="bg-white rounded-3xl shadow-2xl p-8 max-w-sm w-full text-center border border-slate-100">
              <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-5 border border-red-200"><AlertTriangle size={36} className="text-red-500" strokeWidth={2.5} /></div>
              <h3 className="text-xl font-display font-bold text-slate-800 mb-2">Hapus Promo?</h3>
              <p className="text-slate-500 font-medium text-sm mb-6">Promo ini akan dihapus secara permanen dari sistem kasir.</p>
              <div className="flex gap-3">
                <button onClick={() => setDeleteId(null)} className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl transition-all">Batal</button>
                <button onClick={handleDelete} disabled={isProcessing} className="flex-1 py-3 bg-red-500 hover:bg-red-600 text-white font-bold rounded-xl transition-all shadow-md shadow-red-500/30">Hapus</button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </motion.div>
  );
}
