import { FormEvent, useEffect, useState } from 'react';
import { PROGRAMS, Program, challenge, minutesOf, suggest } from './wellbeing';
import { dayKey, mondayOf } from './logic';
import type { Data } from './store';

interface Props { data: Data; now: Date; update: (fn: (d: Data) => Partial<Data>) => void }
const monday = (d: string) => dayKey(mondayOf(new Date(`${d}T00:00`)));
const short = (d: string) => new Date(`${d}T00:00`).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });

function Player({ program, done, stop }: { program: Program; done: () => void; stop: () => void }) {
  const [i, setI] = useState(0);
  const [left, setLeft] = useState(program.steps[0][2]);
  const [running, setRunning] = useState(false);
  useEffect(() => {
    if (!running) return;
    const end = Date.now() + left * 1000;
    const id = setInterval(() => {
      const rest = Math.max(0, Math.round((end - Date.now()) / 1000));
      setLeft(rest);
      if (!rest) { setRunning(false); navigator.vibrate?.(300); }
    }, 250);
    return () => clearInterval(id);
  }, [running]);
  const next = () => {
    if (i + 1 === program.steps.length) return done();
    setI(i + 1); setLeft(program.steps[i + 1][2]); setRunning(false);
  };
  const [name, text] = program.steps[i];
  return (
    <section className="g wide">
      <h2>{program.name} · étape {i + 1}/{program.steps.length}</h2>
      <strong>{name}</strong><div>{text}</div>
      <div className="big">{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</div>
      <button onClick={() => setRunning(!running)} disabled={!left}>{running ? 'Pause' : 'Démarrer'}</button>
      <button onClick={next}>{i + 1 === program.steps.length ? 'Terminer la séance' : 'Étape suivante'}</button>
      <button onClick={stop}>Arrêter</button>
    </section>
  );
}

export default function Sport({ data, now, update }: Props) {
  const today = dayKey(now);
  const [playing, setPlaying] = useState<Program | null>(null);
  const [energy, setEnergy] = useState(data.checkins[today]?.energy || 'moyenne');
  const [time, setTime] = useState(15);
  const [month, setMonth] = useState(today.slice(0, 7));
  const idea = suggest(energy, time);
  const goal = challenge(data.workouts.map((w) => w.day), monday, today);
  const log = (name: string, minutes: number, day = today) => update((d) => ({ workouts: [...d.workouts, { id: crypto.randomUUID(), day, name, minutes }] }));

  function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget, f = new FormData(form);
    const name = String(f.get('name')).trim(), minutes = Math.round(Number(f.get('minutes'))), day = String(f.get('day'));
    if (name && minutes > 0 && day && day <= today) { log(name, minutes, day); form.reset(); }
  }

  const first = new Date(`${month}-01T00:00`);
  const count = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const shift = (n: number) => setMonth(dayKey(new Date(first.getFullYear(), first.getMonth() + n, 1)).slice(0, 7));
  const history = [...data.workouts].sort((a, b) => b.day.localeCompare(a.day));

  return (
    <>
      {playing && <Player key={playing.name} program={playing} stop={() => setPlaying(null)} done={() => { log(playing.name, minutesOf(playing)); setPlaying(null); }} />}

      <section className="g wide">
        <h2>Une idée pour aujourd'hui</h2>
        <div className="two">
          <select aria-label="Mon énergie" value={energy} onChange={(e) => setEnergy(e.target.value)}><option value="basse">Énergie basse</option><option value="moyenne">Énergie moyenne</option><option value="haute">Énergie haute</option></select>
          <select aria-label="Temps disponible" value={time} onChange={(e) => setTime(Number(e.target.value))}>{[5, 10, 15, 30, 45].map((t) => <option key={t} value={t}>{t} min</option>)}</select>
        </div>
        <div>Une marche de {idea.walk} min{idea.programs[0] ? `, ou « ${idea.programs[0]} »` : ''}. Et le repos est aussi un bon choix.</div>
      </section>

      <section className="g wide">
        <h2>Programmes à la maison</h2>
        <small>Va à ton rythme. Arrête si tu as une douleur, un malaise ou du mal à respirer.</small>
        {PROGRAMS.map((p) => (
          <div className="item" key={p.name}>
            <strong>{p.name}</strong> <small>{p.kind} · {p.level} · environ {minutesOf(p)} min</small>
            <details><summary>Voir les étapes</summary><ol>{p.steps.map(([n, t], i) => <li key={i}><strong>{n}</strong> : {t}</li>)}</ol></details>
            <button onClick={() => { setPlaying(p); scrollTo(0, 0); }}>Commencer</button>
          </div>
        ))}
      </section>

      <section className="g wide">
        <h2>Noter une activité</h2>
        <form onSubmit={add}>
          <input name="name" list="activities" placeholder="Marche, vélo, danse…" aria-label="Activité" required />
          <datalist id="activities">{['Marche', 'Sortie en plein air', 'Vélo', 'Danse', 'Natation', 'Course'].map((a) => <option key={a} value={a} />)}</datalist>
          <div className="two">
            <input name="minutes" type="number" min="1" placeholder="Minutes" aria-label="Minutes" required />
            <input name="day" type="date" max={today} defaultValue={today} aria-label="Jour" required />
          </div>
          <button>Noter</button>
        </form>
      </section>

      <section className="g wide">
        <h2>Régularité</h2>
        <div>Défi de la semaine : bouger {goal.target} jours. Déjà {goal.done}.</div>
        <div className="row"><button aria-label="Mois précédent" onClick={() => shift(-1)}>‹</button><span>{first.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}</span><button aria-label="Mois suivant" onClick={() => shift(1)}>›</button></div>
        <div className="seven">
          {[...Array((first.getDay() + 6) % 7)].map((_, i) => <span key={`v${i}`} />)}
          {[...Array(count)].map((_, i) => { const d = `${month}-${String(i + 1).padStart(2, '0')}`; const on = data.workouts.some((w) => w.day === d); return <span key={d} className={on ? 'cell on' : 'cell'} aria-label={on ? `${i + 1}, séance` : String(i + 1)}>{on ? '✓' : i + 1}</span>; })}
        </div>
        <h2>Historique</h2>
        {!history.length && <small>Aucune séance.</small>}
        {history.slice(0, 20).map((w) => <div className="row" key={w.id}><span>{short(w.day)} · {w.name}</span><small>{w.minutes} min</small><button aria-label={`Supprimer ${w.name} du ${short(w.day)}`} onClick={() => confirm('Supprimer cette séance ?') && update((d) => ({ workouts: d.workouts.filter((x) => x.id !== w.id) }))}>✕</button></div>)}
      </section>
    </>
  );
}
