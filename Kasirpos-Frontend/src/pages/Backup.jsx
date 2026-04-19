import { useEffect, useState, useCallback } from 'react';
import { Database, DownloadCloud, ShieldCheck, Trash2, Loader2, HardDrive, FileText, CheckCircle2, AlertTriangle, PlusCircle, History } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function Backup() {
  const [backups, setBackups] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);
  
  const [successData, setSuccessData] = useState(null);
  const [errorData, setErrorData] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  const fetchBackups = useCallback(() => {
    setIsLoading(true);
    fetch('/api/backups')
      .then(res => res.json())
      .then(data => {
        if (data.status === 200) setBackups(data.data || []);
        setIsLoading(false);
      })
      .catch(err => {
        console.error("Gagal memuat list backup", err);
        setIsLoading(false);
      });
  }, []);

  useEffect(() => {
    fetchBackups();
  }, [fetchBackups]);

  // Fungsi Buat Backup Baru (Simpan ke Server)
  const handleCreateBackup = async () => {
    setIsProcessing(true);
    try {
      const response = await fetch('/api/backups', { method: 'POST' });
      const result = await response.json();
      
      if (response.ok) {
        setSuccessData(result.message);
        fetchBackups(); // Refresh daftar otomatis
      } else {
        setErrorData(`Gagal: ${result.message}`);
      }
    } catch (error) {
      setErrorData("Terjadi kesalahan saat memproses backup!");
    } finally {
      setIsProcessing(false);
    }
  };

  // Fungsi Download Backup dari Server ke HP/Laptop
  const handleDownload = async (filename) => {
    try {
      const response = await fetch(`/api/backups/download/${filename}`);
      if (!response.ok) throw new Error("File tidak ditemukan!");
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      link.parentNode.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      setErrorData(error.message);
    }
  };

  // Fungsi Hapus File Backup
  const executeDelete = async () => {
    if (!deleteConfirm) return;
    setIsProcessing(true);
    try {
      const response = await fetch(`/api/backups/${deleteConfirm}`, { method: 'DELETE' });
      const result = await response.json();
      
      if (response.ok) {
        setSuccessData("File backup berhasil dihapus!");
        fetchBackups();
      } else {
        setErrorData(`Gagal: ${result.message}`);
      }
    } catch (error) {
      setErrorData("Terjadi kesalahan saat menghapus file!");
    } finally {
      setIsProcessing(false);
      setDeleteConfirm(null);
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} className="max-w-6xl mx-auto space-y-6 md:space-y-8 relative z-0 pb-10">
      
      {/* Header Halaman */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 bg-white p-6 md:p-8 rounded-3xl border border-slate-200 shadow-sm relative overflow-hidden">
        <div className="z-10 relative">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2.5 bg-indigo-100 text-indigo-600 rounded-xl shadow-inner"><Database size={24} strokeWidth={2.5} /></div>
            <h1 className="text-3xl md:text-4xl font-display font-extrabold text-slate-800 tracking-tight">Arsip Database</h1>
          </div>
          <p className="text-slate-500 font-medium ml-1">Simpan dan kelola riwayat cadangan data toko Anda.</p>
        </div>
        
        <div className="z-10 relative w-full md:w-auto">
          <button onClick={handleCreateBackup} disabled={isProcessing} className="w-full sm:w-auto px-6 py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-2xl transition-all shadow-lg shadow-indigo-500/30 active:scale-95 flex items-center justify-center gap-2">
            {isProcessing ? <Loader2 size={20} className="animate-spin" /> : <PlusCircle size={20} strokeWidth={2.5} />}
            <span>Buat Backup Baru</span>
          </button>
        </div>
        <div className="absolute right-0 top-0 w-96 h-96 bg-gradient-to-br from-indigo-50 to-purple-50 rounded-full blur-3xl -mr-32 -mt-32 opacity-70 pointer-events-none"></div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Panel Info Kiri */}
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-slate-800 p-8 rounded-3xl border border-slate-700 shadow-xl relative overflow-hidden text-white">
            <div className="absolute -right-10 -bottom-10 w-48 h-48 bg-indigo-500/20 rounded-full blur-3xl"></div>
            <div className="w-14 h-14 bg-slate-700/50 rounded-2xl flex items-center justify-center mb-5 border border-slate-600"><ShieldCheck size={28} className="text-emerald-400" /></div>
            <h2 className="text-xl font-display font-bold mb-2">Penyimpanan Server</h2>
            <p className="text-slate-400 text-sm leading-relaxed mb-6">File yang Anda buat akan tersimpan aman di dalam server Termux. Anda bisa mengunduhnya ke perangkat lokal Anda kapan saja.</p>
            <div className="flex items-center gap-3 bg-slate-700/30 p-3 rounded-xl border border-slate-600/50">
              <HardDrive size={18} className="text-indigo-400" />
              <span className="text-xs font-bold text-slate-300 tracking-wider uppercase">Storage: WRITEPATH/backups</span>
            </div>
          </div>
        </div>

        {/* Tabel History Kanan */}
        <div className="lg:col-span-2 bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden flex flex-col min-h-[400px]">
          <div className="p-5 border-b border-slate-100 bg-slate-50 flex items-center gap-3">
            <History className="text-slate-400" size={20} />
            <h3 className="font-bold text-slate-700">Riwayat File Backup</h3>
          </div>
          
          <div className="flex-1 relative">
            {isLoading ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center"><Loader2 size={40} className="text-indigo-500 animate-spin mb-4" /><p className="text-slate-500 font-bold tracking-wide animate-pulse">Memuat arsip...</p></div>
            ) : backups.length > 0 ? (
              <div className="overflow-x-auto custom-scrollbar">
                <table className="w-full text-left border-collapse min-w-[500px]">
                  <thead>
                    <tr className="bg-white border-b border-slate-100">
                      <th className="p-4 font-bold text-xs uppercase tracking-widest text-slate-400">Nama File & Tanggal</th>
                      <th className="p-4 font-bold text-xs uppercase tracking-widest text-slate-400">Ukuran</th>
                      <th className="p-4 font-bold text-xs uppercase tracking-widest text-slate-400 text-center">Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {backups.map((b, index) => (
                      <motion.tr initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.05 }} key={b.filename} className="border-b border-slate-50 hover:bg-slate-50 transition-colors group">
                        <td className="p-4">
                          <div className="flex items-center gap-3">
                            <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-lg"><FileText size={20} /></div>
                            <div>
                              <p className="font-bold text-slate-800 text-sm leading-tight">{b.filename}</p>
                              <p className="text-xs font-medium text-slate-400 mt-0.5">{b.date}</p>
                            </div>
                          </div>
                        </td>
                        <td className="p-4 font-bold text-slate-600 text-sm">{b.size}</td>
                        <td className="p-4 text-center">
                          <div className="flex items-center justify-center gap-2">
                            <button onClick={() => handleDownload(b.filename)} className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors" title="Download ke HP"><DownloadCloud size={18} strokeWidth={2.5} /></button>
                            <button onClick={() => setDeleteConfirm(b.filename)} className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors" title="Hapus dari Server"><Trash2 size={18} strokeWidth={2.5} /></button>
                          </div>
                        </td>
                      </motion.tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-6">
                <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4 border border-slate-100 shadow-inner">
                  <Database size={32} className="text-slate-300" />
                </div>
                <h3 className="text-xl font-display font-bold text-slate-700 mb-1">Arsip Kosong</h3>
                <p className="text-slate-500 font-medium text-sm">Belum ada file backup yang tersimpan di server.</p>
              </div>
            )}
          </div>
        </div>
      </div>

      <style>{`.custom-scrollbar::-webkit-scrollbar { height: 6px; width: 6px; } .custom-scrollbar::-webkit-scrollbar-track { background: transparent; } .custom-scrollbar::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 10px; } .custom-scrollbar:hover::-webkit-scrollbar-thumb { background: #94a3b8; }`}</style>

      {/* MODAL KONFIRMASI HAPUS */}
      <AnimatePresence>
        {deleteConfirm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
            <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} className="bg-white rounded-3xl shadow-2xl p-6 md:p-8 max-w-sm w-full text-center border border-slate-100">
              <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-5 shadow-inner border border-red-200"><AlertTriangle size={36} className="text-red-500" strokeWidth={2.5} /></div>
              <h3 className="text-xl font-display font-bold text-slate-800 mb-2">Hapus Arsip?</h3>
              <p className="text-slate-500 font-medium text-sm mb-6 text-center break-all">Yakin ingin menghapus <br/><span className="font-bold text-slate-700">{deleteConfirm}</span> <br/>dari server?</p>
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

      {/* MODAL SUKSES & ERROR */}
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
              <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4"><AlertTriangle size={32} className="text-red-500" strokeWidth={2.5} /></div>
              <h3 className="text-xl font-display font-bold text-slate-800 mb-2">Terjadi Kesalahan!</h3>
              <p className="text-slate-500 font-medium text-sm mb-6">{errorData}</p>
              <button onClick={() => setErrorData(null)} className="w-full py-3.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-2xl transition-all active:scale-95 text-sm">Mengerti</button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
