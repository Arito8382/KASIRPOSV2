import { useState, useEffect } from 'react';
import { Printer, Save, Smartphone, Settings, Receipt, CheckCircle2, AlertCircle, FileText } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { fetchAppSettings, formatReceiptDateTime, getPrinterSettings, getReceiptHeaderMarkup, getReceiptMetaMarkup, readAppSettings, savePrinterPreferences } from '../lib/appSettings';

export default function PrinterSettings() {
  // State Pengaturan Printer (Default)
  const [settings, setSettings] = useState({
    paperSize: '58mm',
    showLogo: true,
  });
  const [storeProfile, setStoreProfile] = useState(readAppSettings());
  const userStr = localStorage.getItem('ambajoss_user');
  const user = userStr ? JSON.parse(userStr) : { name: '-' };

  const [isSaved, setIsSaved] = useState(false);

  // Load data dari LocalStorage saat halaman dibuka
  useEffect(() => {
    const printerSettings = getPrinterSettings();
    setSettings({
      paperSize: printerSettings.paperSize,
      showLogo: printerSettings.showLogo,
    });

    fetchAppSettings()
      .then((appSettings) => setStoreProfile(appSettings))
      .catch(() => setStoreProfile(readAppSettings()));
  }, []);

  const handleChange = (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setSettings({ ...settings, [e.target.name]: value });
  };

  const saveSettings = () => {
    savePrinterPreferences(settings);
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 3000); // Hilangkan notif sukses setelah 3 detik
  };

  // FUNGSI SIMULASI CETAK STRUK THERMAL
  const handleTestPrint = () => {
    // Membuat jendela pop-up baru khusus untuk print
    const printWindow = window.open('', '', 'width=400,height=600');
    
    // Ukuran kertas CSS
    const paperWidth = settings.paperSize === '58mm' ? '58mm' : '80mm';
    const fontSize = settings.paperSize === '58mm' ? '12px' : '14px';
    const printerProfile = getPrinterSettings();
    const storeName = printerProfile.storeName;
    const storeLogo = printerProfile.storeLogo;
    const storeAddress = printerProfile.storeAddress;
    const storePhone = printerProfile.storePhone;
    const footerText = printerProfile.footerText;

    const htmlContent = `
      <html>
        <head>
          <title>Test Print Struk</title>
          <style>
            @page { margin: 0; size: ${paperWidth} auto; }
            body { 
              font-family: 'Courier New', Courier, monospace; 
              width: ${paperWidth}; 
              margin: 0; 
              padding: 10px; 
              font-size: ${fontSize};
              color: #000;
              box-sizing: border-box;
            }
            .text-center { text-align: center; }
            .font-bold { font-weight: bold; }
            .border-b { border-bottom: 1px dashed #000; margin: 5px 0; padding-bottom: 5px; }
            .flex-between { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; }
            .flex-between span:last-child { text-align: right; }
            .mt-2 { margin-top: 10px; }
            .mb-2 { margin-bottom: 10px; }
          </style>
        </head>
        <body>
          ${getReceiptHeaderMarkup({
            showLogo: settings.showLogo,
            storeLogo,
            storeName,
            storeAddress,
            storePhone,
          })}
          ${getReceiptMetaMarkup({
            dateText: formatReceiptDateTime(new Date()),
            cashierName: user.name || '-',
          })}
          <div class="text-center font-bold">TEST PRINT / PREVIEW</div>
          <div class="border-b"></div>
          
          <div class="flex-between mt-2">
            <span>Item Test 1</span>
            <span>Rp 15.000</span>
          </div>
          <div class="flex-between">
            <span>Item Test 2 x 2</span>
            <span>Rp 20.000</span>
          </div>
          
          <div class="border-b mt-2"></div>
          <div class="flex-between font-bold">
            <span>TOTAL</span>
            <span>Rp 35.000</span>
          </div>
          <div class="border-b mb-2"></div>
          
          <div class="text-center mt-2">
            <div style="white-space: pre-line;">${footerText}</div>
          </div>
          
          <script>
            window.onload = function() { window.print(); window.close(); }
          </script>
        </body>
      </html>
    `;

    printWindow.document.write(htmlContent);
    printWindow.document.close();
  };

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} className="max-w-7xl mx-auto space-y-6 md:space-y-8 relative z-0 pb-10">
      
      {/* Header Halaman */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 bg-white p-6 md:p-8 rounded-3xl border border-slate-200 shadow-sm relative overflow-hidden">
        <div className="z-10 relative">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2.5 bg-indigo-100 text-indigo-600 rounded-xl shadow-inner"><Printer size={24} strokeWidth={2.5} /></div>
            <h1 className="text-3xl md:text-4xl font-display font-extrabold text-slate-800 tracking-tight">Printer Struk</h1>
          </div>
          <p className="text-slate-500 font-medium ml-1">Atur format kertas thermal dan detail toko pada struk.</p>
        </div>
        <div className="absolute right-0 top-0 w-96 h-96 bg-gradient-to-br from-indigo-50 to-purple-50 rounded-full blur-3xl -mr-32 -mt-32 opacity-70 pointer-events-none"></div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* ================= KOLOM KIRI: FORM PENGATURAN ================= */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Panel 1: Koneksi & Kertas */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden p-6 md:p-8">
            <div className="flex items-center gap-3 mb-6 border-b border-slate-100 pb-4">
              <Settings className="text-indigo-600" size={20} />
              <h2 className="text-xl font-display font-bold text-slate-800">Perangkat & Kertas</h2>
            </div>
            
            <div className="space-y-5">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">Tipe Koneksi Printer</label>
                <div className="p-4 bg-emerald-50 border border-emerald-100 rounded-2xl flex items-start gap-4">
                  <Smartphone className="text-emerald-600 mt-0.5 shrink-0" size={24} />
                  <div>
                    <h4 className="font-bold text-emerald-800">Sistem Perangkat (Bluetooth/USB)</h4>
                    <p className="text-sm text-emerald-600 font-medium mt-1">Menggunakan driver bawaan HP/Laptop. Pastikan printer thermal sudah terhubung ke perangkatmu.</p>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">Ukuran Kertas Thermal</label>
                <div className="grid grid-cols-2 gap-3">
                  <label className={`flex flex-col items-center justify-center p-4 rounded-2xl border-2 cursor-pointer transition-all ${settings.paperSize === '58mm' ? 'border-indigo-600 bg-indigo-50 text-indigo-700' : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50'}`}>
                    <input type="radio" name="paperSize" value="58mm" checked={settings.paperSize === '58mm'} onChange={handleChange} className="sr-only" />
                    <FileText size={24} className="mb-2" strokeWidth={2} />
                    <span className="text-sm font-bold">58 mm (Kecil)</span>
                  </label>
                  <label className={`flex flex-col items-center justify-center p-4 rounded-2xl border-2 cursor-pointer transition-all ${settings.paperSize === '80mm' ? 'border-indigo-600 bg-indigo-50 text-indigo-700' : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50'}`}>
                    <input type="radio" name="paperSize" value="80mm" checked={settings.paperSize === '80mm'} onChange={handleChange} className="sr-only" />
                    <Receipt size={24} className="mb-2" strokeWidth={2} />
                    <span className="text-sm font-bold">80 mm (Besar)</span>
                  </label>
                </div>
              </div>
            </div>
          </div>

          {/* Panel 2: Detail Toko (Header/Footer) */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden p-6 md:p-8">
            <div className="flex items-center gap-3 mb-6 border-b border-slate-100 pb-4">
              <Receipt className="text-indigo-600" size={20} />
              <h2 className="text-xl font-display font-bold text-slate-800">Desain Teks Struk</h2>
            </div>

            <div className="space-y-4">
              <div className="rounded-2xl border border-indigo-100 bg-indigo-50 p-4 text-sm text-indigo-800">
                Identitas toko di preview struk mengikuti pengaturan pada menu `Payment & Sistem`.
              </div>

              <div className="flex items-center gap-3 mb-2">
                <input type="checkbox" id="showLogo" name="showLogo" checked={settings.showLogo} onChange={handleChange} className="w-5 h-5 text-indigo-600 rounded focus:ring-indigo-500 border-slate-300" />
                <label htmlFor="showLogo" className="text-sm font-bold text-slate-700 cursor-pointer">Tampilkan logo / nama toko di header struk</label>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-[11px] font-bold uppercase tracking-widest text-slate-400">Nama Toko</p>
                  <p className="mt-1 text-sm font-bold text-slate-800">{storeProfile.shop_name || '-'}</p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-[11px] font-bold uppercase tracking-widest text-slate-400">Telepon</p>
                  <p className="mt-1 text-sm font-bold text-slate-800">{storeProfile.shop_phone || '-'}</p>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-[11px] font-bold uppercase tracking-widest text-slate-400">Alamat / Cabang</p>
                <p className="mt-1 whitespace-pre-wrap text-sm font-medium text-slate-700">{storeProfile.shop_address || '-'}</p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-[11px] font-bold uppercase tracking-widest text-slate-400">Footer Struk</p>
                <p className="mt-1 whitespace-pre-wrap text-sm font-medium text-slate-700">{storeProfile.receipt_footer || '-'}</p>
              </div>
            </div>
          </div>

          {/* Tombol Aksi */}
          <div className="flex flex-col sm:flex-row gap-4">
            <button onClick={saveSettings} className="flex-1 flex items-center justify-center gap-2 py-4 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-2xl transition-all shadow-md shadow-indigo-500/20 active:scale-95 text-lg">
              <Save size={20} /> Simpan Pengaturan
            </button>
            <button onClick={handleTestPrint} className="flex-1 flex items-center justify-center gap-2 py-4 bg-white border-2 border-slate-200 hover:border-slate-800 hover:bg-slate-50 text-slate-800 font-bold rounded-2xl transition-all active:scale-95 text-lg">
              <Printer size={20} /> Test Print
            </button>
          </div>

          {/* Notif Sukses Simpan */}
          <AnimatePresence>
            {isSaved && (
              <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center gap-3 text-emerald-700 font-bold shadow-sm">
                <CheckCircle2 size={20} className="shrink-0" />
                <p>Pengaturan printer berhasil disimpan!</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* ================= KOLOM KANAN: LIVE PREVIEW STRUK ================= */}
        <div className="lg:col-span-1">
          <div className="bg-slate-800 rounded-3xl p-6 relative overflow-hidden flex flex-col items-center shadow-xl sticky top-6">
            <h3 className="text-white font-display font-bold mb-6 tracking-wide text-sm uppercase">Live Preview Struk</h3>
            
            {/* Kertas Struk */}
            <div className={`bg-white text-black p-5 shadow-2xl origin-top transition-all duration-300 font-mono text-[11px] leading-tight ${settings.paperSize === '58mm' ? 'w-[200px]' : 'w-[280px] text-[13px] p-6'}`}>
              
              {/* Header Struk */}
              <div className="text-center mb-3">
                {settings.showLogo && storeProfile.shop_logo && (
                  <img
                    src={storeProfile.shop_logo}
                    alt={storeProfile.shop_name || 'Logo toko'}
                    className="mx-auto mb-2 max-h-[42px] max-w-[88px] object-contain"
                  />
                )}
                {settings.showLogo && <h2 className="m-0 mb-1 text-lg font-bold leading-none tracking-tighter">{storeProfile.shop_name || 'AmbaJoss'}</h2>}
                <div className="whitespace-pre-wrap">{storeProfile.shop_address}</div>
                {storeProfile.shop_phone && <div className="mt-1 text-[10px]">Telp: {storeProfile.shop_phone}</div>}
              </div>
              
              <div className="border-b border-dashed border-black my-2"></div>
              <div className="mb-2 text-[9px] leading-relaxed">
                <div>Date: {formatReceiptDateTime(new Date())}</div>
                <div>Cashier: {user.name || '-'}</div>
              </div>
              <div className="border-b border-dashed border-black my-2"></div>
              <div className="text-center font-bold mb-2">TEST PRINT / PREVIEW</div>
              
              <div className="flex justify-between mb-1">
                <span>Es Teh Manis</span>
                <span>5.000</span>
              </div>
              <div className="flex justify-between mb-1">
                <span>Kopi Hitam x2</span>
                <span>10.000</span>
              </div>
              
              <div className="border-b border-dashed border-black my-2"></div>
              
              <div className="flex justify-between font-bold">
                <span>TOTAL</span>
                <span>15.000</span>
              </div>
              
              <div className="border-b border-dashed border-black my-2"></div>
              
              {/* Footer Struk */}
              <div className="text-center mt-3">
                <div className="mb-2 whitespace-pre-wrap">{storeProfile.receipt_footer || 'Terima kasih!'}</div>
              </div>

            </div>
            
            {/* Info Lebar Kertas */}
            <div className="mt-6 flex items-center gap-2 text-slate-400 text-xs font-bold tracking-widest uppercase">
              <AlertCircle size={14} /> Lebar Asumsi: {settings.paperSize}
            </div>
          </div>
        </div>

      </div>
    </motion.div>
  );
}
