import { useEffect, useState, useCallback } from 'react';
import { FileText, Search, Printer, Calendar, Loader2, Receipt } from 'lucide-react';
import { motion } from 'framer-motion';

export default function Reports() {
  const [transactions, setTransactions] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  const formatRupiah = (angka) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(angka || 0);
  };

  const formatDate = (dateString) => {
    const options = { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' };
    return new Date(dateString).toLocaleDateString('id-ID', options);
  };

  const fetchTransactions = useCallback(() => {
    setIsLoading(true);
    fetch('/api/transactions')
      .then(res => res.json())
      .then(data => {
        if (data.status === 200) {
          const filtered = data.data.filter(t => 
            t.receipt_no.toLowerCase().includes(searchQuery.toLowerCase()) ||
            (t.customer_name && t.customer_name.toLowerCase().includes(searchQuery.toLowerCase()))
          );
          setTransactions(filtered);
        }
        setIsLoading(false);
      })
      .catch(err => {
        console.error("Gagal load transaksi", err);
        setIsLoading(false);
      });
  }, [searchQuery]);

  useEffect(() => {
    const delayDebounceFn = setTimeout(() => fetchTransactions(), 300);
    return () => clearTimeout(delayDebounceFn);
  }, [fetchTransactions]);

  const printReceipt = (data) => {
    const savedSettings = localStorage.getItem('ambajoss_printer');
    const settings = savedSettings ? JSON.parse(savedSettings) : {
      paperSize: '58mm', storeName: 'AMBAJOSS', storeAddress: '', footerText: 'Terima kasih!', showLogo: true
    };
    
    const paperWidth = settings.paperSize === '58mm' ? '58mm' : '80mm';
    const fontSize = settings.paperSize === '58mm' ? '12px' : '14px';

    const htmlContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Copy Struk - ${data.receipt_no}</title>
          <style>
            /* STYLING UNTUK LAYAR PREVIEW */
            body { 
              font-family: 'Courier New', Courier, monospace; 
              background: #f1f5f9; 
              margin: 0; 
              padding: 20px; 
              display: flex; 
              flex-direction: column; 
              align-items: center; 
            }
            .action-bar { 
              width: 100%; 
              max-width: 400px; 
              text-align: center; 
              margin-bottom: 20px; 
            }
            .btn { padding: 12px 24px; border: none; border-radius: 8px; font-weight: bold; cursor: pointer; font-size: 16px; margin: 0 5px; box-shadow: 0 4px 6px rgba(0,0,0,0.1); }
            .btn-print { background: #4f46e5; color: white; }
            .btn-close { background: #ef4444; color: white; }
            
            #receipt-area {
              background: #fff;
              color: #000;
              width: 100%;
              max-width: 380px; 
              padding: 24px;
              box-shadow: 0 10px 25px rgba(0,0,0,0.1);
              font-size: 15px; 
              box-sizing: border-box;
            }

            .text-center { text-align: center; }
            .font-bold { font-weight: bold; }
            .border-b { border-bottom: 1px dashed #000; margin: 5px 0; padding-bottom: 5px; }
            .flex-between { display: flex; justify-content: space-between; }
            .mt-2 { margin-top: 10px; }
            .mb-2 { margin-bottom: 10px; }

            /* STYLING KHUSUS PRINTER */
            @media print {
              @page { margin: 0; size: ${paperWidth} auto; }
              body { background: #fff; padding: 0; margin: 0; display: block; }
              .action-bar { display: none !important; }
              #receipt-area {
                box-shadow: none;
                width: ${paperWidth};
                max-width: ${paperWidth};
                padding: 5px;
                margin: 0;
                font-size: ${fontSize};
              }
            }
          </style>
        </head>
        <body>
          <div class="no-print action-bar">
            <button class="btn btn-print" onclick="window.print()">🖨️ Cetak Struk</button>
            <button class="btn btn-close" onclick="window.close()">❌ Tutup</button>
          </div>
          
          <div id="receipt-area">
            <div class="text-center mb-2">
              ${settings.showLogo ? '<h2 style="margin:0;">' + settings.storeName + '</h2>' : ''}
              <div>${settings.storeAddress}</div>
            </div>
            <div class="border-b"></div>
            <div class="text-center font-bold">Nota (Copy): ${data.receipt_no}</div>
            <div class="border-b"></div>
            
            <div class="text-center italic mt-2 mb-2">-- Rekapitulasi Transaksi --</div>
            
            <div class="border-b mt-2"></div>
            <div class="flex-between"><span>Subtotal</span><span>${formatRupiah(data.subtotal)}</span></div>
            ${data.discount > 0 ? `<div class="flex-between"><span>Diskon</span><span>-${formatRupiah(data.discount)}</span></div>` : ''}
            <div class="flex-between font-bold"><span>TOTAL</span><span>${formatRupiah(data.grand_total)}</span></div>
            <div class="flex-between"><span>Tunai</span><span>${formatRupiah(data.payment_amount)}</span></div>
            <div class="flex-between"><span>Kembali</span><span>${formatRupiah(data.change_amount)}</span></div>
            <div class="border-b mb-2"></div>
            
            <div class="text-center mt-2">
              <div>${settings.footerText}</div>
              <div style="font-size: 10px; margin-top: 5px;">Kasir: ${data.cashier_name} | ${formatDate(data.created_at)}</div>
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
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} className="max-w-7xl mx-auto space-y-6 md:space-y-8 relative z-0">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 bg-white p-6 md:p-8 rounded-3xl border border-slate-200 shadow-sm relative overflow-hidden">
        <div className="z-10 relative">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2.5 bg-indigo-100 text-indigo-600 rounded-xl shadow-inner"><FileText size={24} strokeWidth={2.5} /></div>
            <h1 className="text-3xl md:text-4xl font-display font-extrabold text-slate-800 tracking-tight">Laporan Penjualan</h1>
          </div>
          <p className="text-slate-500 font-medium ml-1">Pantau riwayat transaksi dan nota yang telah dicetak.</p>
        </div>
        
        <div className="flex flex-col sm:flex-row items-center gap-3 z-10 relative w-full md:w-auto">
          <div className="relative w-full sm:w-80">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Cari No. Nota atau Pelanggan..." className="bg-slate-50 border border-slate-200 text-slate-700 text-sm font-semibold rounded-2xl focus:bg-white focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 block w-full pl-11 p-3.5 transition-all outline-none shadow-sm" />
          </div>
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-24"><Loader2 size={40} className="text-indigo-500 animate-spin mb-4" /><p className="text-slate-500 font-bold tracking-wide animate-pulse">Memuat catatan buku kas...</p></div>
        ) : transactions.length > 0 ? (
          <div className="overflow-x-auto custom-scrollbar">
            <table className="w-full text-left border-collapse min-w-[800px]">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100">
                  <th className="p-5 font-bold text-xs uppercase tracking-widest text-slate-400">Waktu & Nota</th>
                  <th className="p-5 font-bold text-xs uppercase tracking-widest text-slate-400">Pelanggan</th>
                  <th className="p-5 font-bold text-xs uppercase tracking-widest text-slate-400">Kasir</th>
                  <th className="p-5 font-bold text-xs uppercase tracking-widest text-slate-400 text-right">Total (Rp)</th>
                  <th className="p-5 font-bold text-xs uppercase tracking-widest text-slate-400 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((t, index) => (
                  <motion.tr initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.05 }} key={t.id} className="border-b border-slate-100 hover:bg-indigo-50/30 transition-colors group">
                    <td className="p-5">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-500 flex items-center justify-center group-hover:bg-indigo-100 group-hover:text-indigo-600 transition-colors"><Receipt size={20} /></div>
                        <div><p className="font-display font-bold text-slate-800">{t.receipt_no}</p><div className="flex items-center gap-1 text-xs font-medium text-slate-400 mt-0.5"><Calendar size={12} /> {formatDate(t.created_at)}</div></div>
                      </div>
                    </td>
                    <td className="p-5 font-medium text-slate-600">{t.customer_name ? <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-blue-50 text-blue-700 rounded-lg text-sm font-bold border border-blue-100">{t.customer_name}</span> : <span className="italic text-slate-400 text-sm">Pelanggan Umum</span>}</td>
                    <td className="p-5 font-bold text-slate-700 text-sm">{t.cashier_name}</td>
                    <td className="p-5 text-right"><p className="font-display font-black text-indigo-600 text-lg">{formatRupiah(t.grand_total)}</p><p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Metode: {t.payment_method}</p></td>
                    <td className="p-5 text-center">
                      <div className="flex items-center justify-center gap-2">
                        {/* TOMBOL CETAK REKAP LAPORAN */}
                        <button onClick={() => printReceipt(t)} className="flex items-center gap-2 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold text-xs rounded-xl transition-all"><Printer size={14} /> Cetak</button>
                      </div>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center py-24 border-dashed"><div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4 border border-slate-100 shadow-inner"><FileText size={32} className="text-slate-300" /></div><h3 className="text-xl font-display font-bold text-slate-700 mb-1">Data Kosong</h3><p className="text-slate-500 font-medium">Belum ada transaksi atau nota tidak ditemukan.</p></div>
        )}
      </div>
    </motion.div>
  );
}

