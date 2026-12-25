import { FormEvent, useState } from 'react';
import { Habit, addDays, doneInMonth, doneInWeek, planned, weekGoal } from './habits';
import { dayKey, mondayOf } from './logic';
import type { Data } from './store';

interface Props { data: Data; now: Date; update: (fn: (d: Data) => Partial<Data>) => void }
const DAYS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

export const toggleHabit = (update: Props['update'], day: string, id: string) => update((d) => {
  const list = d.habitLog[day] ?? [];
  return { habitLog: { ...d.habitLog, [day]: list.includes(id) ? list.filter((x) => x !== id) : [...list, id] } };
});

export default function Habits({ data, now, update }: Props) {
  const [freq, setFreq] = useState<Habit['freq']>('daily');
  const [days, setDays] = useState<number[]>([]);
  const [message, setMessage] = useState('');
  const today = dayKey(now);
  const first = addDays(mondayOf(now), -28);

  function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget, f = new FormData(form);
    const name = String(f.get('name')).trim();
    if (!name) return;
    if (freq === 'days' && !days.length) return setMessage('Choisis au moins un jour.');
    const times = Math.min(7, Math.max(1, Math.floor(Number(f.get('times') ?? 1)) || 1));
    update((d) => ({ habits: [...d.habits, { id: crypto.randomUUID(), name, description: String(f.get('description')).trim(), freq, days, times }] }));
    setDays([]); setMessage(''); form.reset(); setFreq('daily');
  }

  return (
    <section className="g wide">
      <h2>Habitudes</h2>
      {!data.habits.length && <small>Ajoute ta première habitude ci-dessous.</small>}
      {data.habits.map((h) => {
        const goal = weekGoal(h), week = doneInWeek(h.id, data.habitLog, now);
        const on = !!data.habitLog[today]?.includes(h.id);
        return (
          <div className="item" key={h.id}>
            <label><input type="checkbox" checked={on} onChange={() => toggleHabit(update, today, h.id)} /><span>{h.name}{h.description && <><br /><small>{h.description}</small></>}</span></label>
            <small>Cette semaine : {week}{goal !== null && ` / ${goal}`} · ce mois : {doneInMonth(h.id, data.habitLog, now)}{!planned(h, now) && ' · pas prévue aujourd’hui'}</small>
            <details>
              <summary>Calendrier et progression</summary>
              <div className="seven">
                {DAYS.map((d, i) => <small className="center" key={i}>{d}</small>)}
                {Array.from({ length: 35 }, (_, i) => addDays(first, i)).map((d) => {
                  const key = dayKey(d), done = !!data.habitLog[key]?.includes(h.id);
                  return <button key={key} disabled={key > today} aria-pressed={done} aria-label={`${h.name}, ${d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}`} onClick={() => toggleHabit(update, key, h.id)}>{d.getDate()}</button>;
                })}
              </div>
              <div className="bars" role="img" aria-label="Nombre de fois par semaine sur cinq semaines">
                {[4, 3, 2, 1, 0].map((w) => { const n = doneInWeek(h.id, data.habitLog, now, w); return <div key={w}><i style={{ height: `${(n / 7) * 60}px` }} /><small>{n}</small></div>; })}
              </div>
              <button onClick={() => confirm(`Supprimer « ${h.name} » ?`) && update((d) => ({ habits: d.habits.filter((x) => x.id !== h.id) }))}>Supprimer cette habitude</button>
            </details>
          </div>
        );
      })}
      <details>
        <summary>Nouvelle habitude</summary>
        <form onSubmit={add}>
          <input name="name" placeholder="Nom de l'habitude" aria-label="Nom de l'habitude" required />
          <input name="description" placeholder="Description (facultative)" aria-label="Description de l'habitude" />
          <select aria-label="Fréquence" value={freq} onChange={(e) => setFreq(e.target.value as Habit['freq'])}>
            <option value="daily">Tous les jours</option>
            <option value="days">Certains jours</option>
            <option value="weekly">Plusieurs fois par semaine</option>
            <option value="free">De temps en temps</option>
          </select>
          {freq === 'days' && <div className="seven">{DAYS.map((d, i) => <button type="button" key={i} aria-pressed={days.includes(i)} aria-label={['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'][i]} onClick={() => setDays(days.includes(i) ? days.filter((x) => x !== i) : [...days, i])}>{d}</button>)}</div>}
          {freq === 'weekly' && <label>Fois par semaine <input name="times" type="number" min="1" max="7" defaultValue="3" className="short" /></label>}
          <button>Créer l'habitude</button>
        </form>
        {message && <p role="alert">{message}</p>}
      </details>
    </section>
  );
}
