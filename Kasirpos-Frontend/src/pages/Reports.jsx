import { useEffect, useMemo, useState, useCallback } from 'react';
import {
  Calendar,
  Download,
  FileSpreadsheet,
  FileText,
  Filter,
  Info,
  Loader2,
  Printer,
  Receipt,
  Search,
  Tags,
  TrendingUp,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { fetchAppSettings, readAppSettings } from '../lib/appSettings';

function formatDateForInput(date) {
  return date.toISOString().split('T')[0];
}

function formatRupiah(value) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(value || 0);
}

function formatDateTime(dateString) {
  const options = {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  };

  return new Date(dateString).toLocaleDateString('id-ID', options);
}

function isCashMethod(paymentMethod) {
  const normalized = String(paymentMethod || '').trim().toLowerCase();
  return normalized.includes('cash') || normalized.includes('tunai');
}

function recalculateSummary(transactions) {
  return transactions.reduce(
    (accumulator, transaction) => {
      const grandTotal = Number(transaction.grand_total) || 0;
      const discount = Number(transaction.discount) || 0;

      accumulator.total_revenue += grandTotal;
      accumulator.total_discount += discount;
      accumulator.total_transactions += 1;

      if (isCashMethod(transaction.payment_method)) {
        accumulator.cash_revenue += grandTotal;
      } else {
        accumulator.non_cash_revenue += grandTotal;
      }

      return accumulator;
    },
    {
      total_revenue: 0,
      cash_revenue: 0,
      non_cash_revenue: 0,
      total_transactions: 0,
      total_discount: 0,
    },
  );
}

function recalculatePaymentBreakdown(transactions) {
  const grouped = transactions.reduce((accumulator, transaction) => {
    const method = String(transaction.payment_method || 'Cash').trim() || 'Cash';

    if (!accumulator[method]) {
      accumulator[method] = {
        method,
        total: 0,
        count: 0,
      };
    }

    accumulator[method].total += Number(transaction.grand_total) || 0;
    accumulator[method].count += 1;
    return accumulator;
  }, {});

  return Object.values(grouped).sort((left, right) => right.total - left.total);
}

async function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

async function resolveLogoDataUrl(rawLogo) {
  if (!rawLogo) return null;
  if (rawLogo.startsWith('data:image')) return rawLogo;

  try {
    const response = await fetch(rawLogo);
    const blob = await response.blob();
    return await blobToDataUrl(blob);
  } catch (error) {
    console.error('Gagal memuat logo toko untuk export', error);
    return null;
  }
}

function getImageExtension(dataUrl) {
  if (dataUrl.includes('image/png')) return 'png';
  if (dataUrl.includes('image/jpeg') || dataUrl.includes('image/jpg')) return 'jpeg';
  if (dataUrl.includes('image/webp')) return 'png';
  return 'png';
}

function downloadBlob(blob, fileName) {
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(objectUrl);
}

