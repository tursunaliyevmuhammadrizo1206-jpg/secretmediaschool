import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  BookOpen,
  ClipboardList,
  CalendarDays,
  BarChart3,
  Megaphone,
  ArrowRight,
  LogIn,
} from 'lucide-react';
import { NewYearTree } from '../festive/NewYearTree';
import { formatUzClock, getNewYearCountdown } from '../../lib/dateUtils';
import type { MenuItemConfig, SectionKey } from '../../types/school';

interface HomeSectionProps {
  menuItems: MenuItemConfig[];
  onNavigate: (section: SectionKey) => void;
  classCount: number;
  studentCount: number;
  announcementCount: number;
  subjectCount: number;
  needsInitialization: boolean;
  onOpenLogin: () => void;
}

const SECTION_DESCRIPTIONS: Record<
  Exclude<SectionKey, 'home' | 'panel'>,
  { desc: string; icon: typeof BookOpen; accent: string }
> = {
  jurnal: {
    desc: "Sinf va fan bo'yicha baholar jadvali hamda o'qituvchi fikrlari",
    icon: BookOpen,
    accent: 'text-[#b91c1c] bg-red-50',
  },
  vazifa: {
    desc: "Har bir fan uchun o'tilgan mavzular va uyga vazifalar",
    icon: ClipboardList,
    accent: 'text-[#0f3d2c] bg-emerald-50',
  },
  jadval: {
    desc: "Har sinfning alohida va mustaqil haftalik dars jadvali",
    icon: CalendarDays,
    accent: 'text-[#9a6b00] bg-amber-50',
  },
  statistika: {
    desc: "Real davomat foizlari, o'rtacha baholar va ilg'or o'quvchilar",
    icon: BarChart3,
    accent: 'text-[#0f3d2c] bg-emerald-50',
  },
  elonlar: {
    desc: "Maktab yangiliklari, tadbirlar, rasmlar va videolar",
    icon: Megaphone,
    accent: 'text-[#b91c1c] bg-red-50',
  },
};

