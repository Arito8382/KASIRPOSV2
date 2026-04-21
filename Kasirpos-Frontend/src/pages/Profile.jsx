import { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  ImagePlus,
  KeyRound,
  Loader2,
  Lock,
  Save,
  ShieldCheck,
  User,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

function safeParseUser() {
  try {
    const userStr = localStorage.getItem('ambajoss_user');
    return userStr
      ? JSON.parse(userStr)
      : { id: 1, name: '', username: '', role: 'admin', avatar: null };
  } catch {
    return { id: 1, name: '', username: '', role: 'admin', avatar: null };
  }
}

function getServerImageUrl(path) {
  if (!path) return null;
  if (path.startsWith('data:image')) return path;
  return `http://localhost:8080/${path}`;
}

export default function Profile() {
  const user = safeParseUser();
  const initialProfileImage = getServerImageUrl(user.avatar);

  const [formData, setFormData] = useState({
    name: user.name,
    username: user.username,
    password: '',
    role: user.role,
  });
  const [profilePic, setProfilePic] = useState(initialProfileImage);
  const [base64Data, setBase64Data] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [successData, setSuccessData] = useState(null);
  const [errorData, setErrorData] = useState(null);

  const fileInputRef = useRef(null);

  const hasChanges = useMemo(
    () =>
      formData.name !== user.name ||
      formData.username !== user.username ||
      formData.password.trim() !== '' ||
      Boolean(base64Data),
    [base64Data, formData.name, formData.password, formData.username, user.name, user.username],
  );

  const passwordHint = useMemo(() => {
    if (!formData.password) return 'Kosongkan jika tidak ingin mengganti password.';
    if (formData.password.length < 6) return 'Gunakan minimal 6 karakter agar lebih aman.';
    return 'Password baru siap disimpan.';
  }, [formData.password]);

  const handleChange = (event) => {
    setFormData((prev) => ({
      ...prev,
      [event.target.name]: event.target.value,
    }));
  };

  const handleImageChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      setErrorData('Ukuran foto terlalu besar. Maksimal 2MB.');
      return;
    }

    setErrorData(null);

    const reader = new FileReader();
    reader.onloadend = () => {
      setProfilePic(reader.result);
      setBase64Data(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setIsProcessing(true);
    setErrorData(null);

    const payload = { ...formData };
    if (base64Data) {
      payload.avatar = base64Data;
    }

    try {
      const response = await fetch(`/api/users/${user.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const result = await response.json();

      if (response.ok) {
        const updatedUser = {
          ...user,
          name: formData.name,
          username: formData.username,
          avatar: result.avatar || user.avatar,
        };

        localStorage.setItem('ambajoss_user', JSON.stringify(updatedUser));
        setSuccessData('Profil berhasil diperbarui. Tampilan akan menyegarkan data akun.');
        setFormData((prev) => ({ ...prev, password: '' }));
        setBase64Data(null);

        setTimeout(() => {
          window.location.reload();
        }, 1400);
      } else {
        setErrorData(`Gagal: ${result.message}`);
      }
    } catch {
      setErrorData('Terjadi kesalahan jaringan saat menyimpan profil.');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="mx-auto max-w-6xl space-y-6 pb-10"
    >
      <section className="relative overflow-hidden rounded-[2rem] border border-white/70 bg-white/90 p-6 shadow-[0_28px_70px_-40px_rgba(15,23,42,0.24)] backdrop-blur md:p-8">
        <div className="absolute inset-y-0 right-0 hidden w-1/2 bg-[radial-gradient(circle_at_top_right,_rgba(14,165,233,0.12),_transparent_45%),radial-gradient(circle_at_bottom_right,_rgba(16,185,129,0.10),_transparent_35%)] lg:block" />

        <div className="relative grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_320px] lg:items-end">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-500">
              <ShieldCheck size={14} className="text-emerald-600" />
              Akun & keamanan
            </div>

            <div>
              <h1 className="text-3xl font-black tracking-[-0.04em] text-slate-900 md:text-4xl">
                Profil saya
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500 md:text-[15px]">
                Rapikan identitas akun, ganti avatar, dan perbarui password dari satu panel yang lebih ringkas.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">Role</p>
                <p className="mt-1 text-sm font-semibold capitalize text-slate-900">{formData.role}</p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">Status Edit</p>
                <p className="mt-1 text-sm font-semibold text-slate-900">{hasChanges ? 'Ada perubahan belum disimpan' : 'Semua perubahan sudah sinkron'}</p>
              </div>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-1">
            <div className="rounded-3xl border border-slate-200 bg-slate-950 p-5 text-white">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">Nama akun</p>
              <p className="mt-3 text-xl font-bold tracking-[-0.03em]">{formData.name || 'Belum diisi'}</p>
            </div>
            <div className="rounded-3xl border border-slate-200 bg-white p-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">Username</p>
              <p className="mt-3 text-sm font-bold lowercase text-slate-900">{formData.username || '-'}</p>
            </div>
            <div className="rounded-3xl border border-slate-200 bg-white p-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">Avatar</p>
              <p className="mt-3 text-sm font-bold text-slate-900">{base64Data ? 'Siap diperbarui' : 'Menggunakan avatar aktif'}</p>
            </div>
          </div>
        </div>
      </section>

      <section className="grid gap-6 xl:grid-cols-[320px_minmax(0,1fr)]">
        <aside className="rounded-[2rem] border border-white/70 bg-white/90 p-6 shadow-[0_28px_70px_-40px_rgba(15,23,42,0.24)] backdrop-blur md:p-7">
          <input
            type="file"
            accept="image/*"
            ref={fileInputRef}
            onChange={handleImageChange}
            className="hidden"
          />

          <div className="flex flex-col items-center text-center">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="group relative"
              title="Ganti foto profil"
            >
              <div className="flex h-32 w-32 items-center justify-center overflow-hidden rounded-full border-4 border-white bg-slate-900 text-4xl font-black text-white shadow-[0_20px_50px_-26px_rgba(15,23,42,0.45)]">
                {profilePic ? (
                  <img src={profilePic} alt="Profil" className="h-full w-full object-cover" />
                ) : (
                  formData.name.charAt(0).toUpperCase()
                )}
              </div>
              <div className="absolute inset-0 flex items-center justify-center rounded-full bg-slate-950/55 opacity-0 transition group-hover:opacity-100">
                <Camera size={24} className="text-white" />
              </div>
            </button>

            <h2 className="mt-5 text-2xl font-bold tracking-[-0.04em] text-slate-900">{formData.name}</h2>
            <p className="mt-1 text-sm lowercase text-slate-500">@{formData.username}</p>
            <span className="mt-3 rounded-full bg-slate-100 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-600">
              {formData.role}
            </span>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="mt-6 inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-white"
            >
              <ImagePlus size={16} />
              Pilih foto baru
            </button>

            <div className="mt-6 w-full rounded-2xl bg-slate-50 px-4 py-4 text-left">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">Catatan</p>
              <p className="mt-2 text-sm leading-6 text-slate-500">
                Gunakan foto persegi dengan ukuran maksimal 2MB agar hasil avatar tetap tajam dan ringan saat dimuat.
              </p>
            </div>
          </div>
        </aside>

        <div className="rounded-[2rem] border border-white/70 bg-white/90 p-6 shadow-[0_28px_70px_-40px_rgba(15,23,42,0.24)] backdrop-blur md:p-7">
          <form onSubmit={handleSubmit} className="space-y-8">
            <section>
              <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-sky-50 text-sky-700">
                  <User size={18} />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900">Informasi dasar</h3>
                  <p className="text-sm text-slate-500">Identitas utama yang dipakai di dashboard dan sistem POS.</p>
                </div>
              </div>

              <div className="mt-5 grid gap-5 md:grid-cols-2">
                <div>
                  <label className="mb-2 block text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">
                    Nama lengkap
                  </label>
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    required
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-slate-900 outline-none transition focus:border-sky-400 focus:bg-white focus:ring-4 focus:ring-sky-500/10"
                  />
                </div>
                <div>
                  <label className="mb-2 block text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">
                    Username login
                  </label>
                  <input
                    type="text"
                    name="username"
                    value={formData.username}
                    onChange={handleChange}
                    required
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3.5 font-mono lowercase text-slate-900 outline-none transition focus:border-sky-400 focus:bg-white focus:ring-4 focus:ring-sky-500/10"
                  />
                </div>
                <div>
                  <label className="mb-2 block text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">
                    Role akun
                  </label>
                  <div className="flex min-h-[54px] items-center rounded-2xl border border-slate-200 bg-slate-50 px-4 text-sm font-semibold capitalize text-slate-600">
                    {formData.role}
                  </div>
                </div>
                <div>
                  <label className="mb-2 block text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">
                    Status perubahan
                  </label>
                  <div className="flex min-h-[54px] items-center rounded-2xl border border-slate-200 bg-slate-50 px-4 text-sm font-semibold text-slate-600">
                    {hasChanges ? 'Siap disimpan ke server' : 'Belum ada perubahan'}
                  </div>
                </div>
              </div>
            </section>

            <section>
              <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
                  <KeyRound size={18} />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900">Keamanan akun</h3>
                  <p className="text-sm text-slate-500">Ganti password hanya saat memang diperlukan.</p>
                </div>
              </div>

              <div className="mt-5 space-y-3">
                <div>
                  <label className="mb-2 block text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">
                    Password baru
                  </label>
                  <div className="relative">
                    <Lock size={17} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="password"
                      name="password"
                      value={formData.password}
                      onChange={handleChange}
                      placeholder="Kosongkan jika tidak ingin diubah"
                      className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-3.5 pl-11 pr-4 text-slate-900 outline-none transition focus:border-emerald-400 focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
                    />
                  </div>
                </div>

                <div className="rounded-2xl bg-slate-50 px-4 py-3 text-sm text-slate-500">
                  {passwordHint}
                </div>
              </div>
            </section>

            <div className="flex flex-col gap-3 border-t border-slate-100 pt-6 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-slate-500">
                Simpan hanya ketika data profil dan avatar sudah sesuai.
              </p>

              <button
                type="submit"
                disabled={isProcessing || !hasChanges}
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-slate-900 px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-300"
              >
                {isProcessing ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />}
                Simpan perubahan
              </button>
            </div>
          </form>
        </div>
      </section>

      <AnimatePresence>
        {successData && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.92 }}
              className="w-full max-w-sm rounded-[2rem] bg-white p-8 text-center shadow-[0_30px_80px_-30px_rgba(15,23,42,0.42)]"
            >
              <div className="mx-auto mb-4 flex h-18 w-18 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                <CheckCircle2 size={34} />
              </div>
              <h3 className="text-2xl font-bold text-slate-900">Berhasil</h3>
              <p className="mt-2 text-sm leading-6 text-slate-500">{successData}</p>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {errorData && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.92 }}
              className="w-full max-w-sm rounded-[2rem] bg-white p-8 text-center shadow-[0_30px_80px_-30px_rgba(15,23,42,0.42)]"
            >
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-rose-100 text-rose-600">
                <AlertCircle size={30} />
              </div>
              <h3 className="text-xl font-bold text-slate-900">Simpan gagal</h3>
              <p className="mt-2 text-sm leading-6 text-slate-500">{errorData}</p>
              <button
                onClick={() => setErrorData(null)}
                className="mt-6 inline-flex w-full items-center justify-center rounded-2xl bg-slate-100 px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-200"
              >
                Tutup
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
