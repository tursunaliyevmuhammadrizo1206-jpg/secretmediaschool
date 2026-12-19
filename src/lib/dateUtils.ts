export const UZ_MONTHS = [
  'Yanvar',
  'Fevral',
  'Mart',
  'Aprel',
  'May',
  'Iyun',
  'Iyul',
  'Avgust',
  'Sentabr',
  'Oktabr',
  'Noyabr',
  'Dekabr',
];

export const UZ_WEEKDAYS = [
  'Yakshanba',
  'Dushanba',
  'Seshanba',
  'Chorshanba',
  'Payshanba',
  'Juma',
  'Shanba',
];

export function formatUzClock(date: Date): {
  time: string;
  dateLine: string;
  weekday: string;
  dayNum: number;
  monthName: string;
  year: number;
} {
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  const ss = String(date.getSeconds()).padStart(2, '0');
  const dayNum = date.getDate();
  const monthName = UZ_MONTHS[date.getMonth()];
  const year = date.getFullYear();
  const weekday = UZ_WEEKDAYS[date.getDay()];

  return {
    time: `${hh}:${mm}:${ss}`,
    dateLine: `${dayNum}-${monthName}, ${year}-yil`,
    weekday,
    dayNum,
    monthName,
    year,
  };
}

export function todayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatShortUzDate(isoDate: string): string {
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const monthIdx = Number(parts[1]) - 1;
  const day = Number(parts[2]);
  const shortMonth = (UZ_MONTHS[monthIdx] || '').slice(0, 3);
  return `${day} ${shortMonth}`;
}

export function formatTimestampUz(ts: unknown): string {
  if (!ts) return 'Hozirgina';
  try {
    let d: Date | null = null;
    if (ts instanceof Date) d = ts;
    else if (typeof ts === 'object' && ts !== null && 'toDate' in ts) {
      d = (ts as { toDate: () => Date }).toDate();
    } else if (typeof ts === 'string' || typeof ts === 'number') {
      d = new Date(ts);
    }
    if (!d || Number.isNaN(d.getTime())) return 'Hozirgina';
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    return `${d.getDate()}-${UZ_MONTHS[d.getMonth()]}, ${d.getFullYear()} · ${hh}:${mm}`;
  } catch {
    return 'Hozirgina';
  }
}

export function getNewYearCountdown(now: Date): {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isNewYearDay: boolean;
  targetYear: number;
} {
  const currentYear = now.getFullYear();
  const isNewYearDay = now.getMonth() === 0 && now.getDate() === 1;
  const targetYear = currentYear + 1;
  const target = new Date(targetYear, 0, 1, 0, 0, 0);
  const diff = Math.max(0, target.getTime() - now.getTime());
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);
  return { days, hours, minutes, seconds, isNewYearDay, targetYear };
}

export function getUzWeekdayKey(date: Date): 'dushanba' | 'seshanba' | 'chorshanba' | 'payshanba' | 'juma' | 'shanba' {
  const map: Record<number, 'dushanba' | 'seshanba' | 'chorshanba' | 'payshanba' | 'juma' | 'shanba'> = {
    1: 'dushanba',
    2: 'seshanba',
    3: 'chorshanba',
    4: 'payshanba',
    5: 'juma',
    6: 'shanba',
  };
  return map[date.getDay()] || 'dushanba';
}
