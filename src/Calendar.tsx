import { FormEvent, useState } from 'react';
import { addDays, weekday } from './habits';
import { dayKey, mondayOf } from './logic';
import type { Data } from './store';

export interface SchoolEvent { id: string; type: keyof typeof TYPES; title: string; date: string }
export const TYPES = { controle: 'Contrôle', examen: 'Examen', evaluation: 'Évaluation', date: 'Date importante' } as const;
const long = (d: Date) => d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });

export default function Calendar({ data, today, update }: { data: Data; today: string; update: (fn: (d: Data) => Partial<Data>) => void }) {
  const [view, setView] = useState<'jour' | 'semaine' | 'mois'>('mois');
  const [selected, setSelected] = useState(today);
  const date = new Date(`${selected}T12:00`);
  const itemsOn = (key: string) => [
    ...data.events.filter((e) => e.date === key).map((e) => ({ id: e.id, label: `${TYPES[e.type]} : ${e.title}`, event: true })),
    ...data.homework.filter((h) => h.due === key).map((h) => ({ id: h.id, label: `Devoir : ${h.subject}, ${h.title}${h.done ? ' (fait)' : ''}`, event: false })),
  ];
  const move = (n: number) => setSelected(dayKey(view === 'mois' ? new Date(date.getFullYear(), date.getMonth() + n, 1) : addDays(date, n * (view === 'semaine' ? 7 : 1))));
  const first = mondayOf(new Date(date.getFullYear(), date.getMonth(), 1));
  const cells = Math.ceil((weekday(new Date(date.getFullYear(), date.getMonth(), 1)) + new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate()) / 7) * 7;
  const days = view === 'semaine' ? Array.from({ length: 7 }, (_, i) => addDays(mondayOf(date), i)) : [date];

  function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget, f = new FormData(form);
    const title = String(f.get('title')).trim();
    if (!title) return;
    update((d) => ({ events: [...d.events, { id: crypto.randomUUID(), title, type: f.get('type') as SchoolEvent['type'], date: selected }] }));
    form.reset();
  }

  return (
    <section className="g wide">
      <h2>Calendrier</h2>
      <div className="three">{(['jour', 'semaine', 'mois'] as const).map((v) => <button key={v} aria-pressed={view === v} onClick={() => setView(v)}>{v[0].toUpperCase() + v.slice(1)}</button>)}</div>
      <div className="row">
        <button aria-label="Précédent" onClick={() => move(-1)}>‹</button>
        <strong>{view === 'mois' ? date.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' }) : view === 'semaine' ? `Semaine du ${mondayOf(date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}` : long(date)}</strong>
        <button aria-label="Suivant" onClick={() => move(1)}>›</button>
      </div>
      {view === 'mois' && (
        <div className="seven">
          {['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((d, i) => <small className="center" key={i}>{d}</small>)}
          {Array.from({ length: cells }, (_, i) => addDays(first, i)).map((d) => {
            const key = dayKey(d), n = itemsOn(key).length;
            if (d.getMonth() !== date.getMonth()) return <span key={key} />;
            return <button key={key} className={key === today ? 'now' : ''} aria-pressed={key === selected} aria-label={`${long(d)}${n ? `, ${n} élément(s)` : ''}`} onClick={() => setSelected(key)}>{d.getDate()}<br />{n ? '•' : ' '}</button>;
          })}
        </div>
      )}
      {(view === 'mois' ? [date] : days).map((d) => {
        const key = dayKey(d);
        return (
          <div key={key}>
            <h2>{long(d)}</h2>
            {!itemsOn(key).length && <small>Rien de prévu.</small>}
            {itemsOn(key).map((x) => (
              <div className="row" key={x.id}><span>{x.label}</span>{x.event && <button aria-label={`Supprimer ${x.label}`} onClick={() => confirm(`Supprimer « ${x.label} » ?`) && update((s) => ({ events: s.events.filter((e) => e.id !== x.id) }))}>✕</button>}</div>
            ))}
          </div>
        );
      })}
      <form onSubmit={add}>
        <small>Ajouter au {long(date)} :</small>
        <select name="type" aria-label="Type">{Object.entries(TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        <input name="title" placeholder="Titre (ex. physique, chapitre 3)" aria-label="Titre" required />
        <button>Ajouter au calendrier</button>
      </form>
    </section>
  );
}
