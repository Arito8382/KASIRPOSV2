import { useEffect, useState, useCallback, useMemo } from 'react';
import { ShoppingCart, Search, Plus, Minus, Trash2, CreditCard, Receipt, Loader2, CheckCircle2, AlertCircle, PackageOpen, Ticket, QrCode, Landmark, Banknote, X, Lock, Wallet } from 'lucide-react';
import { motion as Motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { formatReceiptDateTime, getReceiptHeaderMarkup, getReceiptMetaMarkup } from '../lib/appSettings';

export default function Transactions() {
  const [products, setProducts] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [vouchers, setVouchers] = useState([]);
  
  // State untuk Settings (Pajak & Identitas) dan Diskon Otomatis
  const [settings, setSettings] = useState({});
  const [autoDiscounts, setAutoDiscounts] = useState([]);
  
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  
  const [cart, setCart] = useState([]);
  const [selectedCustomer, setSelectedCustomer] = useState('');
  
  // State Pembayaran
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [paymentAmount, setPaymentAmount] = useState('');
  const [showQRModal, setShowQRModal] = useState(false);
  
  // State Promo Manual (Voucher)
  const [promoCode, setPromoCode] = useState('');
  const [activePromo, setActivePromo] = useState(null);
  const [promoMessage, setPromoMessage] = useState({ type: '', text: '' });
  
  const [isProcessing, setIsProcessing] = useState(false);
  const [successData, setSuccessData] = useState(null);
  const [errorData, setErrorData] = useState(null);
  const [cashSession, setCashSession] = useState(null);
  const [isShiftLoading, setIsShiftLoading] = useState(true);

  const navigate = useNavigate();

  const userStr = localStorage.getItem('ambajoss_user');
  const user = userStr ? JSON.parse(userStr) : { id: 1, name: 'Kasir', role: 'kasir' };
  const requiresOpenShift = user.role !== 'admin';

  const formatRupiah = (angka) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(angka || 0);

  const getDummyImage = (categoryName) => {
    const cat = categoryName?.toLowerCase() || '';
    if (cat.includes('dingin')) return 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=600&h=400&fit=crop&q=80';
    if (cat.includes('hangat')) return 'https://images.unsplash.com/photo-1544148103-0773bf10d330?w=600&h=400&fit=crop&q=80';
    return 'https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?w=600&h=400&fit=crop&q=80';
  };

  const fetchData = useCallback(() => {
    setIsLoading(true);
    Promise.all([
      fetch(`/api/products${searchQuery ? `?search=${searchQuery}` : ''}`).then(res => res.json()).catch(() => ({ status: 500 })),
      fetch('/api/customers').then(res => res.json()).catch(() => ({ status: 500 })),
      fetch('/api/vouchers').then(res => res.json()).catch(() => ({ status: 500 })),
      fetch('/api/settings').then(res => res.json()).catch(() => ({ status: 500 })),
      fetch('/api/discounts/active').then(res => res.json()).catch(() => ({ status: 500 }))
    ])
    .then(([prodData, custData, vouchData, settingData, discData]) => {
      if (prodData.status === 200) setProducts(prodData.data || []);
      if (custData.status === 200) setCustomers(custData.data || []);
      if (vouchData.status === 200) setVouchers(vouchData.data || []);
      
      // Load Pengaturan Toko
      if (settingData.status === 200 && settingData.data) {
        setSettings(settingData.data);
        if (settingData.data.payment_methods) {
          setPaymentMethod(settingData.data.payment_methods.split(',')[0].trim());
        }
      }
      
      // Load Promo Otomatis
      if (discData.status === 200) setAutoDiscounts(discData.data || []);
      
      setIsLoading(false);
    })
    .catch(err => {
      console.error(err);
      setIsLoading(false);
    });
  }, [searchQuery]);

  useEffect(() => {
    const delayDebounceFn = setTimeout(() => fetchData(), 300);
    return () => clearTimeout(delayDebounceFn);
  }, [fetchData]);

  const fetchShiftStatus = useCallback(() => {
    if (!requiresOpenShift) {
      setCashSession({ status: 'open' });
      setIsShiftLoading(false);
      return;
    }

    setIsShiftLoading(true);
    fetch(`/api/daily-cash/current?user_id=${user.id}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.status === 200) {
          setCashSession(data.data);
        } else {
          setCashSession(null);
        }
        setIsShiftLoading(false);
      })
      .catch((error) => {
        console.error(error);
        setCashSession(null);
        setIsShiftLoading(false);
      });
  }, [requiresOpenShift, user.id]);

  useEffect(() => {
    fetchShiftStatus();
  }, [fetchShiftStatus]);

  const addToCart = (product) => {
    if (product.stock <= 0) { setErrorData(`Maaf, stok ${product.product_name} habis!`); return; }
    setCart(prevCart => {
      const existingItem = prevCart.find(item => item.id === product.id);
      if (existingItem) {
        if (existingItem.qty >= product.stock) { setErrorData(`Stok maksimal ${product.stock}!`); return prevCart; }
        return prevCart.map(item => item.id === product.id ? { ...item, qty: item.qty + 1 } : item);
      }
      return [...prevCart, { ...product, qty: 1 }];
    });
  };

  const updateQty = (id, delta, maxStock) => {
    setCart(prevCart => prevCart.map(item => {
      if (item.id === id) {
        const newQty = item.qty + delta;
        if (newQty > maxStock) { setErrorData(`Stok maksimal ${maxStock}!`); return item; }
        return newQty > 0 ? { ...item, qty: newQty } : item;
      }
      return item;
    }).filter(item => item.qty > 0));
  };

  const removeFromCart = (id) => setCart(prevCart => prevCart.filter(item => item.id !== id));
  
  const clearCart = () => {
    if (window.confirm("Kosongkan keranjang?")) {
      setCart([]); setPaymentAmount(''); setSelectedCustomer(''); removePromo(); 
      if (settings.payment_methods) setPaymentMethod(settings.payment_methods.split(',')[0].trim());
      else setPaymentMethod('Cash');
    }
  };

  // ==========================================
  // KALKULATOR CERDAS (Subtotal + Pajak + Diskon)
  // ==========================================
  const subtotal = useMemo(() => cart.reduce((total, item) => total + (item.price_sell * item.qty), 0), [cart]);
  
  const voucherDiscountVal = useMemo(() => {
    if (!activePromo) return 0;
    let val = activePromo.discount_type === 'percent' ? subtotal * (parseFloat(activePromo.discount_value) / 100) : parseFloat(activePromo.discount_value);
    return Math.min(val, subtotal);
  }, [activePromo, subtotal]);

  const autoDiscountVal = useMemo(() => {
    let val = 0;
    const validDiscounts = autoDiscounts.filter(d => subtotal >= parseFloat(d.min_purchase || 0));
    if (validDiscounts.length > 0) {
      const best = validDiscounts.reduce((prev, curr) => {
        const prevVal = prev.type === 'percentage' ? (subtotal * prev.value / 100) : parseFloat(prev.value);
        const currVal = curr.type === 'percentage' ? (subtotal * curr.value / 100) : parseFloat(curr.value);
        return currVal > prevVal ? curr : prev;
      });
      val = best.type === 'percentage' ? (subtotal * best.value / 100) : parseFloat(best.value);
    }
    return val;
  }, [subtotal, autoDiscounts]);

  const totalDiscount = voucherDiscountVal + autoDiscountVal;
  const taxableAmount = Math.max(0, subtotal - totalDiscount);
  const taxRate = parseFloat(settings.tax_percentage || 0);
  const taxAmount = taxableAmount * (taxRate / 100);

  const grandTotal = Math.max(0, taxableAmount + taxAmount);
  
  const isCash = paymentMethod.toLowerCase() === 'cash' || paymentMethod.toLowerCase() === 'tunai';
  const paymentVal = isCash ? (parseFloat(paymentAmount) || 0) : grandTotal;
  const changeAmount = isCash ? (paymentVal - grandTotal) : 0;
  const isCanCheckout = cart.length > 0 && (isCash ? paymentVal >= grandTotal : true);

  // Auto isi nominal jika pakai QRIS/Transfer
  useEffect(() => {
    if (!isCash) setPaymentAmount(grandTotal.toString());
  }, [isCash, grandTotal]);

  const handleApplyPromo = () => {
    if (!promoCode) return;
    const voucher = vouchers.find(v => v.code === promoCode.toUpperCase());
    if (!voucher) return setPromoMessage({ type: 'error', text: 'Kupon tidak ditemukan!' });
    
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const validDate = new Date(voucher.valid_until); validDate.setHours(0, 0, 0, 0);

    if (voucher.status !== 'active' || validDate < today) return setPromoMessage({ type: 'error', text: 'Kupon kadaluarsa!' });
    if (subtotal < parseFloat(voucher.min_purchase)) return setPromoMessage({ type: 'error', text: `Min. belanja ${formatRupiah(voucher.min_purchase)}` });

    setActivePromo(voucher);
    setPromoMessage({ type: 'success', text: 'Kupon diterapkan!' });
  };

  const removePromo = () => { setActivePromo(null); setPromoCode(''); setPromoMessage({ type: '', text: '' }); };

  useEffect(() => {
    if (activePromo && subtotal < parseFloat(activePromo.min_purchase)) {
      removePromo(); setPromoMessage({ type: 'error', text: 'Kupon batal otomatis (min. belanja kurang).' });
    }
  }, [subtotal, activePromo]);

  const executeCheckout = async () => {
    if (requiresOpenShift && !cashSession) {
      setErrorData('Shift kasir belum dibuka. Silakan input modal di Kas Harian terlebih dahulu.');
      return;
    }

    setIsProcessing(true);
    setShowQRModal(false);

    const payloadCart = cart.map(item => ({ id: item.id, product_name: item.product_name, price: item.price_sell, qty: item.qty }));
    const payload = {
      user_id: user.id, customer_id: selectedCustomer || null,
      subtotal: subtotal, discount: totalDiscount, grand_total: grandTotal,
      payment_method: paymentMethod, payment_amount: paymentVal, change_amount: changeAmount,
      cart: payloadCart
    };

    try {
      const response = await fetch('/api/transactions/checkout', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
      });
      const result = await response.json();

      if (response.ok) {
        setSuccessData({
          message: result.message, receipt_no: result.receipt, change_amount: changeAmount, subtotal: subtotal,
          discount: totalDiscount, grand_total: grandTotal, payment_amount: paymentVal, payment_method: paymentMethod, 
          tax_amount: taxAmount, tax_rate: taxRate, cart: payloadCart, cashier_name: user.name
        });
        setCart([]); setPaymentAmount(''); setSelectedCustomer(''); removePromo(); 
        if (settings.payment_methods) setPaymentMethod(settings.payment_methods.split(',')[0].trim());
        else setPaymentMethod('Cash');
        fetchData(); 
      } else {
        setErrorData(`Gagal: ${result.message}`);
      }
    } catch {
      setErrorData("Terjadi kesalahan jaringan!");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCheckoutClick = () => {
    if (!isCanCheckout) return;
    if (paymentMethod.toLowerCase().includes('qris')) setShowQRModal(true);
    else executeCheckout();
  };

  const printReceipt = (data) => {
    const savedSettings = localStorage.getItem('ambajoss_printer');
    const localPrintSet = savedSettings ? JSON.parse(savedSettings) : { paperSize: '58mm', showLogo: true };
    const paperWidth = localPrintSet.paperSize === '58mm' ? '58mm' : '80mm';
    const fontSize = localPrintSet.paperSize === '58mm' ? '12px' : '14px';

    const storeName = settings.shop_name || 'TOKO AMBAJOSS';
    const storeLogo = settings.shop_logo || '';
    const storeAddress = settings.shop_address || '';
    const storePhone = settings.shop_phone || '';
    const footerText = settings.receipt_footer || 'Terima kasih!';
    const receiptDate = formatReceiptDateTime(data.created_at || new Date());
    const cashierName = data.cashier_name || user.name || '-';

    let itemsHtml = '';
    data.cart.forEach(item => { itemsHtml += `<div class="flex-between"><span>${item.product_name} x${item.qty}</span><span>${formatRupiah(item.price * item.qty)}</span></div>`; });

    const htmlContent = `
      <!DOCTYPE html><html><head><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>Preview Struk - ${data.receipt_no}</title>
      <style>
        body { font-family: 'Courier New', Courier, monospace; background: #f1f5f9; margin: 0; padding: 20px; display: flex; flex-direction: column; align-items: center; }
        .action-bar { width: 100%; max-width: 400px; text-align: center; margin-bottom: 20px; }
        .btn { padding: 12px 24px; border: none; border-radius: 8px; font-weight: bold; cursor: pointer; font-size: 16px; margin: 0 5px; box-shadow: 0 4px 6px rgba(0,0,0,0.1); }
        .btn-print { background: #4f46e5; color: white; } .btn-close { background: #ef4444; color: white; }
        #receipt-area { background: #fff; color: #000; width: 100%; max-width: 380px; padding: 24px; box-shadow: 0 10px 25px rgba(0,0,0,0.1); font-size: 15px; box-sizing: border-box; }
        .text-center { text-align: center; } .font-bold { font-weight: bold; } .border-b { border-bottom: 1px dashed #000; margin: 5px 0; padding-bottom: 5px; } .flex-between { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; } .flex-between span:last-child { text-align: right; } .mt-2 { margin-top: 10px; } .mb-2 { margin-bottom: 10px; }
        @media print { @page { margin: 0; size: ${paperWidth} auto; } body { background: #fff; padding: 0; margin: 0; display: block; } .action-bar { display: none !important; } #receipt-area { box-shadow: none; width: ${paperWidth}; max-width: ${paperWidth}; padding: 5px; margin: 0; font-size: ${fontSize}; } }
      </style></head><body>
        <div class="no-print action-bar"><button class="btn btn-print" onclick="window.print()">🖨️ Cetak Struk</button><button class="btn btn-close" onclick="window.close()">❌ Tutup</button></div>
        <div id="receipt-area">
          ${getReceiptHeaderMarkup({
            showLogo: localPrintSet.showLogo,
            storeLogo,
            storeName,
            storeAddress,
            storePhone,
          })}
          ${getReceiptMetaMarkup({
            dateText: receiptDate,
            cashierName,
          })}
          <div class="text-center font-bold text-[12px]">Nota: ${data.receipt_no}</div>
          <div class="border-b"></div>
          ${itemsHtml}
          <div class="border-b mt-2"></div>
          <div class="flex-between"><span>Subtotal</span><span>${formatRupiah(data.subtotal)}</span></div>
          ${data.discount > 0 ? `<div class="flex-between"><span>Diskon Promo</span><span>-${formatRupiah(data.discount)}</span></div>` : ''}
          ${data.tax_rate > 0 ? `<div class="flex-between"><span>PPN (${data.tax_rate}%)</span><span>+${formatRupiah(data.tax_amount)}</span></div>` : ''}
          <div class="border-b"></div>
          <div class="flex-between font-bold mt-1"><span>TOTAL</span><span>${formatRupiah(data.grand_total)}</span></div>
          <div class="flex-between text-[11px] mt-1"><span>Pembayaran</span><span>${data.payment_method}</span></div>
          ${data.payment_method.toLowerCase() === 'cash' || data.payment_method.toLowerCase() === 'tunai' ? `
            <div class="flex-between"><span>Tunai</span><span>${formatRupiah(data.payment_amount)}</span></div>
            <div class="flex-between"><span>Kembali</span><span>${formatRupiah(data.change_amount)}</span></div>
          ` : `<div class="flex-between font-bold text-[12px] mt-1"><span>STATUS</span><span>LUNAS</span></div>`}
          <div class="border-b mb-2 mt-2"></div>
          <div class="text-center mt-2"><div style="white-space: pre-line;">${footerText}</div></div>
        </div>
      </body></html>
    `;
    const printWindow = window.open('', '_blank'); printWindow.document.write(htmlContent); printWindow.document.close();
  };

  const paymentOptions = settings.payment_methods ? settings.payment_methods.split(',').map(s => s.trim()) : ['Cash', 'QRIS'];

  const getPaymentIcon = (opt) => {
    const text = opt.toLowerCase();
    if(text.includes('qris')) return <QrCode size={18} className="mb-1" />;
    if(text.includes('transfer') || text.includes('bca') || text.includes('mandiri')) return <Landmark size={18} className="mb-1" />;
    if(text.includes('cash') || text.includes('tunai')) return <Banknote size={18} className="mb-1" />;
    return <CreditCard size={18} className="mb-1" />;
  };

  if (isShiftLoading) {
    return (
      <div className="flex min-h-[420px] items-center justify-center rounded-3xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col items-center">
          <Loader2 size={40} className="mb-4 animate-spin text-indigo-500" />
          <p className="font-bold tracking-wide text-slate-500">Memeriksa status shift kasir...</p>
        </div>
      </div>
    );
  }

  if (requiresOpenShift && !cashSession) {
    return (
      <>
        <div className="mx-auto max-w-4xl">
          <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 bg-slate-50 p-6 md:p-8">
              <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full border border-amber-200 bg-amber-50 text-amber-500 shadow-inner">
                <Lock size={36} strokeWidth={2.5} />
              </div>
              <div className="mt-5 text-center">
                <h2 className="text-2xl font-display font-black tracking-tight text-slate-800">Transaksi Kasir Masih Terkunci</h2>
                <p className="mt-2 text-sm font-medium text-slate-500">
                  User selain admin wajib membuka shift lebih dulu di Kas Harian sebelum bisa bertransaksi.
                </p>
              </div>
            </div>

            <div className="grid gap-4 p-6 md:grid-cols-2 md:p-8">
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
                <p className="text-[11px] font-bold uppercase tracking-widest text-slate-400">Kasir Bertugas</p>
                <p className="mt-2 text-lg font-bold text-slate-800">{user.name}</p>
                <p className="mt-1 text-sm font-medium text-slate-500">Role: {user.role}</p>
              </div>
              <div className="rounded-2xl border border-indigo-100 bg-indigo-50 p-5">
                <p className="text-[11px] font-bold uppercase tracking-widest text-indigo-400">Langkah Wajib</p>
                <p className="mt-2 text-sm font-medium leading-relaxed text-indigo-700">
                  Masuk ke menu Kas Harian, input modal awal shift, lalu sistem kasir akan otomatis terbuka.
                </p>
              </div>
            </div>

            <div className="border-t border-slate-100 p-6 md:p-8">
              <button
                onClick={() => navigate('/daily-cash')}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-indigo-600 py-4 text-lg font-bold text-white shadow-lg shadow-indigo-500/30 transition-all hover:bg-indigo-700 active:scale-95"
              >
                <Wallet size={22} />
                <span>Buka Shift di Kas Harian</span>
              </button>
            </div>
          </div>
        </div>

        <AnimatePresence>
          {errorData && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
              <Motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} className="bg-white rounded-3xl shadow-2xl p-6 md:p-8 max-w-sm w-full text-center border border-slate-100">
                <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4"><AlertCircle size={32} className="text-red-500" strokeWidth={2.5} /></div>
                <h3 className="text-xl font-display font-bold text-slate-800 mb-2">Peringatan!</h3>
                <p className="text-slate-500 font-medium text-sm mb-6">{errorData}</p>
                <button onClick={() => setErrorData(null)} className="w-full py-3.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-2xl transition-all active:scale-95 text-sm">Mengerti</button>
              </Motion.div>
            </div>
          )}
        </AnimatePresence>
      </>
    );
  }

  return (
    <>
      <div className="flex min-h-0 flex-col gap-6 lg:h-[calc(100vh-6rem)] lg:flex-row relative z-0 max-w-[1600px] mx-auto">
        
        {/* PANEL KIRI: DAFTAR PRODUK */}
        <div className="flex-1 flex flex-col min-h-0 bg-transparent">
          <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm mb-6 shrink-0 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-2xl font-display font-black text-slate-800 tracking-tight">Pilih Menu</h2>
              <p className="text-sm font-medium text-slate-500">Klik produk untuk menambah ke keranjang.</p>
            </div>
            <div className="relative w-full max-w-xs hidden sm:block">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Cari menu..." className="bg-slate-50 border border-slate-200 text-slate-700 text-sm font-semibold rounded-2xl focus:bg-white focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 block w-full pl-11 p-3 transition-all outline-none" />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar pb-4">
            {isLoading ? (
              <div className="flex flex-col items-center justify-center h-full"><Loader2 size={40} className="text-indigo-500 animate-spin mb-4" /><p className="text-slate-500 font-bold tracking-wide animate-pulse">Menyiapkan hidangan...</p></div>
            ) : products.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4">
                {products.map((p, index) => {
                  const cartItem = cart.find(item => item.id === p.id);
                  const isOutOfStock = p.stock <= 0;
                  return (
                    <Motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: index * 0.03 }} key={p.id} onClick={() => !isOutOfStock && addToCart(p)} className={`bg-white rounded-3xl overflow-hidden border-2 transition-all duration-200 relative group flex flex-col ${isOutOfStock ? 'border-red-100 opacity-60 cursor-not-allowed' : 'border-slate-100 cursor-pointer hover:border-indigo-400 hover:shadow-xl hover:shadow-indigo-500/10 active:scale-95'}`}>
                      <div className="h-32 bg-slate-100 relative overflow-hidden"><img src={p.image || getDummyImage(p.category_name)} alt={p.product_name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500 ease-out" /><div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent"></div><div className="absolute bottom-2 left-2 right-2"><p className="text-white font-display font-black text-lg drop-shadow-md leading-none">{formatRupiah(p.price_sell)}</p></div>{isOutOfStock && <div className="absolute inset-0 flex items-center justify-center bg-white/50 backdrop-blur-sm"><span className="bg-red-500 text-white text-xs font-black px-3 py-1.5 rounded-full uppercase tracking-widest shadow-lg">HABIS</span></div>}</div>
                      <div className="p-3 flex-1 flex flex-col"><p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-0.5 line-clamp-1">{p.category_name}</p><h3 className="text-sm font-bold text-slate-800 leading-tight mb-2 flex-1 group-hover:text-indigo-600 transition-colors">{p.product_name}</h3><div className="flex justify-between items-center text-[11px] font-bold"><span className={`${p.stock > 10 ? 'text-emerald-500' : 'text-orange-500'}`}>Sisa: {p.stock}</span>{cartItem && <span className="bg-indigo-600 text-white px-2 py-0.5 rounded-md shadow-sm">{cartItem.qty} di keranjang</span>}</div></div>
                    </Motion.div>
                  );
                })}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-full bg-white rounded-3xl border border-slate-200 border-dashed"><PackageOpen size={48} className="text-slate-300 mb-4" /><h3 className="text-xl font-display font-bold text-slate-700">Menu Tidak Ditemukan</h3></div>
            )}
          </div>
        </div>

        {/* PANEL KANAN: KERANJANG (Diperlebar menjadi 480px, 540px, sampai 600px di layar lebar) */}
        <div className="w-full lg:w-[480px] xl:w-[540px] 2xl:w-[600px] min-h-0 bg-white rounded-3xl shadow-xl shadow-slate-200/50 border border-slate-200 flex flex-col shrink-0 z-10 overflow-visible lg:h-full lg:overflow-hidden">
          
          <div className="p-5 border-b border-slate-100 flex justify-between items-center bg-slate-50 shrink-0">
            <div className="flex items-center gap-3"><div className="p-2 bg-indigo-600 text-white rounded-xl shadow-md"><ShoppingCart size={20} /></div><h2 className="text-xl font-display font-black text-slate-800">Pesanan Baru</h2></div>
            {cart.length > 0 && <button onClick={clearCart} className="text-xs font-bold text-red-500 hover:text-red-700 hover:bg-red-50 px-3 py-1.5 rounded-lg transition-colors">Kosongkan</button>}
          </div>

          <div className="flex-1 overflow-visible p-4 lg:overflow-y-auto custom-scrollbar">
            <AnimatePresence>
              {cart.length > 0 ? (
                cart.map(item => (
                  <Motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20, scale: 0.9 }} key={item.id} className="flex flex-col p-4 mb-3 bg-white border border-slate-100 rounded-2xl shadow-sm group hover:border-indigo-200 transition-colors">
                    <div className="flex justify-between items-start mb-3">
                      <h4 className="font-bold text-slate-800 text-sm leading-tight pr-4">{item.product_name}</h4>
                      <button onClick={() => removeFromCart(item.id)} className="text-slate-300 hover:text-red-500 transition-colors shrink-0"><Trash2 size={18} /></button>
                    </div>
                    <div className="flex justify-between items-end">
                      <p className="font-display font-black text-indigo-600 text-lg">{formatRupiah(item.price_sell * item.qty)}</p>
                      <div className="flex items-center gap-3 bg-slate-50 p-1.5 rounded-xl border border-slate-200">
                        <button onClick={() => updateQty(item.id, -1, item.stock)} className="w-8 h-8 flex items-center justify-center bg-white text-slate-600 rounded-lg shadow-sm hover:text-indigo-600 border border-slate-100 active:scale-90"><Minus size={16} strokeWidth={3} /></button>
                        <span className="font-bold text-slate-800 text-sm w-5 text-center">{item.qty}</span>
                        <button onClick={() => updateQty(item.id, 1, item.stock)} className="w-8 h-8 flex items-center justify-center bg-white text-slate-600 rounded-lg shadow-sm hover:text-indigo-600 border border-slate-100 active:scale-90"><Plus size={16} strokeWidth={3} /></button>
                      </div>
                    </div>
                  </Motion.div>
                ))
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-slate-400 space-y-3 opacity-60"><ShoppingCart size={56} strokeWidth={1.5} /><p className="font-medium text-lg">Keranjang masih kosong</p></div>
              )}
            </AnimatePresence>
          </div>

          <div className="bg-slate-50 p-4 sm:p-6 border-t border-slate-200 shrink-0">
            
            <div className="mb-4">
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Ticket size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input type="text" value={promoCode} onChange={(e) => setPromoCode(e.target.value.toUpperCase())} disabled={activePromo !== null} placeholder="Kode Kupon Diskon" className="w-full pl-10 pr-3 py-3 bg-white border border-slate-200 text-slate-700 text-sm font-bold rounded-xl outline-none uppercase disabled:bg-slate-100 disabled:text-slate-400 transition-all shadow-sm" />
                </div>
                {!activePromo ? (
                  <button onClick={handleApplyPromo} className="px-5 bg-slate-800 hover:bg-slate-900 text-white font-bold text-sm rounded-xl transition-all active:scale-95 shrink-0 shadow-sm">Gunakan</button>
                ) : (
                  <button onClick={removePromo} className="px-5 bg-red-100 hover:bg-red-200 text-red-600 font-bold text-sm rounded-xl transition-all active:scale-95 shrink-0 shadow-sm">Batal</button>
                )}
              </div>
              {promoMessage.text && <p className={`text-xs font-bold mt-2 ml-1 ${promoMessage.type === 'error' ? 'text-red-500' : 'text-emerald-500'}`}>{promoMessage.text}</p>}
            </div>

            <div className="space-y-3 mb-6 text-sm font-medium text-slate-600 border-t border-slate-200 border-dashed pt-4">
              <div className="flex justify-between"><p>Subtotal</p><p className="font-bold text-slate-800">{formatRupiah(subtotal)}</p></div>
              
              {totalDiscount > 0 && (
                <div className="flex justify-between items-center text-emerald-600">
                  <p>Diskon Total {activePromo ? '(Kupon + Promo)' : '(Promo Otomatis)'}</p>
                  <p className="font-bold">- {formatRupiah(totalDiscount)}</p>
                </div>
              )}

              {taxRate > 0 && (
                <div className="flex justify-between items-center text-rose-500">
                  <p>Pajak PPN ({taxRate}%)</p>
                  <p className="font-bold">+ {formatRupiah(taxAmount)}</p>
                </div>
              )}

              <div className="flex justify-between pt-3 border-t border-slate-200 border-dashed mt-2"><p className="text-lg font-bold text-slate-800">TOTAL BAYAR</p><p className="text-3xl font-display font-black text-indigo-700 leading-none">{formatRupiah(grandTotal)}</p></div>
            </div>
            
            <div className="mb-5 bg-white p-1 rounded-xl border border-slate-200 flex flex-wrap shadow-sm">
              {paymentOptions.map(opt => (
                <button key={opt} onClick={() => setPaymentMethod(opt)} className={`flex-1 min-w-[45%] sm:min-w-[30%] flex flex-col items-center py-3 rounded-lg transition-all ${paymentMethod === opt ? 'bg-indigo-50 text-indigo-700 font-bold border border-indigo-200 shadow-sm' : 'text-slate-500 hover:bg-slate-50'}`}>
                  {getPaymentIcon(opt)}
                  <span className="text-[11px] uppercase tracking-wider line-clamp-1 px-1 text-center mt-1">{opt}</span>
                </button>
              ))}
            </div>

            <AnimatePresence mode="wait">
              {isCash ? (
                <Motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="mb-6 relative overflow-hidden">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none"><CreditCard size={22} className="text-emerald-500" /></div>
                  <input type="number" value={paymentAmount} onChange={(e) => setPaymentAmount(e.target.value)} min="0" placeholder="Uang Diterima (Rp)" className={`w-full pl-12 p-4 bg-white border-2 rounded-xl text-xl font-display font-black outline-none transition-all placeholder-slate-300 shadow-sm ${paymentVal > 0 && paymentVal < grandTotal ? 'border-red-400 text-red-600 focus:ring-4 focus:ring-red-500/10' : 'border-emerald-300 text-emerald-700 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10'}`} />
                  {paymentVal > 0 && <p className={`text-center mt-3 font-bold text-base ${changeAmount < 0 ? 'text-red-500' : 'text-emerald-600'}`}>{changeAmount < 0 ? `Uang kurang ${formatRupiah(Math.abs(changeAmount))}` : `Kembalian: ${formatRupiah(changeAmount)}`}</p>}
                </Motion.div>
              ) : (
                <Motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="mb-6 text-center bg-indigo-50 border border-indigo-100 rounded-xl p-4 overflow-hidden shadow-sm">
                  <p className="text-sm font-bold text-indigo-600 uppercase tracking-widest">Nominal Pas</p>
                  <p className="text-2xl font-display font-black text-indigo-800 mt-1">{formatRupiah(grandTotal)}</p>
                </Motion.div>
              )}
            </AnimatePresence>
            
            <button onClick={handleCheckoutClick} disabled={!isCanCheckout || isProcessing} className={`w-full flex items-center justify-center gap-2 py-4 rounded-2xl font-bold text-white transition-all shadow-lg text-lg sm:text-xl ${!isCanCheckout ? 'bg-slate-300 shadow-none cursor-not-allowed' : 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-500/30 active:scale-95'}`}>
              {isProcessing ? <Loader2 size={24} className="animate-spin" /> : paymentMethod.toLowerCase().includes('qris') ? <><QrCode size={24} /> TAMPILKAN QRIS</> : <><Receipt size={24} /> PROSES BAYAR</>}
            </button>
          </div>
        </div>
      </div>

      <style>{`.custom-scrollbar::-webkit-scrollbar { width: 6px; } .custom-scrollbar::-webkit-scrollbar-track { background: transparent; } .custom-scrollbar::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 10px; }`}</style>

      {/* MODAL QRIS */}
      <AnimatePresence>
        {showQRModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-md">
            <Motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} className="bg-white rounded-3xl shadow-2xl p-6 md:p-8 max-w-sm w-full text-center border border-slate-100">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-xl font-display font-bold text-slate-800">Scan QRIS</h3>
                <button onClick={() => setShowQRModal(false)} className="text-slate-400 hover:text-red-500"><X size={24} /></button>
              </div>
              <div className="bg-slate-50 p-6 rounded-2xl border-2 border-dashed border-slate-200 mb-6 flex justify-center items-center">
                <img src={`https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=AMBAJOSS-QRIS-PAYMENT-RP${grandTotal}`} alt="QRIS Dinamis" className="w-48 h-48 rounded-lg shadow-sm" />
              </div>
              <div className="mb-6">
                <p className="text-sm font-medium text-slate-500">Minta pelanggan scan kode di atas menggunakan M-Banking atau E-Wallet.</p>
                <p className="text-2xl font-display font-black text-indigo-600 mt-2">{formatRupiah(grandTotal)}</p>
              </div>
              <button onClick={executeCheckout} disabled={isProcessing} className="w-full py-4 bg-emerald-500 hover:bg-emerald-600 text-white font-bold rounded-2xl transition-all shadow-md shadow-emerald-500/30 active:scale-95 text-lg flex items-center justify-center gap-2">
                {isProcessing ? <Loader2 size={24} className="animate-spin" /> : <><CheckCircle2 size={24} /> Verifikasi Lunas</>}
              </button>
            </Motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL SUKSES */}
      <AnimatePresence>
        {successData && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-md">
            <Motion.div initial={{ opacity: 0, scale: 0.8, y: 30 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.8, y: 30 }} className="bg-white rounded-3xl shadow-2xl p-6 md:p-8 max-w-sm w-full text-center border border-slate-100 relative overflow-hidden">
              <div className="absolute top-0 left-0 w-full h-32 bg-gradient-to-b from-emerald-50 to-white pointer-events-none"></div>
              <div className="relative z-10">
                <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4 shadow-inner border border-emerald-200"><CheckCircle2 size={40} className="text-emerald-500" strokeWidth={2.5} /></div>
                <h3 className="text-2xl font-display font-black text-slate-800 tracking-tight mb-1">Transaksi Berhasil!</h3>
                <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">No. Nota: {successData.receipt_no}</p>
                <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-4 mb-6">
                  <p className="text-xs font-bold text-emerald-600 uppercase tracking-widest mb-1">Status Lunas - {successData.payment_method}</p>
                  <p className="text-3xl font-display font-black text-emerald-600">{formatRupiah(successData.grand_total)}</p>
                  {isCash && <p className="text-xs font-bold text-emerald-700 mt-2 bg-emerald-200/50 py-1 rounded-md">Kembalian: {formatRupiah(successData.change_amount)}</p>}
                </div>
                <div className="flex gap-3">
                  <button onClick={() => setSuccessData(null)} className="flex-1 py-3.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-2xl transition-all active:scale-95 text-sm">Pesanan Baru</button>
                  <button onClick={() => printReceipt(successData)} className="flex-1 py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-2xl transition-all shadow-md shadow-indigo-500/30 active:scale-95 text-sm flex items-center justify-center gap-2">
                    <Receipt size={16} /> Cetak Struk
                  </button>
                </div>
              </div>
            </Motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {errorData && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
            <Motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} className="bg-white rounded-3xl shadow-2xl p-6 md:p-8 max-w-sm w-full text-center border border-slate-100">
              <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4"><AlertCircle size={32} className="text-red-500" strokeWidth={2.5} /></div>
              <h3 className="text-xl font-display font-bold text-slate-800 mb-2">Peringatan!</h3>
              <p className="text-slate-500 font-medium text-sm mb-6">{errorData}</p>
              <button onClick={() => setErrorData(null)} className="w-full py-3.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-2xl transition-all active:scale-95 text-sm">Mengerti</button>
            </Motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
