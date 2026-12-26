import { useState } from 'react';
import { Period, activity, advice, periodDays, stats, wins } from './evolution';
import { progress } from './Projects';
import { advance } from './creative';
import { dayKey, mondayOf } from './logic';
import type { Data } from './store';

interface Props { data: Data; now: Date; update: (fn: (d: Data) => Partial<Data>) => void }
const at = (d: string) => new Date(`${d}T00:00`);
const fr = (d: string, o: Intl.DateTimeFormatOptions) => at(d).toLocaleDateString('fr-FR', o);

export default function Evolution({ data, now, update }: Props) {
  const [period, setPeriod] = useState<Period>('semaine');
  const [ago, setAgo] = useState(0);
  const days = periodDays(period, now, ago);
  const s = stats(data, days);
  const before = stats(data, periodDays(period, now, ago + 1));
  const title = period === 'jour' ? fr(days[0], { weekday: 'long', day: 'numeric', month: 'long' }) : period === 'mois' ? fr(days[0], { month: 'long', year: 'numeric' }) : `Semaine du ${fr(days[0], { day: 'numeric', month: 'long' })}`;
  const week = dayKey(mondayOf(at(days[0])));
  const counts = days.map((d) => activity(data, d));
  const max = Math.max(1, ...counts);
  const done = wins(s);
  const ideas = ago === 0 ? advice(data, now) : [];
  const checkin = data.checkins[days[0]];

  const row = (label: string, value: number, previous: number, text = String(value)) => (value > 0 || previous > 0) && (
    <div className="row" key={label}><span>{label}</span><em>{text}</em><small>{period === 'jour' ? '' : `avant : ${previous}`}</small></div>
  );
  const block = (name: string, rows: unknown[], extra?: string) => (
    <section className="g wide" key={name}>
      <h2>{name}</h2>
      {rows as React.ReactNode[]}
      {extra && <small>{extra}</small>}
      {!rows.some(Boolean) && !extra && <small>Rien de noté sur cette période.</small>}
    </section>
  );

  return (
    <>
      <div className="tabs">{(['jour', 'semaine', 'mois'] as Period[]).map((p) => <button key={p} aria-pressed={period === p} onClick={() => { setPeriod(p); setAgo(0); }}>{p === 'jour' ? 'Jour' : p === 'semaine' ? 'Semaine' : 'Mois'}</button>)}</div>

      <section className="g wide">
        <div className="row"><button aria-label="Période précédente" onClick={() => setAgo(ago + 1)}>‹</button><span>{title}</span><button aria-label="Période suivante" disabled={!ago} onClick={() => setAgo(ago - 1)}>›</button></div>
        <h2>{period === 'jour' && !ago && now.getHours() >= 18 ? 'Bilan du soir' : 'Petites réussites'}</h2>
        {done.length ? <ul>{done.map((w) => <li key={w}>{w}</li>)}</ul> : <div>Une période calme. Ce n'est pas un échec : reprends quand tu veux.</div>}
        {period !== 'jour' && (
          <>
            <h2>Activité jour par jour</h2>
            <div className="bars" role="img" aria-label={days.map((d, i) => `${fr(d, { day: 'numeric' })} : ${counts[i]}`).join(', ')}>
              {days.map((d, i) => <div key={d}><i style={{ height: `${(counts[i] / max) * 100}%` }} /><small>{period === 'semaine' ? fr(d, { weekday: 'narrow' }) : at(d).getDate() % 5 === 1 ? at(d).getDate() : ''}</small></div>)}
            </div>
            <small>Nombre de choses cochées ou notées chaque jour.</small>
          </>
        )}
      </section>

      {ideas.length > 0 && (
        <section className="g wide">
          <h2>Propositions</h2>
          {ideas.map((a) => (
            <div className="item" key={a.text}>
              <div>{a.text}</div>
              {a.habit && <button onClick={() => update((d) => ({ habits: d.habits.map((h) => (h.id === a.habit!.id ? { ...h, times: a.habit!.times } : h)) }))}>{a.habit.label}</button>}
            </div>
          ))}
        </section>
      )}

      {block('Scolarité', [
        row('Devoirs faits (échéance sur la période)', s.homeworkDone, before.homeworkDone, `${s.homeworkDone}/${s.homeworkDue}`),
        row('Notes ajoutées', s.grades, before.grades),
        row('Concentration (min)', s.focus, before.focus),
      ], s.average === null ? undefined : `Moyenne des notes de la période : ${s.average.toLocaleString('fr-FR', { maximumFractionDigits: 2 })}/20`)}
      {block('Langues', [row('Mots révisés', s.words, before.words), row('Langue des signes (jours)', s.sign, before.sign)])}
      {block('Spiritualité', [row('Prières cochées', s.prayers, before.prayers), row('Tasbih', s.tasbih, before.tasbih), row('Lectures du Coran', s.quran, before.quran)])}
      {block('Habitudes', [row('Réalisées', s.habits, before.habits), row('Étapes de routines', s.routines, before.routines)])}
      {block('Projets', data.projects.filter((p) => p.status === 'doing').map((p) => <div className="row" key={p.id}><span>{p.name}</span><em>{progress(p)} %</em></div>), data.projects.some((p) => p.status === 'done') ? `${data.projects.filter((p) => p.status === 'done').length} projet(s) terminé(s) au total.` : undefined)}
      {block('Créativité', data.creations.filter((c) => c.status === 'doing').map((c) => <div className="row" key={c.id}><span>{c.name}</span><em>{advance(c)} %</em></div>), data.creations.some((c) => c.status === 'done') ? `${data.creations.filter((c) => c.status === 'done').length} création(s) terminée(s) au total.` : undefined)}
      {block('Bien-être et mouvement', [
        row('Séances et activités', s.sessions, before.sessions),
        row('Minutes en mouvement', s.moved, before.moved),
        row('Eau (ml)', s.water, before.water),
        row('Petits défis', s.challenges, before.challenges),
      ], period === 'jour' && checkin ? [checkin.sleep !== undefined && `${checkin.sleep} h de sommeil`, checkin.energy && `énergie ${checkin.energy}`, checkin.mood].filter(Boolean).join(' · ') || undefined : undefined)}

      {period !== 'mois' && (
        <section className="g wide">
          <h2>Mon commentaire de la semaine</h2>
          <textarea rows={4} aria-label="Commentaire de la semaine" value={data.weeklyNotes[week] ?? ''} onChange={(e) => update((d) => ({ weeklyNotes: { ...d.weeklyNotes, [week]: e.target.value } }))} placeholder="Ce qui m'a plu, ce que je veux changer…" />
        </section>
      )}
      {period === 'mois' && (
        <section className="g wide">
          <h2>Mes commentaires du mois</h2>
          {Object.entries(data.weeklyNotes).filter(([w, t]) => t.trim() && w.startsWith(days[0].slice(0, 7))).sort().map(([w, t]) => <div className="item" key={w}><small>Semaine du {fr(w, { day: 'numeric', month: 'long' })}</small><div>{t}</div></div>)}
        </section>
      )}
    </>
  );
}
