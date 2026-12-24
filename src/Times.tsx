import { useState } from 'react';
import { METHODS, Method, Place, lastThird, prayerTimes } from './prayer';

const KEY = 'alva-place';
export const hm = (d: Date) => d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

/** Position et méthode restent sur l'appareil (non synchronisées). */
export function usePlace() {
  const [place, setPlace] = useState<Place | null>(() => {
    try { const p = JSON.parse(localStorage.getItem(KEY) ?? 'null'); return p && Number.isFinite(p.lat) && Number.isFinite(p.lon) ? p : null; } catch { return null; }
  });
  const save = (p: Place | null) => {
    setPlace(p);
    try { p ? localStorage.setItem(KEY, JSON.stringify(p)) : localStorage.removeItem(KEY); } catch { /* reste en mémoire */ }
  };
  return { place, save };
}

export const ready = (p: Place | null): p is Place & { method: Method } => !!p && !!p.method && p.method in METHODS;

export default function Times({ now, place, save }: { now: Date } & ReturnType<typeof usePlace>) {
  const [message, setMessage] = useState('');
  function locate() {
    setMessage('Recherche de ta position…');
    if (!navigator.geolocation) return setMessage('Localisation non disponible sur cet appareil.');
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => { setMessage(''); save({ method: place?.method ?? '', hanafi: place?.hanafi ?? false, lat: Math.round(coords.latitude * 100) / 100, lon: Math.round(coords.longitude * 100) / 100 }); },
      (e) => setMessage(e.code === e.PERMISSION_DENIED ? 'Localisation refusée. Autorise-la dans les réglages du navigateur.' : 'Position introuvable pour le moment.'),
      { timeout: 15000, maximumAge: 600000 },
    );
  }
  const times = ready(place) ? prayerTimes(now, place) : null;
  const night = ready(place) ? lastThird(now, place) : null;

  return (
    <section className="g wide">
      <h2>Horaires de prière</h2>
      {!place && <small>Ta position sert uniquement à calculer les horaires, sur cet appareil.</small>}
      <button onClick={locate}>{place ? 'Actualiser ma position' : 'Utiliser ma position'}</button>
      {message && <p role="status">{message}</p>}
      {place && (
        <>
          <label className="stack">Méthode de calcul
            <select value={place.method} onChange={(e) => save({ ...place, method: e.target.value as Method })}>
              <option value="" disabled>Choisir…</option>
              {Object.entries(METHODS).map(([id, m]) => <option key={id} value={id}>{m.label}</option>)}
            </select>
          </label>
          <label><input type="checkbox" checked={place.hanafi} onChange={(e) => save({ ...place, hanafi: e.target.checked })} /> Asr selon l'école hanafite</label>
        </>
      )}
      {times && Object.entries(times).map(([name, d]) => (
        <div className="row" key={name}><span>{name === 'Chourouk' ? 'Chourouk (lever du soleil)' : name}</span><em>{Number.isNaN(d.getTime()) ? 'non calculable' : hm(d)}</em></div>
      ))}
      {night && (
        <>
          <h2>Tahajjud, fenêtre indicative</h2>
          <div className="num">{hm(night.start)} – {hm(night.end)}</div>
          <small>Dernier tiers de la nuit, comptée de Maghrib ({hm(night.maghrib)}) à Fajr ({hm(night.end)}).</small>
        </>
      )}
      {times && <small>Calcul local avec la bibliothèque Adhan, position {place!.lat}, {place!.lon}. Compare avec ta mosquée : les méthodes diffèrent.</small>}
      {place && <button onClick={() => save(null)}>Effacer ma position</button>}
    </section>
  );
}
