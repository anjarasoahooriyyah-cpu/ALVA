export type WeekLetter = 'A' | 'B';
export const PRAYERS = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'] as const;
export const TRIP_MIN = 80;
export const REST_MIN = 45;

// Lundi à vendredi : [début, fin]
const TIMETABLE: Record<WeekLetter, [string, string][]> = {
  A: [['08:30','15:30'], ['09:30','17:00'], ['08:30','17:30'], ['08:30','16:30'], ['08:30','14:30']],
  B: [['08:30','14:30'], ['09:30','17:00'], ['08:30','15:30'], ['08:30','16:30'], ['08:30','14:30']],
};

/** Date locale au format AAAA-MM-JJ (le compteur change à minuit, heure de l'appareil). */
export function dayKey(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function mondayOf(d: Date): Date {
  const m = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  m.setDate(m.getDate() - ((m.getDay() + 6) % 7));
  return m;
}

/** Référence : la semaine du 4 janvier 2027 est une semaine A. `swap` corrige après des vacances. */
export function weekLetter(d: Date, swap = false): WeekLetter {
  const ref = new Date(2027, 0, 4);
  const weeks = Math.round((mondayOf(d).getTime() - ref.getTime()) / (7 * 864e5));
  const isA = (((weeks % 2) + 2) % 2 === 0) !== swap;
  return isA ? 'A' : 'B';
}

export function addMinutes(time: string, minutes: number): string {
  const [h, m] = time.split(':').map(Number);
  const t = (((h * 60 + m + minutes) % 1440) + 1440) % 1440;
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
}

export function schoolDay(d: Date, swap = false) {
  const i = (d.getDay() + 6) % 7;
  if (i > 4) return null;
  const [start, end] = TIMETABLE[weekLetter(d, swap)][i];
  const home = addMinutes(end, TRIP_MIN);
  return { start, end, leave: addMinutes(start, -TRIP_MIN), home, restEnd: addMinutes(home, REST_MIN) };
}
