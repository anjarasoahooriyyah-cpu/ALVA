import { useEffect, useState } from 'react';
import { CATEGORIES, Cat, Notify, Reminder, Timed, reminders } from './notify';
import type { usePush } from './push';
import { dayKey } from './logic';
import type { Place } from './prayer';
import type { Data } from './store';

const KEY = 'alva-notified';
const supported = () => 'Notification' in window && 'serviceWorker' in navigator;
const clock = (d: Date) => d.toTimeString().slice(0, 5);
const DAYS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];

async function notify(r: { id: string; text: string; page: string }) {
  const sw = await navigator.serviceWorker.ready;
  await sw.showNotification('ALVA', { body: r.text, tag: r.id, icon: './icon-192.png', data: r.page });
}

/** Envoie les rappels arrivés à l'heure tant qu'ALVA tourne (ouverte ou en arrière-plan). */
export function useReminders(data: Data, place: Place | null, now: Date, server: boolean) {
  useEffect(() => {
    // Quand le serveur envoie les rappels, ne pas les envoyer une deuxième fois.
    if (server || !supported() || Notification.permission !== 'granted') return;
    const today = dayKey(now), time = clock(now), recent = clock(new Date(now.getTime() - 30 * 60000));
    let seen: string[] = [];
    try { seen = JSON.parse(localStorage.getItem(KEY) ?? '[]'); } catch { /* repart de zéro */ }
    // Seulement les rappels récents : pas d'avalanche à l'ouverture de l'application.
    const due = reminders(data, place, now).filter((r) => r.show && r.show <= time && (recent > time || r.show >= recent) && !seen.includes(r.id));
    if (!due.length) return;
    try { localStorage.setItem(KEY, JSON.stringify([...seen.filter((s) => s.startsWith(today)), ...due.map((r) => r.id)])); } catch { return; }
    due.forEach((r) => notify(r).catch(() => {}));
  }, [data, place, now, server]);
}

export function Due({ list }: { list: Reminder[] }) {
  return <>{list.map((r) => <a className="row link" key={r.id} href={`#/${r.page}`}><span>{r.text}</span><small>{r.show}</small></a>)}</>;
}

interface Props { data: Data; place: Place | null; now: Date; push: ReturnType<typeof usePush>; update: (fn: (d: Data) => Partial<Data>) => void }

export default function Reminders({ data, place, now, push, update }: Props) {
  const [permission, setPermission] = useState(supported() ? Notification.permission : 'denied');
  const [message, setMessage] = useState('');
  const n = data.notify;
  const set = (patch: Partial<Notify>) => update((d) => ({ notify: { ...d.notify, ...patch } }));
  const times = (cat: Timed, list: string[]) => set({ times: { ...n.times, [cat]: list } });
  const today = reminders(data, place, now);

  async function allow() {
    const result = await Notification.requestPermission();
    setPermission(result);
  }
  const test = () => notify({ id: 'test', text: 'Voici un rappel d’essai.', page: 'rappels' }).then(() => setMessage('Rappel envoyé.'), () => setMessage("L'envoi a échoué sur cet appareil."));

  return (
    <>
      <section className="g wide">
        <h2>Sur cet appareil</h2>
        {!supported() ? <div>Ce navigateur ne permet pas les notifications.</div>
          : permission === 'granted' ? <><div>Notifications autorisées.</div><button onClick={test}>Envoyer un essai</button></>
          : permission === 'denied' ? <div>Notifications bloquées. Autorise-les dans les réglages du navigateur ou de l'application.</div>
          : <button onClick={allow}>Autoriser les notifications</button>}
        {message && <p role="status">{message}</p>}
      </section>

      <section className="g wide">
        <h2>Même quand ALVA est fermée</h2>
        {!push.signedIn ? <div>Connecte-toi à ton compte dans <a href="#/reglages">Réglages</a> pour l'activer.</div>
          : push.active ? (
            <>
              <div>Activé sur cet appareil.</div>
              <button onClick={push.test}>Essai depuis le serveur</button>
              <button onClick={push.disable}>Désactiver</button>
            </>
          ) : <button onClick={push.enable} disabled={!supported()}>Activer sur cet appareil</button>}
        {push.message && <p role="status">{push.message}</p>}
        <small>Sans cette option, un rappel n'arrive que si ALVA est ouverte ou en arrière-plan. Avec elle, le texte des rappels des 7 prochains jours est enregistré dans ton compte : ouvre ALVA au moins une fois par semaine. Il faut internet, l'heure peut varier d'une à deux minutes, et ce n'est pas un réveil.</small>
      </section>

      <section className="g wide">
        <h2>Mes rappels</h2>
        {(Object.keys(CATEGORIES) as Cat[]).map((c) => (
          <div className="item" key={c}>
            <label><input type="checkbox" checked={n.on[c]} onChange={(e) => set({ on: { ...n.on, [c]: e.target.checked } })} /><span>{CATEGORIES[c]}</span></label>
            {n.on[c] && c === 'prieres' && (!place?.method
              ? <small>Active d'abord ta position et la méthode dans <a href="#/spiritualite">Prière</a>.</small>
              : <label><input type="checkbox" checked={n.prayerAtNight} onChange={(e) => set({ prayerAtNight: e.target.checked })} /><span>Même pendant le sommeil (pour Fajr)</span></label>)}
            {n.on[c] && c === 'eau' && <label className="stack">Toutes les<select value={n.waterEvery} onChange={(e) => set({ waterEvery: Number(e.target.value) })}>{[2, 3, 4].map((h) => <option key={h} value={h}>{h} heures</option>)}</select></label>}
            {n.on[c] && c !== 'prieres' && c !== 'eau' && (
              <>
                <label className="stack">Heure, tous les jours<input type="time" value={n.times[c].every((t) => t === n.times[c][0]) ? n.times[c][0] : ''} onChange={(e) => e.target.value && times(c, Array(7).fill(e.target.value))} /></label>
                <details>
                  <summary>Selon les jours</summary>
                  {DAYS.map((d, i) => <label className="row" key={d}><span>{d}</span><input type="time" aria-label={`${CATEGORIES[c]}, ${d}`} value={n.times[c][i]} onChange={(e) => times(c, n.times[c].map((t, j) => (j === i ? e.target.value : t)))} /></label>)}
                  <small>Un jour sans heure n'a pas de rappel.</small>
                </details>
              </>
            )}
          </div>
        ))}
      </section>

      <section className="g wide">
        <h2>Ne pas déranger</h2>
        <label><input type="checkbox" checked={n.quietClass} onChange={(e) => set({ quietClass: e.target.checked })} /><span>Pendant les cours : garder les rappels pour après</span></label>
        <div className="two">
          <label className="stack">Coucher<input type="time" value={n.sleepFrom} onChange={(e) => e.target.value && set({ sleepFrom: e.target.value })} /></label>
          <label className="stack">Réveil<input type="time" value={n.sleepTo} onChange={(e) => e.target.value && set({ sleepTo: e.target.value })} /></label>
        </div>
        <small>Cela concerne seulement les rappels d'ALVA, pas les autres applications.</small>
      </section>

      <section className="g wide">
        <h2>Aujourd'hui</h2>
        {!today.length && <small>Aucun rappel prévu.</small>}
        {today.map((r) => <div className="row" key={r.id}><span>{r.text}</span><small>{r.show ?? 'silencieux'}{r.show && r.show !== r.at ? ` (au lieu de ${r.at})` : ''}</small></div>)}
      </section>
    </>
  );
}