export default function Reports() {
  const [reportData, setReportData] = useState({ transactions: [], summary: {}, payment_breakdown: [] });
  const [storeSettings, setStoreSettings] = useState(readAppSettings());
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [isExportingExcel, setIsExportingExcel] = useState(false);

  const today = new Date();
  const firstDay = new Date(today.getFullYear(), today.getMonth(), 1);

  const [startDate, setStartDate] = useState(formatDateForInput(firstDay));
  const [endDate, setEndDate] = useState(formatDateForInput(today));

  const fetchReports = useCallback(() => {
    setIsLoading(true);
    fetch(`/api/reports?start_date=${startDate}&end_date=${endDate}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.status === 200) {
          setReportData(data.data);
        }
        setIsLoading(false);
      })
      .catch((err) => {
        console.error('Gagal memuat laporan', err);
        setIsLoading(false);
      });
  }, [startDate, endDate]);

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  useEffect(() => {
    fetchAppSettings()
      .then((settings) => setStoreSettings(settings))
      .catch(() => setStoreSettings(readAppSettings()));
  }, []);

  const filteredTransactions = useMemo(
    () =>
      reportData.transactions.filter(
        (transaction) =>
          (transaction.receipt_no && transaction.receipt_no.toLowerCase().includes(searchQuery.toLowerCase())) ||
          (transaction.cashier_name && transaction.cashier_name.toLowerCase().includes(searchQuery.toLowerCase())) ||
          (transaction.customer_name && transaction.customer_name.toLowerCase().includes(searchQuery.toLowerCase())),
      ),
    [reportData.transactions, searchQuery],
  );

  const visibleSummary = useMemo(() => recalculateSummary(filteredTransactions), [filteredTransactions]);
  const visiblePaymentBreakdown = useMemo(
    () => recalculatePaymentBreakdown(filteredTransactions),
    [filteredTransactions],
  );

  const periodLabel = `${new Date(startDate).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })} s/d ${new Date(endDate).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })}`;

  const fileDateStamp = `${startDate}_${endDate}`;

  const handlePrint = () => {
    window.print();
  };

  const handleExportPdf = async () => {
    setIsExportingPdf(true);

    try {
      const [{ default: jsPDF }, { default: autoTable }] = await Promise.all([
        import('jspdf'),
        import('jspdf-autotable'),
      ]);

      const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
      const logoDataUrl = await resolveLogoDataUrl(storeSettings.shop_logo || '');
      let currentY = 40;

      if (logoDataUrl) {
        doc.addImage(logoDataUrl, getImageExtension(logoDataUrl), 40, currentY, 54, 54, undefined, 'FAST');
      }

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(18);
      doc.text(storeSettings.shop_name || 'AmbaJoss', 108, 58);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.setTextColor(100);
      doc.text('Laporan Penjualan', 108, 76);
      doc.text(`Periode: ${periodLabel}`, 108, 92);
      currentY = 120;

      doc.setDrawColor(226, 232, 240);
      doc.line(40, currentY, 802, currentY);
      currentY += 24;

      const summaryItems = [
        ['Total Pendapatan', formatRupiah(visibleSummary.total_revenue)],
        ['Penjualan Tunai', formatRupiah(visibleSummary.cash_revenue)],
        ['Penjualan Non-Tunai', formatRupiah(visibleSummary.non_cash_revenue)],
        ['Total Transaksi', `${visibleSummary.total_transactions} nota`],
        ['Total Diskon', formatRupiah(visibleSummary.total_discount)],
      ];

      summaryItems.forEach(([label, value], index) => {
        const row = Math.floor(index / 3);
        const column = index % 3;
        const cardX = 40 + column * 250;
        const cardY = currentY + row * 58;

        doc.setFillColor(248, 250, 252);
        doc.roundedRect(cardX, cardY, 230, 46, 10, 10, 'F');
        doc.setFontSize(9);
        doc.setTextColor(100);
        doc.text(label, cardX + 14, cardY + 18);
        doc.setFontSize(12);
        doc.setTextColor(15, 23, 42);
        doc.text(value, cardX + 14, cardY + 34);
      });

      currentY += 126;

      autoTable(doc, {
        startY: currentY,
        head: [[
          'Nota',
          'Waktu',
          'Kasir',
          'Pelanggan',
          'Metode',
          'Diskon',
          'Total',
        ]],
        body: filteredTransactions.map((transaction) => [
          transaction.receipt_no,
          formatDateTime(transaction.created_at),
          transaction.cashier_name || 'Admin',
          transaction.customer_name || 'Pelanggan Umum',
          transaction.payment_method,
          transaction.discount > 0 ? formatRupiah(transaction.discount) : '-',
          formatRupiah(transaction.grand_total),
        ]),
        theme: 'grid',
        styles: {
          fontSize: 8.5,
          cellPadding: 8,
          textColor: [51, 65, 85],
          lineColor: [226, 232, 240],
        },
        headStyles: {
          fillColor: [15, 23, 42],
          textColor: [255, 255, 255],
          fontStyle: 'bold',
        },
        alternateRowStyles: {
          fillColor: [248, 250, 252],
        },
        margin: { left: 40, right: 40 },
      });

      doc.save(`laporan-penjualan-${fileDateStamp}.pdf`);
    } catch (error) {
      console.error('Gagal export PDF', error);
      window.alert('Export PDF gagal diproses.');
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handleExportExcel = async () => {
    setIsExportingExcel(true);

    try {
      const { default: ExcelJS } = await import('exceljs');
      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet('Laporan Penjualan', {
        views: [{ state: 'frozen', ySplit: 8 }],
      });

      worksheet.columns = [
        { key: 'receipt_no', width: 20 },
        { key: 'created_at', width: 22 },
        { key: 'cashier_name', width: 20 },
        { key: 'customer_name', width: 24 },
        { key: 'payment_method', width: 18 },
        { key: 'payment_group', width: 16 },
        { key: 'discount', width: 16 },
        { key: 'grand_total', width: 18 },
      ];

      const logoDataUrl = await resolveLogoDataUrl(storeSettings.shop_logo || '');
      if (logoDataUrl) {
        const imageId = workbook.addImage({
          base64: logoDataUrl,
          extension: getImageExtension(logoDataUrl),
        });
        worksheet.addImage(imageId, {
          tl: { col: 0, row: 0 },
          ext: { width: 82, height: 82 },
        });
      }

      worksheet.mergeCells('C1:H1');
      worksheet.getCell('C1').value = storeSettings.shop_name || 'AmbaJoss';
      worksheet.getCell('C1').font = { bold: true, size: 18 };
      worksheet.getCell('C1').alignment = { vertical: 'middle' };

      worksheet.mergeCells('C2:H2');
      worksheet.getCell('C2').value = 'Laporan Penjualan';
      worksheet.getCell('C2').font = { size: 12, color: { argb: 'FF475569' } };

      worksheet.mergeCells('C3:H3');
      worksheet.getCell('C3').value = `Periode: ${periodLabel}`;
      worksheet.getCell('C3').font = { size: 11, color: { argb: 'FF64748B' } };

      const summaryStartRow = 5;
      const summaryRows = [
        ['Total Pendapatan', visibleSummary.total_revenue],
        ['Penjualan Tunai', visibleSummary.cash_revenue],
        ['Penjualan Non-Tunai', visibleSummary.non_cash_revenue],
        ['Total Transaksi', visibleSummary.total_transactions],
        ['Total Diskon', visibleSummary.total_discount],
      ];

      summaryRows.forEach(([label, value], index) => {
        const row = worksheet.getRow(summaryStartRow + index);
        row.getCell(1).value = label;
        row.getCell(1).font = { bold: true, color: { argb: 'FF334155' } };
        row.getCell(2).value = value;
        row.getCell(2).numFmt = typeof value === 'number' && label !== 'Total Transaksi' ? '[$Rp-421] #,##0' : '0';
        row.eachCell((cell) => {
          cell.fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFF8FAFC' },
          };
          cell.border = {
            top: { style: 'thin', color: { argb: 'FFE2E8F0' } },
            left: { style: 'thin', color: { argb: 'FFE2E8F0' } },
            bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
            right: { style: 'thin', color: { argb: 'FFE2E8F0' } },
          };
        });
      });

      const tableHeaderRow = 12;
      worksheet.getRow(tableHeaderRow).values = [
        'No. Nota',
        'Waktu',
        'Kasir',
        'Pelanggan',
        'Metode',
        'Kategori',
        'Diskon',
        'Total',
      ];

      worksheet.getRow(tableHeaderRow).eachCell((cell) => {
        cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FF0F172A' },
        };
        cell.alignment = { vertical: 'middle', horizontal: 'center' };
        cell.border = {
          top: { style: 'thin', color: { argb: 'FFE2E8F0' } },
          left: { style: 'thin', color: { argb: 'FFE2E8F0' } },
          bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
          right: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        };
      });

      filteredTransactions.forEach((transaction, index) => {
        const row = worksheet.getRow(tableHeaderRow + 1 + index);
        row.values = [
          transaction.receipt_no,
          formatDateTime(transaction.created_at),
          transaction.cashier_name || 'Admin',
          transaction.customer_name || 'Pelanggan Umum',
          transaction.payment_method,
          isCashMethod(transaction.payment_method) ? 'Tunai' : 'Non-Tunai',
          Number(transaction.discount) || 0,
          Number(transaction.grand_total) || 0,
        ];

        row.getCell(7).numFmt = '[$Rp-421] #,##0';
        row.getCell(8).numFmt = '[$Rp-421] #,##0';

        row.eachCell((cell) => {
          cell.border = {
            top: { style: 'thin', color: { argb: 'FFE2E8F0' } },
            left: { style: 'thin', color: { argb: 'FFE2E8F0' } },
            bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
            right: { style: 'thin', color: { argb: 'FFE2E8F0' } },
          };
        });
      });

      worksheet.getColumn(7).alignment = { horizontal: 'right' };
      worksheet.getColumn(8).alignment = { horizontal: 'right' };

      const buffer = await workbook.xlsx.writeBuffer();
      downloadBlob(
        new Blob([buffer], {
          type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        }),
        `laporan-penjualan-${fileDateStamp}.xlsx`,
      );
    } catch (error) {
      console.error('Gagal export Excel', error);
      window.alert('Export Excel gagal diproses.');
    } finally {
      setIsExportingExcel(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="max-w-7xl mx-auto space-y-6 md:space-y-8 relative z-0 pb-10"
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 bg-white p-6 md:p-8 rounded-3xl border border-slate-200 shadow-sm relative overflow-hidden print:hidden">
        <div className="z-10 relative">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2.5 bg-indigo-100 text-indigo-600 rounded-xl shadow-inner"><FileText size={24} strokeWidth={2.5} /></div>
            <h1 className="text-3xl md:text-4xl font-display font-extrabold text-slate-800 tracking-tight">Laporan Penjualan</h1>
          </div>
          <p className="text-slate-500 font-medium ml-1">Pantau performa transaksi kasir dan pendapatan tokomu.</p>
        </div>
        <div className="absolute right-0 top-0 w-96 h-96 bg-gradient-to-br from-indigo-50 to-purple-50 rounded-full blur-3xl -mr-32 -mt-32 opacity-70 pointer-events-none"></div>
      </div>

      <div className="bg-white p-4 md:p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col gap-4 print:hidden">
        <div className="flex flex-col xl:flex-row justify-between items-center gap-4">
          <div className="flex flex-col sm:flex-row items-center gap-3 w-full xl:w-auto">
            <div className="flex items-center gap-2 w-full sm:w-auto bg-slate-50 p-2 rounded-2xl border border-slate-200">
              <Calendar className="text-slate-400 ml-2" size={18} />
              <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="bg-transparent border-none outline-none text-sm font-bold text-slate-700 cursor-pointer p-1" />
              <span className="text-slate-400 font-medium px-1">s/d</span>
              <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="bg-transparent border-none outline-none text-sm font-bold text-slate-700 cursor-pointer p-1" />
            </div>
            <button onClick={fetchReports} className="w-full sm:w-auto px-5 py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-2xl transition-all shadow-md shadow-indigo-500/20 active:scale-95 flex items-center justify-center gap-2 text-sm">
              <Filter size={16} /> Filter Data
            </button>
          </div>

          <div className="flex items-center gap-3 w-full xl:w-auto">
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Cari nota / kasir..." className="bg-slate-50 border border-slate-200 text-slate-700 text-sm font-semibold rounded-2xl focus:bg-white focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 block w-full pl-11 p-3.5 transition-all outline-none" />
            </div>
            <button onClick={handlePrint} className="px-4 py-3.5 bg-slate-800 hover:bg-slate-900 text-white font-bold rounded-2xl transition-all shadow-md active:scale-95 flex items-center gap-2 text-sm shrink-0">
              <Printer size={16} /> Cetak
            </button>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <p className="text-sm text-slate-500">Export mengikuti periode tanggal dan hasil pencarian yang sedang aktif.</p>
          <div className="flex flex-col sm:flex-row gap-3">
            <button
              onClick={handleExportPdf}
              disabled={isExportingPdf || !filteredTransactions.length}
              className="inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isExportingPdf ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
              Export PDF
            </button>
            <button
              onClick={handleExportExcel}
              disabled={isExportingExcel || !filteredTransactions.length}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isExportingExcel ? <Loader2 size={16} className="animate-spin" /> : <FileSpreadsheet size={16} />}
              Export Excel
            </button>
          </div>
        </div>
      </div>

      <div className="hidden print:block text-center mb-8 border-b-2 border-black pb-4">
        <h1 className="text-2xl font-bold">LAPORAN PENJUALAN AMBAJOSS</h1>
        <p className="text-sm">Periode: {periodLabel}</p>
      </div>

      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-24 print:hidden">
          <Loader2 size={48} className="text-indigo-600 animate-spin mb-4" />
          <p className="text-slate-500 font-bold tracking-widest uppercase animate-pulse">Menyiapkan Laporan...</p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 md:gap-6">
            <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex items-center gap-5 relative overflow-hidden group print:border-black">
              <div className="absolute -right-4 -bottom-4 opacity-5 group-hover:scale-110 transition-transform"><TrendingUp size={100} /></div>
              <div className="w-14 h-14 bg-emerald-100 text-emerald-600 rounded-2xl flex items-center justify-center shrink-0 z-10"><TrendingUp size={28} /></div>
              <div className="z-10">
                <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Total Pendapatan</p>
                <h3 className="text-2xl font-display font-black text-emerald-600">{formatRupiah(visibleSummary.total_revenue)}</h3>
              </div>
            </div>

            <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex items-center gap-5 relative overflow-hidden group print:border-black">
              <div className="absolute -right-4 -bottom-4 opacity-5 group-hover:scale-110 transition-transform"><Receipt size={100} /></div>
              <div className="w-14 h-14 bg-indigo-100 text-indigo-600 rounded-2xl flex items-center justify-center shrink-0 z-10"><Receipt size={28} /></div>
              <div className="z-10">
                <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Penjualan Tunai</p>
                <h3 className="text-2xl font-display font-black text-indigo-600">{formatRupiah(visibleSummary.cash_revenue)}</h3>
              </div>
            </div>

            <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex items-center gap-5 relative overflow-hidden group print:border-black">
              <div className="absolute -right-4 -bottom-4 opacity-5 group-hover:scale-110 transition-transform"><Tags size={100} /></div>
              <div className="w-14 h-14 bg-orange-100 text-orange-600 rounded-2xl flex items-center justify-center shrink-0 z-10"><Tags size={28} /></div>
              <div className="z-10">
                <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Penjualan Non-Tunai</p>
                <h3 className="text-2xl font-display font-black text-orange-600">{formatRupiah(visibleSummary.non_cash_revenue)}</h3>
              </div>
            </div>

            <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex items-center gap-5 relative overflow-hidden group print:border-black">
              <div className="absolute -right-4 -bottom-4 opacity-5 group-hover:scale-110 transition-transform"><Receipt size={100} /></div>
              <div className="w-14 h-14 bg-slate-100 text-slate-700 rounded-2xl flex items-center justify-center shrink-0 z-10"><Receipt size={28} /></div>
              <div className="z-10">
                <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Total Transaksi</p>
                <h3 className="text-2xl font-display font-black text-slate-800">{visibleSummary.total_transactions} <span className="text-sm text-slate-400">Nota</span></h3>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1.3fr_1fr]">
            <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm print:border-black">
              <div className="mb-4 flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-slate-400">Ringkasan Periode</p>
                  <h3 className="mt-1 text-lg font-bold text-slate-800">Komposisi penjualan & diskon</h3>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-[11px] font-bold uppercase tracking-widest text-slate-400">Total Diskon</p>
                  <p className="mt-1 text-lg font-display font-black text-orange-600">{formatRupiah(visibleSummary.total_discount)}</p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-[11px] font-bold uppercase tracking-widest text-slate-400">Rata-rata Nota</p>
                  <p className="mt-1 text-lg font-display font-black text-slate-800">
                    {formatRupiah(
                      visibleSummary.total_transactions
                        ? visibleSummary.total_revenue / visibleSummary.total_transactions
                        : 0,
                    )}
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-[11px] font-bold uppercase tracking-widest text-slate-400">Porsi Tunai</p>
                  <p className="mt-1 text-lg font-display font-black text-slate-800">
                    {visibleSummary.total_revenue
                      ? `${Math.round((visibleSummary.cash_revenue / visibleSummary.total_revenue) * 100)}%`
                      : '0%'}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm print:border-black">
              <p className="text-xs font-bold uppercase tracking-widest text-slate-400">Metode Pembayaran</p>
              <h3 className="mt-1 text-lg font-bold text-slate-800">Breakdown per metode</h3>
              <div className="mt-4 space-y-3">
                {visiblePaymentBreakdown.length ? (
                  visiblePaymentBreakdown.map((item) => (
                    <div key={item.method} className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                      <div>
                        <p className="text-sm font-semibold text-slate-800">{item.method}</p>
                        <p className="text-xs text-slate-500">{item.count} transaksi</p>
                      </div>
                      <p className="text-sm font-display font-black text-slate-800">{formatRupiah(item.total)}</p>
                    </div>
                  ))
                ) : (
                  <div className="rounded-2xl border border-dashed border-slate-200 px-4 py-6 text-center text-sm text-slate-500">
                    Belum ada data metode pembayaran.
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden relative print:border-none print:shadow-none">
            {filteredTransactions.length > 0 ? (
              <div className="overflow-x-auto custom-scrollbar">
                <table className="w-full text-left border-collapse min-w-[980px]">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-100 print:bg-transparent print:border-black">
                      <th className="p-5 font-bold text-xs uppercase tracking-widest text-slate-400 print:text-black">No. Nota & Waktu</th>
                      <th className="p-5 font-bold text-xs uppercase tracking-widest text-slate-400 print:text-black">Kasir</th>
                      <th className="p-5 font-bold text-xs uppercase tracking-widest text-slate-400 print:text-black">Pelanggan</th>
                      <th className="p-5 font-bold text-xs uppercase tracking-widest text-slate-400 print:text-black">Metode</th>
                      <th className="p-5 font-bold text-xs uppercase tracking-widest text-slate-400 print:text-black">Kategori</th>
                      <th className="p-5 font-bold text-xs uppercase tracking-widest text-slate-400 text-right print:text-black">Diskon</th>
                      <th className="p-5 font-bold text-xs uppercase tracking-widest text-slate-400 text-right print:text-black">Total (Rp)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredTransactions.map((transaction, index) => (
                      <motion.tr
                        initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.02 }}
                        key={transaction.id} className="border-b border-slate-100 hover:bg-slate-50/50 transition-colors print:border-gray-300"
                      >
                        <td className="p-5">
                          <p className="font-display font-bold text-indigo-600 print:text-black">{transaction.receipt_no}</p>
                          <p className="text-xs font-medium text-slate-400 mt-1">{formatDateTime(transaction.created_at)}</p>
                        </td>
                        <td className="p-5 font-bold text-slate-700 text-sm">{transaction.cashier_name || 'Admin'}</td>
                        <td className="p-5 text-sm font-medium text-slate-600">{transaction.customer_name || 'Pelanggan Umum'}</td>
                        <td className="p-5">
                          <span className={`px-3 py-1 rounded-lg text-xs font-bold border ${isCashMethod(transaction.payment_method) ? 'bg-slate-100 text-slate-600 border-slate-200' : 'bg-indigo-50 text-indigo-600 border-indigo-200'}`}>
                            {transaction.payment_method}
                          </span>
                        </td>
                        <td className="p-5">
                          <span className={`px-3 py-1 rounded-lg text-xs font-bold border ${isCashMethod(transaction.payment_method) ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-cyan-50 text-cyan-700 border-cyan-200'}`}>
                            {isCashMethod(transaction.payment_method) ? 'Tunai' : 'Non-Tunai'}
                          </span>
                        </td>
                        <td className="p-5 text-right font-medium text-orange-500 text-sm">
                          {transaction.discount > 0 ? `-${formatRupiah(transaction.discount)}` : '-'}
                        </td>
                        <td className="p-5 text-right">
                          <p className="font-display font-black text-slate-800 text-lg">{formatRupiah(transaction.grand_total)}</p>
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
                <h3 className="text-xl font-display font-bold text-slate-700 mb-1">Data Tidak Ditemukan</h3>
                <p className="text-slate-500 font-medium">Belum ada transaksi pada periode tanggal ini.</p>
              </div>
            )}
          </div>
        </>
      )}

      <style>{`
        @media print {
          body * { visibility: hidden; }
          .max-w-7xl, .max-w-7xl * { visibility: visible; }
          .max-w-7xl { position: absolute; left: 0; top: 0; width: 100%; padding: 0; margin: 0; }
          .print\\:hidden { display: none !important; }
        }
        .custom-scrollbar::-webkit-scrollbar { height: 6px; width: 6px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 10px; }
      `}</style>
    </motion.div>
  );
}
