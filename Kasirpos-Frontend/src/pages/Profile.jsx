import { useState, useRef } from 'react';
import { User, KeyRound, Save, Loader2, CheckCircle2, AlertCircle, Camera, ImagePlus } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function Profile() {
  const userStr = localStorage.getItem('ambajoss_user');
  const user = userStr ? JSON.parse(userStr) : { id: 1, name: '', username: '', role: 'admin', avatar: null };

  // Helper untuk menampilkan gambar dari server CI4 (Port 8080)
  const getServerImageUrl = (path) => {
    if (!path) return null;
    if (path.startsWith('data:image')) return path; 
    return `http://localhost:8080/${path}`;
  };

  const [formData, setFormData] = useState({
    name: user.name,
    username: user.username,
    password: '',
    role: user.role
  });

  const [profilePic, setProfilePic] = useState(getServerImageUrl(user.avatar));
  const [base64Data, setBase64Data] = useState(null); // Data murni buat dikirim
  const fileInputRef = useRef(null);

  const [isProcessing, setIsProcessing] = useState(false);
  const [successData, setSuccessData] = useState(null);
  const [errorData, setErrorData] = useState(null);

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        setErrorData("Ukuran foto terlalu besar! Maksimal 2MB.");
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setProfilePic(reader.result); // Buat nampilin di UI
        setBase64Data(reader.result); // Buat dikirim ke server
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsProcessing(true);

    const payload = { ...formData };
    if (base64Data) {
      payload.avatar = base64Data; // Sisipkan file fotonya
    }

    try {
      const response = await fetch(`/api/users/${user.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      
      const result = await response.json();
      
      if (response.ok) {
        setSuccessData("Profil & Foto berhasil disimpan ke Server!");
        
        // Update memori lokal dengan URL foto dari server
        const updatedUser = { ...user, name: formData.name, username: formData.username };
        if (result.avatar) updatedUser.avatar = result.avatar;
        
        localStorage.setItem('ambajoss_user', JSON.stringify(updatedUser));
        
        // Reset state password dan base64 biar bersih
        setFormData(prev => ({...prev, password: ''}));
        setBase64Data(null);
        
        // Sengaja reload halaman biar Topbar ikut ke-refresh fotonya
        setTimeout(() => window.location.reload(), 1500);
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
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} className="max-w-4xl mx-auto space-y-6 md:space-y-8 relative z-0 pb-10">
      
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 bg-white p-6 md:p-8 rounded-3xl border border-slate-200 shadow-sm relative overflow-hidden">
        <div className="z-10 relative">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2.5 bg-indigo-100 text-indigo-600 rounded-xl shadow-inner"><User size={24} strokeWidth={2.5} /></div>
            <h1 className="text-3xl md:text-4xl font-display font-extrabold text-slate-800 tracking-tight">Profil Saya</h1>
          </div>
          <p className="text-slate-500 font-medium ml-1">Atur informasi akun, keamanan password, dan foto profil Anda.</p>
        </div>
        <div className="absolute right-0 top-0 w-96 h-96 bg-gradient-to-br from-indigo-50 to-purple-50 rounded-full blur-3xl -mr-32 -mt-32 opacity-70 pointer-events-none"></div>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden flex flex-col md:flex-row">
        
        <div className="w-full md:w-1/3 bg-slate-50 p-8 flex flex-col items-center justify-center border-r border-slate-100">
          <input type="file" accept="image/*" ref={fileInputRef} onChange={handleImageChange} className="hidden" />

          <div onClick={() => fileInputRef.current.click()} className="relative group cursor-pointer" title="Klik untuk ganti foto">
            <div className="w-32 h-32 rounded-full bg-indigo-600 text-white flex items-center justify-center font-display font-black text-5xl shadow-xl border-4 border-white mb-4 overflow-hidden relative z-10">
              {profilePic ? (
                <img src={profilePic} alt="Profil" className="w-full h-full object-cover" />
              ) : (
                formData.name.charAt(0).toUpperCase()
              )}
            </div>
            <div className="absolute inset-0 bg-black/50 rounded-full flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity mb-4 z-20">
              <Camera className="text-white mb-1" size={28} />
              <span className="text-white text-[10px] font-bold tracking-widest uppercase">Ganti Foto</span>
            </div>
          </div>
          
          <button type="button" onClick={() => fileInputRef.current.click()} className="flex items-center gap-2 text-sm font-bold text-indigo-600 bg-indigo-100 hover:bg-indigo-200 px-4 py-2 rounded-xl transition-colors mb-2">
            <ImagePlus size={16} /> Pilih Foto
          </button>

          <h3 className="text-xl font-display font-bold text-slate-800 text-center mt-2">{formData.name}</h3>
          <span className="text-[10px] font-bold bg-indigo-100 text-indigo-700 px-3 py-1 rounded-full uppercase tracking-widest mt-2">{formData.role}</span>
        </div>

        <div className="flex-1 p-6 md:p-8">
          <form onSubmit={handleSubmit} className="space-y-5">
            <h3 className="text-lg font-bold text-slate-800 border-b border-slate-100 pb-3 mb-4 flex items-center gap-2"><User size={18} className="text-indigo-500" /> Informasi Dasar</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Nama Lengkap</label>
                <input type="text" name="name" value={formData.name} onChange={handleChange} required className="w-full bg-slate-50 focus:bg-white border border-slate-200 text-slate-800 rounded-xl p-3.5 outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 font-bold transition-all" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Username Login</label>
                <input type="text" name="username" value={formData.username} onChange={handleChange} required className="w-full bg-slate-50 focus:bg-white border border-slate-200 text-slate-800 rounded-xl p-3.5 outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 font-bold font-mono lowercase transition-all" />
              </div>
            </div>

            <h3 className="text-lg font-bold text-slate-800 border-b border-slate-100 pb-3 mb-4 mt-8 flex items-center gap-2"><KeyRound size={18} className="text-indigo-500" /> Keamanan Sandi</h3>
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Password Baru (Opsional)</label>
              <input type="password" name="password" value={formData.password} onChange={handleChange} placeholder="Kosongkan jika tidak ingin diubah..." className="w-full bg-slate-50 focus:bg-white border border-slate-200 text-slate-800 rounded-xl p-3.5 outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 font-medium transition-all" />
            </div>

            <div className="pt-6 border-t border-slate-100">
              <button type="submit" disabled={isProcessing} className="w-full sm:w-auto px-8 py-4 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-2xl transition-all shadow-md shadow-indigo-500/20 active:scale-95 flex items-center justify-center gap-2">
                {isProcessing ? <Loader2 size={20} className="animate-spin" /> : <Save size={20} />} Simpan Perubahan
              </button>
            </div>
          </form>
        </div>
      </div>

      <AnimatePresence>
        {successData && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
            <motion.div initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }} className="bg-white rounded-3xl p-8 max-w-sm w-full text-center shadow-2xl">
              <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4"><CheckCircle2 size={40} className="text-emerald-500" /></div>
              <h3 className="text-2xl font-bold text-slate-800 mb-2">Berhasil!</h3>
              <p className="text-slate-500 mb-6">{successData}</p>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {errorData && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
            <motion.div initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }} className="bg-white rounded-3xl p-8 max-w-sm w-full text-center shadow-2xl">
              <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4"><AlertCircle size={32} className="text-red-500" /></div>
              <h3 className="text-xl font-bold text-slate-800 mb-2">Gagal!</h3>
              <p className="text-slate-500 mb-6">{errorData}</p>
              <button onClick={() => setErrorData(null)} className="w-full py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl active:scale-95 transition-all">Mengerti</button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