export function HomeSection({
  menuItems,
  onNavigate,
  classCount,
  studentCount,
  announcementCount,
  subjectCount,
  needsInitialization,
  onOpenLogin,
}: HomeSectionProps) {
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const clock = formatUzClock(now);
  const countdown = getNewYearCountdown(now);
  const visibleMenu = [...menuItems]
    .filter((m) => m.enabled)
    .sort((a, b) => a.order - b.order);

  return (
    <div className="space-y-8 pb-8">
      {/* Compact live clock & festive hero */}
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0e3828] via-[#0b2b20] to-[#1a1412] border border-[#d4a017]/30 px-6 py-8 sm:px-10 sm:py-10 text-white shadow-2xl"
      >
        {/* Subtle festive gold glow corners */}
        <div
          aria-hidden="true"
          className="absolute -top-20 -right-20 w-72 h-72 rounded-full bg-[#d4a017]/15 blur-3xl pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute -bottom-24 -left-24 w-72 h-72 rounded-full bg-[#b91c1c]/15 blur-3xl pointer-events-none"
        />

        <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-8 space-y-5 text-center lg:text-left">
            {/* Compact live clock + date underneath */}
            <div className="inline-flex flex-col items-center lg:items-start gap-1">
              <div
                className="font-mono tabular-nums text-4xl sm:text-5xl font-semibold tracking-tight text-[#f5c542]"
                aria-label="Jonli soat"
              >
                {clock.time}
              </div>
              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-x-2 gap-y-0.5 text-sm sm:text-base text-emerald-100/90 font-medium">
                <span>{clock.dateLine}</span>
                <span aria-hidden="true" className="text-[#d4a017]">·</span>
                <span>{clock.weekday}</span>
              </div>
            </div>

            <div className="space-y-3">
              <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-white leading-[1.12] [text-wrap:balance]">
                SecretMediaSchool
              </h1>
              <p className="text-sm sm:text-base text-emerald-100/85 max-w-2xl mx-auto lg:mx-0 leading-relaxed">
                Yangi yilingiz muborak bo'lsin! Maktab jurnali, uyga vazifalar, har sinfning alohida dars jadvali, jonli davomat statistikasi va e'lonlar bir joyda.
              </p>
            </div>

            {/* Quiet real-time New Year countdown */}
            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-6 pt-1 text-xs sm:text-sm text-emerald-100/85">
              <div className="flex items-center gap-2 font-mono tabular-nums">
                <span className="text-[#f5c542] font-semibold">
                  {countdown.isNewYearDay
                    ? 'Yangi yil muborak!'
                    : `${countdown.targetYear}-yilgacha:`}
                </span>
                {!countdown.isNewYearDay && (
                  <span>
                    {countdown.days} kun · {String(countdown.hours).padStart(2, '0')} soat ·{' '}
                    {String(countdown.minutes).padStart(2, '0')} daq
                  </span>
                )}
              </div>
            </div>

            {needsInitialization && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-4 inline-flex flex-col sm:flex-row items-center gap-3 p-4 rounded-2xl bg-white/10 backdrop-blur-sm border border-[#d4a017]/35 text-left"
              >
                <p className="text-xs sm:text-sm text-white/95 max-w-md">
                  Ma'lumotlar bazasi hali boshlang'ich sinf va o'quvchilar bilan to'ldirilmagan. Direktor kirishi orqali 4-A, 4-D sinflari va 48 nafar o'quvchi avtomatik yaratiladi.
                </p>
                <button
                  type="button"
                  onClick={onOpenLogin}
                  className="whitespace-nowrap shrink-0 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#b91c1c] hover:bg-[#991b1b] text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  Direktor kirishi
                </button>
              </motion.div>
            )}
          </div>

          <div className="lg:col-span-4 flex flex-col items-center justify-center">
            <NewYearTree className="w-40 h-48 sm:w-52 sm:h-60 drop-shadow-[0_18px_28px_rgba(0,0,0,0.4)]" />
          </div>
        </div>
      </motion.section>

      {/* Real counts summary row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        {[
          { label: 'Sinflar', value: classCount },
          { label: "O'quvchilar", value: studentCount },
          { label: 'Fanlar', value: subjectCount },
          { label: "E'lonlar", value: announcementCount },
        ].map((stat, idx) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.08 + idx * 0.05, duration: 0.35 }}
            className="rounded-2xl bg-white/95 border border-[#d4a017]/20 px-4 py-4 sm:px-5 sm:py-5 shadow-sm"
          >
            <p className="text-xs font-medium text-slate-500">{stat.label}</p>
            <p className="font-mono tabular-nums text-2xl sm:text-3xl font-semibold text-[#0f3d2c] mt-1">
              {stat.value}
            </p>
          </motion.div>
        ))}
      </div>

      {/* Main section navigation cards */}
      <section aria-label="Asosiy bo'limlar" className="space-y-4">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-white">
              Maktab bo'limlari
            </h2>
            <p className="text-sm text-emerald-100/75 mt-1">
              Kerakli bo'limni tanlang — barcha ma'lumotlar kirmasdan ochiq ko'rinadi
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {visibleMenu.map((item, idx) => {
            const meta = SECTION_DESCRIPTIONS[item.key];
            const Icon = meta.icon;
            return (
              <motion.button
                key={item.key}
                type="button"
                onClick={() => onNavigate(item.key)}
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.12 + idx * 0.06, duration: 0.38, ease: [0.16, 1, 0.3, 1] }}
                whileHover={{ y: -4 }}
                whileTap={{ scale: 0.985 }}
                className="group text-left rounded-2xl bg-white p-5 sm:p-6 shadow-md border border-[#d4a017]/15 hover:border-[#d4a017]/55 transition-colors flex flex-col justify-between gap-4 cursor-pointer"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${meta.accent}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <ArrowRight className="w-5 h-5 text-slate-300 group-hover:text-[#b91c1c] group-hover:translate-x-1 transition-all shrink-0" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-slate-900 group-hover:text-[#0f3d2c] transition-colors">
                    {item.label}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 mt-1.5 leading-relaxed">
                    {meta.desc}
                  </p>
                </div>
              </motion.button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
