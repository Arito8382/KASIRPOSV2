import { useEffect, useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  DollarSign,
  Loader2,
  Package,
  ShoppingBag,
  TrendingUp,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const currencyFormatter = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  minimumFractionDigits: 0,
});

const compactFormatter = new Intl.NumberFormat('id-ID', {
  notation: 'compact',
  maximumFractionDigits: 1,
});

const fadeUp = {
  hidden: { opacity: 0, y: 18 },
  show: { opacity: 1, y: 0 },
};

const chartTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white/95 px-4 py-3 shadow-[0_20px_45px_-28px_rgba(15,23,42,0.45)] backdrop-blur">
      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">{label}</p>
      <p className="mt-1 text-lg font-bold text-slate-900">{currencyFormatter.format(payload[0].value || 0)}</p>
    </div>
  );
};

function formatCurrency(value) {
  return currencyFormatter.format(value || 0);
}

function formatCompactCurrency(value) {
  if (!value) return 'Rp0';
  return `Rp${compactFormatter.format(value)}`;
}

function getSafeUser() {
  try {
    const rawUser = localStorage.getItem('ambajoss_user');
    return rawUser ? JSON.parse(rawUser) : { name: 'Admin' };
  } catch {
    return { name: 'Admin' };
  }
}

function buildSummaryCards(stats, criticalCount) {
  return [
    {
      title: 'Omzet Hari Ini',
      value: formatCurrency(stats?.omzet_hari_ini),
      note: 'Pendapatan kotor yang masuk hari ini',
      accent: 'from-sky-500/18 via-sky-500/6 to-transparent',
      iconWrap: 'bg-sky-500/12 text-sky-700',
      icon: DollarSign,
    },
    {
      title: 'Profit Estimasi',
      value: formatCurrency(stats?.profit_hari_ini),
      note: 'Margin bersih berdasarkan transaksi berjalan',
      accent: 'from-emerald-500/18 via-emerald-500/6 to-transparent',
      iconWrap: 'bg-emerald-500/12 text-emerald-700',
      icon: TrendingUp,
    },
    {
      title: 'Transaksi',
      value: `${stats?.total_transaksi || 0} struk`,
      note: criticalCount > 0 ? `${criticalCount} item stok perlu perhatian` : 'Operasional berjalan stabil',
      accent: 'from-amber-500/18 via-amber-500/6 to-transparent',
      iconWrap: 'bg-amber-500/14 text-amber-700',
      icon: ShoppingBag,
    },
  ];
}

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [chartWindow, setChartWindow] = useState(7);
  const user = getSafeUser();

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Pagi' : hour < 15 ? 'Siang' : hour < 18 ? 'Sore' : 'Malam';
  const todayLabel = new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date());

  useEffect(() => {
    fetch('/api/dashboard')
      .then((res) => res.json())
      .then((data) => {
        if (data.status === 200) {
          setStats(data.data);
        }
        setIsLoading(false);
      })
      .catch((err) => {
        console.error('Gagal load dashboard', err);
        setIsLoading(false);
      });
  }, []);

  const chartData = stats?.grafik || [];
  const criticalStock = stats?.stok_kritis || [];
  const visibleChartData = useMemo(() => chartData.slice(-chartWindow), [chartData, chartWindow]);

  const weeklySummary = useMemo(() => {
    const omzetList = chartData.map((item) => Number(item.omzet) || 0);
    const total = omzetList.reduce((sum, value) => sum + value, 0);
    const average = chartData.length ? Math.round(total / chartData.length) : 0;
    const highest = omzetList.length ? Math.max(...omzetList) : 0;
    const highestItem = chartData.find((item) => (Number(item.omzet) || 0) === highest);

    return {
      weeklyRevenue: total,
      averageRevenue: average,
      peakRevenue: highest,
      peakLabel: highestItem?.name || '-',
    };
  }, [chartData]);

  const chartSummary = useMemo(() => {
    if (!visibleChartData.length) {
      return {
        rangeRevenue: 0,
        rangeAverage: 0,
        rangePeak: 0,
        rangePeakLabel: '-',
        deltaPercent: null,
        isDeltaPositive: true,
      };
    }

    const omzetList = visibleChartData.map((item) => Number(item.omzet) || 0);
    const total = omzetList.reduce((sum, value) => sum + value, 0);
    const average = Math.round(total / visibleChartData.length);
    const highest = Math.max(...omzetList);
    const highestItem = visibleChartData.find((item) => (Number(item.omzet) || 0) === highest);
    const first = omzetList[0] || 0;
    const last = omzetList[omzetList.length - 1] || 0;
    const deltaPercent = first > 0 ? Math.round(((last - first) / first) * 100) : null;

    return {
      rangeRevenue: total,
      rangeAverage: average,
      rangePeak: highest,
      rangePeakLabel: highestItem?.name || '-',
      deltaPercent,
      isDeltaPositive: (deltaPercent || 0) >= 0,
    };
  }, [visibleChartData]);

  const summaryCards = useMemo(
    () => buildSummaryCards(stats, criticalStock.length),
    [stats, criticalStock.length],
  );

  if (isLoading) {
    return (
      <div className="flex h-full flex-col items-center justify-center space-y-4 pt-20">
        <Loader2 size={44} className="animate-spin text-slate-700" />
        <p className="text-sm font-semibold uppercase tracking-[0.22em] text-slate-400">
          Menyiapkan dashboard...
        </p>
      </div>
    );
  }

  return (
    <motion.div
      initial="hidden"
      animate="show"
      variants={{ show: { transition: { staggerChildren: 0.08 } } }}
      className="mx-auto max-w-7xl space-y-6"
    >
      <motion.section
        variants={fadeUp}
        transition={{ duration: 0.4 }}
        className="relative overflow-hidden rounded-[2rem] border border-white/70 bg-white/85 p-6 shadow-[0_30px_80px_-40px_rgba(15,23,42,0.22)] backdrop-blur md:p-8"
      >
        <div className="absolute inset-y-0 right-0 hidden w-1/2 bg-[radial-gradient(circle_at_top_right,_rgba(14,165,233,0.16),_transparent_45%),radial-gradient(circle_at_bottom_right,_rgba(14,165,233,0.1),_transparent_32%)] lg:block" />

        <div className="relative grid gap-6 lg:grid-cols-[minmax(0,1.5fr)_340px] lg:items-end">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-500">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              Live dashboard
            </div>

            <div className="space-y-2">
              <h1 className="max-w-3xl text-3xl font-black tracking-[-0.04em] text-slate-900 md:text-4xl">
                Selamat {greeting}, {user.name}.
              </h1>
              <p className="max-w-2xl text-sm leading-6 text-slate-600 md:text-[15px]">
                Ringkasan operasional hari ini dibuat lebih fokus: angka utama di depan,
                insight mingguan di samping, dan area chart yang lebih bersih untuk dibaca cepat.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">Tanggal</p>
                <p className="mt-1 text-sm font-semibold text-slate-900">{todayLabel}</p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">Stok Kritis</p>
                <p className="mt-1 text-sm font-semibold text-slate-900">{criticalStock.length} item perlu dicek</p>
              </div>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-1">
            <div className="rounded-3xl border border-slate-200 bg-slate-950 p-5 text-white">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">Omzet 7 Hari</p>
              <p className="mt-3 text-2xl font-black tracking-[-0.04em]">{formatCurrency(weeklySummary.weeklyRevenue)}</p>
              <div className="mt-4 flex items-center gap-2 text-sm text-slate-300">
                <ArrowUpRight size={16} />
                Akumulasi penjualan mingguan
              </div>
            </div>
            <div className="rounded-3xl border border-slate-200 bg-white p-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">Rata-rata Harian</p>
              <p className="mt-3 text-xl font-bold tracking-[-0.03em] text-slate-900">{formatCurrency(weeklySummary.averageRevenue)}</p>
            </div>
            <div className="rounded-3xl border border-slate-200 bg-white p-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">Puncak Penjualan</p>
              <p className="mt-3 text-xl font-bold tracking-[-0.03em] text-slate-900">{weeklySummary.peakLabel}</p>
              <p className="mt-1 text-sm text-slate-500">{formatCurrency(weeklySummary.peakRevenue)}</p>
            </div>
          </div>
        </div>
      </motion.section>

      <motion.section variants={fadeUp} transition={{ duration: 0.4 }} className="grid gap-4 md:grid-cols-3">
        {summaryCards.map((card) => {
          const Icon = card.icon;

          return (
            <article
              key={card.title}
              className="relative overflow-hidden rounded-[1.75rem] border border-white/70 bg-white/90 p-5 shadow-[0_24px_70px_-42px_rgba(15,23,42,0.28)] backdrop-blur"
            >
              <div className={`absolute inset-x-0 top-0 h-24 bg-gradient-to-br ${card.accent}`} />
              <div className="relative flex items-start justify-between gap-4">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">{card.title}</p>
                  <h2 className="mt-3 text-2xl font-black tracking-[-0.04em] text-slate-900 lg:text-[2rem]">{card.value}</h2>
                  <p className="mt-2 max-w-xs text-sm leading-6 text-slate-500">{card.note}</p>
                </div>
                <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${card.iconWrap}`}>
                  <Icon size={22} strokeWidth={2.4} />
                </div>
              </div>
            </article>
          );
        })}
      </motion.section>

      <section className="grid gap-6 xl:grid-cols-[minmax(0,1.65fr)_360px]">
        <motion.article
          variants={fadeUp}
          transition={{ duration: 0.4 }}
          className="rounded-[2rem] border border-white/70 bg-white/90 p-6 shadow-[0_28px_80px_-44px_rgba(15,23,42,0.25)] backdrop-blur md:p-7"
        >
          <div className="flex flex-col gap-5 border-b border-slate-100 pb-5">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">Grafik Penjualan</p>
                <h3 className="mt-2 text-2xl font-bold tracking-[-0.04em] text-slate-900">Tren omzet {chartWindow} hari terakhir</h3>
                <p className="mt-2 text-sm leading-6 text-slate-500">
                  Chart dibuat lebih fokus dengan range cepat, garis rata-rata, dan ringkasan yang ikut berubah sesuai periode aktif.
                </p>
              </div>

              <div className="inline-flex rounded-full bg-slate-100 p-1">
                {[4, 7].map((range) => (
                  <button
                    key={range}
                    onClick={() => setChartWindow(range)}
                    className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                      chartWindow === range ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
                    }`}
                  >
                    {range} Hari
                  </button>
                ))}
              </div>
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={chartWindow}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className="grid gap-3 sm:grid-cols-4"
              >
                <div className="rounded-2xl bg-slate-50 px-4 py-3">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">Total</p>
                  <p className="mt-1 text-sm font-bold text-slate-900">{formatCompactCurrency(chartSummary.rangeRevenue)}</p>
                </div>
                <div className="rounded-2xl bg-slate-50 px-4 py-3">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">Rata-rata</p>
                  <p className="mt-1 text-sm font-bold text-slate-900">{formatCompactCurrency(chartSummary.rangeAverage)}</p>
                </div>
                <div className="rounded-2xl bg-slate-50 px-4 py-3">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">Puncak</p>
                  <p className="mt-1 text-sm font-bold text-slate-900">{chartSummary.rangePeakLabel}</p>
                  <p className="text-xs text-slate-500">{formatCompactCurrency(chartSummary.rangePeak)}</p>
                </div>
                <div className="rounded-2xl bg-slate-50 px-4 py-3">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">Perubahan</p>
                  {chartSummary.deltaPercent === null ? (
                    <p className="mt-1 text-sm font-bold text-slate-900">Belum cukup data</p>
                  ) : (
                    <div className={`mt-1 inline-flex items-center gap-1 text-sm font-bold ${chartSummary.isDeltaPositive ? 'text-emerald-700' : 'text-rose-700'}`}>
                      {chartSummary.isDeltaPositive ? <ArrowUpRight size={16} /> : <ArrowDownRight size={16} />}
                      {Math.abs(chartSummary.deltaPercent)}%
                    </div>
                  )}
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          <div className="mt-6 h-[320px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={visibleChartData} margin={{ top: 18, right: 12, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="dashboardRevenueGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#0f766e" stopOpacity={0.32} />
                    <stop offset="65%" stopColor="#14b8a6" stopOpacity={0.12} />
                    <stop offset="100%" stopColor="#14b8a6" stopOpacity={0.02} />
                  </linearGradient>
                  <filter id="dashboardRevenueShadow" x="-20%" y="-20%" width="140%" height="160%">
                    <feDropShadow dx="0" dy="14" stdDeviation="18" floodColor="#0f766e" floodOpacity="0.18" />
                  </filter>
                </defs>
                <CartesianGrid vertical={false} stroke="#e2e8f0" strokeDasharray="4 8" />
                <XAxis
                  dataKey="name"
                  axisLine={false}
                  tickLine={false}
                  dy={10}
                  tick={{ fill: '#64748b', fontSize: 12, fontWeight: 600 }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  width={76}
                  tick={{ fill: '#94a3b8', fontSize: 12, fontWeight: 600 }}
                  tickFormatter={(value) => formatCompactCurrency(value)}
                />
                {chartSummary.rangeAverage > 0 && (
                  <ReferenceLine
                    y={chartSummary.rangeAverage}
                    stroke="#94a3b8"
                    strokeDasharray="5 5"
                    ifOverflow="extendDomain"
                  />
                )}
                <Tooltip content={chartTooltip} cursor={{ stroke: '#0f766e', strokeOpacity: 0.16, strokeWidth: 1 }} />
                <Area
                  type="monotone"
                  dataKey="omzet"
                  stroke="#0f766e"
                  strokeWidth={3.5}
                  fill="url(#dashboardRevenueGradient)"
                  filter="url(#dashboardRevenueShadow)"
                  dot={false}
                  isAnimationActive
                  animationDuration={700}
                  activeDot={{ r: 6, fill: '#0f766e', stroke: '#ffffff', strokeWidth: 3 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </motion.article>

        <motion.aside
          variants={fadeUp}
          transition={{ duration: 0.4 }}
          className="rounded-[2rem] border border-white/70 bg-white/90 p-6 shadow-[0_28px_80px_-44px_rgba(15,23,42,0.25)] backdrop-blur md:p-7"
        >
          <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-5">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">Inventori</p>
              <h3 className="mt-2 text-2xl font-bold tracking-[-0.04em] text-slate-900">Stok kritis</h3>
              <p className="mt-2 text-sm leading-6 text-slate-500">Produk yang hampir habis dipisah agar tim bisa ambil tindakan lebih cepat.</p>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
              <AlertTriangle size={22} strokeWidth={2.4} />
            </div>
          </div>

          <div className="mt-5 flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">Perlu Restock</p>
              <p className="mt-1 text-lg font-bold text-slate-900">{criticalStock.length} item</p>
            </div>
            <div className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-500 shadow-sm">
              Prioritas operasional
            </div>
          </div>

          <div className="custom-scrollbar mt-5 max-h-[360px] space-y-3 overflow-y-auto pr-1">
            {criticalStock.length > 0 ? (
              criticalStock.map((item, index) => (
                <div
                  key={`${item.product_name}-${index}`}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-slate-50 px-4 py-3 transition hover:border-rose-100 hover:bg-white"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white text-slate-500 shadow-sm">
                      <Package size={18} />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">{item.product_name}</p>
                      <p className="text-xs text-slate-500">
                        {item.stock <= 0 ? 'Stok habis' : `Sisa stok ${item.stock}`}
                      </p>
                    </div>
                  </div>
                  <div
                    className={`rounded-full px-3 py-1 text-xs font-bold ${
                      item.stock <= 0 ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-700'
                    }`}
                  >
                    {item.stock <= 0 ? 'Urgent' : 'Rendah'}
                  </div>
                </div>
              ))
            ) : (
              <div className="flex flex-col items-center justify-center rounded-[1.75rem] border border-dashed border-emerald-200 bg-emerald-50/60 px-6 py-12 text-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-white text-emerald-600 shadow-sm">
                  <Package size={30} />
                </div>
                <p className="mt-4 text-base font-bold text-slate-900">Tidak ada stok kritis</p>
                <p className="mt-2 max-w-xs text-sm leading-6 text-slate-500">
                  Persediaan masih aman. Panel ini akan menampilkan produk yang perlu restock ketika stok mulai menipis.
                </p>
              </div>
            )}
          </div>
        </motion.aside>
      </section>
    </motion.div>
  );
}
