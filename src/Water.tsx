import { FormEvent, useEffect, useRef, useState } from 'react';
import { createGlass } from './water3d';
import type { Data } from './store';

interface Props { data: Data; today: string; full?: boolean; update: (fn: (d: Data) => Partial<Data>) => void }
const sum = (list: number[]) => list.reduce((a, b) => a + b, 0);
const amount = (v: unknown) => { const n = Math.round(Number(v)); return n >= 1 && n <= 5000 ? n : 0; };

export default function Water({ data, today, full, update }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const glass = useRef<ReturnType<typeof createGlass> | null>(null);
  const [flat, setFlat] = useState(false);
  const [message, setMessage] = useState('');
  const list = data.water[today] ?? [];
  const total = sum(list), goal = data.waterGoal;
  const set = (next: number[]) => update((d) => ({ water: { ...d.water, [today]: next } }));
  const label = `Verre d'eau : ${total} millilitres sur un repère de ${goal}`;

  useEffect(() => {
    try { glass.current = createGlass(host.current!); }
    catch { setFlat(true); }
    return () => { glass.current?.dispose(); glass.current = null; };
  }, []);
  useEffect(() => { glass.current?.colors(data.theme); }, [data.theme.violet, data.theme.accent]);
  useEffect(() => { glass.current?.set(total / goal, data.waterIce, label); }, [total, goal, data.waterIce]);

  function custom(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget, n = amount(new FormData(form).get('ml'));
    if (!n) return setMessage('Écris une quantité entre 1 et 5000 ml.');
    setMessage(''); set([...list, n]); form.reset();
  }
  const past = Object.keys(data.water).filter((d) => d < today && data.water[d].length).sort().reverse().slice(0, 30);

  return (
    <>
      <section className="g wide">
        <h2>Eau</h2>
        <div ref={host} className="glass3d" hidden={flat} />
        {flat && <><progress max={goal} value={Math.min(total, goal)} aria-label={label} /><small>La 3D n'est pas disponible sur cet appareil.</small></>}
        <div className="num">{total} ml</div>
        <small>Repère : {goal} ml{total >= goal ? ' · atteint' : ''}</small>
        <button onClick={() => set([...list, 250])}>+ 1 verre</button>
        <div className="two">
          <button onClick={() => set([...list, 125])}>+ ½</button>
          <button onClick={() => set([...list, 50])}>+ 50 ml</button>
        </div>
        <button disabled={!list.length} onClick={() => set(list.slice(0, -1))}>Annuler le dernier</button>
        {!full && <a className="link" href="#/eau">Quantité libre, historique et repère</a>}
      </section>

      {full && (
        <>
          <section className="g wide">
            <h2>Quantité libre</h2>
            <form onSubmit={custom}><input name="ml" type="number" min="1" max="5000" placeholder="Millilitres" aria-label="Quantité en millilitres" required /><button>Ajouter cette quantité</button></form>
            {message && <p role="status">{message}</p>}
            <h2>Aujourd'hui</h2>
            {!list.length && <small>Rien pour l'instant.</small>}
            {list.map((ml, i) => (
              <div className="row" key={`${i}-${ml}`}>
                <span>Prise {i + 1}</span>
                <input type="number" min="1" max="5000" defaultValue={ml} aria-label={`Quantité de la prise ${i + 1}`} onBlur={(e) => { const n = amount(e.target.value); if (n && n !== ml) set(list.map((x, j) => (j === i ? n : x))); else e.target.value = String(ml); }} />
                <button aria-label={`Supprimer la prise ${i + 1}`} onClick={() => set(list.filter((_, j) => j !== i))}>✕</button>
              </div>
            ))}
          </section>
          <section className="g wide">
            <h2>Mon repère</h2>
            <label className="stack">{goal} ml par jour<input type="range" min="500" max="4000" step="250" value={goal} onChange={(e) => update(() => ({ waterGoal: Number(e.target.value) }))} /></label>
            <small>C'est un repère que tu choisis, sans obligation. Les besoins varient selon les personnes et les situations.</small>
            <label><input type="checkbox" checked={data.waterIce} onChange={(e) => update(() => ({ waterIce: e.target.checked }))} /><span>Glaçons</span></label>
          </section>
          <section className="g wide">
            <h2>Historique</h2>
            {!past.length && <small>Les jours précédents apparaîtront ici.</small>}
            {past.map((d) => <div className="row" key={d}><span>{new Date(`${d}T00:00`).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}</span><em>{sum(data.water[d])} ml</em></div>)}
          </section>
        </>
      )}
    </>
  );
}
