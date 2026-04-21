import { useEffect, useState } from 'react';
import { Settings, Store, CreditCard, Receipt, Save, Loader2, CheckCircle2, Building2, MapPin, Phone, Percent, WalletCards, AlignLeft, ImagePlus, Trash2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { fetchAppSettings, syncPrinterIdentityWithAppSettings, writeAppSettings } from '../lib/appSettings';

export default function PaymentSystem() {
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [logoError, setLogoError] = useState('');
  const [activeTab, setActiveTab] = useState('profil');

  // State Pengaturan Default
  const [formData, setFormData] = useState({
    shop_name: '',
    shop_logo: '',
    shop_address: '',
    shop_phone: '',
    tax_percentage: '0',
    receipt_footer: '',
    payment_methods: ''
  });

  const userStr = localStorage.getItem('ambajoss_user');
  const user = userStr ? JSON.parse(userStr) : { id: 1 };

  useEffect(() => {
    fetchAppSettings()
      .then((settings) => {
        if (settings) {
          setFormData(prevState => ({
            ...prevState,
            ...settings
          }));
        }
        setIsLoading(false);
      })
      .catch(err => {
        console.error("Gagal menarik pengaturan", err);
        setIsLoading(false);
      });
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleRemoveLogo = () => {
    setLogoError('');
    setFormData((prev) => ({ ...prev, shop_logo: '' }));
  };

  const handleLogoChange = async (e) => {
    const file = e.target.files?.[0];

    if (!file) {
      return;
    }

    if (!file.type.startsWith('image/')) {
      setLogoError('File logo harus berupa gambar.');
      return;
    }

    const resizeImage = (imageFile) =>
      new Promise((resolve, reject) => {
        const reader = new FileReader();

        reader.onload = () => {
          if (imageFile.type === 'image/svg+xml') {
            if (typeof reader.result !== 'string' || reader.result.length > 60000) {
              reject(new Error('Ukuran logo SVG terlalu besar.'));
              return;
            }

            resolve(reader.result);
            return;
          }

          const image = new Image();

          image.onload = () => {
            const keepTransparency = imageFile.type !== 'image/jpeg' && imageFile.type !== 'image/jpg';
            const outputType = keepTransparency ? 'image/png' : 'image/jpeg';
            const quality = outputType === 'image/jpeg' ? 0.82 : undefined;
            let width = image.width;
            let height = image.height;
            const maxSize = 220;
            const firstScale = Math.min(maxSize / width, maxSize / height, 1);

            width = Math.max(1, Math.round(width * firstScale));
            height = Math.max(1, Math.round(height * firstScale));

            const renderDataUrl = (targetWidth, targetHeight) => {
              const canvas = document.createElement('canvas');
              canvas.width = targetWidth;
              canvas.height = targetHeight;

              const context = canvas.getContext('2d');
              if (!context) {
                throw new Error('Canvas tidak tersedia.');
              }

              context.clearRect(0, 0, targetWidth, targetHeight);
              context.drawImage(image, 0, 0, targetWidth, targetHeight);

              return canvas.toDataURL(outputType, quality);
            };

            try {
              let dataUrl = renderDataUrl(width, height);

              while (dataUrl.length > 60000 && width > 72 && height > 72) {
                width = Math.max(72, Math.round(width * 0.85));
                height = Math.max(72, Math.round(height * 0.85));
                dataUrl = renderDataUrl(width, height);
              }

              if (dataUrl.length > 60000) {
                reject(new Error('Ukuran logo terlalu besar setelah diproses.'));
                return;
              }

              resolve(dataUrl);
            } catch (error) {
              reject(error);
            }
          };

          image.onerror = () => reject(new Error('Gagal membaca gambar logo.'));
          image.src = reader.result;
        };

        reader.onerror = () => reject(new Error('Gagal membaca file logo.'));
        reader.readAsDataURL(imageFile);
      });

    try {
      const resizedLogo = await resizeImage(file);
      setLogoError('');
      setFormData((prev) => ({ ...prev, shop_logo: resizedLogo }));
    } catch (error) {
      console.error(error);
      setLogoError('Logo gagal diproses. Coba gunakan gambar lain.');
    } finally {
      e.target.value = '';
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const payload = { ...formData, user_id: user.id || 1 }; 
      
      const response = await fetch('/api/settings/update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      
      const result = await response.json();
      if (response.ok) {
        writeAppSettings(formData);
        syncPrinterIdentityWithAppSettings(formData);
        setSuccessMsg(result.message);
        setTimeout(() => setSuccessMsg(''), 3000);
      } else {
        alert(result.message || 'Gagal menyimpan pengaturan');
      }
    } catch (error) {
      console.error(error);
      alert('Terjadi kesalahan jaringan.');
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-96">
        <Loader2 size={48} className="text-slate-400 animate-spin mb-4" />
        <p className="text-slate-500 font-bold tracking-wide animate-pulse">Menyiapkan Dapur Sistem...</p>
      </div>
    );
  }

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} className="max-w-5xl mx-auto space-y-6 md:space-y-8 relative z-0 pb-10">
      
      {/* Header Halaman */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 bg-slate-900 p-6 md:p-8 rounded-3xl border border-slate-800 shadow-xl relative overflow-hidden text-white">
        <div className="absolute -right-20 -top-20 w-64 h-64 bg-indigo-500/20 rounded-full blur-3xl pointer-events-none"></div>
        <div className="z-10 relative">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2.5 bg-slate-800 text-indigo-400 rounded-xl shadow-inner border border-slate-700"><Settings size={24} strokeWidth={2.5} /></div>
            <h1 className="text-3xl md:text-4xl font-display font-extrabold tracking-tight text-white">Sistem & Payment</h1>
          </div>
          <p className="text-slate-400 font-medium ml-1">Konfigurasi profil toko, pajak, dan metode pembayaran digital.</p>
        </div>
      </div>

      <form onSubmit={handleSave} className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden flex flex-col md:flex-row min-h-[500px]">
        
        {/* Sidebar Tabs */}
        <div className="w-full md:w-72 bg-slate-50 border-r border-slate-200 p-6 flex flex-col gap-2">
          <button type="button" onClick={() => setActiveTab('profil')} className={`flex items-center gap-3 w-full p-4 rounded-2xl font-bold transition-all text-left ${activeTab === 'profil' ? 'bg-white border border-slate-200 text-indigo-600 shadow-sm' : 'text-slate-500 hover:bg-slate-200/50 hover:text-slate-700'}`}>
            <Store size={20} className={activeTab === 'profil' ? 'text-indigo-600' : 'text-slate-400'} /> Identitas Toko
          </button>
          <button type="button" onClick={() => setActiveTab('payment')} className={`flex items-center gap-3 w-full p-4 rounded-2xl font-bold transition-all text-left ${activeTab === 'payment' ? 'bg-white border border-slate-200 text-indigo-600 shadow-sm' : 'text-slate-500 hover:bg-slate-200/50 hover:text-slate-700'}`}>
            <CreditCard size={20} className={activeTab === 'payment' ? 'text-indigo-600' : 'text-slate-400'} /> Payment Methods
          </button>
          <button type="button" onClick={() => setActiveTab('struk')} className={`flex items-center gap-3 w-full p-4 rounded-2xl font-bold transition-all text-left ${activeTab === 'struk' ? 'bg-white border border-slate-200 text-indigo-600 shadow-sm' : 'text-slate-500 hover:bg-slate-200/50 hover:text-slate-700'}`}>
            <Receipt size={20} className={activeTab === 'struk' ? 'text-indigo-600' : 'text-slate-400'} /> Pajak & Struk
          </button>
        </div>

        {/* Form Content Area */}
        <div className="flex-1 p-6 md:p-10 flex flex-col justify-between">
          <div className="max-w-xl">
            {/* TAB: PROFIL TOKO */}
            {activeTab === 'profil' && (
              <motion.div initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} className="space-y-6">
                <div>
                  <h2 className="text-2xl font-display font-bold text-slate-800 mb-1">Identitas Toko</h2>
                  <p className="text-sm font-medium text-slate-500 mb-6">Perubahan di sini akan dipakai oleh struk transaksi, riwayat cetak, dan branding toko di aplikasi, termasuk logo toko.</p>
                </div>
                
                <div>
                  <label className="flex items-center gap-2 text-xs font-bold text-slate-500 uppercase tracking-widest mb-2"><Building2 size={14}/> Nama Toko</label>
                  <input type="text" name="shop_name" value={formData.shop_name} onChange={handleChange} required className="w-full bg-slate-50 border border-slate-200 text-slate-800 font-bold rounded-xl focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none p-4 transition-all" placeholder="Contoh: AmbaJoss POS" />
                </div>
                <div>
                  <label className="flex items-center gap-2 text-xs font-bold text-slate-500 uppercase tracking-widest mb-2"><ImagePlus size={14}/> Logo Toko</label>
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                      <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-white p-3">
                        {formData.shop_logo ? (
                          <img src={formData.shop_logo} alt={formData.shop_name || 'Logo toko'} className="h-full w-full object-contain" />
                        ) : (
                          <Store size={32} className="text-slate-300" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-indigo-700">
                          <ImagePlus size={16} />
                          <span>Upload Logo</span>
                          <input type="file" accept="image/*" onChange={handleLogoChange} className="hidden" />
                        </label>
                        <p className="mt-2 text-xs font-medium text-slate-500">Logo otomatis dirapikan ukurannya saat diunggah dan akan dipakai untuk branding aplikasi serta dicetak kecil di header struk.</p>
                        {formData.shop_logo && (
                          <button
                            type="button"
                            onClick={handleRemoveLogo}
                            className="mt-3 inline-flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-600 transition hover:bg-rose-100"
                          >
                            <Trash2 size={14} />
                            <span>Hapus Logo</span>
                          </button>
                        )}
                        {logoError && <p className="mt-3 text-xs font-bold text-rose-500">{logoError}</p>}
                      </div>
                    </div>
                  </div>
                </div>
                <div>
                  <label className="flex items-center gap-2 text-xs font-bold text-slate-500 uppercase tracking-widest mb-2"><Phone size={14}/> Nomor Telepon / WA</label>
                  <input type="text" name="shop_phone" value={formData.shop_phone} onChange={handleChange} required className="w-full bg-slate-50 border border-slate-200 text-slate-800 font-bold rounded-xl focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none p-4 transition-all" placeholder="Contoh: 081234567890" />
                </div>
                <div>
                  <label className="flex items-center gap-2 text-xs font-bold text-slate-500 uppercase tracking-widest mb-2"><MapPin size={14}/> Alamat Lengkap</label>
                  <textarea name="shop_address" value={formData.shop_address} onChange={handleChange} required rows="3" className="w-full bg-slate-50 border border-slate-200 text-slate-800 font-medium rounded-xl focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none p-4 transition-all resize-none" placeholder="Contoh: Jl. Merdeka No. 1..." />
                </div>
              </motion.div>
            )}

            {/* TAB: PAYMENT METHODS */}
            {activeTab === 'payment' && (
              <motion.div initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} className="space-y-6">
                <div>
                  <h2 className="text-2xl font-display font-bold text-slate-800 mb-1">Metode Pembayaran</h2>
                  <p className="text-sm font-medium text-slate-500 mb-6">Tentukan cara bayar apa saja yang diterima oleh kasir (Pisahkan dengan koma).</p>
                </div>

                <div className="bg-indigo-50 border border-indigo-100 p-5 rounded-2xl mb-6">
                  <div className="flex items-start gap-3">
                    <WalletCards size={20} className="text-indigo-600 shrink-0 mt-0.5" />
                    <p className="text-sm font-medium text-indigo-800 leading-relaxed">
                      Ketikkan metode pembayaran yang aktif. Opsi ini akan muncul otomatis saat Kasir melakukan proses Checkout pesanan.
                    </p>
                  </div>
                </div>
                
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Daftar Metode Pembayaran</label>
                  <textarea name="payment_methods" value={formData.payment_methods} onChange={handleChange} rows="4" className="w-full bg-slate-50 border border-slate-200 text-slate-800 font-bold rounded-xl focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none p-4 transition-all resize-none" placeholder="Cash, QRIS, BCA, Mandiri, GoPay, OVO" />
                  <p className="text-xs font-bold text-slate-400 mt-2">* Gunakan tanda koma (,) untuk memisahkan setiap opsi.</p>
                </div>
              </motion.div>
            )}

            {/* TAB: PAJAK & STRUK */}
            {activeTab === 'struk' && (
              <motion.div initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} className="space-y-6">
                <div>
                  <h2 className="text-2xl font-display font-bold text-slate-800 mb-1">Pajak & Catatan Struk</h2>
                  <p className="text-sm font-medium text-slate-500 mb-6">Atur PPN dan pesan penutup yang dicetak di ujung nota.</p>
                </div>
                
                <div>
                  <label className="flex items-center gap-2 text-xs font-bold text-slate-500 uppercase tracking-widest mb-2"><Percent size={14}/> Pajak PPN (%)</label>
                  <input type="number" name="tax_percentage" value={formData.tax_percentage} onChange={handleChange} min="0" max="100" className="w-full sm:w-1/2 bg-slate-50 border border-slate-200 text-slate-800 font-bold rounded-xl focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none p-4 transition-all" placeholder="Contoh: 11" />
                  <p className="text-xs font-bold text-slate-400 mt-2">* Isi 0 jika tokomu tidak menerapkan pajak.</p>
                </div>

                <div className="pt-4">
                  <label className="flex items-center gap-2 text-xs font-bold text-slate-500 uppercase tracking-widest mb-2"><AlignLeft size={14}/> Catatan Bawah Struk (Footer)</label>
                  <textarea name="receipt_footer" value={formData.receipt_footer} onChange={handleChange} rows="4" className="w-full bg-slate-50 border border-slate-200 text-slate-800 font-medium rounded-xl focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none p-4 transition-all resize-none" placeholder="Contoh: Terima kasih atas kunjungan Anda..." />
                </div>
              </motion.div>
            )}
          </div>

          {/* Tombol Aksi Bawah */}
          <div className="mt-10 pt-6 border-t border-slate-100 flex items-center justify-between">
            <AnimatePresence>
              {successMsg && (
                <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} className="flex items-center gap-2 text-emerald-600 font-bold text-sm bg-emerald-50 px-4 py-2 rounded-lg border border-emerald-100">
                  <CheckCircle2 size={18} /> {successMsg}
                </motion.div>
              )}
            </AnimatePresence>
            
            <button type="submit" disabled={isSaving} className="ml-auto px-8 py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-2xl transition-all shadow-lg shadow-indigo-500/30 active:scale-95 flex items-center justify-center gap-2">
              {isSaving ? <Loader2 size={20} className="animate-spin" /> : <Save size={20} strokeWidth={2.5} />}
              <span>Simpan Perubahan</span>
            </button>
          </div>

        </div>
      </form>

    </motion.div>
  );
}
