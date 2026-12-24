import { FormEvent, useEffect, useRef, useState } from 'react';
import { GUIDED, PHRASES, PhraseId, Run, Step, advance, startRun } from './dhikr';
import { Look, createTasbih } from './tasbih3d';
import type { Data } from './store';

const RUN = 'alva-run';
export const DEFAULT_LOOK: Look = { beads: '#8a4fe0', cord: '#d99a3d', separators: '#f0b45a', shine: 0.8, glow: 1 };

interface Props { data: Data; today: string; update: (f: (d: Data) => Partial<Data>) => void }

export default function Tasbih({ data, today, update }: Props) {
  const sequences = [...GUIDED, ...data.sequences];
  const [run, setRun] = useState<Run>(() => {
    try { const r = JSON.parse(localStorage.getItem(RUN) ?? 'null'); return r && typeof r.seq === 'string' ? r : startRun(GUIDED[0].id); } catch { return startRun(GUIDED[0].id); }
  });
  const [paused, setPaused] = useState(false);
  const [taps, setTaps] = useState(0);
  const [no3d, setNo3d] = useState(false);
  const [draft, setDraft] = useState<Step[]>([]);
  const host = useRef<HTMLDivElement>(null);
  const scene = useRef<ReturnType<typeof createTasbih> | null>(null);
  const seq = sequences.find((s) => s.id === run.seq) ?? GUIDED[0];
  const current = seq.steps[run.step] ?? seq.steps[0];
  const phrase = PHRASES[current.phrase] ?? PHRASES.subhan;
  const look = data.look ?? DEFAULT_LOOK;

  useEffect(() => { try { localStorage.setItem(RUN, JSON.stringify(run)); } catch { /* en mémoire */ } }, [run]);

  function tap() {
    if (paused || run.done) return;
    const next = advance(run, seq.steps);
    setRun(next);
    setTaps((t) => t + 1);
    navigator.vibrate?.(next.step !== run.step || next.done ? [60, 60, 60] : 15);
    update((d) => ({
      tasbih: { ...d.tasbih, [today]: (d.tasbih[today] ?? 0) + 1 },
      ...(next.done ? { sessions: [...d.sessions, { id: crypto.randomUUID(), day: today, name: seq.name, total: seq.steps.reduce((a, s) => a + s.count, 0) }] } : {}),
    }));
  }
  const tapRef = useRef(tap);
  tapRef.current = tap;

  useEffect(() => {
    try { scene.current = createTasbih(host.current!, () => tapRef.current()); } catch { setNo3d(true); }
    return () => { scene.current?.dispose(); scene.current = null; };
  }, []);
  useEffect(() => { scene.current?.look(look); }, [look]);
  useEffect(() => { scene.current?.step(taps); }, [taps]);

  const setLook = (l: Partial<Look>) => update((d) => ({ look: { ...(d.look ?? DEFAULT_LOOK), ...l } }));
  const choose = (id: string) => { setRun(startRun(id)); setPaused(false); };

  function addStep(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const count = Math.floor(Number(f.get('count')));
    if (count >= 1 && count <= 10000) setDraft([...draft, { phrase: f.get('phrase') as PhraseId, count }]);
  }
  function saveSequence(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const name = String(new FormData(e.currentTarget).get('name')).trim();
    if (!name || !draft.length) return;
    const id = crypto.randomUUID();
    update((d) => ({ sequences: [...d.sequences, { id, name, steps: draft }] }));
    setDraft([]); choose(id); e.currentTarget.reset();
  }

  return (
    <section className="g wide">
      <h2>Tasbih 3D</h2>
      <select aria-label="Séquence" value={seq.id} onChange={(e) => choose(e.target.value)}>
        {sequences.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
      </select>
      {no3d ? <p>La 3D ne fonctionne pas sur cet appareil. Le compteur simple reste disponible ci-dessous.</p>
        : <><div className="stage" ref={host} /><small>Touche une perle pour compter. Glisse pour faire tourner.</small></>}
      <div className="dhikr">
        <div className="arabic" lang="ar" dir="rtl">{phrase.ar}</div>
        <div>{phrase.latin}</div>
        <small>{phrase.fr}</small>
      </div>
      <div className="big center" aria-live="polite">{run.count} <small>/ {current.count} · formule {run.step + 1} sur {seq.steps.length}</small></div>
      <progress max={current.count} value={run.count} aria-label="Progression" />
      {run.done && <p role="status">Séquence terminée.</p>}
      <button className="tall" disabled={paused || run.done} onClick={tap}>+1</button>
      <div className="two">
        <button aria-pressed={paused} onClick={() => setPaused(!paused)}>{paused ? 'Reprendre' : 'Pause'}</button>
        <button onClick={() => (run.done || confirm('Recommencer cette séquence ?')) && choose(seq.id)}>Réinitialiser</button>
      </div>

      <details>
        <summary>Créer une séquence</summary>
        <form onSubmit={addStep}>
          <select name="phrase" aria-label="Formule">{Object.entries(PHRASES).map(([id, p]) => <option key={id} value={id}>{p.latin}</option>)}</select>
          <input name="count" type="number" min="1" max="10000" defaultValue="33" aria-label="Nombre de répétitions" required />
          <button>Ajouter cette étape</button>
        </form>
        {draft.map((s, i) => <div className="row" key={i}><span>{PHRASES[s.phrase].latin} × {s.count}</span><button aria-label="Retirer l'étape" onClick={() => setDraft(draft.filter((_, j) => j !== i))}>✕</button></div>)}
        <form onSubmit={saveSequence}>
          <input name="name" placeholder="Nom de la séquence" aria-label="Nom de la séquence" required />
          <button disabled={!draft.length}>Enregistrer</button>
        </form>
        {data.sequences.map((s) => <div className="row" key={s.id}><span>{s.name}</span><button aria-label={`Supprimer ${s.name}`} onClick={() => confirm(`Supprimer « ${s.name} » ?`) && update((d) => ({ sequences: d.sequences.filter((x) => x.id !== s.id) }))}>✕</button></div>)}
      </details>

      <details>
        <summary>Apparence</summary>
        {([['beads', 'Perles'], ['cord', 'Cordon'], ['separators', 'Séparateurs']] as const).map(([k, label]) => (
          <label key={k}>{label} <input type="color" value={look[k]} onChange={(e) => setLook({ [k]: e.target.value })} /></label>
        ))}
        <label className="stack">Brillance<input type="range" min="0.2" max="0.95" step="0.05" value={look.shine} onChange={(e) => setLook({ shine: Number(e.target.value) })} /></label>
        <label className="stack">Reflets<input type="range" min="0.2" max="2" step="0.1" value={look.glow} onChange={(e) => setLook({ glow: Number(e.target.value) })} /></label>
        <button onClick={() => { const name = prompt('Nom de cette apparence ?')?.trim(); if (name) update((d) => ({ looks: [...d.looks, { id: crypto.randomUUID(), name, look }] })); }}>Enregistrer cette apparence</button>
        {data.looks.map((l) => (
          <div className="row" key={l.id}>
            <button onClick={() => setLook(l.look)}>{l.name}</button>
            <button aria-label={`Supprimer ${l.name}`} onClick={() => update((d) => ({ looks: d.looks.filter((x) => x.id !== l.id) }))}>✕</button>
          </div>
        ))}
      </details>

      <details>
        <summary>Historique</summary>
        <small>Aujourd'hui : {data.tasbih[today] ?? 0} répétitions</small>
        {[...data.sessions].reverse().slice(0, 20).map((s) => <div className="row" key={s.id}><span>{s.name}</span><small>{new Date(`${s.day}T00:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })} · {s.total}</small></div>)}
        {!data.sessions.length && <small>Aucune séquence terminée pour l'instant.</small>}
      </details>
    </section>
  );
}
