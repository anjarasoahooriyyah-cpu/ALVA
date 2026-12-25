import { FormEvent, useState } from 'react';
import { addMinutes, dayKey, schoolDay } from './logic';
import { Block, Energy, byStart, duration, propose, toMin } from './plan';
import type { Data } from './store';

interface Props { data: Data; now: Date; update: (fn: (d: Data) => Partial<Data>) => void }

export default function Planner({ data, now, update }: Props) {
  const [offset, setOffset] = useState(0);
  const [energy, setEnergy] = useState<Energy>('moyenne');
  const [draft, setDraft] = useState<{ key: string; blocks: Block[]; skipped: string[] } | null>(null);
  const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset);
  const key = dayKey(date);
  const saved = data.plans[key] ?? [];
  const proposal = draft?.key === key ? draft : null;
  const shown = proposal?.blocks ?? saved;
  const school = data.noClass[key] ? null : schoolDay(date, data.swapWeek);

  const save = (blocks: Block[]) => update((d) => ({ plans: { ...d.plans, [key]: [...blocks].sort(byStart) } }));
  const edit = (blocks: Block[]) => (proposal ? setDraft({ ...proposal, blocks: [...blocks].sort(byStart) }) : save(blocks));
  const change = (id: string, f: (b: Block) => Partial<Block>) => edit(shown.map((b) => (b.id === id ? { ...b, ...f(b) } : b)));

  function generate() {
    // On garde les imprévus et ce qui est fait ; le reste est recalculé.
    const keep = saved.filter((b) => b.kind === 'fixe' || b.done);
    const from = offset === 0 ? now.toTimeString().slice(0, 5) : '00:00';
    const r = propose(data, date, energy, keep, from);
    setDraft({ key, blocks: [...keep, ...r.blocks].sort(byStart), skipped: r.skipped });
  }

  function addFixed(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget, f = new FormData(form);
    const [title, start, end] = ['title', 'start', 'end'].map((k) => String(f.get(k)).trim());
    if (!title || !start || !end || toMin(end) <= toMin(start)) return;
    edit([...shown, { id: crypto.randomUUID(), title, start, end, kind: 'fixe', done: false }]);
    form.reset();
  }

  const overlap = shown.some((b, i) => i > 0 && b.start < shown[i - 1].end);

  return (
    <section className="g wide">
      <h2>Planning</h2>
      <div className="two">
        {['Aujourd’hui', 'Demain'].map((label, i) => <button key={i} aria-pressed={offset === i} onClick={() => setOffset(i)}>{label}</button>)}
      </div>
      <small>{school ? `Cours de ${school.start} à ${school.end}, maison vers ${school.home}, décompression jusqu'à ${school.restEnd}.` : 'Pas de cours.'}</small>
      <label>Mon énergie
        <select value={energy} onChange={(e) => setEnergy(e.target.value as Energy)}>
          <option value="basse">Basse</option><option value="moyenne">Moyenne</option><option value="haute">Haute</option>
        </select>
      </label>
      <button onClick={generate}>{saved.length ? 'Réorganiser ma journée' : 'Proposer un planning'}</button>

      {proposal && <p role="status">Proposition : rien n'est enregistré tant que tu n'as pas accepté.</p>}
      {shown.map((b) => (
        <div className="row" key={b.id}>
          <input type="time" className="time" aria-label={`Heure de ${b.title}`} value={b.start}
            onChange={(e) => { const s = e.target.value; if (s && toMin(s) + duration(b) < 1440) change(b.id, () => ({ start: s, end: addMinutes(s, duration(b)) })); }} />
          <label className={b.done ? 'grow done' : 'grow'}><input type="checkbox" disabled={!!proposal} checked={b.done} onChange={() => change(b.id, () => ({ done: !b.done }))} /><span>{b.title}<br /><small>jusqu'à {b.end}</small></span></label>
          <button aria-label={`Retirer ${b.title}`} onClick={() => edit(shown.filter((x) => x.id !== b.id))}>✕</button>
        </div>
      ))}
      {overlap && <p role="alert">Deux activités se chevauchent.</p>}
      {!!shown.length && <small>Le reste du temps est libre.</small>}
      {!!proposal?.skipped.length && <small>Pas placé, pour garder une journée réaliste : {proposal.skipped.join(', ')}.</small>}
      {proposal && (
        <div className="two">
          <button onClick={() => { save(proposal.blocks); setDraft(null); }}>Accepter</button>
          <button onClick={() => setDraft(null)}>Refuser</button>
        </div>
      )}
      <details>
        <summary>Ajouter un imprévu ou une activité</summary>
        <form onSubmit={addFixed}>
          <input name="title" placeholder="Activité" aria-label="Activité" required />
          <div className="two"><input name="start" type="time" aria-label="Début" required /><input name="end" type="time" aria-label="Fin" required /></div>
          <button>Ajouter au planning</button>
        </form>
      </details>
    </section>
  );
}
