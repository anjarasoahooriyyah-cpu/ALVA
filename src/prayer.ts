import { CalculationMethod, CalculationParameters, Coordinates, HighLatitudeRule, Madhab, PrayerTimes } from 'adhan';

export const METHODS = {
  fr12: { label: 'Angle 12° (Fajr et Isha), usage « Musulmans de France »', make: () => new CalculationParameters('Other', 12, 12) },
  isna: { label: 'Angle 15° (ISNA)', make: () => CalculationMethod.NorthAmerica() },
  mwl: { label: 'Ligue islamique mondiale (18° / 17°)', make: () => CalculationMethod.MuslimWorldLeague() },
  egypt: { label: 'Autorité égyptienne (19,5° / 17,5°)', make: () => CalculationMethod.Egyptian() },
  makkah: { label: 'Umm al-Qura (La Mecque)', make: () => CalculationMethod.UmmAlQura() },
} as const;
export type Method = keyof typeof METHODS;
export interface Place { lat: number; lon: number; method: Method | ''; hanafi: boolean }

export function prayerTimes(date: Date, place: Place & { method: Method }) {
  const coords = new Coordinates(place.lat, place.lon);
  const params = METHODS[place.method].make();
  params.madhab = place.hanafi ? Madhab.Hanafi : Madhab.Shafi;
  params.highLatitudeRule = HighLatitudeRule.recommended(coords);
  const t = new PrayerTimes(coords, date, params);
  return { Fajr: t.fajr, Chourouk: t.sunrise, Dhuhr: t.dhuhr, Asr: t.asr, Maghrib: t.maghrib, Isha: t.isha };
}

/** Dernier tiers de la nuit, la nuit allant de Maghrib au Fajr suivant. */
export function lastThird(now: Date, place: Place & { method: Method }) {
  const day = (offset: number) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset, 12);
  const beforeFajr = now < prayerTimes(day(0), place).Fajr;
  const maghrib = prayerTimes(day(beforeFajr ? -1 : 0), place).Maghrib;
  const fajr = prayerTimes(day(beforeFajr ? 0 : 1), place).Fajr;
  return { start: new Date(fajr.getTime() - (fajr.getTime() - maghrib.getTime()) / 3), end: fajr, maghrib };
}
