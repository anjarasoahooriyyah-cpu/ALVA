import { FormEvent, useState } from 'react';
import { AFFIRMATIONS, CHALLENGES, Checkin, RELAX, Routine, TEMPLATES, WHEN, daily } from './wellbeing';
import { MOODS } from './journal';
import { dayKey } from './logic';
import type { Data } from './store';

interface Props { data: Data; now: Date; update: (fn: (d: Data) => Partial<Data>) => void }
const newRoutine = (name: string, when: Routine['when'], steps: string[]): Routine => ({ id: crypto.randomUUID(), name, when, steps: steps.map((text) => ({ id: crypto.randomUUID(), text })) });

export default function Wellbeing({ data, now, update }: Props) {
  const today = dayKey(now);
  const [relax, setRelax] = useState(0);
  const check = data.checkins[today] ?? {};
  const done = data.routineLog[today] ?? [];
  const set = (patch: Checkin) => update((d) => ({ checkins: { ...d.checkins, [today]: { ...d.checkins[today], ...patch } } }));
  const toggle = (id: string) => update((d) => {
    const list = d.routineLog[today] ?? [];
    return { routineLog: { ...d.routineLog, [today]: list.includes(id) ? list.filter((x) => x !== id) : [...list, id] } };
  });
  const save = (r: Routine) => update((d) => ({ routines: d.routines.map((x) => (x.id === r.id ? r : x)) }));

  function addRoutine(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget, f = new FormData(form), name = String(f.get('name')).trim();
    if (name) update((d) => ({ routines: [...d.routines, newRoutine(name, f.get('when') as Routine['when'], [])] }));
    form.reset();
  }
  function addStep(e: FormEvent<HTMLFormElement>, r: Routine) {
    e.preventDefault();
    const form = e.currentTarget, text = String(new FormData(form).get('step')).trim();
    if (text) save({ ...r, steps: [...r.steps, { id: crypto.randomUUID(), text }] });
    form.reset();
  }
  const history = [...Array(7)].map((_, i) => dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - i))).filter((d) => data.checkins[d]);

  return (
    <>
      <section className="g wide">
        <h2>Aujourd'hui</h2>
        <div className="big">{daily(AFFIRMATIONS, today)}</div>
        <label><input type="checkbox" checked={!!data.challenges[today]} onChange={(e) => update((d) => ({ challenges: { ...d.challenges, [today]: e.target.checked } }))} /><span>Petit défi : {daily(CHALLENGES, today)}</span></label>
        <label className="stack">Heures de sommeil<input type="number" min="0" max="24" step="0.5" value={check.sleep ?? ''} onChange={(e) => set({ sleep: e.target.value === '' ? undefined : Math.min(24, Math.max(0, Number(e.target.value))) })} /></label>
        <select aria-label="Énergie" value={check.energy ?? ''} onChange={(e) => set({ energy: e.target.value })}><option value="">Mon énergie…</option><option value="basse">Énergie basse</option><option value="moyenne">Énergie moyenne</option><option value="haute">Énergie haute</option></select>
        <select aria-label="Humeur du jour" value={check.mood ?? ''} onChange={(e) => set({ mood: e.target.value })}><option value="">Mon humeur…</option>{MOODS.map((m) => <option key={m}>{m}</option>)}</select>
        <label className="stack">Gratitude<textarea rows={2} value={check.gratitude ?? ''} onChange={(e) => set({ gratitude: e.target.value })} placeholder="Ce pour quoi je suis reconnaissante…" /></label>
      </section>

      <section className="g wide">
        <h2>Mes routines</h2>
        {!data.routines.length && <small>Aucune routine. Pars d'un modèle ou crée la tienne.</small>}
        {(Object.keys(WHEN) as Routine['when'][]).flatMap((w) => data.routines.filter((r) => r.when === w)).map((r) => (
          <div className="item" key={r.id}>
            <strong>{r.name}</strong> <small>{WHEN[r.when]} · {r.steps.filter((s) => done.includes(s.id)).length}/{r.steps.length}</small>
            {r.steps.map((s) => <label key={s.id}><input type="checkbox" checked={done.includes(s.id)} onChange={() => toggle(s.id)} />{s.text}</label>)}
            <details>
              <summary>Modifier</summary>
              <form onSubmit={(e) => addStep(e, r)}><input name="step" placeholder="Nouvelle étape" aria-label={`Nouvelle étape pour ${r.name}`} required /><button>Ajouter l'étape</button></form>
              {r.steps.map((s) => <div className="row" key={s.id}><span>{s.text}</span><button aria-label={`Retirer ${s.text}`} onClick={() => save({ ...r, steps: r.steps.filter((x) => x.id !== s.id) })}>✕</button></div>)}
              <button onClick={() => confirm(`Supprimer « ${r.name} » ?`) && update((d) => ({ routines: d.routines.filter((x) => x.id !== r.id) }))}>Supprimer la routine</button>
            </details>
          </div>
        ))}
        <div className="tabs">{TEMPLATES.filter((t) => !data.routines.some((r) => r.name === t.name)).map((t) => <button key={t.name} onClick={() => update((d) => ({ routines: [...d.routines, newRoutine(t.name, t.when, t.steps)] }))}>+ {t.name}</button>)}</div>
        <form onSubmit={addRoutine}>
          <input name="name" placeholder="Ma routine" aria-label="Nom de la routine" required />
          <select name="when" aria-label="Moment">{Object.entries(WHEN).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
          <button>Créer la routine</button>
        </form>
      </section>

      <section className="g wide">
        <h2>Me détendre</h2>
        <div>{RELAX[relax]}</div>
        <button onClick={() => setRelax((relax + 1) % RELAX.length)}>Une autre idée</button>
      </section>

      <section className="g wide">
        <h2>Les 7 derniers jours</h2>
        {!history.length && <small>Rien de noté pour l'instant.</small>}
        {history.map((d) => { const c = data.checkins[d]; return <div className="row" key={d}><span>{new Date(`${d}T00:00`).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric' })}</span><small>{[c.sleep !== undefined && `${c.sleep} h de sommeil`, c.energy && `énergie ${c.energy}`, c.mood].filter(Boolean).join(' · ')}</small></div>; })}
      </section>
    </>
  );
}
