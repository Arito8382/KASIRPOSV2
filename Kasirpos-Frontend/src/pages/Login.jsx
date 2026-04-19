import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Store, Lock, User, ArrowRight, Loader2 } from 'lucide-react';
import { motion } from 'framer-motion';

export default function Login() {
  const [formData, setFormData] = useState({ username: '', password: '' });
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      const result = await res.json();

      if (res.ok) {
        // Simpan data user (termasuk role) ke brankas browser (localStorage)
        localStorage.setItem('ambajoss_user', JSON.stringify(result.data));
        
        // Arahkan sesuai jabatan
        if (result.data.role === 'admin') {
          navigate('/'); // Admin ke Dashboard
        } else {
          navigate('/transactions'); // Kasir langsung ke Transaksi
        }
      } else {
        setError(result.message || 'Username atau password salah!');
      }
    } catch (err) {
      setError('Terjadi kesalahan jaringan. Pastikan server CI4 menyala!');
    } finally {
      setIsLoading(false);
    }
  };

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8 relative overflow-hidden">
      {/* Dekorasi Background */}
      <div className="absolute top-[-10%] left-[-10%] w-96 h-96 bg-indigo-500/20 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-96 h-96 bg-emerald-500/20 rounded-full blur-3xl pointer-events-none"></div>

      <motion.div 
        initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}
        className="sm:mx-auto sm:w-full sm:max-w-md relative z-10"
      >
        <div className="flex justify-center items-center gap-3 mb-8">
          <div className="p-3 bg-indigo-600 text-white rounded-2xl shadow-lg shadow-indigo-500/30">
            <Store size={36} strokeWidth={2.5} />
          </div>
          <h2 className="text-4xl font-display font-black text-slate-800 tracking-tight">
            AMBA<span className="text-indigo-600">JOSS</span>
          </h2>
        </div>

        <div className="bg-white/80 backdrop-blur-xl py-10 px-6 sm:px-10 shadow-2xl rounded-3xl border border-white">
          <div className="mb-8 text-center">
            <h3 className="text-xl font-display font-bold text-slate-800">Masuk ke Sistem</h3>
            <p className="text-sm text-slate-500 font-medium mt-1">Silakan masukkan kredensial kasir atau admin Anda.</p>
          </div>

          <form className="space-y-6" onSubmit={handleSubmit}>
            {error && (
              <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="bg-red-50 text-red-600 text-sm font-bold p-4 rounded-2xl border border-red-100 text-center flex items-center justify-center gap-2">
                <Lock size={16} /> {error}
              </motion.div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Username</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
                  <User size={18} />
                </div>
                <input type="text" name="username" value={formData.username} onChange={handleChange} required className="block w-full pl-11 p-3.5 bg-slate-50 border border-slate-200 text-slate-800 font-semibold rounded-2xl focus:bg-white focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 outline-none transition-all" placeholder="Masukkan username..." />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Password</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
                  <Lock size={18} />
                </div>
                <input type="password" name="password" value={formData.password} onChange={handleChange} required className="block w-full pl-11 p-3.5 bg-slate-50 border border-slate-200 text-slate-800 font-bold rounded-2xl focus:bg-white focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 outline-none transition-all" placeholder="••••••••" />
              </div>
            </div>

            <button type="submit" disabled={isLoading} className="w-full flex items-center justify-center gap-2 py-4 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-2xl transition-all shadow-lg shadow-indigo-500/30 active:scale-95">
              {isLoading ? <Loader2 size={20} className="animate-spin" /> : (
                <><span>Masuk Sekarang</span> <ArrowRight size={20} strokeWidth={2.5} /></>
              )}
            </button>
          </form>
        </div>
        
        <p className="text-center text-xs font-bold text-slate-400 mt-8 uppercase tracking-widest">
          © 2026 rtechdeveloper POS System
        </p>
      </motion.div>
    </div>
  );
}

