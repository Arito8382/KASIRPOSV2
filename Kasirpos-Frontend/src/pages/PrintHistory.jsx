import { useEffect, useState, useCallback } from 'react';
import { Printer, Search, Loader2, ReceiptText, History, Info, Clock } from 'lucide-react';
import { motion } from 'framer-motion';
import { fetchAppSettings, formatReceiptDateTime, getPrinterSettings, getReceiptHeaderMarkup, getReceiptMetaMarkup, readAppSettings } from '../lib/appSettings';

export default function PrintHistory() {
  const [historyData, setHistoryData] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [storeProfile, setStoreProfile] = useState(readAppSettings());

  const formatRupiah = (angka) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(angka || 0);

  const formatDateTime = (dateString) => formatReceiptDateTime(dateString);

  const fetchHistory = useCallback(() => {
    setIsLoading(true);
    fetch(`/api/print-history?search=${searchQuery}`)
      .then(res => res.json())
      .then(data => {
        if (data.status === 200) {
          setHistoryData(data.data || []);
        }
        setIsLoading(false);
      })
      .catch(err => {
        console.error("Gagal memuat riwayat cetak", err);
        setIsLoading(false);
      });
  }, [searchQuery]);

  useEffect(() => {
    const delayDebounceFn = setTimeout(() => fetchHistory(), 500);
    return () => clearTimeout(delayDebounceFn);
  }, [fetchHistory]);

  useEffect(() => {
    fetchAppSettings()
      .then((settings) => setStoreProfile(settings))
      .catch(() => setStoreProfile(readAppSettings()));
  }, []);

  // Fungsi Cetak Struk Ulang (Sama persis dengan di Transactions.jsx)
  const handleReprint = (data) => {
    const settings = getPrinterSettings();
    
    const paperWidth = settings.paperSize === '58mm' ? '58mm' : '80mm';
    const fontSize = settings.paperSize === '58mm' ? '12px' : '14px';
    const receiptDate = formatReceiptDateTime(data.created_at || new Date());
    const cashierName = data.cashier_name || data.user_name || '-';

    let itemsHtml = '';
    if (data.cart && data.cart.length > 0) {
      data.cart.forEach(item => {
        // Antisipasi perbedaan nama kolom di database
        const name = item.product_name || item.name || 'Item';
        const price = parseFloat(item.price) || 0;
        const qty = parseInt(item.qty) || 1;
        
        itemsHtml += `
          <div class="flex-between">
            <span>${name} x${qty}</span>
            <span>${formatRupiah(price * qty)}</span>
          </div>
        `;
      });
    } else {
      itemsHtml += `<div class="text-center mt-2 mb-2" style="font-size: 10px; color: #666;">(Detail item tidak tersedia)</div>`;
    }

    const htmlContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Re-Print Struk - ${data.receipt_no}</title>
          <style>
            body { font-family: 'Courier New', Courier, monospace; background: #f1f5f9; margin: 0; padding: 20px; display: flex; flex-direction: column; align-items: center; }
            .action-bar { width: 100%; max-width: 400px; text-align: center; margin-bottom: 20px; }
            .btn { padding: 12px 24px; border: none; border-radius: 8px; font-weight: bold; cursor: pointer; font-size: 16px; margin: 0 5px; box-shadow: 0 4px 6px rgba(0,0,0,0.1); }
            .btn-print { background: #4f46e5; color: white; }
            .btn-close { background: #ef4444; color: white; }
            #receipt-area { background: #fff; color: #000; width: 100%; max-width: 380px; padding: 24px; box-shadow: 0 10px 25px rgba(0,0,0,0.1); font-size: 15px; box-sizing: border-box; }
            .text-center { text-align: center; }
            .font-bold { font-weight: bold; }
            .border-b { border-bottom: 1px dashed #000; margin: 5px 0; padding-bottom: 5px; }
            .flex-between { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; }
            .flex-between span:last-child { text-align: right; }
            .mt-2 { margin-top: 10px; }
            .mb-2 { margin-bottom: 10px; }
            @media print {
              @page { margin: 0; size: ${paperWidth} auto; }
              body { background: #fff; padding: 0; margin: 0; display: block; }
              .action-bar { display: none !important; }
              #receipt-area { box-shadow: none; width: ${paperWidth}; max-width: ${paperWidth}; padding: 5px; margin: 0; font-size: ${fontSize}; }
            }
          </style>
        </head>
        <body>
          <div class="no-print action-bar">
            <button class="btn btn-print" onclick="window.print()">🖨️ Cetak Struk (Re-Print)</button>
            <button class="btn btn-close" onclick="window.close()">❌ Tutup</button>
          </div>
          <div id="receipt-area">
            ${getReceiptHeaderMarkup({
              showLogo: settings.showLogo,
              storeLogo: settings.storeLogo,
              storeName: settings.storeName,
              storeAddress: settings.storeAddress,
              storePhone: settings.storePhone,
            })}
            ${getReceiptMetaMarkup({
              dateText: receiptDate,
              cashierName,
            })}
            <div class="text-center font-bold">Nota: ${data.receipt_no}</div>
            <div class="text-center mb-2" style="font-size:11px; font-weight:bold;">*** COPY (RE-PRINT) ***</div>
            <div class="border-b"></div>
            
            ${itemsHtml}
            
            <div class="border-b mt-2"></div>
            <div class="flex-between font-bold"><span>TOTAL</span><span>${formatRupiah(data.grand_total)}</span></div>
            <div class="flex-between text-[11px] mt-1"><span>Metode</span><span>${data.payment_method}</span></div>
            ${String(data.payment_method).toLowerCase().includes('cash') || String(data.payment_method).toLowerCase().includes('tunai') ? `
              <div class="flex-between"><span>Tunai</span><span>${formatRupiah(data.payment_amount)}</span></div>
              <div class="flex-between"><span>Kembali</span><span>${formatRupiah(data.change_amount)}</span></div>
            ` : `<div class="flex-between font-bold text-[12px] mt-1"><span>STATUS</span><span>LUNAS</span></div>`}
            <div class="border-b mb-2 mt-2"></div>
            
            <div class="text-center mt-2">
              <div style="white-space: pre-line;">${settings.footerText}</div>
            </div>
          </div>
        </body>
      </html>
    `;

    const printWindow = window.open('', '_blank');
    printWindow.document.write(htmlContent);
    printWindow.document.close();
  };

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} className="max-w-7xl mx-auto space-y-6 md:space-y-8 relative z-0 pb-10">
      
      {/* Header Halaman */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 bg-white p-6 md:p-8 rounded-3xl border border-slate-200 shadow-sm relative overflow-hidden">
        <div className="z-10 relative">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2.5 bg-indigo-100 text-indigo-600 rounded-xl shadow-inner"><History size={24} strokeWidth={2.5} /></div>
            <h1 className="text-3xl md:text-4xl font-display font-extrabold text-slate-800 tracking-tight">Riwayat Cetak</h1>
          </div>
          <p className="text-slate-500 font-medium ml-1">Cari nomor nota dan cetak ulang struk pelanggan untuk {storeProfile.shop_name || 'toko Anda'}.</p>
        </div>
        
        <div className="flex items-center gap-3 z-10 relative w-full md:w-auto">
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input 
              type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari No. Nota..." 
              className="bg-slate-50 border border-slate-200 text-slate-700 text-sm font-semibold rounded-2xl focus:bg-white focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 block w-full pl-11 p-3.5 transition-all outline-none shadow-sm uppercase"
            />
          </div>
        </div>
        <div className="absolute right-0 top-0 w-96 h-96 bg-gradient-to-br from-indigo-50 to-purple-50 rounded-full blur-3xl -mr-32 -mt-32 opacity-70 pointer-events-none"></div>
      </div>

      {/* Daftar Transaksi */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden relative min-h-[400px]">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-24">
            <Loader2 size={40} className="text-indigo-500 animate-spin mb-4" />
            <p className="text-slate-500 font-bold tracking-wide animate-pulse">Mencari nota transaksi...</p>
          </div>
        ) : historyData.length > 0 ? (
          <div className="overflow-x-auto custom-scrollbar">
            <table className="w-full text-left border-collapse min-w-[800px]">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100">
                  <th className="p-5 font-bold text-xs uppercase tracking-widest text-slate-400">No. Nota & Waktu</th>
                  <th className="p-5 font-bold text-xs uppercase tracking-widest text-slate-400">Kasir</th>
                  <th className="p-5 font-bold text-xs uppercase tracking-widest text-slate-400">Metode Bayar</th>
                  <th className="p-5 font-bold text-xs uppercase tracking-widest text-slate-400 text-right">Total Transaksi</th>
                  <th className="p-5 font-bold text-xs uppercase tracking-widest text-slate-400 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {historyData.map((t, index) => (
                  <motion.tr 
                    initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.02 }}
                    key={t.id} className="border-b border-slate-100 hover:bg-slate-50/50 transition-colors group"
                  >
                    <td className="p-5">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0 border border-indigo-100">
                          <ReceiptText size={20} />
                        </div>
                        <div>
                          <p className="font-display font-black text-slate-800 text-lg leading-tight">{t.receipt_no}</p>
                          <div className="flex items-center gap-1 text-xs font-bold text-slate-400 mt-1">
                            <Clock size={12} /> {formatDateTime(t.created_at)}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="p-5 font-bold text-slate-700 text-sm">{t.cashier_name || 'Admin'}</td>
                    <td className="p-5">
                      <span className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${t.payment_method === 'Cash' ? 'bg-slate-100 text-slate-600 border-slate-200' : 'bg-indigo-50 text-indigo-600 border-indigo-200'}`}>
                        {t.payment_method}
                      </span>
                    </td>
                    <td className="p-5 text-right">
                      <p className="font-display font-black text-slate-800 text-lg">{formatRupiah(t.grand_total)}</p>
                    </td>
                    <td className="p-5 text-center">
                      <button 
                        onClick={() => handleReprint(t)}
                        className="flex items-center justify-center gap-2 px-4 py-2.5 bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs rounded-xl transition-all shadow-md active:scale-95 mx-auto"
                      >
                        <Printer size={16} /> Cetak Ulang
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
              <Info size={32} className="text-slate-300" />
            </div>
            <h3 className="text-xl font-display font-bold text-slate-700 mb-1">Nota Tidak Ditemukan</h3>
            <p className="text-slate-500 font-medium">Silakan ketik nomor nota yang benar pada kolom pencarian.</p>
          </div>
        )}
      </div>
      
      <style>{`.custom-scrollbar::-webkit-scrollbar { height: 6px; width: 6px; } .custom-scrollbar::-webkit-scrollbar-track { background: transparent; } .custom-scrollbar::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 10px; } .custom-scrollbar:hover::-webkit-scrollbar-thumb { background: #94a3b8; }`}</style>
    </motion.div>
  );
}
